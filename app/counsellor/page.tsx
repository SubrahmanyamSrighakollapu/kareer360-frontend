"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  Award,
  BarChart3,
  BookOpen,
  Calendar,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  FileText,
  Home,
  Send,
  ShieldCheck,
  Upload,
  UserCheck,
  Video,
  Wallet,
} from "lucide-react";
import { FunnelChart, RingGauge } from "../components/Charts";
import { PortalShell } from "../components/PortalShell";
import { API_URL, apiFetch, fmtDate, inr } from "../lib/api";

interface CounsellorDashboardData {
  counsellor: {
    id: string;
    userId: string;
    displayName: string;
    isSenior: boolean;
    tier: string;
    tierScore: number;
    averageRating: number;
    reviewCount: number;
    bio: string;
    qualifications: string;
    onboardingStatus: string;
    kycStatus: string;
    panMasked?: string;
    aadhaarMasked?: string;
    bankAccountMask?: string;
    upiId?: string;
    agreementAcceptedAt?: string;
    inductionPassed: boolean;
    personalInviteCode: string;
  };
  scoreDetails: { score: number; tier: string; breakdown: Record<string, number> };
  kpis: {
    invitationsSent: number;
    invitationsAccepted: number;
    testsCompleted: number;
    sessionsScheduled: number;
    sessionsCompleted: number;
    sessionsCancelled: number;
    trainingsCompleted: number;
    trainingsPending: number;
  };
  funnel: { invited: number; registered: number; paid: number; testCompleted: number; counselled: number };
  invitations: {
    id: string;
    studentName: string;
    studentMobile: string;
    inviteCode: string;
    channel: string;
    status: string;
    createdAt: string;
  }[];
  assignedStudents: {
    profile: { id: string; fullName: string; educationLevel: string; city: string; ageBand: string };
    testStatus: string;
    reports: { id: string; token: string; kind: string; versionNumber: number; includesRemarks: boolean }[];
    topStrengths: { label: string; percent: number }[];
  }[];
  slots: { id: string; startsAt: string; endsAt: string; isActive?: boolean; status: string }[];
  bookings: {
    id: string;
    studentName: string;
    educationLevel?: string;
    startsAt: string;
    status: string;
    reportUnlocked?: boolean;
    meetingLink?: string;
    reports?: { id: string; token: string; kind: string; versionNumber: number }[];
    notes?: { summary: string; actionPlan: string; remarks: string };
  }[];
  escalationsSent: {
    id: string;
    studentName: string;
    reason: string;
    status: string;
    seniorComments?: string;
    splitPercentSenior: number;
  }[];
  escalationsInbox: {
    id: string;
    studentName: string;
    reason: string;
    requestNote: string;
    status: string;
    seniorComments?: string;
    splitPercentSenior: number;
  }[];
  seniorCounsellors: { id: string; displayName: string; tier: string; specialisations: string[] }[];
  trainings: {
    id: string;
    title: string;
    category: string;
    isMandatory: boolean;
    passMarkPct: number;
    description: string;
    enrolment?: { status: string; quizScorePct?: number; certificateCode?: string };
  }[];
  wallet: { lienBalancePaise: number; mainBalancePaise: number; lifetimePaise: number; lastPayoutAt?: string };
  ledger: {
    id: string;
    bucket: string;
    entryType: string;
    studentReference?: string;
    amountPaise: number;
    balanceBeforePaise: number;
    balanceAfterPaise: number;
    note?: string;
    createdAt: string;
  }[];
  payouts: { id: string; amountPaise: number; tdsPaise: number; netPaise: number; status: string; destination: string; requestedAt: string }[];
}

