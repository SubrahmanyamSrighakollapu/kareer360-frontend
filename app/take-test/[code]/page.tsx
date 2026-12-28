"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { ArrowRight, KeyRound, LockKeyhole, ShieldCheck, Smartphone } from "lucide-react";
import { Logo } from "../../components/Logo";
import { API_URL } from "../../lib/api";

interface AssignmentInfo {
  assignmentId: string;
  testSlug: string;
  testTitle: string;
  status: string;
  memberName: string;
  guardianName: string;
  guardianMaskedMobile: string;
}

export default function TakeTestAccessPage() {
  const params = useParams<{ code: string }>();
  const router = useRouter();
  const accessCode = params?.code || "";

  const [info, setInfo] = useState<AssignmentInfo | null>(null);
  const [otpRequested, setOtpRequested] = useState(false);
  const [devOtp, setDevOtp] = useState<string | null>(null);
  const [otp, setOtp] = useState("");
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!accessCode) return;
    fetch(`${API_URL}/api/assignment-access/${encodeURIComponent(accessCode)}`)
      .then(async (r) => {
        const d = await r.json();
        if (!r.ok) throw new Error(d?.error?.message || "Invalid assignment link");
        setInfo(d);
      })
      .catch((err) => setError(err instanceof Error ? err.message : "Could not load assignment"))
      .finally(() => setLoading(false));
  }, [accessCode]);

  async function requestGuardianOtp() {
    setError("");
    setSubmitting(true);
    try {
      const r = await fetch(`${API_URL}/api/assignment-access/${encodeURIComponent(accessCode)}/request-otp`, {
        method: "POST",
      });
      const d = await r.json();
      if (!r.ok) throw new Error(d?.error?.message || "Failed to send OTP to Guardian");
      setOtpRequested(true);
      setDevOtp(d.devOtpPreview || null);
      if (d.devOtpPreview) setOtp(d.devOtpPreview);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not send OTP");
    } finally {
      setSubmitting(false);
    }
  }

  async function verifyAndStart(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      const r = await fetch(`${API_URL}/api/assignment-access/${encodeURIComponent(accessCode)}/verify-otp`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ otp }),
      });
      const d = await r.json();
      if (!r.ok) throw new Error(d?.error?.message || "Invalid OTP");

      // Store assignment-scoped session only (does not grant Guardian dashboard access)
      localStorage.setItem("kareer360-session", JSON.stringify({ id: d.sessionId, token: d.sessionToken }));
      router.push(d.testSlug === "learning-styles-vak" ? "/assessment/learning-style" : "/assessment");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Verification failed");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="min-h-screen kareer-grid-bg bg-[#F5F7FB] px-4 py-10">
      <div className="mx-auto max-w-lg">
        <div className="flex items-center justify-between">
          <Logo showTagline />
          <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-200/70 px-3 py-1 text-xs font-bold text-slate-700">
            <LockKeyhole className="h-3.5 w-3.5" /> Test-Only Access
          </span>
        </div>

        <div className="mt-8 rounded-3xl border border-slate-200 bg-white p-7 shadow-xl">
          {loading ? (
            <p className="text-sm text-slate-500">Verifying assignment link...</p>
          ) : error && !info ? (
            <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm font-semibold text-red-700">
              {error}
            </div>
          ) : info ? (
            <div className="space-y-5">
              <div>
                <span className="rounded-full bg-teal-50 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-teal-700">
                  Assigned Assessment
                </span>
                <h1 className="mt-3 text-2xl font-extrabold text-slate-900">{info.testTitle}</h1>
                <p className="mt-1 text-sm text-slate-600">
                  Assigned to <strong>{info.memberName}</strong> · Managed by Guardian{" "}
                  <strong>{info.guardianName}</strong> ({info.guardianMaskedMobile})
                </p>
              </div>

              <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4 text-xs text-slate-600 space-y-1.5">
                <div className="flex items-center gap-2 font-bold text-slate-800">
                  <ShieldCheck className="h-4 w-4 text-teal-600" /> Guardian OTP Verification Required
                </div>
                <p>
                  For security, the 6-digit OTP is sent to your Guardian&apos;s registered mobile number (
                  {info.guardianMaskedMobile}). Enter the OTP they share with you to begin your test.
                </p>
              </div>

              {error && (
                <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-semibold text-red-700">
                  {error}
                </div>
              )}

              {!otpRequested ? (
                <button
                  type="button"
                  onClick={requestGuardianOtp}
                  disabled={submitting}
                  className="focus-ring flex w-full items-center justify-center gap-2 rounded-xl bg-[#0F213A] py-3.5 text-sm font-bold text-white hover:bg-[#173258] disabled:opacity-50"
                >
                  <Smartphone className="h-4 w-4" />
                  {submitting ? "Sending OTP to Guardian..." : "Send OTP to Guardian's Mobile"}
                </button>
              ) : (
                <form onSubmit={verifyAndStart} className="space-y-4">
                  {devOtp && (
                    <div className="rounded-xl border border-teal-200 bg-teal-50 px-4 py-2.5 text-xs text-teal-800">
                      <strong>Sandbox Guardian OTP Preview:</strong>{" "}
                      <span className="font-mono font-bold text-sm">{devOtp}</span>
                    </div>
                  )}
                  <label className="block">
                    <span className="mb-1.5 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-600">
                      <KeyRound className="h-3.5 w-3.5" /> Enter 6-Digit Guardian OTP
                    </span>
                    <input
                      type="text"
                      maxLength={6}
                      required
                      value={otp}
                      onChange={(e) => setOtp(e.target.value)}
                      placeholder="6-digit OTP"
                      className="w-full rounded-xl border border-slate-300 px-4 py-3 text-center font-mono text-lg font-bold tracking-[0.4em] text-slate-900 outline-none focus:border-teal-600"
                    />
                  </label>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={requestGuardianOtp}
                      disabled={submitting}
                      className="rounded-xl border border-slate-200 px-4 py-3 text-xs font-bold text-slate-600 hover:bg-slate-50"
                    >
                      Resend OTP
                    </button>
                    <button
                      type="submit"
                      disabled={submitting}
                      className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-teal-600 py-3 text-sm font-bold text-white hover:bg-teal-500 disabled:opacity-50"
                    >
                      Verify &amp; Start Test <ArrowRight className="h-4 w-4" />
                    </button>
                  </div>
                </form>
              )}
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
}
