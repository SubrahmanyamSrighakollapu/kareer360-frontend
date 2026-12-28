"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, ArrowRight, KeyRound, ShieldCheck, Smartphone, Sparkles } from "lucide-react";
import { Logo } from "../components/Logo";
import { apiFetch, roleHome, setStoredTokens } from "../lib/api";

export default function LoginPage() {
  const router = useRouter();
  const [step, setStep] = useState<"MOBILE" | "OTP" | "ONBOARDING">("MOBILE");
  const [mobile, setMobile] = useState("9876543210");
  const [otp, setOtp] = useState("");
  const [secondFactorOtp, setSecondFactorOtp] = useState("");
  const [needs2FA, setNeeds2FA] = useState(false);
  const [devOtp, setDevOtp] = useState<string | null>(null);
  const [dev2FA, setDev2FA] = useState<string | null>(null);
  const [inviteCode, setInviteCode] = useState("");
  const [referralCode, setReferralCode] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  // First-login short profile onboarding fields
  const [profile, setProfile] = useState({
    fullName: "",
    email: "",
    dateOfBirth: "2006-05-10",
    city: "Hyderabad",
    educationLevel: "Undergraduate",
    profession: "Student",
  });

  async function requestOtp(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await apiFetch<{
        sent: boolean;
        devOtpPreview?: string;
        requiresAdminSecondFactor?: boolean;
      }>("/api/auth/otp/request", {
        method: "POST",
        body: JSON.stringify({ mobile, inviteCode: inviteCode || undefined, referralCode: referralCode || undefined }),
      });
      setDevOtp(res.devOtpPreview || null);
      if (res.devOtpPreview) setOtp(res.devOtpPreview);
      setStep("OTP");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not send OTP");
    } finally {
      setLoading(false);
    }
  }

  async function verifyOtp(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await apiFetch<{
        requiresSecondFactor?: boolean;
        devSecondFactorPreview?: string;
        accessToken?: string;
        refreshToken?: string;
        isNewUser?: boolean;
        user?: { activeRole: string; profileCompleted: boolean };
      }>("/api/auth/otp/verify", {
        method: "POST",
        body: JSON.stringify({
          mobile,
          otp,
          secondFactorOtp: secondFactorOtp || undefined,
          inviteCode: inviteCode || undefined,
          referralCode: referralCode || undefined,
        }),
      });

      if (res.requiresSecondFactor) {
        setNeeds2FA(true);
        setDev2FA(res.devSecondFactorPreview || "654321");
        if (res.devSecondFactorPreview) setSecondFactorOtp(res.devSecondFactorPreview);
        setLoading(false);
        return;
      }

      if (res.accessToken && res.refreshToken && res.user) {
        setStoredTokens({ accessToken: res.accessToken, refreshToken: res.refreshToken });
        if (!res.user.profileCompleted) {
          setStep("ONBOARDING");
        } else {
          router.push(roleHome(res.user.activeRole));
        }
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Verification failed");
    } finally {
      setLoading(false);
    }
  }

  async function completeOnboarding(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await apiFetch<{ user: { activeRole: string } }>("/api/auth/onboarding", {
        method: "POST",
        body: JSON.stringify(profile),
      });
      router.push(roleHome(res.user.activeRole));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save profile");
    } finally {
      setLoading(false);
    }
  }

  async function demoSignIn(role: string, mobile?: string) {
    setError("");
    setLoading(true);
    try {
      const res = await apiFetch<{
        accessToken: string;
        refreshToken: string;
        user: { activeRole: string };
      }>("/api/auth/demo-login", {
        method: "POST",
        body: JSON.stringify({ role, mobile }),
      });
      setStoredTokens({ accessToken: res.accessToken, refreshToken: res.refreshToken });
      router.push(roleHome(res.user.activeRole));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Demo login failed");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen kareer-grid-bg bg-[#F5F7FB] px-4 py-8">
      <div className="mx-auto max-w-5xl">
        <div className="flex items-center justify-between">
          <Link href="/" className="focus-ring rounded-lg">
            <Logo showTagline />
          </Link>
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> Back to Home
          </Link>
        </div>

        <div className="mt-8 grid gap-6 lg:grid-cols-[1.05fr_.95fr]">
          {/* OTP Card */}
          <section className="rounded-3xl border border-slate-200 bg-white p-7 shadow-xl shadow-slate-900/5 sm:p-9">
            <div className="inline-flex items-center gap-2 rounded-full bg-teal-50 px-3 py-1 text-xs font-bold text-teal-700">
              <Smartphone className="h-3.5 w-3.5" /> Passwordless Mobile OTP Auth
            </div>
            <h1 className="mt-4 text-3xl font-extrabold tracking-tight text-slate-900">
              {step === "MOBILE"
                ? "Sign in to Kareer360"
                : step === "OTP"
                  ? "Verify 6-digit OTP"
                  : "Complete your profile"}
            </h1>
            <p className="mt-2 text-sm text-slate-600">
              {step === "MOBILE"
                ? "One mobile number maps to your account. New numbers automatically create a Member account."
                : step === "OTP"
                  ? `Enter the 6-digit code sent to +91 ${mobile}. Expires in 5 minutes.`
                  : "A quick 30-second setup to personalise your Kareer360 dashboard and reports."}
            </p>

            {error && (
              <div role="alert" className="mt-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700">
                {error}
              </div>
            )}

            {step === "MOBILE" && (
              <form onSubmit={requestOtp} className="mt-6 space-y-4">
                <label className="block">
                  <span className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-600">
                    Mobile Number
                  </span>
                  <div className="flex items-center rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 focus-within:border-teal-600">
                    <span className="mr-2 text-sm font-bold text-slate-400">+91</span>
                    <input
                      type="tel"
                      required
                      value={mobile}
                      onChange={(e) => setMobile(e.target.value)}
                      placeholder="10-digit mobile number"
                      className="w-full bg-transparent text-sm font-semibold text-slate-900 outline-none"
                    />
                  </div>
                </label>

                <div className="grid gap-3 sm:grid-cols-2">
                  <label className="block">
                    <span className="mb-1 block text-xs font-semibold text-slate-500">
                      Counsellor Invite Code (Optional)
                    </span>
                    <input
                      type="text"
                      value={inviteCode}
                      onChange={(e) => setInviteCode(e.target.value)}
                      placeholder="e.g. ANANYA360"
                      className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs font-medium text-slate-800 outline-none focus:border-teal-600"
                    />
                  </label>
                  <label className="block">
                    <span className="mb-1 block text-xs font-semibold text-slate-500">
                      Partner Referral Code (Optional)
                    </span>
                    <input
                      type="text"
                      value={referralCode}
                      onChange={(e) => setReferralCode(e.target.value)}
                      placeholder="e.g. EDUBRIDGE15"
                      className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs font-medium text-slate-800 outline-none focus:border-teal-600"
                    />
                  </label>
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="focus-ring flex w-full items-center justify-center gap-2 rounded-xl bg-[#0F213A] px-5 py-3.5 text-sm font-bold text-white transition hover:bg-[#173258] disabled:opacity-50"
                >
                  {loading ? "Sending OTP..." : "Get 6-digit OTP"} <ArrowRight className="h-4 w-4" />
                </button>
              </form>
            )}

            {step === "OTP" && (
              <form onSubmit={verifyOtp} className="mt-6 space-y-4">
                {devOtp && (
                  <div className="rounded-xl border border-teal-200 bg-teal-50 px-4 py-3 text-xs text-teal-800">
                    <strong>Sandbox OTP Preview:</strong> <span className="font-mono font-bold text-sm">{devOtp}</span>{" "}
                    (pre-filled for convenience)
                  </div>
                )}

                <label className="block">
                  <span className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-600">
                    6-Digit OTP
                  </span>
                  <input
                    type="text"
                    maxLength={6}
                    required
                    value={otp}
                    onChange={(e) => setOtp(e.target.value)}
                    placeholder="Enter 6-digit OTP"
                    className="w-full rounded-xl border border-slate-300 px-4 py-3 text-center font-mono text-lg font-bold tracking-[0.4em] text-slate-900 outline-none focus:border-teal-600"
                  />
                </label>

                {needs2FA && (
                  <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4 space-y-2">
                    <div className="flex items-center gap-2 text-xs font-bold text-amber-800">
                      <KeyRound className="h-4 w-4" /> Admin Mandatory Second Factor (2FA)
                    </div>
                    <p className="text-xs text-amber-700">
                      Sandbox 2FA code: <strong className="font-mono">{dev2FA || "654321"}</strong>
                    </p>
                    <input
                      type="text"
                      maxLength={6}
                      required
                      value={secondFactorOtp}
                      onChange={(e) => setSecondFactorOtp(e.target.value)}
                      placeholder="6-digit 2FA code"
                      className="w-full rounded-xl border border-amber-300 bg-white px-3 py-2 text-center font-mono text-base font-bold tracking-[0.3em] text-slate-900 outline-none"
                    />
                  </div>
                )}

                <div className="flex items-center justify-between gap-3">
                  <button
                    type="button"
                    onClick={() => {
                      setStep("MOBILE");
                      setNeeds2FA(false);
                    }}
                    className="rounded-xl border border-slate-200 px-4 py-3 text-xs font-semibold text-slate-600 hover:bg-slate-50"
                  >
                    Change number
                  </button>
                  <button
                    type="submit"
                    disabled={loading}
                    className="focus-ring flex flex-1 items-center justify-center gap-2 rounded-xl bg-teal-600 px-5 py-3 text-sm font-bold text-white transition hover:bg-teal-500 disabled:opacity-50"
                  >
                    {loading ? "Verifying..." : "Verify & Continue"} <ArrowRight className="h-4 w-4" />
                  </button>
                </div>
              </form>
            )}

            {step === "ONBOARDING" && (
              <form onSubmit={completeOnboarding} className="mt-6 space-y-4">
                <div className="grid gap-3 sm:grid-cols-2">
                  <input
                    required
                    placeholder="Full Name"
                    value={profile.fullName}
                    onChange={(e) => setProfile({ ...profile, fullName: e.target.value })}
                    className="rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm outline-none focus:border-teal-600"
                  />
                  <input
                    required
                    type="email"
                    placeholder="Email Address"
                    value={profile.email}
                    onChange={(e) => setProfile({ ...profile, email: e.target.value })}
                    className="rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm outline-none focus:border-teal-600"
                  />
                  <input
                    required
                    type="date"
                    value={profile.dateOfBirth}
                    onChange={(e) => setProfile({ ...profile, dateOfBirth: e.target.value })}
                    className="rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm outline-none focus:border-teal-600"
                  />
                  <input
                    required
                    placeholder="City"
                    value={profile.city}
                    onChange={(e) => setProfile({ ...profile, city: e.target.value })}
                    className="rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm outline-none focus:border-teal-600"
                  />
                  <input
                    required
                    placeholder="Education Level (e.g. Class 10)"
                    value={profile.educationLevel}
                    onChange={(e) => setProfile({ ...profile, educationLevel: e.target.value })}
                    className="rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm outline-none focus:border-teal-600"
                  />
                  <input
                    required
                    placeholder="Occupation / Role"
                    value={profile.profession}
                    onChange={(e) => setProfile({ ...profile, profession: e.target.value })}
                    className="rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm outline-none focus:border-teal-600"
                  />
                </div>
                <button
                  type="submit"
                  disabled={loading}
                  className="w-full rounded-xl bg-teal-600 py-3 text-sm font-bold text-white hover:bg-teal-500"
                >
                  Save &amp; Enter Dashboard
                </button>
              </form>
            )}
          </section>

          {/* Demo Accounts Quick Reference */}
          <aside className="rounded-3xl border border-slate-200 bg-[#0F213A] p-7 text-white shadow-xl">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-amber-300">
              <Sparkles className="h-4 w-4" /> Seeded Role Accounts
            </div>
            <h2 className="mt-2 text-2xl font-bold">Instant One-Click Access</h2>
            <p className="mt-1.5 text-xs leading-relaxed text-slate-300">
              Test OTP login using any mobile number below, or click a role card to jump straight into its workspace.
            </p>

            <div className="mt-5 space-y-2.5">
              {[
                { role: "GUARDIAN", name: "Priya Sharma", detail: "Guardian — Family: Aarav & Diya", mobile: "9876543210" },
                { role: "COUNSELLOR", name: "Dr. Ananya Rao", detail: "Counsellor", mobile: "9811112222" },
                { role: "COUNSELLOR", name: "Vikram Menon", detail: "Counsellor", mobile: "9822223333" },
                { role: "REFERRAL_PARTNER", name: "Kiran Deshmukh", detail: "Referral Partner — EDUBRIDGE15", mobile: "9833334444" },
                { role: "ADMIN", name: "Vijay Kumar", detail: "Super Admin — 2FA enabled", mobile: "9900001111" },
                { role: "ADMIN", name: "Neha Kulkarni", detail: "Admin — Operations", mobile: "9900002222" },
              ].map((acc) => (
                <button
                  key={acc.mobile}
                  type="button"
                  onClick={() => demoSignIn(acc.role, acc.mobile)}
                  disabled={loading}
                  className="focus-ring flex w-full items-center justify-between rounded-2xl border border-white/10 bg-white/5 px-4 py-3 text-left transition hover:border-teal-400/50 hover:bg-white/10"
                >
                  <div>
                    <div className="text-sm font-bold">{acc.name}</div>
                    <div className="mt-0.5 text-[11px] text-slate-300">{acc.detail}</div>
                    <div className="mt-1 font-mono text-xs text-teal-300">Mobile: {acc.mobile}</div>
                  </div>
                  <span className="rounded-lg bg-teal-500/20 px-2.5 py-1 text-[11px] font-bold text-teal-200">
                    Enter
                  </span>
                </button>
              ))}
            </div>

            <div className="mt-5 flex items-center gap-2 rounded-xl border border-white/10 bg-white/5 px-3.5 py-2.5 text-xs text-slate-300">
              <ShieldCheck className="h-4 w-4 shrink-0 text-emerald-400" />
              JWT 15-min access + rotating refresh token + device session tracking enabled.
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
}
