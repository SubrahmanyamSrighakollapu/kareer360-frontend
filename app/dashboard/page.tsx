"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Award,
  BookOpen,
  Calendar,
  CheckCircle2,
  ClipboardList,
  Copy,
  Download,
  ExternalLink,
  FileText,
  Gift,
  Home,
  Link2,
  Lock,
  Plus,
  Receipt,
  Share2,
  Shield,
  ShoppingCart,
  Sparkles,
  Star,
  Tag,
  Trash2,
  UserCheck,
  UserPlus,
  Users,
  Video,
} from "lucide-react";
import { RadarChart, RingGauge } from "../components/Charts";
import { PortalShell } from "../components/PortalShell";
import { API_URL, apiFetch, fmtDate, inr } from "../lib/api";

interface MemberDashboardData {
  user: {
    id: string;
    mobile: string;
    email?: string;
    fullName?: string;
    activeRole: string;
    roles: string[];
  };
  profiles: {
    id: string;
    fullName: string;
    relationship: string;
    dateOfBirth: string;
    ageBand: string;
    educationLevel: string;
    institution?: string;
    city: string;
    isMinor: boolean;
    formerGuardianUserId?: string;
    upgradedAt?: string;
    careerInterests?: string;
    goals?: string;
  }[];
  activeProfile?: {
    id: string;
    fullName: string;
    relationship: string;
    ageBand: string;
    educationLevel: string;
    isMinor: boolean;
    formerGuardianUserId?: string;
  };
  profileCompletionPct: number;
  categories: { id: string; slug: string; name: string; description: string }[];
  tests: {
    id: string;
    slug: string;
    title: string;
    category: string;
    categoryIds: string[];
    description: string;
    benefits: string[];
    whoItIsFor: string;
    ageBands: string[];
    durationMinutes: number;
    questionCount: number;
    pricePaise: number;
  }[];
  cartItems: {
    id: string;
    profileId: string;
    itemType: string;
    referenceId: string;
    title: string;
    pricePaise: number;
  }[];
  testAssignments: {
    id: string;
    profileId: string;
    memberName: string;
    testSlug: string;
    testTitle: string;
    categoryIds: string[];
    accessCode: string;
    status: string;
    sessionId?: string;
    createdAt: string;
    completedAt?: string;
  }[];
  plans: {
    id: string;
    slug: string;
    name: string;
    planType: string;
    description: string;
    pricePaise: number;
    maxProfiles: number;
    includesCounselling: boolean;
    testSlugs: string[];
  }[];
  incompleteSessions: { id: string; token: string; testSlug: string; status: string; createdAt: string }[];
  reports: {
    id: string;
    token: string;
    kind: string;
    versionNumber: number;
    includesRemarks: boolean;
    shareEnabled: boolean;
    shareToken?: string;
    status: string;
    studentName: string;
    createdAt: string;
    counsellorRemarks?: { counsellorName: string; summary: string; actionPlan: string; remarks: string };
    result?: {
      multipleIntelligences: { key: string; label: string; raw: number; percent: number; rank: number }[];
      riasec: { key: string; label: string; score: number; classification?: string }[];
      careerRecommendations: { category: string; career: string; score: number; rank: number }[];
    };
  }[];
  topStrengths: { key: string; label: string; percent: number; rank: number }[];
  familyComparison: {
    profileId: string;
    fullName: string;
    relationship: string;
    ageBand: string;
    topStrengths: { label: string; percent: number }[];
    topCareers: { career: string; score: number }[];
  }[];
  orders: {
    id: string;
    orderNumber: string;
    status: string;
    subtotalPaise: number;
    discountPaise: number;
    taxPaise: number;
    totalPaise: number;
    couponCode?: string;
    invoiceNumber?: string;
    createdAt: string;
    items: { id: string; title: string; consumedAt?: string; testSlugs?: string[] }[];
  }[];
  bookings: {
    id: string;
    counsellorName: string;
    memberName?: string;
    startsAt: string;
    status: string;
    rejectionReason?: string;
    meetingLink?: string;
    rating?: number;
    notes?: { summary: string; actionPlan: string; remarks: string };
  }[];
  counsellors: {
    id: string;
    displayName: string;
    tier: string;
    isSenior: boolean;
    averageRating: number;
    reviewCount: number;
    bio: string;
    qualifications: string;
    specialisations: string[];
    categoryIds: string[];
    categories: { id: string; name: string }[];
    languages: string[];
    sessionFeePaise: number;
    isAttributed: boolean;
    availableSlots: { id: string; startsAt: string; endsAt: string; status: string; heldUntil?: string }[];
  }[];
  courses: {
    id: string;
    title: string;
    category: string;
    description: string;
    pricePaise: number;
    modules: {
      id: string;
      title: string;
      lessons: { id: string; title: string; contentType: string; durationMin: number; summary: string }[];
    }[];
    enrolment?: {
      id: string;
      completedLessons: string[];
      status: string;
      certificateCode?: string;
    };
  }[];
  activeCoupons: { id: string; code: string; discountType: string; value: number }[];
  referralInfo: {
    referralCode: string;
    slabs: { transactionFrom: number; percent: number }[];
    wallet: { lienBalancePaise: number; mainBalancePaise: number; lifetimePaise: number };
    transactions: {
      id: string;
      orderNumber: string;
      transactionNumber: number;
      orderSubtotalPaise: number;
      commissionPct: number;
      commissionPaise: number;
      status: string;
      createdAt: string;
    }[];
    referredUsersCount: number;
  };
  guardianConsents: { id: string; guardianName: string; policyVersion: string; consentedAt: string }[];
  notifications: { id: string; title: string; body: string; createdAt: string; readAt?: string }[];
  tickets: { id: string; subject: string; status: string; createdAt: string }[];
}

