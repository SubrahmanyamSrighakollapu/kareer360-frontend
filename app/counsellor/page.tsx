"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Award,
  BarChart3,
  BookOpen,
  Calendar,
  CalendarClock,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  FileText,
  Home,
  Plus,
  Send,
  Settings,
  ShieldCheck,
  Trash2,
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
    tier: string;
    tierScore: number;
    averageRating: number;
    reviewCount: number;
    bio: string;
    qualifications: string;
    experienceYears: number;
    specialisations: string[];
    categoryIds: string[];
    languages: string[];
    onboardingStatus: string;
    kycStatus: string;
    panMasked?: string;
    aadhaarMasked?: string;
    bankAccountMask?: string;
    bankAccountHolderName?: string;
    ifscCode?: string;
    taxIdMasked?: string;
    upiId?: string;
    profilePhotoUrl?: string;
    meetLink?: string;
    timeZone: string;
    appointmentDurationMinutes: number;
    bufferMinutes: number;
    weeklyAvailability: { id: string; weekday: number; startTime: string; endTime: string; slotMinutes: number; active: boolean }[];
    blockedDates: { id: string; date: string; reason?: string }[];
    documents: { id: string; title: string; docType: string; fileUrl: string; verified: boolean; uploadedAt: string }[];
    setupReviewNote?: string;
    agreementAcceptedAt?: string;
    inductionPassed: boolean;
    personalInviteCode: string;
    counsellorCode: string;
    categories?: { id: string; name: string }[];
  };
  setup: {
    percentage: number;
    completedCount: number;
    totalCount: number;
    complete: boolean;
    eligible: boolean;
    status: "SETUP" | "AWAITING_APPROVAL" | "ACTION_REQUIRED" | "APPROVED";
    message: string;
    items: { key: string; label: string; done: boolean; section: string }[];
    reviewNote?: string;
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
  // Phase 8: balances recomputed from the immutable ledger (Spec 15).
  walletSummary?: {
    pendingLienPaise: number;
    availableMainPaise: number;
    lifetimePaise: number;
    paidNetPaise: number;
    tdsWithheldPaise: number;
    ledgerLienPaise: number;
    ledgerMainPaise: number;
    consistent: boolean;
  };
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

interface CounsellorAppointment {
  id: string;
  requestId: string;
  profileId: string;
  targetCounsellorId: string;
  additionalCounsellorIds: string[];
  startsAt: string;
  endsAt: string;
  timeZone: string;
  status: string;
  meetingLink?: string;
  isTarget: boolean;
  targetCounsellorName?: string;
  memberName?: string;
  memberCode?: string;
  guardianName?: string;
  requestReason?: string;
  testSlug?: string;
  additionalCounsellors: { id: string; displayName: string }[];
  completion?: {
    id: string;
    status: string;
    selectedAttendeeIds: string[];
    sessionNotes?: string;
    adminReviewNote?: string;
    submittedAt: string;
    reviewedAt?: string;
  };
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
  const [meetInputs, setMeetInputs] = useState<Record<string, string>>({});
  const [payoutAmt, setPayoutAmt] = useState("1000");

  // Phase 3: Profile & Setup forms
  const hydrated = useRef(false);
  const [profileForm, setProfileForm] = useState({
    displayName: "",
    bio: "",
    qualifications: "",
    experienceYears: 0,
    specialisations: "",
    languages: "",
    profilePhotoUrl: "",
    timeZone: "Asia/Kolkata",
    appointmentDurationMinutes: 60,
    bufferMinutes: 15,
  });
  const [meetLink, setMeetLink] = useState("");
  const [finForm, setFinForm] = useState({
    bankAccountHolderName: "",
    bankAccountNumber: "",
    ifscCode: "",
    upiId: "",
    panNumber: "",
    aadhaarLast4: "",
    acceptAgreement: false,
  });
  const [avForm, setAvForm] = useState({ weekday: 1, startTime: "10:00", endTime: "13:00" });
  const [blockForm, setBlockForm] = useState({ date: "", reason: "" });
  const [docForm, setDocForm] = useState({ title: "", docType: "CERTIFICATION", fileUrl: "" });

  // Phase 6: Admin-assigned counselling appointments & meeting completion requests
  const [appointments, setAppointments] = useState<CounsellorAppointment[]>([]);
  const [completionModal, setCompletionModal] = useState<CounsellorAppointment | null>(null);
  const [completionForm, setCompletionForm] = useState({ selectedAttendeeIds: [] as string[], sessionNotes: "" });

  useEffect(() => {
    if (!data || hydrated.current) return;
    const c = data.counsellor;
    setProfileForm({
      displayName: c.displayName,
      bio: c.bio,
      qualifications: c.qualifications,
      experienceYears: c.experienceYears,
      specialisations: c.specialisations.join(", "),
      languages: c.languages.join(", "),
      profilePhotoUrl: c.profilePhotoUrl || "",
      timeZone: c.timeZone,
      appointmentDurationMinutes: c.appointmentDurationMinutes,
      bufferMinutes: c.bufferMinutes,
    });
    setMeetLink(c.meetLink || "");
    setFinForm((f) => ({ ...f, bankAccountHolderName: c.bankAccountHolderName || "", ifscCode: c.ifscCode || "", upiId: c.upiId || "" }));
    hydrated.current = true;
  }, [data]);

  async function saveProfile(e: React.FormEvent) {
    e.preventDefault();
    try {
      await apiFetch("/api/counsellor/profile", {
        method: "PATCH",
        body: JSON.stringify({
          displayName: profileForm.displayName,
          bio: profileForm.bio,
          qualifications: profileForm.qualifications,
          experienceYears: Number(profileForm.experienceYears),
          specialisations: profileForm.specialisations.split(",").map((s) => s.trim()).filter(Boolean),
          languages: profileForm.languages.split(",").map((s) => s.trim()).filter(Boolean),
          ...(profileForm.profilePhotoUrl ? { profilePhotoUrl: profileForm.profilePhotoUrl } : {}),
          timeZone: profileForm.timeZone,
          appointmentDurationMinutes: Number(profileForm.appointmentDurationMinutes),
          bufferMinutes: Number(profileForm.bufferMinutes),
        }),
      });
      notify("ok", "Profile updated.");
      await load();
    } catch (err) {
      notify("err", err instanceof Error ? err.message : "Failed to save profile");
    }
  }

  async function saveMeetLink(e: React.FormEvent) {
    e.preventDefault();
    try {
      await apiFetch("/api/counsellor/meet-link", { method: "POST", body: JSON.stringify({ meetLink }) });
      notify("ok", "Persistent Google Meet link saved.");
      await load();
    } catch (err) {
      notify("err", err instanceof Error ? err.message : "Enter a valid Google Meet URL");
    }
  }

  async function addAvailability(e: React.FormEvent) {
    e.preventDefault();
    try {
      await apiFetch("/api/counsellor/availability", { method: "POST", body: JSON.stringify(avForm) });
      notify("ok", "Availability window added.");
      await load();
    } catch (err) {
      notify("err", err instanceof Error ? err.message : "Could not add availability");
    }
  }

  async function toggleAvailability(id: string, active: boolean) {
    await apiFetch(`/api/counsellor/availability/${id}`, { method: "PATCH", body: JSON.stringify({ active }) });
    await load();
  }

  async function removeAvailability(id: string) {
    await apiFetch(`/api/counsellor/availability/${id}`, { method: "DELETE" });
    notify("ok", "Availability window removed.");
    await load();
  }

  async function addBlockedDate(e: React.FormEvent) {
    e.preventDefault();
    try {
      await apiFetch("/api/counsellor/blocked-dates", { method: "POST", body: JSON.stringify(blockForm) });
      setBlockForm({ date: "", reason: "" });
      notify("ok", "Date blocked.");
      await load();
    } catch (err) {
      notify("err", err instanceof Error ? err.message : "Could not block date");
    }
  }

  async function removeBlockedDate(id: string) {
    await apiFetch(`/api/counsellor/blocked-dates/${id}`, { method: "DELETE" });
    await load();
  }

  async function addDocument(e: React.FormEvent) {
    e.preventDefault();
    try {
      await apiFetch("/api/counsellor/documents", { method: "POST", body: JSON.stringify(docForm) });
      setDocForm({ title: "", docType: "CERTIFICATION", fileUrl: "" });
      notify("ok", "Document added.");
      await load();
    } catch (err) {
      notify("err", err instanceof Error ? err.message : "Could not add document");
    }
  }

  async function removeDocument(id: string) {
    await apiFetch(`/api/counsellor/documents/${id}`, { method: "DELETE" });
    await load();
  }

  async function saveFinancials(e: React.FormEvent) {
    e.preventDefault();
    try {
      const payload: Record<string, unknown> = { acceptAgreement: finForm.acceptAgreement };
      if (finForm.bankAccountHolderName) payload.bankAccountHolderName = finForm.bankAccountHolderName;
      if (finForm.bankAccountNumber) payload.bankAccountNumber = finForm.bankAccountNumber;
      if (finForm.ifscCode) payload.ifscCode = finForm.ifscCode;
      if (finForm.upiId) payload.upiId = finForm.upiId;
      if (finForm.panNumber) payload.panNumber = finForm.panNumber;
      if (finForm.aadhaarLast4) payload.aadhaarLast4 = finForm.aadhaarLast4;
      await apiFetch("/api/counsellor/financials", { method: "PATCH", body: JSON.stringify(payload) });
      notify("ok", "Financial details saved securely.");
      await load();
    } catch (err) {
      notify("err", err instanceof Error ? err.message : "Failed to save details");
    }
  }

  async function submitForApproval() {
    try {
      await apiFetch("/api/counsellor/submit-for-approval", { method: "POST", body: JSON.stringify({}) });
      notify("ok", "Profile submitted for Admin approval.");
      await load();
    } catch (err) {
      notify("err", err instanceof Error ? err.message : "Complete all mandatory items first");
    }
  }

  const load = useCallback(async () => {
    try {
      const [authRes, dashRes] = await Promise.all([
        apiFetch<NonNullable<typeof me>>("/api/auth/me"),
        apiFetch<CounsellorDashboardData>("/api/counsellor/dashboard"),
      ]);
      setMe(authRes);
      setData(dashRes);
    } catch {
      router.replace("/login");
    }
  }, [router]);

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

  const loadAppointments = useCallback(async () => {
    try {
      const res = await apiFetch<{ appointments: CounsellorAppointment[] }>("/api/counsellor/appointments");
      setAppointments(res.appointments || []);
    } catch {
      setAppointments([]);
    }
  }, []);

  useEffect(() => {
    if (tab !== "sessions") return;
    void loadAppointments();
  }, [tab, loadAppointments]);

  function openCompletionForm(appointment: CounsellorAppointment) {
    setCompletionForm({
      selectedAttendeeIds: appointment.completion?.selectedAttendeeIds || [],
      sessionNotes: "",
    });
    setCompletionModal(appointment);
  }

  function toggleAttendee(id: string) {
    setCompletionForm((f) => ({
      ...f,
      selectedAttendeeIds: f.selectedAttendeeIds.includes(id)
        ? f.selectedAttendeeIds.filter((x) => x !== id)
        : [...f.selectedAttendeeIds, id],
    }));
  }

  async function submitCompletion(e: React.FormEvent) {
    e.preventDefault();
    if (!completionModal) return;
    try {
      await apiFetch(`/api/counsellor/appointments/${completionModal.id}/completion`, {
        method: "POST",
        body: JSON.stringify({
          selectedAttendeeIds: completionForm.selectedAttendeeIds,
          sessionNotes: completionForm.sessionNotes.trim() || undefined,
        }),
      });
      setCompletionModal(null);
      notify("ok", "Meeting completion request submitted. Admin will verify and release commissions.");
      await loadAppointments();
    } catch (err) {
      notify("err", err instanceof Error ? err.message : "Could not submit completion request");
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
      title={data.counsellor.displayName}
      subtitle={`${data.counsellor.tier} Tier · Rating ${data.counsellor.averageRating} (${data.counsellor.reviewCount} reviews)`}
      tabs={[
        { id: "overview", label: "KPIs & Funnel", icon: <Home className="h-4 w-4" /> },
        { id: "profile", label: "Profile & Setup", icon: <Settings className="h-4 w-4" /> },
        { id: "availability", label: "Availability", icon: <CalendarClock className="h-4 w-4" /> },
        { id: "invites", label: "Student Invites", icon: <Send className="h-4 w-4" />, badge: data.invitations.length },
        { id: "cases", label: "Cases & Sessions", icon: <Video className="h-4 w-4" />, badge: data.bookings.length },
        { id: "sessions", label: "Counselling Sessions", icon: <ClipboardCheck className="h-4 w-4" />, badge: appointments.length },
        { id: "training", label: "Training & Certs", icon: <BookOpen className="h-4 w-4" /> },
        { id: "wallet", label: "Wallets & Payouts", icon: <Wallet className="h-4 w-4" /> },
      ]}
    >
      {toast && (
        <div className={`mb-5 rounded-2xl border px-4 py-3 text-sm font-semibold ${toast.type === "ok" ? "border-emerald-200 bg-emerald-50 text-emerald-800" : "border-red-200 bg-red-50 text-red-800"}`}>
          {toast.msg}
        </div>
      )}

      {/* FIXED SETUP-PROGRESS INDICATOR (bottom-right) */}
      {data.setup.status !== "APPROVED" && (
        <div className="fixed bottom-4 right-4 z-40 w-72 rounded-2xl border border-slate-200 bg-white p-4 shadow-2xl">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Setup Progress</span>
            <span className="text-sm font-extrabold text-slate-900">{data.setup.percentage}%</span>
          </div>
          <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-slate-100">
            <div className="h-2 rounded-full bg-teal-500 transition-all" style={{ width: `${data.setup.percentage}%` }} />
          </div>
          <p className={`mt-2 text-xs font-bold ${data.setup.status === "ACTION_REQUIRED" ? "text-red-600" : data.setup.status === "AWAITING_APPROVAL" ? "text-amber-700" : "text-teal-700"}`}>
            {data.setup.message}
          </p>
          {data.setup.reviewNote && (
            <p className="mt-1 rounded-lg bg-red-50 px-2 py-1 text-[11px] text-red-700">Admin: {data.setup.reviewNote}</p>
          )}
          <div className="mt-2 text-[11px] text-slate-500">
            {data.setup.completedCount}/{data.setup.totalCount} items completed
            {data.setup.eligible && " · Eligible for assignments"}
          </div>
          {!data.setup.complete && (
            <button
              type="button"
              onClick={() => setTab(data.setup.items.find((i) => !i.done)?.section || "profile")}
              className="mt-3 w-full rounded-xl bg-[#0F213A] py-2 text-xs font-bold text-white"
            >
              Complete Setup
            </button>
          )}
        </div>
      )}

      {tab === "profile" && (
        <div className="grid gap-6 lg:grid-cols-2">
          <form onSubmit={saveProfile} className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-3">
            <h3 className="text-base font-bold text-slate-900">Profile Information</h3>
            <div className="flex items-center gap-3 rounded-xl bg-slate-50 p-3">
              {data.counsellor.profilePhotoUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={data.counsellor.profilePhotoUrl} alt="Profile" className="h-14 w-14 rounded-full object-cover" />
              ) : (
                <div className="grid h-14 w-14 place-items-center rounded-full bg-slate-200 text-slate-500"><UserCheck className="h-6 w-6" /></div>
              )}
              <div className="text-xs text-slate-500">
                Counsellor Code: <strong className="font-mono text-teal-700">{data.counsellor.counsellorCode}</strong>
                <div>Profile photo {data.counsellor.profilePhotoUrl ? "uploaded" : "pending"}</div>
              </div>
            </div>
            <input required placeholder="Full Name" value={profileForm.displayName} onChange={(e) => setProfileForm({ ...profileForm, displayName: e.target.value })} className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs" />
            <textarea required rows={3} placeholder="Professional biography" value={profileForm.bio} onChange={(e) => setProfileForm({ ...profileForm, bio: e.target.value })} className="w-full rounded-xl border border-slate-300 p-3 text-xs" />
            <input required placeholder="Qualifications" value={profileForm.qualifications} onChange={(e) => setProfileForm({ ...profileForm, qualifications: e.target.value })} className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs" />
            <div className="grid grid-cols-2 gap-3">
              <input type="number" min={0} placeholder="Years of experience" value={profileForm.experienceYears} onChange={(e) => setProfileForm({ ...profileForm, experienceYears: Number(e.target.value) })} className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs" />
              <input placeholder="Profile photo URL" value={profileForm.profilePhotoUrl} onChange={(e) => setProfileForm({ ...profileForm, profilePhotoUrl: e.target.value })} className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs" />
            </div>
            <input placeholder="Specialisations (comma separated)" value={profileForm.specialisations} onChange={(e) => setProfileForm({ ...profileForm, specialisations: e.target.value })} className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs" />
            <input placeholder="Languages supported (comma separated)" value={profileForm.languages} onChange={(e) => setProfileForm({ ...profileForm, languages: e.target.value })} className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs" />
            <div className="grid grid-cols-3 gap-3">
              <input placeholder="Time zone" value={profileForm.timeZone} onChange={(e) => setProfileForm({ ...profileForm, timeZone: e.target.value })} className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs" />
              <input type="number" placeholder="Duration (min)" value={profileForm.appointmentDurationMinutes} onChange={(e) => setProfileForm({ ...profileForm, appointmentDurationMinutes: Number(e.target.value) })} className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs" />
              <input type="number" placeholder="Buffer (min)" value={profileForm.bufferMinutes} onChange={(e) => setProfileForm({ ...profileForm, bufferMinutes: Number(e.target.value) })} className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs" />
            </div>
            <button type="submit" className="w-full rounded-xl bg-[#0F213A] py-2.5 text-xs font-bold text-white">Save Profile</button>
          </form>

          <div className="space-y-6">
            <form onSubmit={saveFinancials} className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-3">
              <h3 className="text-base font-bold text-slate-900">Financial &amp; Declarations</h3>
              <p className="text-[11px] text-slate-500">Sensitive details are stored masked and access-controlled.</p>
              <input placeholder="Account holder name" value={finForm.bankAccountHolderName} onChange={(e) => setFinForm({ ...finForm, bankAccountHolderName: e.target.value })} className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs" />
              <div className="grid grid-cols-2 gap-3">
                <input placeholder={data.counsellor.bankAccountMask || "Bank account number"} value={finForm.bankAccountNumber} onChange={(e) => setFinForm({ ...finForm, bankAccountNumber: e.target.value })} className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs" />
                <input placeholder={data.counsellor.ifscCode || "IFSC code"} value={finForm.ifscCode} onChange={(e) => setFinForm({ ...finForm, ifscCode: e.target.value })} className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs" />
              </div>
              <input placeholder={data.counsellor.upiId || "UPI ID (optional)"} value={finForm.upiId} onChange={(e) => setFinForm({ ...finForm, upiId: e.target.value })} className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs" />
              <div className="grid grid-cols-2 gap-3">
                <input placeholder={data.counsellor.panMasked || "PAN / Tax ID"} value={finForm.panNumber} onChange={(e) => setFinForm({ ...finForm, panNumber: e.target.value })} className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs" />
                <input placeholder="Aadhaar last 4" maxLength={4} value={finForm.aadhaarLast4} onChange={(e) => setFinForm({ ...finForm, aadhaarLast4: e.target.value })} className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs" />
              </div>
              <label className="flex items-center gap-2 text-xs text-slate-600">
                <input type="checkbox" checked={finForm.acceptAgreement} onChange={(e) => setFinForm({ ...finForm, acceptAgreement: e.target.checked })} />
                I accept the counsellor terms &amp; declarations
                {data.counsellor.agreementAcceptedAt && <span className="font-bold text-emerald-700">· Accepted</span>}
              </label>
              <button type="submit" className="w-full rounded-xl bg-teal-600 py-2.5 text-xs font-bold text-white">Save Financial Details</button>
            </form>

            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-3">
              <h3 className="text-base font-bold text-slate-900">Professional Documents</h3>
              {data.counsellor.documents.map((d) => (
                <div key={d.id} className="flex items-center justify-between rounded-xl bg-slate-50 px-3 py-2 text-xs">
                  <div>
                    <div className="font-bold text-slate-900">{d.title}</div>
                    <div className="text-slate-500">{d.docType} · {d.verified ? "Verified" : "Pending verification"}</div>
                  </div>
                  <button type="button" onClick={() => removeDocument(d.id)} className="text-red-500 hover:text-red-700"><Trash2 className="h-4 w-4" /></button>
                </div>
              ))}
              <div className="space-y-2 border-t border-slate-100 pt-3">
                <input placeholder="Document title" value={docForm.title} onChange={(e) => setDocForm({ ...docForm, title: e.target.value })} className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs" />
                <div className="grid grid-cols-2 gap-3">
                  <select value={docForm.docType} onChange={(e) => setDocForm({ ...docForm, docType: e.target.value })} className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs">
                    {["CERTIFICATION", "DEGREE", "ID_PROOF", "EXPERIENCE_LETTER", "OTHER"].map((t) => <option key={t} value={t}>{t}</option>)}
                  </select>
                  <input placeholder="File URL" value={docForm.fileUrl} onChange={(e) => setDocForm({ ...docForm, fileUrl: e.target.value })} className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs" />
                </div>
                <button type="button" onClick={addDocument} className="inline-flex items-center gap-1 rounded-xl border border-teal-600 px-3 py-2 text-xs font-bold text-teal-700"><Plus className="h-3.5 w-3.5" /> Add Document</button>
              </div>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
              <h3 className="text-base font-bold text-slate-900">Setup Checklist</h3>
              <div className="mt-3 space-y-1.5">
                {data.setup.items.map((i) => (
                  <div key={i.key} className="flex items-center gap-2 text-xs">
                    {i.done ? <CheckCircle2 className="h-4 w-4 text-emerald-600" /> : <Clock className="h-4 w-4 text-amber-500" />}
                    <span className={i.done ? "text-slate-500 line-through" : "font-semibold text-slate-800"}>{i.label}</span>
                  </div>
                ))}
              </div>
              {data.setup.status !== "APPROVED" && (
                <button
                  type="button"
                  onClick={submitForApproval}
                  disabled={!data.setup.complete}
                  className={`mt-4 w-full rounded-xl py-2.5 text-xs font-bold text-white ${data.setup.complete ? "bg-emerald-600" : "bg-slate-300"}`}
                >
                  {data.setup.status === "AWAITING_APPROVAL" ? "Resubmit for Approval" : "Submit for Admin Approval"}
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {tab === "availability" && (
        <div className="grid gap-6 lg:grid-cols-2">
          <form onSubmit={addAvailability} className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-3">
            <h3 className="inline-flex items-center gap-2 text-base font-bold text-slate-900"><Calendar className="h-4 w-4 text-teal-600" /> Weekly Recurring Availability</h3>
            <div className="grid grid-cols-3 gap-3">
              <select value={avForm.weekday} onChange={(e) => setAvForm({ ...avForm, weekday: Number(e.target.value) })} className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs">
                {["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"].map((n, i) => <option key={n} value={i}>{n}</option>)}
              </select>
              <input type="time" value={avForm.startTime} onChange={(e) => setAvForm({ ...avForm, startTime: e.target.value })} className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs" />
              <input type="time" value={avForm.endTime} onChange={(e) => setAvForm({ ...avForm, endTime: e.target.value })} className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs" />
            </div>
            <button type="submit" className="w-full rounded-xl bg-teal-600 py-2.5 text-xs font-bold text-white">+ Add Window</button>

            <div className="space-y-2 border-t border-slate-100 pt-3">
              {data.counsellor.weeklyAvailability.map((r) => (
                <div key={r.id} className="flex items-center justify-between rounded-xl bg-slate-50 px-3 py-2 text-xs">
                  <span className="font-semibold text-slate-800">
                    {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"][r.weekday]} · {r.startTime}–{r.endTime} · {r.slotMinutes}m
                  </span>
                  <div className="flex items-center gap-2">
                    <button type="button" onClick={() => toggleAvailability(r.id, !r.active)} className={`rounded-lg px-2 py-0.5 text-[10px] font-bold ${r.active ? "bg-emerald-100 text-emerald-800" : "bg-slate-200 text-slate-600"}`}>
                      {r.active ? "Active" : "Paused"}
                    </button>
                    <button type="button" onClick={() => removeAvailability(r.id)} className="text-red-500 hover:text-red-700"><Trash2 className="h-3.5 w-3.5" /></button>
                  </div>
                </div>
              ))}
            </div>
          </form>

          <div className="space-y-6">
            <form onSubmit={saveMeetLink} className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-3">
              <h3 className="inline-flex items-center gap-2 text-base font-bold text-slate-900"><Video className="h-4 w-4 text-teal-600" /> Persistent Google Meet Link</h3>
              <p className="text-[11px] text-slate-500">This link is used automatically when Admin assigns you as the target counsellor.</p>
              <input required type="url" placeholder="https://meet.google.com/abc-defg-hij" value={meetLink} onChange={(e) => setMeetLink(e.target.value)} className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs" />
              <button type="submit" className="w-full rounded-xl bg-[#0F213A] py-2.5 text-xs font-bold text-white">Save Meet Link</button>
            </form>

            <form onSubmit={addBlockedDate} className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-3">
              <h3 className="text-base font-bold text-slate-900">Blocked Dates / Leave</h3>
              <div className="grid grid-cols-2 gap-3">
                <input required type="date" value={blockForm.date} onChange={(e) => setBlockForm({ ...blockForm, date: e.target.value })} className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs" />
                <input placeholder="Reason (optional)" value={blockForm.reason} onChange={(e) => setBlockForm({ ...blockForm, reason: e.target.value })} className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs" />
              </div>
              <button type="submit" className="w-full rounded-xl border border-teal-600 py-2 text-xs font-bold text-teal-700">Block Date</button>
              <div className="space-y-2 border-t border-slate-100 pt-3">
                {data.counsellor.blockedDates.map((b) => (
                  <div key={b.id} className="flex items-center justify-between rounded-xl bg-slate-50 px-3 py-2 text-xs">
                    <span className="font-semibold text-slate-800">{b.date}{b.reason ? ` · ${b.reason}` : ""}</span>
                    <button type="button" onClick={() => removeBlockedDate(b.id)} className="text-red-500 hover:text-red-700"><Trash2 className="h-3.5 w-3.5" /></button>
                  </div>
                ))}
              </div>
            </form>
          </div>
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

      {tab === "sessions" && (
        <div className="space-y-5">
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="flex items-center gap-2">
              <ClipboardCheck className="h-5 w-5 text-teal-600" />
              <h3 className="text-base font-bold text-slate-900">Admin-Assigned Counselling Sessions</h3>
            </div>
            <p className="mt-1 text-xs text-slate-500">
              The Kareer360 admin team schedules these sessions from member requests. If you are the target counsellor,
              submit a meeting completion request selecting the counsellors who actually attended. Commissions are released
              only after admin verification.
            </p>
          </div>

          {appointments.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center text-sm text-slate-400">
              No counselling sessions assigned to you yet.
            </div>
          ) : (
            <div className="grid gap-4">
              {appointments.map((a) => {
                const canSubmit =
                  a.isTarget && ["SCHEDULED", "IN_PROGRESS"].includes(a.status) &&
                  (!a.completion || a.completion.status === "REJECTED");
                return (
                  <div key={a.id} className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <div className="flex items-center gap-2">
                          <h4 className="text-base font-bold text-slate-900">{a.memberName || a.profileId}</h4>
                          {a.memberCode && (
                            <span className="rounded-full bg-slate-100 px-2 py-0.5 font-mono text-[10px] font-bold text-slate-600">
                              {a.memberCode}
                            </span>
                          )}
                          <span className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                            a.status === "COMPLETED" ? "bg-emerald-100 text-emerald-800"
                              : a.status === "COMPLETION_REQUESTED" ? "bg-amber-100 text-amber-800"
                              : a.status === "CANCELLED" ? "bg-red-100 text-red-700"
                              : "bg-slate-100 text-slate-700"
                          }`}>
                            {a.status.replace(/_/g, " ")}
                          </span>
                          <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                            a.isTarget ? "bg-teal-100 text-teal-800" : "bg-indigo-100 text-indigo-800"
                          }`}>
                            {a.isTarget ? "TARGET" : "ATTENDEE"}
                          </span>
                        </div>
                        <p className="mt-1 text-xs text-slate-500">
                          {a.testSlug ? `${a.testSlug} · ` : ""}
                          {new Date(a.startsAt).toLocaleString("en-IN")} – {new Date(a.endsAt).toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" })}
                          {" · "}{a.timeZone}
                        </p>
                        <p className="text-xs text-slate-500">Guardian: {a.guardianName || "—"}</p>
                      </div>
                      {canSubmit && (
                        <button
                          type="button"
                          onClick={() => openCompletionForm(a)}
                          className="rounded-xl bg-[#0F213A] px-4 py-2 text-xs font-bold text-white"
                        >
                          Submit Meeting Completion Request
                        </button>
                      )}
                    </div>

                    {a.requestReason && (
                      <div className="rounded-xl bg-slate-50 px-3.5 py-2.5 text-xs text-slate-600">
                        <strong className="text-slate-700">Guardian reason:</strong> {a.requestReason}
                      </div>
                    )}

                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      <span className="font-bold text-slate-500">Target:</span>
                      <span className="text-slate-700">{a.targetCounsellorName || "—"}</span>
                      {a.additionalCounsellors.length > 0 && (
                        <>
                          <span className="font-bold text-slate-500">· Additional:</span>
                          {a.additionalCounsellors.map((c) => (
                            <span key={c.id} className="rounded-lg bg-slate-100 px-2 py-0.5 text-slate-700">{c.displayName}</span>
                          ))}
                        </>
                      )}
                    </div>

                    {a.meetingLink && (
                      <a
                        href={a.meetingLink}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 rounded-lg border border-teal-200 bg-teal-50 px-2.5 py-1 text-[11px] font-bold text-teal-800"
                      >
                        <Video className="h-3 w-3" /> Join Google Meet
                      </a>
                    )}

                    {a.completion && (
                      <div className={`rounded-xl border px-3.5 py-2.5 text-xs ${
                        a.completion.status === "APPROVED" ? "border-emerald-200 bg-emerald-50 text-emerald-900"
                          : a.completion.status === "REJECTED" ? "border-red-200 bg-red-50 text-red-800"
                          : "border-amber-200 bg-amber-50 text-amber-900"
                      }`}>
                        <div className="flex items-center gap-2 font-bold">
                          {a.completion.status === "APPROVED" ? <CheckCircle2 className="h-3.5 w-3.5" /> : <Clock className="h-3.5 w-3.5" />}
                          Completion {a.completion.status.replace(/_/g, " ").toLowerCase()}
                          <span className="font-normal text-[11px] opacity-70">
                            · submitted {fmtDate(a.completion.submittedAt)}
                          </span>
                        </div>
                        {a.completion.sessionNotes && <p className="mt-1">Notes: {a.completion.sessionNotes}</p>}
                        <p className="mt-1 text-[11px]">
                          Attendees credited: {a.completion.selectedAttendeeIds.length === 0
                            ? "none (target only)"
                            : a.additionalCounsellors
                                .filter((c) => a.completion!.selectedAttendeeIds.includes(c.id))
                                .map((c) => c.displayName)
                                .join(", ")}
                        </p>
                        {a.completion.status === "REJECTED" && a.completion.adminReviewNote && (
                          <p className="mt-1 text-[11px] font-semibold">Admin: {a.completion.adminReviewNote}. You can resubmit above.</p>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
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

          {data.walletSummary && (
            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h3 className="text-base font-bold text-slate-900">Ledger-Derived Wallet Summary</h3>
                <span
                  className={`rounded-full px-3 py-1 text-[11px] font-bold ${
                    data.walletSummary.consistent ? "bg-emerald-100 text-emerald-800" : "bg-red-100 text-red-700"
                  }`}
                >
                  {data.walletSummary.consistent ? "Balances reconciled with ledger" : "Balance mismatch detected"}
                </span>
              </div>
              <div className="mt-4 grid gap-4 sm:grid-cols-3">
                <div>
                  <div className="text-[11px] font-bold uppercase text-slate-400">Lifetime Commission</div>
                  <div className="mt-1 text-xl font-extrabold text-slate-900">{inr(data.walletSummary.lifetimePaise)}</div>
                </div>
                <div>
                  <div className="text-[11px] font-bold uppercase text-slate-400">TDS Withheld</div>
                  <div className="mt-1 text-xl font-extrabold text-amber-700">{inr(data.walletSummary.tdsWithheldPaise)}</div>
                </div>
                <div>
                  <div className="text-[11px] font-bold uppercase text-slate-400">Paid Out (Net)</div>
                  <div className="mt-1 text-xl font-extrabold text-emerald-700">{inr(data.walletSummary.paidNetPaise)}</div>
                </div>
              </div>
            </div>
          )}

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

      {/* MODAL: SUBMIT MEETING COMPLETION REQUEST (Spec 12) */}
      {completionModal && (
        <div className="fixed inset-0 z-50 grid place-items-center bg-slate-950/60 p-4 backdrop-blur-sm">
          <form onSubmit={submitCompletion} className="w-full max-w-lg rounded-3xl bg-white p-6 shadow-2xl space-y-4">
            <div>
              <h3 className="text-lg font-bold text-slate-900">Meeting Completion Request</h3>
              <p className="text-xs text-slate-500">
                {completionModal.memberName || completionModal.profileId} · {new Date(completionModal.startsAt).toLocaleString("en-IN")}
              </p>
            </div>

            <div>
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                Attending Counsellors (select who actually attended)
              </span>
              <p className="mt-0.5 text-[11px] text-slate-400">
                Only assigned additional counsellors can be credited. Leave empty if only the target counsellor attended.
              </p>
              <div className="mt-2 space-y-2">
                {completionModal.additionalCounsellors.length === 0 ? (
                  <div className="rounded-xl bg-slate-50 px-3 py-2 text-xs text-slate-400">
                    No additional counsellors were assigned to this session.
                  </div>
                ) : (
                  completionModal.additionalCounsellors.map((c) => {
                    const checked = completionForm.selectedAttendeeIds.includes(c.id);
                    return (
                      <label
                        key={c.id}
                        className={`flex cursor-pointer items-center justify-between rounded-xl border px-3 py-2 text-xs ${
                          checked ? "border-teal-400 bg-teal-50" : "border-slate-200 bg-white"
                        }`}
                      >
                        <span className="font-semibold text-slate-700">{c.displayName}</span>
                        <input type="checkbox" checked={checked} onChange={() => toggleAttendee(c.id)} className="h-4 w-4" />
                      </label>
                    );
                  })
                )}
              </div>
            </div>

            <label className="block">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Session Notes (optional)</span>
              <textarea
                rows={3}
                value={completionForm.sessionNotes}
                onChange={(e) => setCompletionForm((f) => ({ ...f, sessionNotes: e.target.value }))}
                placeholder="Summary of the session, outcomes and follow-ups."
                className="mt-1 w-full rounded-xl border border-slate-300 p-3 text-xs"
              />
            </label>

            <div className="rounded-xl bg-amber-50 px-3 py-2 text-[11px] text-amber-800">
              Commissions are credited to your wallet <strong>only after admin approval</strong> of this completion request.
            </div>

            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setCompletionModal(null)} className="px-4 py-2 text-xs font-bold text-slate-500">Cancel</button>
              <button type="submit" className="rounded-xl bg-teal-600 px-4 py-2 text-xs font-bold text-white">Submit Completion Request</button>
            </div>
          </form>
        </div>
      )}
    </PortalShell>
  );
}
