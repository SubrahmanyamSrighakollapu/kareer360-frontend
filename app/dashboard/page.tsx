"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Award,
  BookOpen,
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
  Tag,
  Trash2,
  UserPlus,
  Users,
  Video,
} from "lucide-react";
import { RadarChart, RingGauge } from "../components/Charts";
import { DataTable } from "../components/DataTable";
import { Modal, ModalFooter } from "../components/Modal";
import { PortalShell } from "../components/PortalShell";
import { useToast } from "../components/Toast";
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
    memberCode?: string;
    fullName: string;
    relationship: string;
    dateOfBirth: string;
    ageBand: string;
    educationLevel: string;
    institution?: string;
    city: string;
    country?: string;
    gender?: string;
    profession?: string;
    stream?: string;
    preferredLanguage?: string;
    isMinor: boolean;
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
    counsellingEligible: boolean;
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

interface CounsellingRequestView {
  id: string;
  profileId: string;
  memberName?: string;
  testSlug?: string;
  reason: string;
  status: string;
  adminReviewNote?: string;
  createdAt: string;
  appointment?: {
    id: string;
    targetCounsellorId: string;
    startsAt: string;
    endsAt: string;
    timeZone: string;
    meetingLink?: string;
    status: string;
  };
}

export default function MemberDashboardPage() {
  const router = useRouter();
  const [data, setData] = useState<MemberDashboardData | null>(null);
  const [selectedProfileId, setSelectedProfileId] = useState<string>("");
  const [tab, setTab] = useState("home");
  const [loading, setLoading] = useState(true);
  const toast = useToast();
  const [memberModalOpen, setMemberModalOpen] = useState(false);
  const [counsellingModalOpen, setCounsellingModalOpen] = useState(false);
  const [ticketModalOpen, setTicketModalOpen] = useState(false);
  const [remarksReport, setRemarksReport] = useState<MemberDashboardData["reports"][number] | null>(null);
  const [lessonsCourse, setLessonsCourse] = useState<MemberDashboardData["courses"][number] | null>(null);

  // Add Team Member form state
  const [familyForm, setFamilyForm] = useState({
    fullName: "",
    relationship: "STUDENT",
    dateOfBirth: "2012-06-15",
    educationLevel: "Class 8",
    institution: "",
    city: "Hyderabad",
    guardianConsentConfirmed: true,
  });

  // Counselling request workflow (Spec 10) — Guardian requests, Admin assigns.
  const [counsellingRequests, setCounsellingRequests] = useState<CounsellingRequestView[]>([]);
  const [counsellingForm, setCounsellingForm] = useState({ assignmentId: "", reason: "" });

  // Checkout state
  const [couponInput, setCouponInput] = useState("DISHA20");
  const [checkoutItem, setCheckoutItem] = useState<{
    itemType: "TEST" | "PLAN";
    referenceId: string;
    title: string;
    pricePaise: number;
  } | null>(null);
  const [couponPreview, setCouponPreview] = useState<{ discountPaise: number; label: string } | null>(null);
  const [offers, setOffers] = useState<
    {
      id: string;
      name: string;
      code?: string;
      discountType: "PERCENT" | "FLAT";
      value: number;
      maxDiscountPaise?: number;
      minPurchasePaise: number;
      priority: number;
      stackable: boolean;
    }[]
  >([]);
  const [gstRatePercent, setGstRatePercent] = useState(18);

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

  // Dynamic offers & Admin-configured GST (Spec 9) — refreshed when checkout opens.
  useEffect(() => {
    if (!checkoutItem) return;
    void (async () => {
      try {
        const res = await apiFetch<{ offers: typeof offers; gstRatePercent: number }>("/api/member/offers");
        setOffers(res.offers || []);
        setGstRatePercent(res.gstRatePercent ?? 18);
      } catch {
        setOffers([]);
      }
    })();
  }, [checkoutItem]);

  const loadCounsellingRequests = useCallback(async () => {
    try {
      const res = await apiFetch<{ requests: CounsellingRequestView[] }>("/api/member/counselling/requests");
      setCounsellingRequests(res.requests || []);
    } catch {
      setCounsellingRequests([]);
    }
  }, []);

  useEffect(() => {
    if (tab !== "counselling") return;
    void loadCounsellingRequests();
  }, [tab, loadCounsellingRequests]);

  const eligibleCounsellingAssignments = (data?.testAssignments ?? []).filter(
    (a) =>
      a.status === "COMPLETED" &&
      (data?.tests.find((t) => t.slug === a.testSlug)?.counsellingEligible ?? false),
  );

  function notify(type: "ok" | "err", msg: string) {
    if (type === "ok") toast.success(msg);
    else toast.error(msg);
  }

  async function addFamilyMember(e: React.FormEvent) {
    e.preventDefault();
    try {
      const res = await apiFetch<{ profile: { id: string; fullName: string } }>("/api/member/profiles", {
        method: "POST",
        body: JSON.stringify(familyForm),
      });
      setFamilyForm({
        fullName: "",
        relationship: "STUDENT",
        dateOfBirth: "2012-06-15",
        educationLevel: "Class 8",
        institution: "",
        city: "Hyderabad",
        guardianConsentConfirmed: true,
      });
      notify("ok", `${res.profile.fullName} added to your team.`);
      setMemberModalOpen(false);
      setSelectedProfileId(res.profile.id);
      await load(res.profile.id);
    } catch (err) {
      notify("err", err instanceof Error ? err.message : "Could not add profile");
    }
  }

  async function deactivateMember(profileId: string) {
    try {
      await apiFetch(`/api/member/profiles/${profileId}`, { method: "DELETE" });
      notify("ok", "Member removed from your team.");
      await load(selectedProfileId === profileId ? undefined : selectedProfileId);
    } catch (err) {
      notify("err", err instanceof Error ? err.message : "Could not remove member");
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

  // Mirrors backend resolveOffersForCart for an accurate on-screen preview; the
  // authoritative total is always computed server-side and returned at checkout.
  function resolveOfferPreview(pricePaise: number) {
    const applicable = offers
      .filter((o) => pricePaise >= o.minPurchasePaise)
      .sort((a, b) => b.priority - a.priority || b.value - a.value);
    const applied: typeof offers = [];
    let total = 0;
    for (const o of applicable) {
      if (applied.length > 0 && (!o.stackable || !applied.every((a) => a.stackable))) break;
      let d = o.discountType === "PERCENT" ? Math.round((pricePaise * o.value) / 100) : o.value;
      if (o.maxDiscountPaise !== undefined) d = Math.min(d, o.maxDiscountPaise);
      d = Math.max(0, Math.min(pricePaise, d));
      if (d <= 0) continue;
      applied.push(o);
      total += d;
    }
    return { applied, total: Math.min(total, pricePaise) };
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
      localStorage.setItem("kareer360-session", JSON.stringify({ id: res.sessionId, token: res.accessToken }));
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

  async function submitCounsellingRequest(e: React.FormEvent) {
    e.preventDefault();
    const assignment = data?.testAssignments.find((a) => a.id === counsellingForm.assignmentId);
    if (!assignment) {
      notify("err", "Select a completed assessment to request counselling for.");
      return;
    }
    if (counsellingForm.reason.trim().length < 10) {
      notify("err", "Please describe the reason for counselling (at least 10 characters).");
      return;
    }
    try {
      await apiFetch("/api/member/counselling/requests", {
        method: "POST",
        body: JSON.stringify({
          profileId: assignment.profileId,
          testSlug: assignment.testSlug,
          sessionId: assignment.sessionId,
          reason: counsellingForm.reason.trim(),
        }),
      });
      setCounsellingForm({ assignmentId: "", reason: "" });
      setCounsellingModalOpen(false);
      notify("ok", "Counselling request submitted. Our team will review and assign a counsellor.");
      await loadCounsellingRequests();
    } catch (err) {
      notify("err", err instanceof Error ? err.message : "Could not submit request");
    }
  }

  async function cancelCounsellingRequest(id: string) {
    try {
      await apiFetch(`/api/member/counselling/requests/${id}/cancel`, { method: "POST" });
      notify("ok", "Counselling request cancelled.");
      await loadCounsellingRequests();
    } catch (err) {
      notify("err", err instanceof Error ? err.message : "Could not cancel request");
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
      setTicketModalOpen(false);
      notify("ok", "Support ticket created.");
      await load(selectedProfileId);
    } catch (err) {
      notify("err", err instanceof Error ? err.message : "Failed to submit ticket");
    }
  }

  if (loading || !data) {
    return (
      <div className="grid min-h-screen place-items-center bg-[#F5F7FB] text-slate-600">
        Loading Kareer360 Member Workspace...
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
        { id: "members", label: "Member Management", icon: <Users className="h-4 w-4" />, badge: data.profiles.length },
        { id: "tests", label: "Assignments & Cart", icon: <ClipboardList className="h-4 w-4" />, badge: data.cartItems.length || undefined },
        { id: "reports", label: "Reports & Insights", icon: <FileText className="h-4 w-4" />, badge: data.reports.length },
        { id: "counselling", label: "1:1 Counselling", icon: <Video className="h-4 w-4" />, badge: data.bookings.length + counsellingRequests.length },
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
                {p.fullName} ({p.relationship})
              </option>
            ))}
          </select>
          <button
            type="button"
            onClick={() => setTab("members")}
            className="inline-flex items-center gap-1 rounded-xl bg-teal-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-teal-500"
          >
            <UserPlus className="h-3.5 w-3.5" /> <span className="hidden sm:inline">Manage Members</span>
          </button>
        </div>
      }
    >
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
                        localStorage.setItem("kareer360-session", JSON.stringify({ id: s.id, token: s.token }));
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

            {/* Team Members View */}
            <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-sm">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-base font-bold text-slate-900">Guardian Team</h3>
                  <p className="text-xs text-slate-500">Manage family, friends &amp; students</p>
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
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="rounded-full bg-white px-2 py-0.5 text-[10px] font-bold text-slate-600 border border-slate-200">
                            {p.ageBand}
                          </span>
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

      {/* TAB: MEMBER MANAGEMENT */}
      {tab === "members" && (
        <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-sm">
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-base font-bold text-slate-900">Team Members ({data.profiles.length})</h3>
              <p className="text-xs text-slate-500">
                All profiles linked to your Guardian account. Members have no login — you manage assessments &amp; counselling on their behalf.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setMemberModalOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-teal-600 px-4 py-2 text-xs font-bold text-white hover:bg-teal-500"
            >
              <UserPlus className="h-4 w-4" /> Add Member
            </button>
          </div>
          <DataTable
            rows={data.profiles}
            getRowKey={(p) => p.id}
            searchableText={(p) => `${p.fullName} ${p.relationship} ${p.memberCode ?? ""} ${p.city} ${p.educationLevel}`}
            searchPlaceholder="Search members…"
            emptyMessage="No members yet."
            emptyHint="Use “Add Member” to create your first profile."
            columns={[
              {
                key: "member",
                header: "Member",
                render: (p) => (
                  <div className="flex items-center gap-3">
                    <div className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-teal-600/10 text-xs font-bold text-teal-700">
                      {p.fullName.slice(0, 1).toUpperCase()}
                    </div>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="truncate text-sm font-bold text-slate-900">{p.fullName}</span>
                        {p.id === selectedProfileId && (
                          <span className="rounded-full bg-teal-600 px-2 py-0.5 text-[10px] font-bold text-white">Active</span>
                        )}
                        {p.isMinor && (
                          <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-800">Minor</span>
                        )}
                      </div>
                      {p.memberCode && <div className="font-mono text-[11px] text-slate-400">{p.memberCode}</div>}
                    </div>
                  </div>
                ),
              },
              {
                key: "relationship",
                header: "Relationship",
                render: (p) => <span className="text-xs font-semibold text-slate-600">{p.relationship}</span>,
              },
              {
                key: "ageBand",
                header: "Age Band",
                render: (p) => <span className="text-xs text-slate-600">{p.ageBand.replace("_", " ")}</span>,
              },
              {
                key: "education",
                header: "Education",
                render: (p) => (
                  <div className="text-xs text-slate-600">
                    <div>{p.educationLevel}</div>
                    {p.institution && <div className="text-[11px] text-slate-400">{p.institution}</div>}
                  </div>
                ),
              },
              {
                key: "city",
                header: "City",
                render: (p) => <span className="text-xs text-slate-600">{p.city}</span>,
              },
              {
                key: "strengths",
                header: "Top Strengths",
                render: (p) => {
                  const comp = data.familyComparison.find((f) => f.profileId === p.id);
                  if (!comp || comp.topStrengths.length === 0) {
                    return <span className="text-[11px] text-slate-400">Not assessed</span>;
                  }
                  return (
                    <div className="flex flex-wrap gap-1">
                      {comp.topStrengths.slice(0, 3).map((s) => (
                        <span key={s.label} className="rounded-lg bg-teal-50 px-2 py-0.5 text-[11px] font-semibold text-teal-800">
                          {s.label}
                        </span>
                      ))}
                    </div>
                  );
                },
              },
              {
                key: "actions",
                header: "Actions",
                align: "right",
                render: (p) => (
                  <div className="flex items-center justify-end gap-2">
                    {p.id !== selectedProfileId && (
                      <button
                        type="button"
                        onClick={() => setSelectedProfileId(p.id)}
                        className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-bold text-slate-700 hover:border-teal-500"
                      >
                        Set Active
                      </button>
                    )}
                    {p.relationship !== "SELF" && (
                      <button
                        type="button"
                        onClick={() => deactivateMember(p.id)}
                        className="inline-flex items-center gap-1 rounded-lg border border-red-200 bg-red-50 px-3 py-1.5 text-xs font-bold text-red-700 hover:bg-red-100"
                      >
                        <Trash2 className="h-3.5 w-3.5" /> Remove
                      </button>
                    )}
                  </div>
                ),
              },
            ]}
          />
        </div>
      )}

      {/* TAB: ASSIGNMENTS, CART & TEST LINKS */}
      {tab === "tests" && (
        <div className="space-y-6">
          {/* Guardian Cart */}
          {data.cartItems.length > 0 && (
            <div className="rounded-2xl border-2 border-teal-500/40 bg-white p-6 shadow-sm">
              <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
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
                    className="w-40 rounded-xl border border-slate-300 px-3 py-1.5 text-xs font-bold uppercase outline-none focus:border-teal-500"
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
              <DataTable
                rows={data.cartItems}
                getRowKey={(ci) => ci.id}
                emptyMessage="Your cart is empty."
                columns={[
                  {
                    key: "item",
                    header: "Item",
                    render: (ci) => <span className="text-sm font-bold text-slate-900">{ci.title}</span>,
                  },
                  {
                    key: "member",
                    header: "For Member",
                    render: (ci) => (
                      <span className="text-xs text-slate-600">
                        {data.profiles.find((p) => p.id === ci.profileId)?.fullName || "Member"}
                      </span>
                    ),
                  },
                  {
                    key: "price",
                    header: "Price",
                    align: "right",
                    render: (ci) => <span className="text-sm font-bold text-slate-900">{inr(ci.pricePaise)}</span>,
                  },
                  {
                    key: "actions",
                    header: "",
                    align: "right",
                    render: (ci) => (
                      <button
                        type="button"
                        onClick={() => removeFromCart(ci.id)}
                        className="text-red-500 hover:text-red-700"
                        aria-label="Remove cart item"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    ),
                  },
                ]}
              />
            </div>
          )}

          {/* Purchased Test Assignment Links (Guardian OTP Gated) */}
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="mb-4 flex items-center justify-between">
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
            <DataTable
              rows={data.testAssignments}
              getRowKey={(asg) => asg.id}
              searchableText={(asg) => `${asg.testTitle} ${asg.memberName} ${asg.status}`}
              searchPlaceholder="Search assignments…"
              emptyMessage="No assignments purchased for this member yet."
              emptyHint="Add a test from the catalogue below."
              columns={[
                {
                  key: "test",
                  header: "Test",
                  render: (asg) => (
                    <div>
                      <div className="text-sm font-bold text-slate-900">{asg.testTitle}</div>
                      <div className="text-[11px] text-slate-400">for {asg.memberName}</div>
                    </div>
                  ),
                },
                {
                  key: "status",
                  header: "Status",
                  render: (asg) => (
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                        asg.status === "COMPLETED" ? "bg-emerald-100 text-emerald-800" : "bg-amber-100 text-amber-800"
                      }`}
                    >
                      {asg.status}
                    </span>
                  ),
                },
                {
                  key: "link",
                  header: "Access Link",
                  render: (asg) => <span className="font-mono text-[11px] text-teal-700">/take-test/{asg.accessCode}</span>,
                },
                {
                  key: "actions",
                  header: "Actions",
                  align: "right",
                  render: (asg) => {
                    const link = `${typeof window !== "undefined" ? window.location.origin : ""}/take-test/${asg.accessCode}`;
                    return (
                      <div className="flex items-center justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            void navigator.clipboard?.writeText(link);
                            notify("ok", "Unique test link copied!");
                          }}
                          className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-50"
                        >
                          <Copy className="h-3 w-3" /> Copy
                        </button>
                        <a
                          href={`/take-test/${asg.accessCode}`}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 rounded-lg bg-[#0F213A] px-2.5 py-1.5 text-xs font-bold text-white"
                        >
                          <ExternalLink className="h-3 w-3" /> Open
                        </a>
                        {asg.status === "COMPLETED" && (
                          <button
                            type="button"
                            onClick={() => {
                              setCounsellingForm((f) => ({ ...f, assignmentId: asg.id }));
                              setCounsellingModalOpen(true);
                            }}
                            className="rounded-lg bg-teal-600 px-2.5 py-1.5 text-xs font-bold text-white"
                          >
                            Request Counsellor
                          </button>
                        )}
                      </div>
                    );
                  },
                },
              ]}
            />
          </div>

          {/* Assessment Catalogue */}
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="mb-4 flex items-center justify-between">
              <div>
                <h3 className="text-base font-bold text-slate-900">Assessment Catalogue</h3>
                <p className="text-xs text-slate-500">
                  Explore tests for {data.activeProfile?.fullName}. Age-eligible tests can be added to cart, purchased, or attempted.
                </p>
              </div>
              <ClipboardList className="h-4 w-4 text-teal-600" />
            </div>
            <DataTable
              rows={data.tests}
              getRowKey={(t) => t.id}
              searchableText={(t) => `${t.title} ${t.category} ${t.ageBands.join(" ")}`}
              searchPlaceholder="Search assessments…"
              emptyMessage="No assessments available."
              columns={[
                {
                  key: "test",
                  header: "Assessment",
                  render: (t) => (
                    <div>
                      <div className="text-sm font-bold text-slate-900">{t.title}</div>
                      <div className="text-[11px] text-slate-400">
                        {t.category} · {t.questionCount} Qs · {t.durationMinutes} min
                      </div>
                    </div>
                  ),
                },
                {
                  key: "ageBands",
                  header: "Age Bands",
                  render: (t) => <span className="text-xs text-slate-600">{t.ageBands.join(", ")}</span>,
                },
                {
                  key: "price",
                  header: "Price",
                  align: "right",
                  render: (t) => <span className="text-sm font-extrabold text-slate-900">{inr(t.pricePaise)}</span>,
                },
                {
                  key: "actions",
                  header: "Actions",
                  align: "right",
                  render: (t) => {
                    const eligible = data.activeProfile ? t.ageBands.includes(data.activeProfile.ageBand) : true;
                    if (!eligible) {
                      return (
                        <span className="inline-flex items-center gap-1.5 rounded-xl bg-amber-50 px-3 py-1.5 text-[11px] font-semibold text-amber-800">
                          <Lock className="h-3.5 w-3.5" /> Age mismatch
                        </span>
                      );
                    }
                    return (
                      <div className="flex items-center justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => addToCart("TEST", t.id)}
                          className="rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-50"
                        >
                          + Cart
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setCheckoutItem({ itemType: "TEST", referenceId: t.id, title: t.title, pricePaise: t.pricePaise })
                          }
                          className="rounded-lg bg-[#0F213A] px-2.5 py-1.5 text-xs font-bold text-white hover:bg-[#173258]"
                        >
                          Buy Now
                        </button>
                        <button
                          type="button"
                          onClick={() => startAssessmentForProfile(t.slug)}
                          className="rounded-lg border border-teal-600 px-2.5 py-1.5 text-xs font-bold text-teal-700 hover:bg-teal-50"
                        >
                          Attempt
                        </button>
                      </div>
                    );
                  },
                },
              ]}
            />
          </div>

          {/* Value Bundles & Family Plans */}
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <h3 className="mb-4 text-base font-bold text-slate-900">Value Bundles &amp; Family Plans</h3>
            <DataTable
              rows={data.plans}
              getRowKey={(p) => p.id}
              searchableText={(p) => `${p.name} ${p.planType}`}
              searchPlaceholder="Search plans…"
              emptyMessage="No plans available."
              columns={[
                {
                  key: "plan",
                  header: "Plan",
                  render: (p) => (
                    <div>
                      <div className="text-sm font-bold text-slate-900">{p.name}</div>
                      <div className="text-[11px] text-slate-400">{p.description}</div>
                    </div>
                  ),
                },
                {
                  key: "type",
                  header: "Type",
                  render: (p) => (
                    <span className="rounded-full bg-amber-50 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-amber-700">
                      {p.planType.replace("_", " ")}
                    </span>
                  ),
                },
                {
                  key: "counselling",
                  header: "Counselling",
                  render: (p) => (
                    <span className={`text-xs font-semibold ${p.includesCounselling ? "text-emerald-700" : "text-slate-400"}`}>
                      {p.includesCounselling ? "Included" : "—"}
                    </span>
                  ),
                },
                {
                  key: "price",
                  header: "Price",
                  align: "right",
                  render: (p) => <span className="text-sm font-extrabold text-slate-900">{inr(p.pricePaise)}</span>,
                },
                {
                  key: "actions",
                  header: "Actions",
                  align: "right",
                  render: (p) => (
                    <button
                      type="button"
                      onClick={() => setCheckoutItem({ itemType: "PLAN", referenceId: p.id, title: p.name, pricePaise: p.pricePaise })}
                      className="rounded-lg bg-teal-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-teal-500"
                    >
                      Select Plan
                    </button>
                  ),
                },
              ]}
            />
          </div>
        </div>
      )}

      {/* TAB: REPORTS & INSIGHTS */}
      {tab === "reports" && (
        <div className="space-y-6">
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="mb-4 flex items-center justify-between">
              <div>
                <h3 className="text-base font-bold text-slate-900">Generated Reports</h3>
                <p className="text-xs text-slate-500">Psychometric discovery &amp; learning-styles reports for your team.</p>
              </div>
              <FileText className="h-4 w-4 text-teal-600" />
            </div>
            <DataTable
              rows={data.reports}
              getRowKey={(rep) => rep.id}
              searchableText={(rep) => `${rep.studentName} ${rep.kind} ${rep.status}`}
              searchPlaceholder="Search reports…"
              emptyMessage="No reports generated yet."
              emptyHint="Complete an assessment to generate a report."
              columns={[
                {
                  key: "report",
                  header: "Report",
                  render: (rep) => (
                    <div>
                      <div className="text-sm font-bold text-slate-900">
                        {rep.kind === "PSYCHOMETRIC" ? "Psychometric Discovery Report" : "Learning Styles (VAK) Report"}
                      </div>
                      <div className="text-[11px] text-slate-400">Version {rep.versionNumber}</div>
                    </div>
                  ),
                },
                {
                  key: "student",
                  header: "Student",
                  render: (rep) => <span className="text-xs text-slate-600">{rep.studentName}</span>,
                },
                {
                  key: "remarks",
                  header: "Remarks",
                  render: (rep) =>
                    rep.includesRemarks ? (
                      <button
                        type="button"
                        onClick={() => setRemarksReport(rep)}
                        className="rounded-full bg-teal-50 px-2.5 py-0.5 text-[10px] font-bold text-teal-700 hover:bg-teal-100"
                      >
                        View Remarks
                      </button>
                    ) : (
                      <span className="text-[11px] text-slate-400">—</span>
                    ),
                },
                {
                  key: "generated",
                  header: "Generated",
                  render: (rep) => <span className="text-xs text-slate-600">{fmtDate(rep.createdAt)}</span>,
                },
                {
                  key: "status",
                  header: "Status",
                  render: (rep) => (
                    <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-[10px] font-bold text-emerald-700">{rep.status}</span>
                  ),
                },
                {
                  key: "actions",
                  header: "Actions",
                  align: "right",
                  render: (rep) => (
                    <div className="flex items-center justify-end gap-2">
                      {rep.kind === "PSYCHOMETRIC" && (
                        <a
                          target="_blank"
                          rel="noreferrer"
                          href={`${API_URL}/api/reports/${rep.id}/preview?token=${encodeURIComponent(rep.token)}`}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-50"
                        >
                          <ExternalLink className="h-3 w-3" /> Preview
                        </a>
                      )}
                      <a
                        href={`${API_URL}/api/reports/${rep.id}/download?token=${encodeURIComponent(rep.token)}`}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-[#0F213A] px-2.5 py-1.5 text-xs font-bold text-white hover:bg-[#173258]"
                      >
                        <Download className="h-3 w-3" /> PDF
                      </a>
                      <button
                        type="button"
                        onClick={() => toggleShare(rep.id, !rep.shareEnabled)}
                        className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-bold ${
                          rep.shareEnabled
                            ? "border-teal-300 bg-teal-50 text-teal-800"
                            : "border-slate-200 text-slate-600 hover:bg-slate-50"
                        }`}
                      >
                        <Share2 className="h-3 w-3" /> {rep.shareEnabled ? "Sharing" : "Share"}
                      </button>
                    </div>
                  ),
                },
              ]}
            />
          </div>

          {latestPsych?.result && (
            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
              <h3 className="mb-4 text-base font-bold text-slate-900">Top Career Cluster Matches</h3>
              <DataTable
                rows={latestPsych.result.careerRecommendations.slice(0, 8)}
                getRowKey={(c) => c.career}
                emptyMessage="No career matches yet."
                columns={[
                  {
                    key: "rank",
                    header: "#",
                    render: (c) => <span className="text-xs font-bold text-teal-700">#{c.rank}</span>,
                  },
                  {
                    key: "career",
                    header: "Career",
                    render: (c) => <span className="text-sm font-bold text-slate-900">{c.career}</span>,
                  },
                  {
                    key: "category",
                    header: "Cluster",
                    render: (c) => <span className="text-xs text-slate-600">{c.category}</span>,
                  },
                  {
                    key: "score",
                    header: "Match",
                    align: "right",
                    render: (c) => <span className="text-sm font-bold text-slate-900">{c.score.toFixed(1)}%</span>,
                  },
                ]}
              />
            </div>
          )}
        </div>
      )}

      {/* TAB: COUNSELLING */}
      {tab === "counselling" && (
        <div className="space-y-6">
          {/* Request Counselling (Spec 10) — Admin-assigned flow */}
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="flex items-center gap-2">
                  <Video className="h-4 w-4 text-teal-600" />
                  <h3 className="text-base font-bold text-slate-900">Request a Counselling Session</h3>
                </div>
                <p className="mt-1 max-w-2xl text-xs text-slate-500">
                  Counselling is available for counselling-eligible, completed assessments. Submit a request and our team will review it and assign a certified counsellor for you.
                </p>
              </div>
              <button
                type="button"
                disabled={eligibleCounsellingAssignments.length === 0}
                onClick={() => setCounsellingModalOpen(true)}
                className="inline-flex items-center gap-1.5 rounded-xl bg-teal-600 px-4 py-2 text-xs font-bold text-white hover:bg-teal-500 disabled:cursor-not-allowed disabled:opacity-40"
              >
                <Plus className="h-4 w-4" /> Request Counselling
              </button>
            </div>
            {eligibleCounsellingAssignments.length === 0 && (
              <div className="mt-4 rounded-xl border border-dashed border-slate-200 bg-slate-50 p-4 text-xs text-slate-500">
                Complete a counselling-eligible assessment to raise a request. Only eligible, completed assessments can be requested.
              </div>
            )}
          </div>

          {/* My Counselling Requests */}
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <h3 className="mb-4 text-base font-bold text-slate-900">My Counselling Requests</h3>
            <DataTable
              rows={counsellingRequests}
              getRowKey={(r) => r.id}
              searchableText={(r) => `${r.testSlug ?? ""} ${r.status} ${r.reason}`}
              searchPlaceholder="Search requests…"
              emptyMessage="No counselling requests raised yet."
              columns={[
                {
                  key: "request",
                  header: "Request",
                  render: (r) => (
                    <div>
                      <div className="text-sm font-bold text-slate-900">{r.testSlug || "Counselling"}</div>
                      <div className="text-[11px] text-slate-400">for {r.memberName || "Member"}</div>
                    </div>
                  ),
                },
                {
                  key: "status",
                  header: "Status",
                  render: (r) => (
                    <span className="rounded-full border bg-white px-2.5 py-0.5 text-[10px] font-bold text-slate-700">
                      {r.status.replace(/_/g, " ")}
                    </span>
                  ),
                },
                {
                  key: "reason",
                  header: "Reason",
                  render: (r) => <span className="block max-w-[220px] truncate text-xs text-slate-600">{r.reason}</span>,
                },
                {
                  key: "requested",
                  header: "Requested",
                  render: (r) => <span className="text-xs text-slate-600">{fmtDate(r.createdAt)}</span>,
                },
                {
                  key: "scheduled",
                  header: "Scheduled",
                  render: (r) => (
                    <span className="text-xs text-slate-600">
                      {r.appointment ? new Date(r.appointment.startsAt).toLocaleString("en-IN") : "—"}
                    </span>
                  ),
                },
                {
                  key: "actions",
                  header: "Actions",
                  align: "right",
                  render: (r) => (
                    <div className="flex items-center justify-end gap-2">
                      {r.appointment?.meetingLink && (
                        <a
                          href={r.appointment.meetingLink}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1.5 rounded-lg bg-teal-600 px-2.5 py-1.5 text-xs font-bold text-white"
                        >
                          <Video className="h-3 w-3" /> Join
                        </a>
                      )}
                      {!["COMPLETED", "CANCELLED", "REJECTED"].includes(r.status) && (
                        <button
                          type="button"
                          onClick={() => cancelCounsellingRequest(r.id)}
                          className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-50"
                        >
                          Cancel
                        </button>
                      )}
                    </div>
                  ),
                },
              ]}
            />
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <h3 className="mb-4 text-base font-bold text-slate-900">Your Counselling Invitations &amp; Sessions</h3>
            <DataTable
              rows={data.bookings}
              getRowKey={(b) => b.id}
              searchableText={(b) => `${b.counsellorName} ${b.memberName ?? ""} ${b.status}`}
              searchPlaceholder="Search sessions…"
              emptyMessage="No counselling sessions yet."
              columns={[
                {
                  key: "counsellor",
                  header: "Counsellor",
                  render: (b) => (
                    <div>
                      <div className="text-sm font-bold text-slate-900">{b.counsellorName}</div>
                      {b.memberName && <div className="text-[11px] text-slate-400">for {b.memberName}</div>}
                    </div>
                  ),
                },
                {
                  key: "status",
                  header: "Status",
                  render: (b) => (
                    <span className="rounded-full border bg-white px-2.5 py-0.5 text-[10px] font-bold text-slate-700">{b.status}</span>
                  ),
                },
                {
                  key: "scheduled",
                  header: "Scheduled",
                  render: (b) => (
                    <div className="text-xs text-slate-600">
                      <div>{new Date(b.startsAt).toLocaleString("en-IN")}</div>
                      {b.rejectionReason && <div className="text-red-600">Declined: {b.rejectionReason}</div>}
                    </div>
                  ),
                },
                {
                  key: "actions",
                  header: "Actions",
                  align: "right",
                  render: (b) => (
                    <div className="flex items-center justify-end gap-2">
                      {b.meetingLink ? (
                        <a
                          href={b.meetingLink}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1.5 rounded-lg bg-teal-600 px-2.5 py-1.5 text-xs font-bold text-white"
                        >
                          <Video className="h-3 w-3" /> Join
                        </a>
                      ) : (
                        <span className="rounded-lg bg-slate-100 px-2.5 py-1.5 text-[11px] font-semibold text-slate-600">
                          {b.status === "PENDING_COUNSELLOR"
                            ? "Awaiting acceptance"
                            : b.status === "ACCEPTED"
                              ? "Link pending"
                              : "No link"}
                        </span>
                      )}
                      {b.status === "COMPLETED" && !b.rating && (
                        <button
                          type="button"
                          onClick={() => setReviewDraft({ bookingId: b.id, rating: 5, comment: "" })}
                          className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-50"
                        >
                          Rate
                        </button>
                      )}
                    </div>
                  ),
                },
              ]}
            />
          </div>
        </div>
      )}

      {/* TAB: LEARNING HUB */}
      {tab === "courses" && (
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h3 className="text-base font-bold text-slate-900">Learning Hub</h3>
              <p className="text-xs text-slate-500">
                Family learning courses with module &amp; lesson progress for {data.activeProfile?.fullName}.
              </p>
            </div>
            <BookOpen className="h-4 w-4 text-teal-600" />
          </div>
          <DataTable
            rows={data.courses}
            getRowKey={(course) => course.id}
            searchableText={(course) => `${course.title} ${course.category}`}
            searchPlaceholder="Search courses…"
            emptyMessage="No courses available."
            columns={[
              {
                key: "course",
                header: "Course",
                render: (course) => (
                  <div>
                    <div className="text-sm font-bold text-slate-900">{course.title}</div>
                    <div className="text-[11px] text-slate-400">{course.category}</div>
                  </div>
                ),
              },
              {
                key: "lessons",
                header: "Lessons",
                render: (course) => {
                  const totalLessons = course.modules.reduce((acc, m) => acc + m.lessons.length, 0);
                  const completed = course.enrolment?.completedLessons.length || 0;
                  return <span className="text-xs text-slate-600">{completed}/{totalLessons}</span>;
                },
              },
              {
                key: "progress",
                header: "Progress",
                render: (course) => {
                  const totalLessons = course.modules.reduce((acc, m) => acc + m.lessons.length, 0);
                  const completed = course.enrolment?.completedLessons.length || 0;
                  const pct = totalLessons > 0 ? Math.round((completed / totalLessons) * 100) : 0;
                  return (
                    <div className="w-32">
                      <div className="h-2 overflow-hidden rounded-full bg-slate-100">
                        <div className="h-full rounded-full bg-teal-600 transition-all" style={{ width: `${pct}%` }} />
                      </div>
                      <div className="mt-1 text-[11px] font-semibold text-slate-500">{pct}%</div>
                    </div>
                  );
                },
              },
              {
                key: "price",
                header: "Price",
                align: "right",
                render: (course) => (
                  <span className="text-xs font-bold text-slate-700">
                    {course.pricePaise === 0 ? "Included" : inr(course.pricePaise)}
                  </span>
                ),
              },
              {
                key: "certificate",
                header: "Certificate",
                render: (course) =>
                  course.enrolment?.certificateCode ? (
                    <span className="inline-flex items-center gap-1 text-[11px] font-bold text-amber-700">
                      <Award className="h-3.5 w-3.5" /> {course.enrolment.certificateCode}
                    </span>
                  ) : (
                    <span className="text-[11px] text-slate-400">—</span>
                  ),
              },
              {
                key: "actions",
                header: "Actions",
                align: "right",
                render: (course) => (
                  <button
                    type="button"
                    onClick={() => setLessonsCourse(course)}
                    className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-50"
                  >
                    View Lessons
                  </button>
                ),
              },
            ]}
          />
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
            <h3 className="mb-4 text-base font-bold text-slate-900">Referral Commission History</h3>
            <DataTable
              rows={data.referralInfo.transactions}
              getRowKey={(t) => t.id}
              searchableText={(t) => `${t.orderNumber} ${t.status}`}
              searchPlaceholder="Search transactions…"
              emptyMessage="No referral transactions yet."
              columns={[
                {
                  key: "order",
                  header: "Order",
                  render: (t) => (
                    <div>
                      <div className="text-sm font-bold text-slate-900">{t.orderNumber}</div>
                      <div className="text-[11px] text-slate-400">Tx #{t.transactionNumber}</div>
                    </div>
                  ),
                },
                {
                  key: "commission",
                  header: "Commission",
                  render: (t) => <span className="text-xs text-slate-600">{t.commissionPct}%</span>,
                },
                {
                  key: "status",
                  header: "Status",
                  render: (t) => <span className="text-xs font-semibold text-slate-600">{t.status}</span>,
                },
                {
                  key: "amount",
                  header: "Amount",
                  align: "right",
                  render: (t) => <span className="text-sm font-bold text-emerald-700">+{inr(t.commissionPaise)}</span>,
                },
              ]}
            />
          </div>
        </div>
      )}

      {/* TAB: ORDERS, PRIVACY & SUPPORT */}
      {tab === "orders" && (
        <div className="space-y-6">
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <h3 className="mb-4 text-base font-bold text-slate-900">Orders &amp; GST Invoices</h3>
            <DataTable
              rows={data.orders}
              getRowKey={(ord) => ord.id}
              searchableText={(ord) => `${ord.orderNumber} ${ord.status} ${ord.invoiceNumber ?? ""}`}
              searchPlaceholder="Search orders…"
              emptyMessage="No orders yet."
              columns={[
                {
                  key: "order",
                  header: "Order",
                  render: (ord) => (
                    <div>
                      <div className="text-sm font-bold text-slate-900">{ord.orderNumber}</div>
                      <div className="text-[11px] text-slate-400">{fmtDate(ord.createdAt)}</div>
                    </div>
                  ),
                },
                {
                  key: "invoice",
                  header: "Invoice",
                  render: (ord) => <span className="text-xs text-slate-600">{ord.invoiceNumber || "Pending"}</span>,
                },
                {
                  key: "status",
                  header: "Status",
                  render: (ord) => (
                    <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-[10px] font-bold text-emerald-700">{ord.status}</span>
                  ),
                },
                {
                  key: "gst",
                  header: "GST",
                  align: "right",
                  render: (ord) => <span className="text-xs text-slate-600">{inr(ord.taxPaise)}</span>,
                },
                {
                  key: "discount",
                  header: "Discount",
                  align: "right",
                  render: (ord) =>
                    ord.discountPaise > 0 ? (
                      <span className="text-xs font-semibold text-teal-700">-{inr(ord.discountPaise)}</span>
                    ) : (
                      <span className="text-xs text-slate-400">—</span>
                    ),
                },
                {
                  key: "total",
                  header: "Total",
                  align: "right",
                  render: (ord) => <span className="text-sm font-bold text-slate-900">{inr(ord.totalPaise)}</span>,
                },
              ]}
            />
          </div>

          <div className="grid gap-6 lg:grid-cols-2">
            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-base font-bold text-slate-900">DPDP Privacy &amp; Guardian Consent</h3>
                <button
                  type="button"
                  onClick={async () => {
                    const exported = await apiFetch("/api/member/privacy/export");
                    const blob = new Blob([JSON.stringify(exported, null, 2)], { type: "application/json" });
                    const url = URL.createObjectURL(blob);
                    const a = document.createElement("a");
                    a.href = url;
                    a.download = "kareer360-my-data.json";
                    a.click();
                  }}
                  className="inline-flex items-center gap-2 rounded-xl border border-slate-300 px-3.5 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50"
                >
                  <Download className="h-3.5 w-3.5" /> Download My Data (JSON)
                </button>
              </div>
              <p className="mt-1 text-xs text-slate-500">Verified minor consent timestamps for your Guardian account.</p>
              <div className="mt-4">
                <DataTable
                  rows={data.guardianConsents}
                  getRowKey={(gc) => gc.id}
                  emptyMessage="No consent records yet."
                  columns={[
                    {
                      key: "guardian",
                      header: "Guardian",
                      render: (gc) => <span className="text-sm font-bold text-slate-900">{gc.guardianName}</span>,
                    },
                    {
                      key: "policy",
                      header: "Policy",
                      render: (gc) => <span className="text-xs text-slate-600">{gc.policyVersion}</span>,
                    },
                    {
                      key: "date",
                      header: "Consented",
                      render: (gc) => <span className="text-xs text-slate-600">{fmtDate(gc.consentedAt)}</span>,
                    },
                  ]}
                />
              </div>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="text-base font-bold text-slate-900">Help &amp; Support</h3>
                  <p className="mt-1 text-xs text-slate-500">Raise a support ticket and our team will get back to you.</p>
                </div>
                <button
                  type="button"
                  onClick={() => setTicketModalOpen(true)}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#0F213A] px-4 py-2 text-xs font-bold text-white hover:bg-[#173258]"
                >
                  <Plus className="h-4 w-4" /> New Ticket
                </button>
              </div>
              <div className="mt-4">
                <DataTable
                  rows={data.tickets}
                  getRowKey={(t) => t.id}
                  searchableText={(t) => `${t.subject} ${t.status}`}
                  searchPlaceholder="Search tickets…"
                  emptyMessage="No support tickets yet."
                  columns={[
                    {
                      key: "subject",
                      header: "Subject",
                      render: (t) => <span className="text-sm font-bold text-slate-900">{t.subject}</span>,
                    },
                    {
                      key: "status",
                      header: "Status",
                      render: (t) => (
                        <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[10px] font-bold text-slate-700">{t.status}</span>
                      ),
                    },
                    {
                      key: "created",
                      header: "Created",
                      render: (t) => <span className="text-xs text-slate-600">{fmtDate(t.createdAt)}</span>,
                    },
                  ]}
                />
              </div>
            </div>
          </div>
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
            {(() => {
              const offerPreview = resolveOfferPreview(checkoutItem.pricePaise);
              const totalDiscount = Math.min(
                checkoutItem.pricePaise,
                offerPreview.total + (couponPreview?.discountPaise || 0),
              );
              const net = Math.max(0, checkoutItem.pricePaise - totalDiscount);
              const tax = Math.round((net * gstRatePercent) / 100);
              const total = net + tax;
              return (
                <>
                  {offerPreview.applied.length > 0 && (
                    <div className="rounded-xl bg-amber-50 px-3 py-2 text-xs text-amber-800 space-y-0.5">
                      {offerPreview.applied.map((o) => (
                        <div key={o.id} className="flex justify-between font-semibold">
                          <span className="flex items-center gap-1">
                            <Gift className="h-3 w-3" /> {o.name}
                          </span>
                          <span>
                            -{inr(
                              o.discountType === "PERCENT"
                                ? Math.min(
                                    Math.round((checkoutItem.pricePaise * o.value) / 100),
                                    o.maxDiscountPaise ?? Number.MAX_SAFE_INTEGER,
                                  )
                                : o.value,
                            )}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                  <div className="rounded-xl bg-slate-50 p-3.5 text-xs space-y-1">
                    <div className="flex justify-between">
                      <span>Subtotal</span>
                      <span>{inr(checkoutItem.pricePaise)}</span>
                    </div>
                    <div className="flex justify-between text-emerald-700">
                      <span>Offers &amp; coupon savings</span>
                      <span>-{inr(totalDiscount)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span>GST ({gstRatePercent}%)</span>
                      <span>{inr(tax)}</span>
                    </div>
                    <div className="flex justify-between border-t border-slate-200 pt-1.5 text-sm font-extrabold text-slate-900">
                      <span>Total</span>
                      <span>{inr(total)}</span>
                    </div>
                  </div>
                </>
              );
            })()}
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
      {/* MODAL: ADD MEMBER */}
      <Modal
        open={memberModalOpen}
        onClose={() => setMemberModalOpen(false)}
        title="Add Team Member"
        subtitle="Members have no login — you manage their assessments & counselling on their behalf."
        size="lg"
      >
        <form onSubmit={addFamilyMember} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block">
              <span className="mb-1.5 block text-xs font-bold text-slate-700">Full Name</span>
              <input
                required
                value={familyForm.fullName}
                onChange={(e) => setFamilyForm({ ...familyForm, fullName: e.target.value })}
                placeholder="e.g. Aarav Sharma"
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm outline-none focus:border-teal-500"
              />
            </label>
            <label className="block">
              <span className="mb-1.5 block text-xs font-bold text-slate-700">Relationship</span>
              <select
                value={familyForm.relationship}
                onChange={(e) => setFamilyForm({ ...familyForm, relationship: e.target.value })}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm outline-none focus:border-teal-500"
              >
                {["SELF", "CHILD", "SPOUSE", "PARENT", "FAMILY", "FRIEND", "STUDENT", "OTHER"].map((r) => (
                  <option key={r} value={r}>
                    {r}
                  </option>
                ))}
              </select>
            </label>
            <label className="block">
              <span className="mb-1.5 block text-xs font-bold text-slate-700">Date of Birth</span>
              <input
                type="date"
                required
                value={familyForm.dateOfBirth}
                onChange={(e) => setFamilyForm({ ...familyForm, dateOfBirth: e.target.value })}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm outline-none focus:border-teal-500"
              />
            </label>
            <label className="block">
              <span className="mb-1.5 block text-xs font-bold text-slate-700">Class / Level</span>
              <input
                required
                value={familyForm.educationLevel}
                onChange={(e) => setFamilyForm({ ...familyForm, educationLevel: e.target.value })}
                placeholder="e.g. Class 8"
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm outline-none focus:border-teal-500"
              />
            </label>
            <label className="block">
              <span className="mb-1.5 block text-xs font-bold text-slate-700">Institution</span>
              <input
                value={familyForm.institution}
                onChange={(e) => setFamilyForm({ ...familyForm, institution: e.target.value })}
                placeholder="School / College (optional)"
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm outline-none focus:border-teal-500"
              />
            </label>
            <label className="block">
              <span className="mb-1.5 block text-xs font-bold text-slate-700">City</span>
              <input
                required
                value={familyForm.city}
                onChange={(e) => setFamilyForm({ ...familyForm, city: e.target.value })}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm outline-none focus:border-teal-500"
              />
            </label>
          </div>
          <label className="flex items-start gap-2.5 rounded-xl bg-slate-50 p-3">
            <input
              type="checkbox"
              checked={familyForm.guardianConsentConfirmed}
              onChange={(e) => setFamilyForm({ ...familyForm, guardianConsentConfirmed: e.target.checked })}
              className="mt-0.5 h-4 w-4 rounded border-slate-300 accent-teal-600"
            />
            <span className="text-xs text-slate-600">
              I confirm I am the parent / legal guardian and consent to processing this member&apos;s data under the DPDP Act
              (required for minors).
            </span>
          </label>
          <ModalFooter>
            <button
              type="button"
              onClick={() => setMemberModalOpen(false)}
              className="rounded-xl px-4 py-2 text-xs font-bold text-slate-500 hover:bg-slate-100"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#0F213A] px-4 py-2 text-xs font-bold text-white hover:bg-[#173258]"
            >
              <UserPlus className="h-4 w-4" /> Add Member
            </button>
          </ModalFooter>
        </form>
      </Modal>

      {/* MODAL: REQUEST COUNSELLING */}
      <Modal
        open={counsellingModalOpen}
        onClose={() => setCounsellingModalOpen(false)}
        title="Request 1:1 Counselling"
        subtitle="Our team reviews your request and assigns a certified counsellor."
        size="md"
      >
        <form onSubmit={submitCounsellingRequest} className="space-y-4">
          <label className="block">
            <span className="mb-1.5 block text-xs font-bold text-slate-700">Completed Assessment</span>
            <select
              required
              value={counsellingForm.assignmentId}
              onChange={(e) => setCounsellingForm({ ...counsellingForm, assignmentId: e.target.value })}
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm outline-none focus:border-teal-500"
            >
              <option value="">Select an assessment…</option>
              {eligibleCounsellingAssignments.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.memberName} · {a.testTitle}
                </option>
              ))}
            </select>
          </label>
          <label className="block">
            <span className="mb-1.5 block text-xs font-bold text-slate-700">Reason for Counselling</span>
            <textarea
              required
              rows={4}
              value={counsellingForm.reason}
              onChange={(e) => setCounsellingForm({ ...counsellingForm, reason: e.target.value })}
              placeholder="What would you like to discuss with the counsellor?"
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm outline-none focus:border-teal-500"
            />
          </label>
          <ModalFooter>
            <button
              type="button"
              onClick={() => setCounsellingModalOpen(false)}
              className="rounded-xl px-4 py-2 text-xs font-bold text-slate-500 hover:bg-slate-100"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 rounded-xl bg-teal-600 px-4 py-2 text-xs font-bold text-white hover:bg-teal-700"
            >
              <Video className="h-4 w-4" /> Submit Request
            </button>
          </ModalFooter>
        </form>
      </Modal>

      {/* MODAL: NEW SUPPORT TICKET */}
      <Modal
        open={ticketModalOpen}
        onClose={() => setTicketModalOpen(false)}
        title="New Support Ticket"
        subtitle="Describe your issue and our team will get back to you."
        size="md"
      >
        <form onSubmit={submitTicket} className="space-y-4">
          <label className="block">
            <span className="mb-1.5 block text-xs font-bold text-slate-700">Subject</span>
            <input
              required
              value={ticketForm.subject}
              onChange={(e) => setTicketForm({ ...ticketForm, subject: e.target.value })}
              placeholder="Brief summary of the issue"
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm outline-none focus:border-teal-500"
            />
          </label>
          <label className="block">
            <span className="mb-1.5 block text-xs font-bold text-slate-700">Message</span>
            <textarea
              required
              rows={4}
              value={ticketForm.message}
              onChange={(e) => setTicketForm({ ...ticketForm, message: e.target.value })}
              placeholder="Share the details so we can help you faster."
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm outline-none focus:border-teal-500"
            />
          </label>
          <ModalFooter>
            <button
              type="button"
              onClick={() => setTicketModalOpen(false)}
              className="rounded-xl px-4 py-2 text-xs font-bold text-slate-500 hover:bg-slate-100"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#0F213A] px-4 py-2 text-xs font-bold text-white hover:bg-[#173258]"
            >
              <Plus className="h-4 w-4" /> Create Ticket
            </button>
          </ModalFooter>
        </form>
      </Modal>

      {/* MODAL: COUNSELLOR REMARKS */}
      <Modal
        open={!!remarksReport}
        onClose={() => setRemarksReport(null)}
        title="Counsellor Remarks"
        subtitle={remarksReport ? `${remarksReport.studentName} · v${remarksReport.versionNumber}` : undefined}
        size="md"
      >
        {remarksReport?.counsellorRemarks ? (
          <div className="space-y-3">
            <div className="rounded-xl bg-slate-50 p-3">
              <div className="text-[10px] font-bold uppercase tracking-wide text-slate-400">Counsellor</div>
              <div className="text-sm font-bold text-slate-900">{remarksReport.counsellorRemarks.counsellorName}</div>
            </div>
            <div>
              <div className="text-[10px] font-bold uppercase tracking-wide text-slate-400">Summary</div>
              <p className="mt-1 text-sm text-slate-700">{remarksReport.counsellorRemarks.summary}</p>
            </div>
            <div>
              <div className="text-[10px] font-bold uppercase tracking-wide text-slate-400">Action Plan</div>
              <p className="mt-1 text-sm text-slate-700">{remarksReport.counsellorRemarks.actionPlan}</p>
            </div>
            <div>
              <div className="text-[10px] font-bold uppercase tracking-wide text-slate-400">Remarks</div>
              <p className="mt-1 text-sm text-slate-700">{remarksReport.counsellorRemarks.remarks}</p>
            </div>
            <ModalFooter>
              <button
                type="button"
                onClick={() => setRemarksReport(null)}
                className="rounded-xl bg-[#0F213A] px-4 py-2 text-xs font-bold text-white hover:bg-[#173258]"
              >
                Close
              </button>
            </ModalFooter>
          </div>
        ) : (
          <p className="text-sm text-slate-500">No counsellor remarks available for this report yet.</p>
        )}
      </Modal>

      {/* MODAL: COURSE LESSONS */}
      <Modal
        open={!!lessonsCourse}
        onClose={() => setLessonsCourse(null)}
        title={lessonsCourse?.title ?? "Course"}
        subtitle={
          lessonsCourse
            ? `${lessonsCourse.modules.reduce((n, m) => n + m.lessons.length, 0)} lessons · ${lessonsCourse.category}`
            : undefined
        }
        size="lg"
      >
        {lessonsCourse ? (
          <div className="space-y-4">
            {lessonsCourse.modules.map((m) => (
              <div key={m.id} className="rounded-2xl border border-slate-200 p-4">
                <h4 className="mb-3 text-sm font-bold text-slate-900">{m.title}</h4>
                <div className="space-y-2">
                  {m.lessons.map((l) => {
                    const done = lessonsCourse.enrolment?.completedLessons?.includes(l.id) ?? false;
                    return (
                      <div
                        key={l.id}
                        className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-slate-50 px-3 py-2"
                      >
                        <div className="min-w-0">
                          <div className="flex items-center gap-2 text-sm font-semibold text-slate-800">
                            {done ? (
                              <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
                            ) : (
                              <BookOpen className="h-4 w-4 shrink-0 text-slate-400" />
                            )}
                            {l.title}
                          </div>
                          <div className="pl-6 text-[11px] text-slate-400">
                            {l.contentType} · {l.durationMin} min
                          </div>
                        </div>
                        {!done && (
                          <button
                            type="button"
                            onClick={() => completeLesson(lessonsCourse.id, l.id)}
                            className="shrink-0 rounded-lg bg-teal-600 px-3 py-1.5 text-[11px] font-bold text-white hover:bg-teal-700"
                          >
                            Mark Done
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            ))}
            {lessonsCourse.enrolment?.certificateCode && (
              <div className="flex items-center gap-2 rounded-xl bg-amber-50 px-3 py-2.5 text-sm font-bold text-amber-800">
                <Award className="h-4 w-4" /> Certificate: {lessonsCourse.enrolment.certificateCode}
              </div>
            )}
          </div>
        ) : null}
      </Modal>
    </PortalShell>
  );
}