export default function MemberDashboardPage() {
  const router = useRouter();
  const [data, setData] = useState<MemberDashboardData | null>(null);
  const [selectedProfileId, setSelectedProfileId] = useState<string>("");
  const [tab, setTab] = useState("home");
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<{ type: "ok" | "err"; msg: string } | null>(null);

  // Add Team Member modal state
  const [showAddFamily, setShowAddFamily] = useState(false);
  const [familyForm, setFamilyForm] = useState({
    fullName: "",
    relationship: "STUDENT",
    dateOfBirth: "2012-06-15",
    educationLevel: "Class 8",
    institution: "",
    city: "Hyderabad",
    guardianConsentConfirmed: true,
  });

  // Member-to-Individual Upgrade modal state
  const [upgradeTarget, setUpgradeTarget] = useState<{ id: string; fullName: string } | null>(null);
  const [upgradeForm, setUpgradeForm] = useState({ mobile: "", email: "" });

  // Category filter & 5-minute slot hold state
  const [selectedAssignmentId, setSelectedAssignmentId] = useState<string>("");
  const [categoryFilter, setCategoryFilter] = useState<string>("");
  const [heldSlot, setHeldSlot] = useState<{
    counsellorId: string;
    counsellorName: string;
    slotId: string;
    startsAt: string;
    heldUntil: string;
  } | null>(null);
  const [holdSecondsLeft, setHoldSecondsLeft] = useState<number>(0);

  // Checkout state
  const [couponInput, setCouponInput] = useState("DISHA20");
  const [checkoutItem, setCheckoutItem] = useState<{
    itemType: "TEST" | "PLAN";
    referenceId: string;
    title: string;
    pricePaise: number;
  } | null>(null);
  const [couponPreview, setCouponPreview] = useState<{ discountPaise: number; label: string } | null>(null);

  // Review state
  const [reviewDraft, setReviewDraft] = useState<{ bookingId: string; rating: number; comment: string } | null>(null);

  // Support ticket state
  const [ticketForm, setTicketForm] = useState({ subject: "", message: "" });

  const load = useCallback(async (profileId?: string) => {
    try {
      const q = profileId ? `?profileId=${encodeURIComponent(profileId)}` : "";
      const res = await apiFetch<MemberDashboardData>(`/api/member/dashboard${q}`);
      setData(res);
      if (!profileId && res.activeProfile) setSelectedProfileId(res.activeProfile.id);
      setLoading(false);
    } catch {
      router.replace("/login");
    }
  }, [router]);

  useEffect(() => {
    void load(selectedProfileId || undefined);
  }, [load, selectedProfileId]);

  useEffect(() => {
    if (!heldSlot) {
      setHoldSecondsLeft(0);
      return;
    }
    const tick = () => {
      const diff = Math.max(0, Math.floor((new Date(heldSlot.heldUntil).getTime() - Date.now()) / 1000));
      setHoldSecondsLeft(diff);
      if (diff === 0) {
        setHeldSlot(null);
        void load(selectedProfileId || undefined);
      }
    };
    tick();
    const timer = setInterval(tick, 1000);
    return () => clearInterval(timer);
  }, [heldSlot, load, selectedProfileId]);

  function notify(type: "ok" | "err", msg: string) {
    setToast({ type, msg });
    setTimeout(() => setToast(null), 4500);
  }

  async function addFamilyMember(e: React.FormEvent) {
    e.preventDefault();
    try {
      await apiFetch("/api/member/profiles", {
        method: "POST",
        body: JSON.stringify(familyForm),
      });
      setShowAddFamily(false);
      setFamilyForm({
        fullName: "",
        relationship: "CHILD",
        dateOfBirth: "2012-06-15",
        educationLevel: "Class 8",
        institution: "",
        city: "Hyderabad",
        guardianConsentConfirmed: true,
      });
      notify("ok", "Family profile added with DPDP consent recorded.");
      await load(selectedProfileId);
    } catch (err) {
      notify("err", err instanceof Error ? err.message : "Could not add profile");
    }
  }

  async function validateCoupon() {
    if (!checkoutItem) return;
    try {
      const res = await apiFetch<{ valid: boolean; discountPaise: number }>("/api/member/coupons/validate", {
        method: "POST",
        body: JSON.stringify({ code: couponInput, subtotalPaise: checkoutItem.pricePaise }),
      });
      setCouponPreview({ discountPaise: res.discountPaise, label: `${couponInput.toUpperCase()} applied` });
    } catch (err) {
      setCouponPreview(null);
      notify("err", err instanceof Error ? err.message : "Invalid coupon");
    }
  }

  async function completeSandboxCheckout() {
    if (!checkoutItem || !data?.activeProfile) return;
    try {
      const res = await apiFetch<{ order: { orderNumber: string } }>("/api/member/checkout", {
        method: "POST",
        body: JSON.stringify({
          profileId: data.activeProfile.id,
          itemType: checkoutItem.itemType,
          referenceId: checkoutItem.referenceId,
          couponCode: couponPreview ? couponInput : undefined,
          simulateSuccess: true,
        }),
      });
      setCheckoutItem(null);
      setCouponPreview(null);
      notify("ok", `Order ${res.order.orderNumber} confirmed (Sandbox). Assessment unlocked!`);
      await load(selectedProfileId);
    } catch (err) {
      notify("err", err instanceof Error ? err.message : "Checkout failed");
    }
  }

  async function startAssessmentForProfile(testSlug: string) {
    if (!data?.activeProfile) return;
    try {
      const res = await apiFetch<{ sessionId: string; accessToken: string }>("/api/assessments/start", {
        method: "POST",
        body: JSON.stringify({
          profileId: data.activeProfile.id,
          testSlug,
        }),
      });
      localStorage.setItem("k360-session", JSON.stringify({ id: res.sessionId, token: res.accessToken }));
      router.push("/assessment");
    } catch (err) {
      notify("err", err instanceof Error ? err.message : "Could not launch assessment");
    }
  }

  async function addToCart(itemType: "TEST" | "PLAN", referenceId: string) {
    if (!data?.activeProfile) return;
    try {
      await apiFetch("/api/member/cart", {
        method: "POST",
        body: JSON.stringify({ profileId: data.activeProfile.id, itemType, referenceId }),
      });
      notify("ok", `Added to cart for ${data.activeProfile.fullName}.`);
      await load(selectedProfileId);
    } catch (err) {
      notify("err", err instanceof Error ? err.message : "Could not add to cart");
    }
  }

  async function removeFromCart(cartId: string) {
    await apiFetch(`/api/member/cart/${cartId}`, { method: "DELETE" });
    await load(selectedProfileId);
  }

  async function checkoutCart() {
    try {
      const res = await apiFetch<{ order: { orderNumber: string } }>("/api/member/cart/checkout", {
        method: "POST",
        body: JSON.stringify({ couponCode: couponInput || undefined }),
      });
      notify("ok", `Order ${res.order.orderNumber} paid! Unique test links generated for your team.`);
      await load(selectedProfileId);
    } catch (err) {
      notify("err", err instanceof Error ? err.message : "Cart checkout failed");
    }
  }

  async function upgradeMember(e: React.FormEvent) {
    e.preventDefault();
    if (!upgradeTarget) return;
    try {
      await apiFetch(`/api/member/profiles/${upgradeTarget.id}/upgrade`, {
        method: "POST",
        body: JSON.stringify({
          mobile: upgradeForm.mobile,
          email: upgradeForm.email || undefined,
        }),
      });
      setUpgradeTarget(null);
      setUpgradeForm({ mobile: "", email: "" });
      notify("ok", `${upgradeTarget.fullName} upgraded to an independent account! You retain full view access.`);
      await load(selectedProfileId);
    } catch (err) {
      notify("err", err instanceof Error ? err.message : "Upgrade failed");
    }
  }

  async function holdSlot(counsellorId: string, counsellorName: string, slot: { id: string; startsAt: string }) {
    try {
      const res = await apiFetch<{ slot: { heldUntil: string } }>(`/api/member/slots/${slot.id}/hold`, {
        method: "POST",
      });
      setHeldSlot({
        counsellorId,
        counsellorName,
        slotId: slot.id,
        startsAt: slot.startsAt,
        heldUntil: res.slot.heldUntil,
      });
      notify("ok", `Slot reserved for 5 minutes! Confirm below to send the invitation.`);
    } catch (err) {
      notify("err", err instanceof Error ? err.message : "Could not hold slot");
    }
  }

  async function bookSlot(counsellorId: string, slotId: string) {
    if (!data?.activeProfile) return;
    try {
      await apiFetch("/api/member/bookings", {
        method: "POST",
        body: JSON.stringify({
          counsellorId,
          slotId,
          profileId: data.activeProfile.id,
          assignmentId: selectedAssignmentId || undefined,
        }),
      });
      setHeldSlot(null);
      notify("ok", "Counselling invitation sent to counsellor! Awaiting their acceptance.");
      await load(selectedProfileId);
    } catch (err) {
      notify("err", err instanceof Error ? err.message : "Booking failed");
    }
  }

  async function toggleShare(reportId: string, enabled: boolean) {
    try {
      await apiFetch(`/api/reports/${reportId}/share`, {
        method: "POST",
        body: JSON.stringify({ enabled }),
      });
      notify("ok", enabled ? "Shareable summary link enabled." : "Share link disabled.");
      await load(selectedProfileId);
    } catch (err) {
      notify("err", err instanceof Error ? err.message : "Could not update share link");
    }
  }

  async function completeLesson(courseId: string, lessonId: string) {
    try {
      await apiFetch(`/api/member/courses/${courseId}/lessons/${lessonId}/complete`, {
        method: "POST",
      });
      notify("ok", "Lesson progress saved.");
      await load(selectedProfileId);
    } catch (err) {
      notify("err", err instanceof Error ? err.message : "Failed to save progress");
    }
  }

  async function submitReview(e: React.FormEvent) {
    e.preventDefault();
    if (!reviewDraft) return;
    try {
      await apiFetch(`/api/member/bookings/${reviewDraft.bookingId}/review`, {
        method: "POST",
        body: JSON.stringify({ rating: reviewDraft.rating, comment: reviewDraft.comment }),
      });
      setReviewDraft(null);
      notify("ok", "Thank you for rating your counsellor!");
      await load(selectedProfileId);
    } catch (err) {
      notify("err", err instanceof Error ? err.message : "Review failed");
    }
  }

  async function submitTicket(e: React.FormEvent) {
    e.preventDefault();
    try {
      await apiFetch("/api/member/support/tickets", {
        method: "POST",
        body: JSON.stringify(ticketForm),
      });
      setTicketForm({ subject: "", message: "" });
      notify("ok", "Support ticket created.");
      await load(selectedProfileId);
    } catch (err) {
      notify("err", err instanceof Error ? err.message : "Failed to submit ticket");
    }
  }

  if (loading || !data) {
    return (
      <div className="grid min-h-screen place-items-center bg-[#F5F7FB] text-slate-600">
        Loading Disha360 Member Workspace...
      </div>
    );
  }

  const latestPsych = data.reports.find((r) => r.kind === "PSYCHOMETRIC" && r.result);

  return (
    <PortalShell
      user={data.user}
      notifications={data.notifications}
      activeTab={tab}
      onTabChange={setTab}
      onUserUpdated={() => void load(selectedProfileId)}
      title={`Welcome, ${data.user.fullName || data.user.mobile}`}
      subtitle="Guardian Workspace · Manage team members, assignments, reports & counselling"
      tabs={[
        { id: "home", label: "Overview & Team", icon: <Home className="h-4 w-4" /> },
        { id: "tests", label: "Assignments & Cart", icon: <ClipboardList className="h-4 w-4" />, badge: data.cartItems.length || undefined },
        { id: "reports", label: "Reports & Insights", icon: <FileText className="h-4 w-4" />, badge: data.reports.length },
        { id: "counselling", label: "1:1 Counselling", icon: <Video className="h-4 w-4" />, badge: data.bookings.length },
        { id: "courses", label: "Learning Hub", icon: <BookOpen className="h-4 w-4" /> },
        { id: "referrals", label: "Referrals & Rewards", icon: <Gift className="h-4 w-4" /> },
        { id: "orders", label: "Orders & Privacy", icon: <Receipt className="h-4 w-4" /> },
      ]}
      headerActions={
        <div className="flex items-center gap-2">
          <select
            aria-label="Active team member profile"
            value={selectedProfileId}
            onChange={(e) => setSelectedProfileId(e.target.value)}
            className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-slate-800 outline-none focus:border-teal-600"
          >
            {data.profiles.map((p) => (
              <option key={p.id} value={p.id}>
                {p.fullName} ({p.formerGuardianUserId ? "Upgraded · Access Retained" : p.relationship})
              </option>
            ))}
          </select>
          <button
            type="button"
            onClick={() => setShowAddFamily(true)}
            className="inline-flex items-center gap-1 rounded-xl bg-teal-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-teal-500"
          >
            <UserPlus className="h-3.5 w-3.5" /> <span className="hidden sm:inline">Add Member</span>
          </button>
        </div>
      }
    >
      {toast && (
        <div
          className={`mb-5 flex items-center justify-between rounded-2xl border px-4 py-3 text-sm font-semibold ${
            toast.type === "ok"
              ? "border-emerald-200 bg-emerald-50 text-emerald-800"
              : "border-red-200 bg-red-50 text-red-800"
          }`}
        >
          <span>{toast.msg}</span>
        </div>
      )}

      {/* TAB: HOME OVERVIEW */}
      {tab === "home" && (
        <div className="space-y-6">
          {/* Active Coupons Banner */}
          {data.activeCoupons.length > 0 && (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-gradient-to-r from-[#0F213A] via-[#143356] to-[#0D9488] px-5 py-4 text-white shadow-md">
              <div className="flex items-center gap-3">
                <span className="grid h-9 w-9 place-items-center rounded-xl bg-amber-400 text-slate-950">
                  <Tag className="h-4 w-4" />
                </span>
                <div>
                  <div className="text-xs font-bold uppercase tracking-wider text-amber-300">
                    Active Offers for {data.activeProfile?.fullName}
                  </div>
                  <div className="text-sm font-medium">
                    Use <code className="rounded bg-white/15 px-1.5 py-0.5 font-bold text-amber-200">DISHA20</code> for 20% off or{" "}
                    <code className="rounded bg-white/15 px-1.5 py-0.5 font-bold text-amber-200">DISHA100FREE</code> to test sandbox free unlock.
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setTab("tests")}
                className="rounded-xl bg-white px-4 py-2 text-xs font-bold text-slate-900 hover:bg-slate-100"
              >
                Explore Assessments
              </button>
            </div>
          )}

          {/* Top Grid */}
          <div className="grid gap-5 lg:grid-cols-3">
            {/* Profile Completion Card */}
            <div className="card-smooth rounded-2xl border border-slate-200/80 bg-white p-6 shadow-sm flex items-center gap-5">
              <RingGauge value={data.profileCompletionPct} size={92} color="#0D9488" sublabel="Profile" />
              <div className="min-w-0">
                <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-slate-600">
                  {data.activeProfile?.ageBand.replace("_", " ")}
                </span>
                <h2 className="mt-1.5 truncate text-lg font-bold text-slate-900">
                  {data.activeProfile?.fullName}
                </h2>
                <p className="text-xs text-slate-500">
                  {data.activeProfile?.educationLevel} · {data.profiles.length} family profile(s)
                </p>
                {data.activeProfile?.isMinor && (
                  <p className="mt-1.5 inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700">
                    <Shield className="h-3 w-3" /> Guardian Consent Verified
                  </p>
                )}
              </div>
            </div>

            {/* Top 3 Strengths */}
            <div className="card-smooth rounded-2xl border border-slate-200/80 bg-white p-6 shadow-sm">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold uppercase tracking-wider text-slate-500">
                  Your Top 3 Strengths
                </h3>
                <Sparkles className="h-4 w-4 text-amber-500" />
              </div>
              {data.topStrengths.length > 0 ? (
                <div className="mt-4 space-y-2.5">
                  {data.topStrengths.map((s) => (
                    <div key={s.key} className="flex items-center justify-between text-sm">
                      <span className="font-semibold text-slate-800">
                        #{s.rank} {s.label}
                      </span>
                      <span className="rounded-full bg-teal-50 px-2.5 py-0.5 text-xs font-bold text-teal-700">
                        {s.percent.toFixed(1)}%
                      </span>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="mt-4 text-xs text-slate-500">
                  Complete a Psychometric assessment for {data.activeProfile?.fullName} to reveal top strengths.
                </div>
              )}
            </div>

            {/* Next Counselling / Continue Card */}
            <div className="card-smooth rounded-2xl border border-slate-200/80 bg-white p-6 shadow-sm flex flex-col justify-between">
              <div>
                <h3 className="text-sm font-bold uppercase tracking-wider text-slate-500">
                  Counselling &amp; Activity
                </h3>
                {data.incompleteSessions.length > 0 ? (
                  <div className="mt-3 rounded-xl border border-amber-200 bg-amber-50 p-3">
                    <div className="text-xs font-bold text-amber-800">Continue where you left off</div>
                    <button
                      type="button"
                      onClick={() => {
                        const s = data.incompleteSessions[0];
                        localStorage.setItem("k360-session", JSON.stringify({ id: s.id, token: s.token }));
                        router.push("/assessment");
                      }}
                      className="mt-2 rounded-lg bg-amber-500 px-3 py-1.5 text-xs font-bold text-slate-950"
                    >
                      Resume Test
                    </button>
                  </div>
                ) : data.bookings[0] ? (
                  <div className="mt-3">
                    <div className="text-sm font-bold text-slate-900">{data.bookings[0].counsellorName}</div>
                    <div className="text-xs text-slate-500">
                      {fmtDate(data.bookings[0].startsAt)} · {data.bookings[0].status}
                    </div>
                  </div>
                ) : (
                  <p className="mt-3 text-xs text-slate-500">No upcoming counselling session booked yet.</p>
                )}
              </div>
              <button
                type="button"
                onClick={() => setTab("counselling")}
                className="mt-4 w-full rounded-xl border border-slate-200 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50"
              >
                Manage Counselling Sessions
              </button>
            </div>
          </div>

          {/* Interactive Intelligence Radar + Recent Reports */}
          <div className="grid gap-6 lg:grid-cols-2">
            <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-sm">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-base font-bold text-slate-900">Multiple Intelligence Profile</h3>
                  <p className="text-xs text-slate-500">Interactive 8-dimension radar for {data.activeProfile?.fullName}</p>
                </div>
                <button
                  type="button"
                  onClick={() => setTab("reports")}
                  className="text-xs font-bold text-teal-600 hover:underline"
                >
                  Full Report
                </button>
              </div>
              <div className="mt-4 flex justify-center">
                {latestPsych?.result ? (
                  <RadarChart
                    data={latestPsych.result.multipleIntelligences.map((m) => ({
                      label: m.label,
                      value: m.percent,
                    }))}
                    maxVal={18}
                  />
                ) : (
                  <div className="py-12 text-center text-xs text-slate-400">
                    No psychometric score snapshot yet for this profile.
                  </div>
                )}
              </div>
            </div>

            {/* Team Members & Account Upgrade View */}
            <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-sm">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-base font-bold text-slate-900">Guardian Team &amp; Account Upgrades</h3>
                  <p className="text-xs text-slate-500">Manage family, friends &amp; students or upgrade a member to an independent account</p>
                </div>
                <Users className="h-4 w-4 text-teal-600" />
              </div>
              <div className="mt-4 space-y-3">
                {data.profiles.map((p) => {
                  const comp = data.familyComparison.find((f) => f.profileId === p.id);
                  return (
                    <div key={p.id} className="rounded-xl border border-slate-100 bg-slate-50/70 p-3.5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <span className="text-sm font-bold text-slate-900">{p.fullName}</span>
                          <span className="ml-2 text-xs text-slate-500">({p.relationship} · {p.educationLevel})</span>
                          {p.formerGuardianUserId && (
                            <span className="ml-2 rounded-full bg-indigo-50 px-2 py-0.5 text-[10px] font-bold text-indigo-700">
                              Individual Account · Access Retained
                            </span>
                          )}
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="rounded-full bg-white px-2 py-0.5 text-[10px] font-bold text-slate-600 border border-slate-200">
                            {p.ageBand}
                          </span>
                          {p.relationship !== "SELF" && !p.formerGuardianUserId && (
                            <button
                              type="button"
                              onClick={() => setUpgradeTarget({ id: p.id, fullName: p.fullName })}
                              className="inline-flex items-center gap-1 rounded-lg border border-indigo-200 bg-indigo-50 px-2.5 py-1 text-[11px] font-bold text-indigo-700 hover:bg-indigo-100"
                            >
                              <UserCheck className="h-3 w-3" /> Upgrade to Individual
                            </button>
                          )}
                        </div>
                      </div>
                      {comp && comp.topStrengths.length > 0 ? (
                        <div className="mt-2 flex flex-wrap gap-1.5">
                          {comp.topStrengths.map((s) => (
                            <span key={s.label} className="rounded-lg bg-teal-50 px-2 py-0.5 text-[11px] font-semibold text-teal-800">
                              {s.label} ({s.percent.toFixed(1)}%)
                            </span>
                          ))}
                        </div>
                      ) : (
                        <p className="mt-1.5 text-xs text-slate-400">Assessment not yet taken</p>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB: ASSIGNMENTS, CART & TEST LINKS */}
      {tab === "tests" && (
        <div className="space-y-6">
          {/* Guardian Cart */}
          {data.cartItems.length > 0 && (
            <div className="rounded-2xl border-2 border-teal-500/40 bg-white p-6 shadow-sm space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <ShoppingCart className="h-5 w-5 text-teal-600" />
                  <h3 className="text-base font-bold text-slate-900">
                    Guardian Cart ({data.cartItems.length} item{data.cartItems.length > 1 ? "s" : ""})
                  </h3>
                </div>
                <div className="flex items-center gap-2">
                  <input
                    value={couponInput}
                    onChange={(e) => setCouponInput(e.target.value)}
                    placeholder="Coupon (e.g. DISHA20)"
                    className="rounded-xl border border-slate-300 px-3 py-1.5 text-xs font-bold uppercase"
                  />
                  <button
                    type="button"
                    onClick={checkoutCart}
                    className="rounded-xl bg-[#0F213A] px-4 py-2 text-xs font-bold text-white hover:bg-[#173258]"
                  >
                    Checkout Cart (Sandbox)
                  </button>
                </div>
              </div>
              <div className="space-y-2">
                {data.cartItems.map((ci) => {
                  const prof = data.profiles.find((p) => p.id === ci.profileId);
                  return (
                    <div key={ci.id} className="flex items-center justify-between rounded-xl bg-slate-50 px-4 py-2.5 text-xs">
                      <div>
                        <span className="font-bold text-slate-900">{ci.title}</span>
                        <span className="ml-2 text-slate-500">for {prof?.fullName || "Member"}</span>
                      </div>
                      <div className="flex items-center gap-3">
                        <span className="font-bold text-slate-900">{inr(ci.pricePaise)}</span>
                        <button type="button" onClick={() => removeFromCart(ci.id)} className="text-red-500 hover:text-red-700" aria-label="Remove cart item">
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Purchased Test Assignment Links (Guardian OTP Gated) */}
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-base font-bold text-slate-900">
                  Team Assignment Access Links ({data.activeProfile?.fullName})
                </h3>
                <p className="text-xs text-slate-500">
                  Share the unique link with your team member. OTP will be sent to your Guardian mobile for verification.
                </p>
              </div>
              <Link2 className="h-4 w-4 text-teal-600" />
            </div>
            <div className="mt-4 space-y-2.5">
              {data.testAssignments.length === 0 ? (
                <p className="text-xs text-slate-400">No assignments purchased for this member yet. Add a test below.</p>
              ) : (
                data.testAssignments.map((asg) => {
                  const link = `${typeof window !== "undefined" ? window.location.origin : ""}/take-test/${asg.accessCode}`;
                  return (
                    <div key={asg.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-100 bg-slate-50 p-3.5 text-xs">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-slate-900">{asg.testTitle}</span>
                          <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${asg.status === "COMPLETED" ? "bg-emerald-100 text-emerald-800" : "bg-amber-100 text-amber-800"}`}>
                            {asg.status}
                          </span>
                        </div>
                        <div className="mt-1 font-mono text-[11px] text-teal-700">/take-test/{asg.accessCode}</div>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            void navigator.clipboard?.writeText(link);
                            notify("ok", "Unique test link copied!");
                          }}
                          className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 font-bold text-slate-700"
                        >
                          <Copy className="h-3 w-3" /> Copy Link
                        </button>
                        <a
                          href={`/take-test/${asg.accessCode}`}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 rounded-lg bg-[#0F213A] px-2.5 py-1.5 font-bold text-white"
                        >
                          <ExternalLink className="h-3 w-3" /> Open Member Link
                        </a>
                        {asg.status === "COMPLETED" && (
                          <button
                            type="button"
                            onClick={() => {
                              setSelectedAssignmentId(asg.id);
                              setCategoryFilter(asg.categoryIds[0] || "");
                              setTab("counselling");
                            }}
                            className="rounded-lg bg-teal-600 px-2.5 py-1.5 font-bold text-white"
                          >
                            Book Category Counsellor
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>

          <div className="grid gap-5 md:grid-cols-3">
            {data.tests.map((test) => {
              const eligible = data.activeProfile ? test.ageBands.includes(data.activeProfile.ageBand) : true;
              const testCats = data.categories.filter((c) => test.categoryIds?.includes(c.id));
              return (
                <div key={test.id} className="card-smooth flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
                  <div>
                    <div className="flex items-center justify-between">
                      <span className="rounded-full bg-teal-50 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-teal-700">
                        {test.category}
                      </span>
                      <span className="text-sm font-extrabold text-slate-900">{inr(test.pricePaise)}</span>
                    </div>
                    <h3 className="mt-3 text-lg font-bold text-slate-900">{test.title}</h3>
                    <p className="mt-2 text-xs leading-relaxed text-slate-600">{test.description}</p>
                    {testCats.length > 0 && (
                      <div className="mt-2.5 flex flex-wrap gap-1">
                        {testCats.map((cat) => (
                          <span key={cat.id} className="rounded-md bg-indigo-50 px-2 py-0.5 text-[10px] font-bold text-indigo-700">
                            {cat.name}
                          </span>
                        ))}
                      </div>
                    )}
                    <ul className="mt-3 space-y-1 text-xs text-slate-600">
                      {test.benefits.map((b) => (
                        <li key={b} className="flex items-start gap-1.5">
                          <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-teal-600" />
                          <span>{b}</span>
                        </li>
                      ))}
                    </ul>
                    <div className="mt-4 flex flex-wrap gap-2 text-[11px] font-semibold text-slate-500">
                      <span className="rounded-lg bg-slate-100 px-2 py-1">{test.questionCount} Qs</span>
                      <span className="rounded-lg bg-slate-100 px-2 py-1">{test.durationMinutes} min</span>
                      <span className="rounded-lg bg-slate-100 px-2 py-1">{test.ageBands.join(", ")}</span>
                    </div>
                  </div>

                  <div className="mt-5 space-y-2 border-t border-slate-100 pt-4">
                    {!eligible ? (
                      <div className="flex items-center gap-2 rounded-xl bg-amber-50 px-3 py-2 text-xs font-semibold text-amber-800">
                        <Lock className="h-3.5 w-3.5" /> Age band mismatch for {data.activeProfile?.fullName}
                      </div>
                    ) : (
                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={() => addToCart("TEST", test.id)}
                          className="flex-1 rounded-xl border border-slate-300 py-2.5 text-xs font-bold text-slate-700 hover:bg-slate-50"
                        >
                          + Add to Cart
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setCheckoutItem({
                              itemType: "TEST",
                              referenceId: test.id,
                              title: test.title,
                              pricePaise: test.pricePaise,
                            })
                          }
                          className="flex-1 rounded-xl bg-[#0F213A] py-2.5 text-xs font-bold text-white hover:bg-[#173258]"
                        >
                          Buy Now
                        </button>
                        <button
                          type="button"
                          onClick={() => startAssessmentForProfile(test.slug)}
                          className="rounded-xl border border-teal-600 px-3 py-2.5 text-xs font-bold text-teal-700 hover:bg-teal-50"
                        >
                          Attempt
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          <h3 className="text-lg font-bold text-slate-900">Value Bundles &amp; Family Plans</h3>
          <div className="grid gap-5 md:grid-cols-2">
            {data.plans.map((plan) => (
              <div key={plan.id} className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between">
                    <span className="rounded-full bg-amber-50 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-amber-700">
                      {plan.planType.replace("_", " ")}
                    </span>
                    <span className="text-xl font-extrabold text-slate-900">{inr(plan.pricePaise)}</span>
                  </div>
                  <h4 className="mt-3 text-lg font-bold text-slate-900">{plan.name}</h4>
                  <p className="mt-1.5 text-xs text-slate-600">{plan.description}</p>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    setCheckoutItem({
                      itemType: "PLAN",
                      referenceId: plan.id,
                      title: plan.name,
                      pricePaise: plan.pricePaise,
                    })
                  }
                  className="mt-4 w-full rounded-xl bg-teal-600 py-2.5 text-xs font-bold text-white hover:bg-teal-500"
                >
                  Select Plan (Sandbox Checkout)
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB: REPORTS & INSIGHTS */}
      {tab === "reports" && (
        <div className="space-y-6">
          <div className="grid gap-5 md:grid-cols-2">
            {data.reports.map((rep) => (
              <div key={rep.id} className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="rounded-full bg-slate-900 px-2.5 py-0.5 text-[10px] font-bold text-white">
                        Version {rep.versionNumber}
                      </span>
                      {rep.includesRemarks && (
                        <span className="rounded-full bg-teal-50 px-2.5 py-0.5 text-[10px] font-bold text-teal-700">
                          Includes Counsellor Remarks
                        </span>
                      )}
                    </div>
                    <h3 className="mt-2 text-lg font-bold text-slate-900">
                      {rep.kind === "PSYCHOMETRIC" ? "Psychometric Discovery Report" : "Learning Styles (VAK) Report"}
                    </h3>
                    <p className="text-xs text-slate-500">
                      {rep.studentName} · Generated {fmtDate(rep.createdAt)}
                    </p>
                  </div>
                  <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-[10px] font-bold text-emerald-700">
                    {rep.status}
                  </span>
                </div>

                {rep.counsellorRemarks && (
                  <div className="mt-4 rounded-xl border border-teal-100 bg-teal-50/60 p-3.5 text-xs">
                    <div className="font-bold text-teal-900">
                      Remarks by {rep.counsellorRemarks.counsellorName}
                    </div>
                    <p className="mt-1 text-slate-700">{rep.counsellorRemarks.summary}</p>
                    <p className="mt-1.5 whitespace-pre-line font-medium text-slate-800">
                      {rep.counsellorRemarks.actionPlan}
                    </p>
                  </div>
                )}

                <div className="mt-5 flex flex-wrap gap-2">
                  {rep.kind === "PSYCHOMETRIC" && (
                    <a
                      target="_blank"
                      rel="noreferrer"
                      href={`${API_URL}/api/reports/${rep.id}/preview?token=${encodeURIComponent(rep.token)}`}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-3.5 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50"
                    >
                      <ExternalLink className="h-3.5 w-3.5" /> Preview HTML
                    </a>
                  )}
                  <a
                    href={`${API_URL}/api/reports/${rep.id}/download?token=${encodeURIComponent(rep.token)}`}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-[#0F213A] px-3.5 py-2 text-xs font-bold text-white hover:bg-[#173258]"
                  >
                    <Download className="h-3.5 w-3.5" /> Download PDF
                  </a>
                  <button
                    type="button"
                    onClick={() => toggleShare(rep.id, !rep.shareEnabled)}
                    className={`inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-bold ${
                      rep.shareEnabled
                        ? "border-teal-300 bg-teal-50 text-teal-800"
                        : "border-slate-200 text-slate-600 hover:bg-slate-50"
                    }`}
                  >
                    <Share2 className="h-3.5 w-3.5" />
                    {rep.shareEnabled ? "Share Active" : "Enable Share Link"}
                  </button>
                </div>
              </div>
            ))}
          </div>

          {latestPsych?.result && (
            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
              <h3 className="text-base font-bold text-slate-900">Top Career Cluster Matches</h3>
              <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                {latestPsych.result.careerRecommendations.slice(0, 8).map((c) => (
                  <div key={c.career} className="rounded-xl border border-slate-100 bg-slate-50 p-3.5">
                    <div className="flex items-center justify-between text-xs font-bold text-teal-700">
                      <span>#{c.rank}</span>
                      <span>{c.score.toFixed(1)}%</span>
                    </div>
                    <div className="mt-1 text-sm font-bold text-slate-900">{c.career}</div>
                    <div className="text-[11px] text-slate-500">{c.category}</div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* TAB: COUNSELLING */}
      {tab === "counselling" && (
        <div className="space-y-6">
          {/* Category Filter + Completed Assignment Selector */}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-500">Filter by Category:</span>
              <button
                type="button"
                onClick={() => setCategoryFilter("")}
                className={`rounded-xl px-3 py-1.5 text-xs font-bold ${!categoryFilter ? "bg-[#0F213A] text-white" : "bg-slate-100 text-slate-700"}`}
              >
                All Domains
              </button>
              {data.categories.map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setCategoryFilter(cat.id)}
                  className={`rounded-xl px-3 py-1.5 text-xs font-bold ${categoryFilter === cat.id ? "bg-teal-600 text-white" : "bg-slate-100 text-slate-700"}`}
                >
                  {cat.name}
                </button>
              ))}
            </div>
            {data.testAssignments.some((a) => a.status === "COMPLETED") && (
              <select
                value={selectedAssignmentId}
                onChange={(e) => {
                  setSelectedAssignmentId(e.target.value);
                  const found = data.testAssignments.find((a) => a.id === e.target.value);
                  if (found?.categoryIds[0]) setCategoryFilter(found.categoryIds[0]);
                }}
                className="rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700"
              >
                <option value="">Link Completed Assessment (Optional)</option>
                {data.testAssignments
                  .filter((a) => a.status === "COMPLETED")
                  .map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.testTitle} ({a.memberName})
                    </option>
                  ))}
              </select>
            )}
          </div>

          {/* 5-Minute Temporary Slot Hold Banner */}
          {heldSlot && (
            <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border-2 border-amber-400 bg-amber-50 p-5 shadow-md">
              <div>
                <div className="text-xs font-bold uppercase tracking-wider text-amber-800">
                  Slot Temporarily Reserved ({Math.floor(holdSecondsLeft / 60)}:
                  {String(holdSecondsLeft % 60).padStart(2, "0")} remaining)
                </div>
                <div className="mt-1 text-sm font-bold text-slate-900">
                  {heldSlot.counsellorName} · {new Date(heldSlot.startsAt).toLocaleString("en-IN")}
                </div>
                <p className="text-xs text-slate-600">
                  No other user can book this slot during your 5-minute reservation. Confirm to send the invitation.
                </p>
              </div>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={async () => {
                    await apiFetch(`/api/member/slots/${heldSlot.slotId}/release`, { method: "POST" }).catch(() => undefined);
                    setHeldSlot(null);
                    void load(selectedProfileId);
                  }}
                  className="rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-bold text-slate-700"
                >
                  Release
                </button>
                <button
                  type="button"
                  onClick={() => bookSlot(heldSlot.counsellorId, heldSlot.slotId)}
                  className="rounded-xl bg-teal-600 px-5 py-2 text-xs font-bold text-white hover:bg-teal-500"
                >
                  Confirm &amp; Send Invitation
                </button>
              </div>
            </div>
          )}

          <div className="grid gap-5 lg:grid-cols-2">
            {data.counsellors
              .filter((c) => !categoryFilter || c.categoryIds.includes(categoryFilter))
              .map((c) => (
                <div key={c.id} className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <div className="flex items-center gap-2">
                        <h3 className="text-lg font-bold text-slate-900">{c.displayName}</h3>
                        <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-[10px] font-bold text-amber-800">
                          {c.tier}
                        </span>
                        {c.isAttributed && (
                          <span className="rounded-full bg-teal-100 px-2.5 py-0.5 text-[10px] font-bold text-teal-800">
                            Your Counsellor
                          </span>
                        )}
                      </div>
                      <p className="text-xs font-medium text-slate-500">{c.qualifications}</p>
                    </div>
                    <div className="text-right">
                      <div className="inline-flex items-center gap-1 text-sm font-bold text-slate-900">
                        <Star className="h-4 w-4 fill-amber-400 text-amber-400" /> {c.averageRating}
                      </div>
                      <div className="text-[11px] text-slate-400">{c.reviewCount} reviews</div>
                    </div>
                  </div>
                  <p className="mt-3 text-xs leading-relaxed text-slate-600">{c.bio}</p>
                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {c.categories?.map((cat) => (
                      <span key={cat.id} className="rounded-lg bg-indigo-50 px-2.5 py-1 text-[11px] font-bold text-indigo-700">
                        {cat.name}
                      </span>
                    ))}
                  </div>
                  <div className="mt-4 border-t border-slate-100 pt-4">
                    <div className="text-xs font-bold uppercase tracking-wider text-slate-500">
                      Active Slots ({c.availableSlots.length}) · Click to Reserve 5 Min
                    </div>
                    <div className="mt-2.5 flex flex-wrap gap-2">
                      {c.availableSlots.length === 0 ? (
                        <span className="text-xs text-slate-400">No active open slots currently</span>
                      ) : (
                        c.availableSlots.map((slot) => (
                          <button
                            key={slot.id}
                            type="button"
                            onClick={() => holdSlot(c.id, c.displayName, slot)}
                            className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-bold transition ${
                              heldSlot?.slotId === slot.id
                                ? "border-amber-400 bg-amber-100 text-amber-900"
                                : "border-teal-200 bg-teal-50/70 text-teal-800 hover:bg-teal-600 hover:text-white"
                            }`}
                          >
                            <Calendar className="h-3.5 w-3.5" />
                            {new Date(slot.startsAt).toLocaleString("en-IN", {
                              day: "numeric",
                              month: "short",
                              hour: "2-digit",
                              minute: "2-digit",
                            })}
                          </button>
                        ))
                      )}
                    </div>
                  </div>
                </div>
              ))}
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <h3 className="text-base font-bold text-slate-900">Your Counselling Invitations &amp; Sessions</h3>
            <div className="mt-4 space-y-3">
              {data.bookings.map((b) => (
                <div key={b.id} className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-slate-100 bg-slate-50 p-4">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-slate-900">{b.counsellorName}</span>
                      {b.memberName && <span className="text-xs text-slate-500">for {b.memberName}</span>}
                      <span className="rounded-full bg-white px-2.5 py-0.5 text-[10px] font-bold text-slate-700 border">
                        {b.status}
                      </span>
                    </div>
                    <div className="mt-1 text-xs text-slate-500">{new Date(b.startsAt).toLocaleString("en-IN")}</div>
                    {b.rejectionReason && (
                      <div className="mt-1 text-xs text-red-600">Declined: {b.rejectionReason}</div>
                    )}
                  </div>
                  <div className="flex items-center gap-2">
                    {b.meetingLink ? (
                      <a
                        href={b.meetingLink}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1.5 rounded-xl bg-teal-600 px-3.5 py-2 text-xs font-bold text-white"
                      >
                        <Video className="h-3.5 w-3.5" /> Join Google Meet
                      </a>
                    ) : (
                      <span className="rounded-xl bg-slate-200/70 px-3 py-2 text-xs font-semibold text-slate-600">
                        {b.status === "PENDING_COUNSELLOR"
                          ? "Awaiting Counsellor Acceptance"
                          : b.status === "ACCEPTED"
                            ? "Accepted · Meet link pending"
                            : "No Meet link"}
                      </span>
                    )}
                    {b.status === "COMPLETED" && !b.rating && (
                      <button
                        type="button"
                        onClick={() => setReviewDraft({ bookingId: b.id, rating: 5, comment: "" })}
                        className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-bold text-slate-700"
                      >
                        Rate Session
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* TAB: LEARNING HUB */}
      {tab === "courses" && (
        <div className="grid gap-5 md:grid-cols-2">
          {data.courses.map((course) => {
            const totalLessons = course.modules.reduce((acc, m) => acc + m.lessons.length, 0);
            const completed = course.enrolment?.completedLessons.length || 0;
            const pct = totalLessons > 0 ? Math.round((completed / totalLessons) * 100) : 0;
            return (
              <div key={course.id} className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
                <div className="flex items-center justify-between">
                  <span className="rounded-full bg-indigo-50 px-2.5 py-1 text-[10px] font-bold uppercase text-indigo-700">
                    {course.category}
                  </span>
                  <span className="text-xs font-bold text-slate-700">
                    {course.pricePaise === 0 ? "Included" : inr(course.pricePaise)}
                  </span>
                </div>
                <h3 className="mt-3 text-lg font-bold text-slate-900">{course.title}</h3>
                <p className="mt-1.5 text-xs text-slate-600">{course.description}</p>

                <div className="mt-4">
                  <div className="flex justify-between text-xs font-semibold text-slate-600">
                    <span>Progress ({completed}/{totalLessons} lessons)</span>
                    <span>{pct}%</span>
                  </div>
                  <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-slate-100">
                    <div className="h-full rounded-full bg-teal-600 transition-all" style={{ width: `${pct}%` }} />
                  </div>
                </div>

                <div className="mt-4 space-y-2">
                  {course.modules.flatMap((m) =>
                    m.lessons.map((lesson) => {
                      const done = course.enrolment?.completedLessons.includes(lesson.id);
                      return (
                        <div
                          key={lesson.id}
                          className="flex items-center justify-between rounded-xl border border-slate-100 bg-slate-50 px-3 py-2 text-xs"
                        >
                          <div>
                            <div className="font-semibold text-slate-800">{lesson.title}</div>
                            <div className="text-[11px] text-slate-500">
                              {lesson.contentType} · {lesson.durationMin} min
                            </div>
                          </div>
                          {done ? (
                            <span className="inline-flex items-center gap-1 font-bold text-emerald-700">
                              <CheckCircle2 className="h-4 w-4" /> Done
                            </span>
                          ) : (
                            <button
                              type="button"
                              onClick={() => completeLesson(course.id, lesson.id)}
                              className="rounded-lg bg-[#0F213A] px-2.5 py-1 font-bold text-white"
                            >
                              Complete
                            </button>
                          )}
                        </div>
                      );
                    }),
                  )}
                </div>

                {course.enrolment?.certificateCode && (
                  <div className="mt-4 flex items-center gap-2 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-xs font-bold text-amber-900">
                    <Award className="h-4 w-4 text-amber-600" />
                    Certificate Earned: {course.enrolment.certificateCode}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* TAB: REFERRALS & REWARDS (Requirement 9) */}
      {tab === "referrals" && (
        <div className="space-y-6">
          <div className="grid gap-5 md:grid-cols-3">
            <div className="rounded-2xl bg-[#0F213A] p-6 text-white shadow-sm">
              <div className="text-xs font-bold uppercase tracking-wider text-teal-300">Your Referral Code</div>
              <div className="mt-2 font-mono text-2xl font-extrabold">{data.referralInfo.referralCode}</div>
              <button
                type="button"
                onClick={() => {
                  void navigator.clipboard?.writeText(data.referralInfo.referralCode);
                  notify("ok", "Referral code copied!");
                }}
                className="mt-3 inline-flex items-center gap-1.5 rounded-xl bg-teal-500 px-3.5 py-2 text-xs font-bold text-slate-950"
              >
                <Copy className="h-3.5 w-3.5" /> Share Code
              </button>
            </div>
            <div className="rounded-2xl border border-amber-200 bg-amber-50/70 p-6">
              <div className="text-xs font-bold uppercase text-amber-800">Pending Lien Earnings</div>
              <div className="mt-2 text-2xl font-extrabold text-slate-900">{inr(data.referralInfo.wallet.lienBalancePaise)}</div>
              <div className="mt-1 text-xs text-slate-600">{data.referralInfo.referredUsersCount} referred user(s)</div>
            </div>
            <div className="rounded-2xl border border-emerald-200 bg-emerald-50/70 p-6">
              <div className="text-xs font-bold uppercase text-emerald-800">Main Withdrawable Balance</div>
              <div className="mt-2 text-2xl font-extrabold text-slate-900">{inr(data.referralInfo.wallet.mainBalancePaise)}</div>
              <div className="mt-1 text-xs text-slate-600">Lifetime {inr(data.referralInfo.wallet.lifetimePaise)}</div>
            </div>
          </div>

          <div className="grid gap-6 lg:grid-cols-2">
            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
              <h3 className="text-base font-bold text-slate-900">Step-Down Referral Commission Structure</h3>
              <p className="mt-1 text-xs text-slate-500">Commission steps down per qualifying transaction of each referred user until reaching the fixed floor.</p>
              <div className="mt-4 space-y-2">
                {data.referralInfo.slabs.map((slab, idx) => (
                  <div key={slab.transactionFrom} className="flex items-center justify-between rounded-xl bg-slate-50 px-4 py-2.5 text-xs font-semibold">
                    <span>
                      {idx === data.referralInfo.slabs.length - 1
                        ? `Transaction #${slab.transactionFrom}+ onwards (Fixed Floor)`
                        : `Transaction #${slab.transactionFrom}`}
                    </span>
                    <span className="rounded-full bg-teal-50 px-2.5 py-0.5 font-bold text-teal-800">{slab.percent}%</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
              <h3 className="text-base font-bold text-slate-900">Referral Commission History</h3>
              <div className="mt-4 space-y-2">
                {data.referralInfo.transactions.length === 0 ? (
                  <p className="text-xs text-slate-400">No referral transactions yet.</p>
                ) : (
                  data.referralInfo.transactions.map((t) => (
                    <div key={t.id} className="flex items-center justify-between rounded-xl bg-slate-50 px-3.5 py-2.5 text-xs">
                      <div>
                        <div className="font-bold text-slate-900">{t.orderNumber} (Tx #{t.transactionNumber})</div>
                        <div className="text-slate-500">{t.commissionPct}% · {t.status}</div>
                      </div>
                      <span className="font-bold text-emerald-700">+{inr(t.commissionPaise)}</span>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB: ORDERS, PRIVACY & SUPPORT */}
      {tab === "orders" && (
        <div className="grid gap-6 lg:grid-cols-2">
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <h3 className="text-base font-bold text-slate-900">Orders &amp; GST Invoices</h3>
            <div className="mt-4 space-y-3">
              {data.orders.map((ord) => (
                <div key={ord.id} className="rounded-xl border border-slate-100 bg-slate-50 p-4 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-slate-900">{ord.orderNumber}</span>
                    <span className="rounded-full bg-emerald-50 px-2 py-0.5 font-bold text-emerald-700">
                      {ord.status}
                    </span>
                  </div>
                  <div className="mt-1 text-slate-500">
                    Invoice: {ord.invoiceNumber || "Pending"} · Total {inr(ord.totalPaise)} (incl. GST {inr(ord.taxPaise)})
                  </div>
                  {ord.couponCode && (
                    <div className="mt-1 font-semibold text-teal-700">
                      Coupon {ord.couponCode}: -{inr(ord.discountPaise)}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>

          <div className="space-y-6">
            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
              <h3 className="text-base font-bold text-slate-900">DPDP Privacy &amp; Guardian Consent</h3>
              <p className="mt-1 text-xs text-slate-500">
                Download your personal &amp; family records or inspect verified minor consent timestamps.
              </p>
              <a
                href={`${API_URL}/api/member/privacy/export`}
                onClick={async (e) => {
                  e.preventDefault();
                  const exported = await apiFetch("/api/member/privacy/export");
                  const blob = new Blob([JSON.stringify(exported, null, 2)], { type: "application/json" });
                  const url = URL.createObjectURL(blob);
                  const a = document.createElement("a");
                  a.href = url;
                  a.download = "disha360-my-data.json";
                  a.click();
                }}
                className="mt-3 inline-flex items-center gap-2 rounded-xl border border-slate-300 px-4 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50"
              >
                <Download className="h-3.5 w-3.5" /> Download My Data (JSON)
              </a>
              <div className="mt-4 space-y-2">
                {data.guardianConsents.map((gc) => (
                  <div key={gc.id} className="rounded-xl bg-slate-50 px-3 py-2 text-xs text-slate-600">
                    Consent by <strong>{gc.guardianName}</strong> ({gc.policyVersion}) · {fmtDate(gc.consentedAt)}
                  </div>
                ))}
              </div>
            </div>

            <form onSubmit={submitTicket} className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-3">
              <h3 className="text-base font-bold text-slate-900">Help &amp; Support Ticket</h3>
              <input
                required
                placeholder="Subject"
                value={ticketForm.subject}
                onChange={(e) => setTicketForm({ ...ticketForm, subject: e.target.value })}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs outline-none focus:border-teal-600"
              />
              <textarea
                required
                rows={3}
                placeholder="Describe your question or issue..."
                value={ticketForm.message}
                onChange={(e) => setTicketForm({ ...ticketForm, message: e.target.value })}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs outline-none focus:border-teal-600"
              />
              <button type="submit" className="rounded-xl bg-[#0F213A] px-4 py-2 text-xs font-bold text-white">
                Submit Ticket
              </button>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: ADD FAMILY MEMBER */}
      {showAddFamily && (
        <div className="fixed inset-0 z-50 grid place-items-center bg-slate-950/60 p-4 backdrop-blur-sm">
          <form onSubmit={addFamilyMember} className="w-full max-w-lg rounded-3xl bg-white p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-slate-900">Add Family Profile</h3>
              <button type="button" onClick={() => setShowAddFamily(false)} className="text-xs font-bold text-slate-400">
                Close
              </button>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <input
                required
                placeholder="Full Name"
                value={familyForm.fullName}
                onChange={(e) => setFamilyForm({ ...familyForm, fullName: e.target.value })}
                className="rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
              <select
                value={familyForm.relationship}
                onChange={(e) => setFamilyForm({ ...familyForm, relationship: e.target.value })}
                className="rounded-xl border border-slate-300 px-3 py-2 text-sm"
              >
                <option value="STUDENT">Student</option>
                <option value="FAMILY">Family Member</option>
                <option value="CHILD">Child</option>
                <option value="FRIEND">Friend</option>
                <option value="SPOUSE">Spouse</option>
                <option value="PARENT">Parent</option>
                <option value="OTHER">Other</option>
              </select>
              <input
                required
                type="date"
                value={familyForm.dateOfBirth}
                onChange={(e) => setFamilyForm({ ...familyForm, dateOfBirth: e.target.value })}
                className="rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
              <input
                required
                placeholder="Class / Level (e.g. Class 8)"
                value={familyForm.educationLevel}
                onChange={(e) => setFamilyForm({ ...familyForm, educationLevel: e.target.value })}
                className="rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
              <input
                placeholder="School / Institution"
                value={familyForm.institution}
                onChange={(e) => setFamilyForm({ ...familyForm, institution: e.target.value })}
                className="rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
              <input
                required
                placeholder="City"
                value={familyForm.city}
                onChange={(e) => setFamilyForm({ ...familyForm, city: e.target.value })}
                className="rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <label className="flex items-start gap-2.5 rounded-xl border border-teal-100 bg-teal-50/50 p-3 text-xs text-slate-700">
              <input
                type="checkbox"
                checked={familyForm.guardianConsentConfirmed}
                onChange={(e) => setFamilyForm({ ...familyForm, guardianConsentConfirmed: e.target.checked })}
                className="mt-0.5 h-4 w-4 accent-teal-600"
              />
              <span>
                As primary account holder / guardian, I provide verifiable consent for under-18 assessment &amp; report processing under DPDP Act 2023.
              </span>
            </label>
            <button type="submit" className="w-full rounded-xl bg-teal-600 py-2.5 text-sm font-bold text-white">
              Save Family Profile
            </button>
          </form>
        </div>
      )}

      {/* MODAL: SANDBOX CHECKOUT */}
      {checkoutItem && (
        <div className="fixed inset-0 z-50 grid place-items-center bg-slate-950/60 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-3xl bg-white p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between">
              <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-[10px] font-bold uppercase text-amber-800">
                Payment Gateway Sandbox
              </span>
              <button type="button" onClick={() => setCheckoutItem(null)} className="text-xs font-bold text-slate-400">
                Cancel
              </button>
            </div>
            <h3 className="text-lg font-bold text-slate-900">{checkoutItem.title}</h3>
            <p className="text-xs text-slate-500">
              Profile: <strong>{data.activeProfile?.fullName}</strong> · Live Razorpay/Cashfree checkout plugs in here once provider keys are configured.
            </p>
            <div className="flex gap-2">
              <input
                value={couponInput}
                onChange={(e) => setCouponInput(e.target.value)}
                placeholder="Coupon code"
                className="flex-1 rounded-xl border border-slate-300 px-3 py-2 text-xs font-bold uppercase"
              />
              <button
                type="button"
                onClick={validateCoupon}
                className="rounded-xl border border-slate-300 px-3 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50"
              >
                Apply
              </button>
            </div>
            {couponPreview && (
              <div className="rounded-xl bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-700">
                {couponPreview.label} · Discount {inr(couponPreview.discountPaise)}
              </div>
            )}
            <div className="rounded-xl bg-slate-50 p-3.5 text-xs space-y-1">
              <div className="flex justify-between">
                <span>Subtotal</span>
                <span>{inr(checkoutItem.pricePaise)}</span>
              </div>
              <div className="flex justify-between text-emerald-700">
                <span>Discount</span>
                <span>-{inr(couponPreview?.discountPaise || 0)}</span>
              </div>
              <div className="flex justify-between">
                <span>GST (18%)</span>
                <span>
                  {inr(Math.round(Math.max(0, checkoutItem.pricePaise - (couponPreview?.discountPaise || 0)) * 0.18))}
                </span>
              </div>
              <div className="flex justify-between border-t border-slate-200 pt-1.5 text-sm font-extrabold text-slate-900">
                <span>Total</span>
                <span>
                  {inr(
                    Math.round(
                      Math.max(0, checkoutItem.pricePaise - (couponPreview?.discountPaise || 0)) * 1.18,
                    ),
                  )}
                </span>
              </div>
            </div>
            <button
              type="button"
              onClick={completeSandboxCheckout}
              className="w-full rounded-xl bg-[#0F213A] py-3 text-sm font-bold text-white hover:bg-[#173258]"
            >
              Simulate Payment Success &amp; Unlock
            </button>
          </div>
        </div>
      )}

      {/* MODAL: UPGRADE TEAM MEMBER TO INDIVIDUAL ACCOUNT (Requirement 6) */}
      {upgradeTarget && (
        <div className="fixed inset-0 z-50 grid place-items-center bg-slate-950/60 p-4 backdrop-blur-sm">
          <form onSubmit={upgradeMember} className="w-full max-w-md rounded-3xl bg-white p-6 shadow-2xl space-y-4">
            <h3 className="text-lg font-bold text-slate-900">Upgrade {upgradeTarget.fullName}</h3>
            <p className="text-xs text-slate-600">
              {upgradeTarget.fullName} will receive an independent Individual &amp; Guardian account while retaining all past assignments, reports, and counselling history. You will also keep full access.
            </p>
            <input
              required
              type="tel"
              placeholder="Member's 10-digit Mobile Number"
              value={upgradeForm.mobile}
              onChange={(e) => setUpgradeForm({ ...upgradeForm, mobile: e.target.value })}
              className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm"
            />
            <input
              type="email"
              placeholder="Member's Email (Optional)"
              value={upgradeForm.email}
              onChange={(e) => setUpgradeForm({ ...upgradeForm, email: e.target.value })}
              className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm"
            />
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setUpgradeTarget(null)} className="px-4 py-2 text-xs font-bold text-slate-500">
                Cancel
              </button>
              <button type="submit" className="rounded-xl bg-indigo-600 px-4 py-2 text-xs font-bold text-white">
                Authorize &amp; Upgrade
              </button>
            </div>
          </form>
        </div>
      )}

      {/* MODAL: REVIEW */}
      {reviewDraft && (
        <div className="fixed inset-0 z-50 grid place-items-center bg-slate-950/60 p-4 backdrop-blur-sm">
          <form onSubmit={submitReview} className="w-full max-w-md rounded-3xl bg-white p-6 shadow-2xl space-y-4">
            <h3 className="text-lg font-bold text-slate-900">Rate Your Counselling Session</h3>
            <div className="flex gap-2">
              {[1, 2, 3, 4, 5].map((n) => (
                <button
                  key={n}
                  type="button"
                  onClick={() => setReviewDraft({ ...reviewDraft, rating: n })}
                  className={`rounded-xl border px-3 py-2 text-sm font-bold ${
                    reviewDraft.rating >= n ? "border-amber-400 bg-amber-50 text-amber-700" : "border-slate-200"
                  }`}
                >
                  ★ {n}
                </button>
              ))}
            </div>
            <textarea
              rows={3}
              placeholder="Share your experience..."
              value={reviewDraft.comment}
              onChange={(e) => setReviewDraft({ ...reviewDraft, comment: e.target.value })}
              className="w-full rounded-xl border border-slate-300 p-3 text-xs"
            />
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setReviewDraft(null)} className="px-4 py-2 text-xs font-bold text-slate-500">
                Cancel
              </button>
              <button type="submit" className="rounded-xl bg-teal-600 px-4 py-2 text-xs font-bold text-white">
                Submit Review
              </button>
            </div>
          </form>
        </div>
      )}
    </PortalShell>
  );
}