export default function CounsellorPortalPage() {
  const router = useRouter();
  const [me, setMe] = useState<{
    user: { id: string; fullName?: string; mobile: string; activeRole: string; roles: string[] };
    notifications: { id: string; title: string; body: string; createdAt: string; readAt?: string }[];
  } | null>(null);
  const [data, setData] = useState<CounsellorDashboardData | null>(null);
  const [tab, setTab] = useState("overview");
  const [toast, setToast] = useState<{ type: "ok" | "err"; msg: string } | null>(null);

  // Forms
  const [inviteForm, setInviteForm] = useState({ studentName: "", studentMobile: "", channel: "WHATSAPP" });
  const [csvText, setCsvText] = useState("");
  const [slotStart, setSlotStart] = useState(() => {
    const d = new Date(Date.now() + 86400_000 * 3);
    d.setHours(14, 0, 0, 0);
    return d.toISOString().slice(0, 16);
  });
  const [notesModal, setNotesModal] = useState<{ bookingId: string; studentName: string } | null>(null);
  const [notesForm, setNotesForm] = useState({ summary: "", actionPlan: "", remarks: "" });
  const [escModal, setEscModal] = useState<{ bookingId: string; studentName: string } | null>(null);
  const [escForm, setEscForm] = useState({ seniorCounsellorId: "", reason: "", requestNote: "" });
  const [meetInputs, setMeetInputs] = useState<Record<string, string>>({});
  const [payoutAmt, setPayoutAmt] = useState("1000");

  const load = useCallback(async () => {
    try {
      const [authRes, dashRes] = await Promise.all([
        apiFetch<NonNullable<typeof me>>("/api/auth/me"),
        apiFetch<CounsellorDashboardData>("/api/counsellor/dashboard"),
      ]);
      setMe(authRes);
      setData(dashRes);
      if (dashRes.seniorCounsellors[0] && !escForm.seniorCounsellorId) {
        setEscForm((f) => ({ ...f, seniorCounsellorId: dashRes.seniorCounsellors[0].id }));
      }
    } catch {
      router.replace("/login");
    }
  }, [router, escForm.seniorCounsellorId]);

  useEffect(() => {
    void load();
  }, [load]);

  function notify(type: "ok" | "err", msg: string) {
    setToast({ type, msg });
    setTimeout(() => setToast(null), 4500);
  }

  async function sendSingleInvite(e: React.FormEvent) {
    e.preventDefault();
    try {
      await apiFetch("/api/counsellor/invitations", {
        method: "POST",
        body: JSON.stringify({ invites: [inviteForm] }),
      });
      setInviteForm({ studentName: "", studentMobile: "", channel: "WHATSAPP" });
      notify("ok", "Student invitation created and queued.");
      await load();
    } catch (err) {
      notify("err", err instanceof Error ? err.message : "Failed to send invite");
    }
  }

  async function importCsvInvites() {
    const lines = csvText
      .split("\n")
      .map((l) => l.trim())
      .filter(Boolean);
    const invites = lines.map((line) => {
      const [studentName, studentMobile] = line.split(",").map((x) => x.trim());
      return { studentName: studentName || "Student", studentMobile: studentMobile || "9800000000", channel: "CSV" };
    });
    if (!invites.length) return;
    await apiFetch("/api/counsellor/invitations", { method: "POST", body: JSON.stringify({ invites }) });
    setCsvText("");
    notify("ok", `Imported ${invites.length} invitation(s).`);
    await load();
  }

  async function publishSlot(e: React.FormEvent) {
    e.preventDefault();
    const start = new Date(slotStart);
    const end = new Date(start.getTime() + 60 * 60 * 1000);
    await apiFetch("/api/counsellor/slots", {
      method: "POST",
      body: JSON.stringify({ startsAt: start.toISOString(), endsAt: end.toISOString(), isActive: true }),
    });
    notify("ok", "Active slot published to Guardian booking calendar.");
    await load();
  }

  async function toggleSlotActive(slotId: string, isActive: boolean) {
    await apiFetch(`/api/counsellor/slots/${slotId}`, {
      method: "PATCH",
      body: JSON.stringify({ isActive }),
    });
    notify("ok", isActive ? "Slot activated." : "Slot deactivated (hidden from Guardians).");
    await load();
  }

  async function respondToInvitation(bookingId: string, action: "ACCEPT" | "REJECT") {
    try {
      await apiFetch(`/api/counsellor/bookings/${bookingId}/respond`, {
        method: "POST",
        body: JSON.stringify({ action }),
      });
      notify("ok", action === "ACCEPT" ? "Invitation accepted! Member report is now unlocked." : "Invitation declined and slot released.");
      await load();
    } catch (err) {
      notify("err", err instanceof Error ? err.message : "Action failed");
    }
  }

  async function submitMeetLink(bookingId: string) {
    const meetingLink = (meetInputs[bookingId] || "").trim();
    if (!meetingLink) return;
    try {
      await apiFetch(`/api/counsellor/bookings/${bookingId}/meeting-link`, {
        method: "POST",
        body: JSON.stringify({ meetingLink }),
      });
      notify("ok", "Google Meet link shared with the Guardian!");
      await load();
    } catch (err) {
      notify("err", err instanceof Error ? err.message : "Enter a valid Meet URL");
    }
  }

  async function submitSessionNotes(e: React.FormEvent) {
    e.preventDefault();
    if (!notesModal) return;
    await apiFetch(`/api/counsellor/bookings/${notesModal.bookingId}/notes`, {
      method: "POST",
      body: JSON.stringify(notesForm),
    });
    setNotesModal(null);
    setNotesForm({ summary: "", actionPlan: "", remarks: "" });
    notify("ok", "Session remarks saved and Report Version 2 PDF queued!");
    await load();
  }

  async function submitEscalation(e: React.FormEvent) {
    e.preventDefault();
    if (!escModal) return;
    await apiFetch("/api/counsellor/escalations", {
      method: "POST",
      body: JSON.stringify({ bookingId: escModal.bookingId, ...escForm }),
    });
    setEscModal(null);
    setEscForm({ seniorCounsellorId: data?.seniorCounsellors[0]?.id || "", reason: "", requestNote: "" });
    notify("ok", "Escalated to Senior Counsellor.");
    await load();
  }

  async function respondEscalation(id: string, action: "ACCEPTED" | "DECLINED" | "RESOLVED") {
    const seniorComments = action === "RESOLVED" ? "Reviewed profile and added second-opinion pathway recommendation." : undefined;
    await apiFetch(`/api/counsellor/escalations/${id}/respond`, {
      method: "POST",
      body: JSON.stringify({ action, seniorComments }),
    });
    notify("ok", `Escalation marked ${action}.`);
    await load();
  }

  async function completeTraining(courseId: string) {
    const res = await apiFetch<{ passed: boolean }>(`/api/counsellor/trainings/${courseId}/complete`, {
      method: "POST",
      body: JSON.stringify({ quizScorePct: 92 }),
    });
    notify("ok", res.passed ? "Training passed & Certificate issued!" : "Assessment score recorded.");
    await load();
  }

  async function requestPayout(e: React.FormEvent) {
    e.preventDefault();
    try {
      const paise = Math.round(Number(payoutAmt) * 100);
      await apiFetch("/api/counsellor/payouts", { method: "POST", body: JSON.stringify({ amountPaise: paise }) });
      notify("ok", "Payout submitted with TDS calculation.");
      await load();
    } catch (err) {
      notify("err", err instanceof Error ? err.message : "Payout request failed");
    }
  }

  if (!me || !data) {
    return <div className="grid min-h-screen place-items-center bg-[#F5F7FB] text-slate-600">Loading Counsellor Portal...</div>;
  }

  return (
    <PortalShell
      user={me.user}
      notifications={me.notifications}
      activeTab={tab}
      onTabChange={setTab}
      onUserUpdated={load}
      title={`${data.counsellor.displayName} ${data.counsellor.isSenior ? "· Senior Advisor" : ""}`}
      subtitle={`${data.counsellor.tier} Tier · Rating ${data.counsellor.averageRating} (${data.counsellor.reviewCount} reviews)`}
      tabs={[
        { id: "overview", label: "KPIs & Funnel", icon: <Home className="h-4 w-4" /> },
        { id: "invites", label: "Student Invites", icon: <Send className="h-4 w-4" />, badge: data.invitations.length },
        { id: "cases", label: "Cases & Sessions", icon: <Video className="h-4 w-4" />, badge: data.bookings.length },
        { id: "escalations", label: "Senior Escalations", icon: <AlertTriangle className="h-4 w-4" />, badge: data.escalationsInbox.length + data.escalationsSent.length },
        { id: "training", label: "Training & Certs", icon: <BookOpen className="h-4 w-4" /> },
        { id: "wallet", label: "Wallets & Payouts", icon: <Wallet className="h-4 w-4" /> },
      ]}
    >
      {toast && (
        <div className={`mb-5 rounded-2xl border px-4 py-3 text-sm font-semibold ${toast.type === "ok" ? "border-emerald-200 bg-emerald-50 text-emerald-800" : "border-red-200 bg-red-50 text-red-800"}`}>
          {toast.msg}
        </div>
      )}

      {tab === "overview" && (
        <div className="space-y-6">
          {/* KPI Cards */}
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {[
              { label: "Lien Balance (Pending)", val: inr(data.wallet.lienBalancePaise), sub: "Releases on settlement date" },
              { label: "Main Wallet (Withdrawable)", val: inr(data.wallet.mainBalancePaise), sub: `Lifetime ${inr(data.wallet.lifetimePaise)}` },
              { label: "Sessions Completed", val: String(data.kpis.sessionsCompleted), sub: `${data.kpis.sessionsScheduled} upcoming` },
              { label: "Invites -> Tests", val: `${data.kpis.testsCompleted}/${data.kpis.invitationsSent}`, sub: `${data.kpis.trainingsCompleted} trainings certified` },
            ].map((k) => (
              <div key={k.label} className="card-smooth rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                <div className="text-xs font-bold uppercase tracking-wider text-slate-400">{k.label}</div>
                <div className="mt-2 text-2xl font-extrabold text-slate-900">{k.val}</div>
                <div className="mt-1 text-xs text-slate-500">{k.sub}</div>
              </div>
            ))}
          </div>

          <div className="grid gap-6 lg:grid-cols-2">
            {/* Conversion Funnel */}
            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h3 className="text-base font-bold text-slate-900">Student Conversion Funnel</h3>
                  <p className="text-xs text-slate-500">Invited -&gt; Registered -&gt; Paid -&gt; Test Completed -&gt; Counselled</p>
                </div>
                <BarChart3 className="h-5 w-5 text-teal-600" />
              </div>
              <FunnelChart
                stages={[
                  { label: "1. Invited", value: data.funnel.invited },
                  { label: "2. Registered", value: data.funnel.registered },
                  { label: "3. Paid", value: data.funnel.paid },
                  { label: "4. Test Completed", value: data.funnel.testCompleted },
                  { label: "5. Counselled", value: data.funnel.counselled },
                ]}
              />
            </div>

            {/* Tier Score & Onboarding */}
            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-4">
                  <RingGauge
                    value={data.scoreDetails.score}
                    color="#D97706"
                    label={`${data.scoreDetails.score}`}
                    sublabel={data.scoreDetails.tier}
                  />
                  <div>
                    <h3 className="text-base font-bold text-slate-900">Counsellor Quality &amp; Tier</h3>
                    <p className="text-xs text-slate-500">Bronze 0–59 · Silver 60–79 · Gold 80–100</p>
                    <span className="mt-2 inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-bold text-emerald-700">
                      <ShieldCheck className="h-3.5 w-3.5" /> KYC {data.counsellor.kycStatus} · {data.counsellor.onboardingStatus}
                    </span>
                  </div>
                </div>
              </div>
              <div className="mt-5 grid grid-cols-3 gap-2 text-xs">
                {Object.entries(data.scoreDetails.breakdown).map(([k, v]) => (
                  <div key={k} className="rounded-xl bg-slate-50 p-2.5">
                    <div className="capitalize text-slate-500">{k}</div>
                    <div className="font-bold text-slate-900">{v}/100</div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Assigned Students */}
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <h3 className="text-base font-bold text-slate-900">Assigned Students &amp; Reports</h3>
            <div className="mt-4 grid gap-3 md:grid-cols-2">
              {data.assignedStudents.map((st) => (
                <div key={st.profile.id} className="rounded-xl border border-slate-100 bg-slate-50 p-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <div className="font-bold text-slate-900">{st.profile.fullName}</div>
                      <div className="text-xs text-slate-500">{st.profile.educationLevel} · {st.profile.city}</div>
                    </div>
                    <span className="rounded-full bg-teal-50 px-2.5 py-0.5 text-[11px] font-bold text-teal-700">
                      {st.testStatus}
                    </span>
                  </div>
                  <div className="mt-3 flex flex-wrap gap-2">
                    {st.reports.map((r) => (
                      <a
                        key={r.id}
                        href={`${API_URL}/api/reports/${r.id}/download?token=${encodeURIComponent(r.token)}`}
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-bold text-slate-700 hover:bg-slate-100"
                      >
                        <FileText className="h-3 w-3" /> {r.kind === "PSYCHOMETRIC" ? `Psych v${r.versionNumber}` : "VAK"}
                      </a>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {tab === "invites" && (
        <div className="grid gap-6 lg:grid-cols-3">
          <div className="space-y-5">
            <form onSubmit={sendSingleInvite} className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-3">
              <h3 className="text-base font-bold text-slate-900">Invite a Student</h3>
              <p className="text-xs text-slate-500">
                Personal Invite Code: <strong className="font-mono text-teal-700">{data.counsellor.personalInviteCode}</strong>
              </p>
              <input
                required
                placeholder="Student Name"
                value={inviteForm.studentName}
                onChange={(e) => setInviteForm({ ...inviteForm, studentName: e.target.value })}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs"
              />
              <input
                required
                placeholder="Student Mobile"
                value={inviteForm.studentMobile}
                onChange={(e) => setInviteForm({ ...inviteForm, studentMobile: e.target.value })}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs"
              />
              <select
                value={inviteForm.channel}
                onChange={(e) => setInviteForm({ ...inviteForm, channel: e.target.value })}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs"
              >
                <option value="WHATSAPP">WhatsApp Link</option>
                <option value="SMS">SMS Invite</option>
                <option value="LINK">Direct Share Link</option>
              </select>
              <button type="submit" className="w-full rounded-xl bg-[#0F213A] py-2.5 text-xs font-bold text-white">
                Send Invitation
              </button>
            </form>

            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-3">
              <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
                <Upload className="h-4 w-4 text-teal-600" /> Bulk CSV Invite
              </div>
              <textarea
                rows={3}
                placeholder="Name, Mobile (one per line)"
                value={csvText}
                onChange={(e) => setCsvText(e.target.value)}
                className="w-full rounded-xl border border-slate-300 p-2.5 text-xs font-mono"
              />
              <button
                type="button"
                onClick={importCsvInvites}
                className="w-full rounded-xl border border-teal-600 py-2 text-xs font-bold text-teal-700"
              >
                Import CSV List
              </button>
            </div>
          </div>

          <div className="lg:col-span-2 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <h3 className="text-base font-bold text-slate-900">Invitation Tracker</h3>
            <div className="mt-4 overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-slate-200 text-slate-500">
                  <tr>
                    <th className="py-2">Student</th>
                    <th className="py-2">Code</th>
                    <th className="py-2">Channel</th>
                    <th className="py-2">Funnel Stage</th>
                    <th className="py-2">Sent</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {data.invitations.map((inv) => (
                    <tr key={inv.id}>
                      <td className="py-3 font-semibold text-slate-900">
                        {inv.studentName}
                        <div className="font-normal text-slate-400">{inv.studentMobile}</div>
                      </td>
                      <td className="py-3 font-mono text-teal-700">{inv.inviteCode}</td>
                      <td className="py-3">{inv.channel}</td>
                      <td className="py-3">
                        <span className="rounded-full bg-slate-100 px-2.5 py-0.5 font-bold text-slate-700">
                          {inv.status}
                        </span>
                      </td>
                      <td className="py-3 text-slate-500">{fmtDate(inv.createdAt)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {tab === "cases" && (
        <div className="grid gap-6 lg:grid-cols-3">
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-4">
            <h3 className="text-base font-bold text-slate-900">Publish Availability Slot</h3>
            <form onSubmit={publishSlot} className="space-y-3">
              <input
                type="datetime-local"
                value={slotStart}
                onChange={(e) => setSlotStart(e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs"
              />
              <button type="submit" className="w-full rounded-xl bg-teal-600 py-2.5 text-xs font-bold text-white">
                + Publish 1-Hour Slot
              </button>
            </form>
            <div className="space-y-2 border-t border-slate-100 pt-3">
              {data.slots.map((s) => (
                <div key={s.id} className="flex items-center justify-between gap-2 rounded-xl bg-slate-50 px-3 py-2 text-xs">
                  <span>{new Date(s.startsAt).toLocaleString("en-IN", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}</span>
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-slate-700">{s.status}</span>
                    {s.status !== "BOOKED" && (
                      <button
                        type="button"
                        onClick={() => toggleSlotActive(s.id, !(s.isActive ?? true))}
                        className={`rounded-lg px-2 py-0.5 text-[10px] font-bold ${
                          (s.isActive ?? true) ? "bg-emerald-100 text-emerald-800" : "bg-slate-200 text-slate-600"
                        }`}
                      >
                        {(s.isActive ?? true) ? "Active" : "Inactive"}
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="lg:col-span-2 space-y-4">
            {data.bookings.map((b) => (
              <div key={b.id} className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <h4 className="text-base font-bold text-slate-900">{b.studentName}</h4>
                      <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[10px] font-bold text-slate-700">
                        {b.status}
                      </span>
                    </div>
                    <p className="text-xs text-slate-500">
                      {b.educationLevel} · {new Date(b.startsAt).toLocaleString("en-IN")}
                    </p>
                  </div>

                  {b.status === "PENDING_COUNSELLOR" ? (
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => respondToInvitation(b.id, "ACCEPT")}
                        className="rounded-xl bg-teal-600 px-3.5 py-2 text-xs font-bold text-white hover:bg-teal-500"
                      >
                        Accept Invitation
                      </button>
                      <button
                        type="button"
                        onClick={() => respondToInvitation(b.id, "REJECT")}
                        className="rounded-xl border border-red-200 px-3.5 py-2 text-xs font-bold text-red-600 hover:bg-red-50"
                      >
                        Reject
                      </button>
                    </div>
                  ) : ["ACCEPTED", "CONFIRMED", "COMPLETED"].includes(b.status) ? (
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() => setNotesModal({ bookingId: b.id, studentName: b.studentName })}
                        className="rounded-xl bg-[#0F213A] px-3.5 py-2 text-xs font-bold text-white"
                      >
                        Submit Notes &amp; Generate Report v2
                      </button>
                      <button
                        type="button"
                        onClick={() => setEscModal({ bookingId: b.id, studentName: b.studentName })}
                        className="rounded-xl border border-amber-300 bg-amber-50 px-3.5 py-2 text-xs font-bold text-amber-800"
                      >
                        Add Senior Counsellor
                      </button>
                    </div>
                  ) : null}
                </div>

                {/* Report Access Gate & Manual Google Meet Link Submission */}
                {b.status === "PENDING_COUNSELLOR" && (
                  <div className="rounded-xl border border-amber-200 bg-amber-50/70 px-3.5 py-2.5 text-xs text-amber-900">
                    Accept this counselling invitation to unlock {b.studentName}&apos;s assessment report and share a Google Meet link.
                  </div>
                )}

                {["ACCEPTED", "CONFIRMED", "COMPLETED"].includes(b.status) && (
                  <div className="space-y-3 border-t border-slate-100 pt-3">
                    {b.reports && b.reports.length > 0 && (
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-xs font-bold text-slate-600">Unlocked Reports:</span>
                        {b.reports.map((r) => (
                          <a
                            key={r.id}
                            href={`${API_URL}/api/reports/${r.id}/download?token=${encodeURIComponent(r.token)}`}
                            className="inline-flex items-center gap-1 rounded-lg border border-teal-200 bg-teal-50 px-2.5 py-1 text-[11px] font-bold text-teal-800"
                          >
                            <FileText className="h-3 w-3" /> {r.kind} v{r.versionNumber}
                          </a>
                        ))}
                      </div>
                    )}

                    <div className="flex flex-wrap items-center gap-2">
                      <input
                        type="url"
                        placeholder="Paste Google Meet link (https://meet.google.com/...)"
                        value={meetInputs[b.id] ?? b.meetingLink ?? ""}
                        onChange={(e) => setMeetInputs({ ...meetInputs, [b.id]: e.target.value })}
                        className="min-w-[260px] flex-1 rounded-xl border border-slate-300 px-3 py-2 text-xs"
                      />
                      <button
                        type="button"
                        onClick={() => submitMeetLink(b.id)}
                        className="rounded-xl bg-teal-600 px-4 py-2 text-xs font-bold text-white hover:bg-teal-500"
                      >
                        {b.meetingLink ? "Update Meet Link" : "Submit Google Meet Link"}
                      </button>
                    </div>
                  </div>
                )}

                {b.notes && (
                  <div className="rounded-xl bg-slate-50 p-3 text-xs text-slate-700">
                    <strong>Saved Notes:</strong> {b.notes.summary}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === "escalations" && (
        <div className="grid gap-6 lg:grid-cols-2">
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <h3 className="text-base font-bold text-slate-900">Senior Escalation Inbox</h3>
            <p className="text-xs text-slate-500">Cases where you are requested as Senior Counsellor (second opinion)</p>
            <div className="mt-4 space-y-3">
              {data.escalationsInbox.length === 0 ? (
                <p className="text-xs text-slate-400">No incoming senior escalation requests.</p>
              ) : (
                data.escalationsInbox.map((e) => (
                  <div key={e.id} className="rounded-xl border border-slate-200 p-4 text-xs space-y-2">
                    <div className="flex justify-between font-bold">
                      <span>{e.studentName}</span>
                      <span className="rounded-full bg-amber-100 px-2 py-0.5 text-amber-800">{e.status}</span>
                    </div>
                    <div className="font-semibold text-slate-800">{e.reason}</div>
                    <p className="text-slate-600">{e.requestNote}</p>
                    <div className="text-teal-700 font-semibold">Senior Split: {e.splitPercentSenior}%</div>
                    {e.status === "PENDING" && (
                      <div className="flex gap-2 pt-1">
                        <button type="button" onClick={() => respondEscalation(e.id, "ACCEPTED")} className="rounded-lg bg-teal-600 px-3 py-1.5 font-bold text-white">Accept</button>
                        <button type="button" onClick={() => respondEscalation(e.id, "RESOLVED")} className="rounded-lg bg-[#0F213A] px-3 py-1.5 font-bold text-white">Resolve with Comments</button>
                        <button type="button" onClick={() => respondEscalation(e.id, "DECLINED")} className="rounded-lg border px-3 py-1.5 font-bold text-slate-600">Decline</button>
                      </div>
                    )}
                    {e.seniorComments && <p className="rounded-lg bg-emerald-50 p-2 text-emerald-900">{e.seniorComments}</p>}
                  </div>
                ))
              )}
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <h3 className="text-base font-bold text-slate-900">Escalations You Requested</h3>
            <div className="mt-4 space-y-3">
              {data.escalationsSent.map((e) => (
                <div key={e.id} className="rounded-xl border border-slate-100 bg-slate-50 p-4 text-xs space-y-1">
                  <div className="flex justify-between font-bold">
                    <span>{e.studentName}</span>
                    <span className="text-teal-700">{e.status}</span>
                  </div>
                  <div className="text-slate-700">{e.reason}</div>
                  {e.seniorComments && <div className="mt-1 text-slate-600">Senior: {e.seniorComments}</div>}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {tab === "training" && (
        <div className="grid gap-5 md:grid-cols-2">
          {data.trainings.map((t) => (
            <div key={t.id} className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
              <div className="flex items-center justify-between">
                <span className="rounded-full bg-indigo-50 px-2.5 py-1 text-[10px] font-bold uppercase text-indigo-700">
                  {t.isMandatory ? "Mandatory Certification" : t.category}
                </span>
                <span className="text-xs font-bold text-slate-500">Pass Mark {t.passMarkPct}%</span>
              </div>
              <h3 className="mt-3 text-lg font-bold text-slate-900">{t.title}</h3>
              <p className="mt-1.5 text-xs text-slate-600">{t.description}</p>
              {t.enrolment?.status === "COMPLETED" ? (
                <div className="mt-4 flex items-center gap-2 rounded-xl bg-emerald-50 px-3.5 py-2.5 text-xs font-bold text-emerald-800">
                  <Award className="h-4 w-4" /> Certified ({t.enrolment.quizScorePct}%) · {t.enrolment.certificateCode}
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => completeTraining(t.id)}
                  className="mt-4 rounded-xl bg-[#0F213A] px-4 py-2.5 text-xs font-bold text-white"
                >
                  Complete Training &amp; Earn Certificate
                </button>
              )}
            </div>
          ))}
        </div>
      )}

      {tab === "wallet" && (
        <div className="space-y-6">
          <div className="grid gap-5 md:grid-cols-3">
            <div className="rounded-2xl border border-amber-200 bg-amber-50/70 p-5">
              <div className="text-xs font-bold uppercase text-amber-800">Lien Wallet (Pending)</div>
              <div className="mt-1 text-3xl font-extrabold text-slate-900">{inr(data.wallet.lienBalancePaise)}</div>
              <p className="mt-1 text-xs text-amber-800">Protected during refund window; auto-moves on settlement day.</p>
            </div>
            <div className="rounded-2xl border border-emerald-200 bg-emerald-50/70 p-5">
              <div className="text-xs font-bold uppercase text-emerald-800">Main Wallet (Withdrawable)</div>
              <div className="mt-1 text-3xl font-extrabold text-slate-900">{inr(data.wallet.mainBalancePaise)}</div>
              <p className="mt-1 text-xs text-emerald-800">Available for bank/UPI payout (10% TDS applied).</p>
            </div>
            <form onSubmit={requestPayout} className="rounded-2xl border border-slate-200 bg-white p-5 space-y-2.5">
              <div className="text-xs font-bold uppercase text-slate-500">Request Payout (INR)</div>
              <div className="flex gap-2">
                <input
                  type="number"
                  min={500}
                  value={payoutAmt}
                  onChange={(e) => setPayoutAmt(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm font-bold"
                />
                <button type="submit" className="rounded-xl bg-[#0F213A] px-4 py-2 text-xs font-bold text-white">
                  Withdraw
                </button>
              </div>
              <p className="text-[11px] text-slate-400">Auto-approved under ₹1,000; higher requests go to Finance Admin.</p>
            </form>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <h3 className="text-base font-bold text-slate-900">Immutable Double-Entry Transaction Ledger</h3>
            <div className="mt-4 overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-slate-200 text-slate-500">
                  <tr>
                    <th className="py-2">Date</th>
                    <th className="py-2">Bucket</th>
                    <th className="py-2">Type</th>
                    <th className="py-2">Reference</th>
                    <th className="py-2">Amount</th>
                    <th className="py-2">Balance After</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {data.ledger.map((l) => (
                    <tr key={l.id}>
                      <td className="py-2.5 text-slate-500">{fmtDate(l.createdAt)}</td>
                      <td className="py-2.5 font-bold">{l.bucket}</td>
                      <td className="py-2.5">{l.entryType}</td>
                      <td className="py-2.5 text-slate-600">{l.studentReference || l.note}</td>
                      <td className={`py-2.5 font-bold ${l.amountPaise >= 0 ? "text-emerald-700" : "text-red-600"}`}>
                        {l.amountPaise >= 0 ? "+" : ""}
                        {inr(l.amountPaise)}
                      </td>
                      <td className="py-2.5 font-semibold">{inr(l.balanceAfterPaise)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: SUBMIT NOTES -> REPORT V2 */}
      {notesModal && (
        <div className="fixed inset-0 z-50 grid place-items-center bg-slate-950/60 p-4 backdrop-blur-sm">
          <form onSubmit={submitSessionNotes} className="w-full max-w-lg rounded-3xl bg-white p-6 shadow-2xl space-y-3">
            <h3 className="text-lg font-bold text-slate-900">Session Notes for {notesModal.studentName}</h3>
            <p className="text-xs text-slate-500">Submitting notes preserves Report v1 and automatically generates Report v2 with your remarks.</p>
            <textarea required rows={2} placeholder="Session Summary" value={notesForm.summary} onChange={(e) => setNotesForm({ ...notesForm, summary: e.target.value })} className="w-full rounded-xl border border-slate-300 p-3 text-xs" />
            <textarea required rows={3} placeholder="Recommended Action Plan" value={notesForm.actionPlan} onChange={(e) => setNotesForm({ ...notesForm, actionPlan: e.target.value })} className="w-full rounded-xl border border-slate-300 p-3 text-xs" />
            <textarea required rows={2} placeholder="Counsellor Remarks" value={notesForm.remarks} onChange={(e) => setNotesForm({ ...notesForm, remarks: e.target.value })} className="w-full rounded-xl border border-slate-300 p-3 text-xs" />
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setNotesModal(null)} className="px-4 py-2 text-xs font-bold text-slate-500">Cancel</button>
              <button type="submit" className="rounded-xl bg-teal-600 px-4 py-2 text-xs font-bold text-white">Save &amp; Generate v2</button>
            </div>
          </form>
        </div>
      )}

      {/* MODAL: ESCALATE TO SENIOR */}
      {escModal && (
        <div className="fixed inset-0 z-50 grid place-items-center bg-slate-950/60 p-4 backdrop-blur-sm">
          <form onSubmit={submitEscalation} className="w-full max-w-md rounded-3xl bg-white p-6 shadow-2xl space-y-3">
            <h3 className="text-lg font-bold text-slate-900">Escalate {escModal.studentName} to Senior</h3>
            <select value={escForm.seniorCounsellorId} onChange={(e) => setEscForm({ ...escForm, seniorCounsellorId: e.target.value })} className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs">
              {data.seniorCounsellors.map((s) => (
                <option key={s.id} value={s.id}>{s.displayName} ({s.tier})</option>
              ))}
            </select>
            <input required placeholder="Escalation Reason" value={escForm.reason} onChange={(e) => setEscForm({ ...escForm, reason: e.target.value })} className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs" />
            <textarea required rows={3} placeholder="Request Note for Senior Counsellor" value={escForm.requestNote} onChange={(e) => setEscForm({ ...escForm, requestNote: e.target.value })} className="w-full rounded-xl border border-slate-300 p-3 text-xs" />
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setEscModal(null)} className="px-4 py-2 text-xs font-bold text-slate-500">Cancel</button>
              <button type="submit" className="rounded-xl bg-amber-500 px-4 py-2 text-xs font-bold text-slate-950">Send Escalation</button>
            </div>
          </form>
        </div>
      )}
    </PortalShell>
  );
}
