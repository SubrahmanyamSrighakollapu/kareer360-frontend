"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Activity,
  Award,
  BarChart3,
  BookOpen,
  CheckCircle2,
  Coins,
  Eye,
  FileText,
  Landmark,
  Pencil,
  Plus,
  RefreshCw,
  Settings,
  Share2,
  Shield,
  Tag,
  Users,
  Video,
} from "lucide-react";
import { TrendAreaChart } from "../components/Charts";
import { PortalShell } from "../components/PortalShell";
import { DataTable, type Column } from "../components/DataTable";
import { Modal, ModalFooter } from "../components/Modal";
import { useToast } from "../components/Toast";
import { apiFetch, fmtDate, inr, roleHome, setStoredTokens } from "../lib/api";

interface AdminDashboardData {
  role: string;
  analytics: {
    totalRevenuePaise: number;
    ordersCount: number;
    totalUsers: number;
    totalProfiles: number;
    completionRate: number;
    activeCounsellors: number;
    pendingLienTotalPaise: number;
    mainWalletTotalPaise: number;
    cityDemand: { city: string; count: number }[];
    ageDemand: { ageBand: string; count: number }[];
  };
  users: { id: string; fullName?: string; mobile: string; roles: string[]; activeRole: string; status: string }[];
  counsellors: {
    id: string;
    displayName: string;
    counsellorCode?: string;
    tier: string;
    tierScore: number;
    kycStatus: string;
    onboardingStatus: string;
    averageRating: number;
    categoryIds: string[];
  }[];
  categories: { id: string; slug: string; name: string; description: string; active: boolean }[];
  referralTransactions: {
    id: string;
    referrerUserId: string;
    referredUserId: string;
    orderNumber: string;
    transactionNumber: number;
    commissionPct: number;
    commissionPaise: number;
    status: string;
    createdAt: string;
  }[];
  tests: { id: string; title: string; category: string; categoryIds: string[]; pricePaise: number; questionCount: number; active: boolean }[];
  coupons: { id: string; code: string; discountType: string; value: number; usedCount: number; active: boolean }[];
  courses: { id: string; title: string; audience: string; category: string; isMandatory: boolean; pricePaise: number }[];
  payouts: { id: string; userId: string; amountPaise: number; tdsPaise: number; netPaise: number; status: string; destination: string }[];
  commissionRules: { id: string; scope: string; targetKey?: string; percent: number; effectiveFrom: string }[];
  reviews: { id: string; rating?: number; reviewComment?: string; reviewFlagged?: boolean }[];
  tickets: { id: string; userId: string; subject: string; message: string; status: string; createdAt: string }[];
  settings: {
    settlementDayOfMonth: number;
    refundWindowDays: number;
    minimumPayoutPaise: number;
    tdsRatePercent: number;
    maxProfilesPerAccount: number;
    slotHoldMinutes?: number;
    referralSlabs?: { transactionFrom: number; percent: number }[];
  };
  auditLogs: { id: string; actorName?: string; action: string; entityType: string; entityId: string; createdAt: string }[];
}

interface AdminCounsellingRequest {
  id: string;
  guardianUserId: string;
  profileId: string;
  memberName?: string;
  guardianName?: string;
  testSlug?: string;
  reportStatus?: string;
  reason: string;
  status: string;
  adminReviewNote?: string;
  createdAt: string;
  appointment?: {
    id: string;
    targetCounsellorId: string;
    startsAt: string;
    endsAt: string;
    status: string;
    meetingLink?: string;
  };
}

interface EligibleCounsellor {
  id: string;
  userId: string;
  displayName: string;
  specialisations: string[];
  categoryIds: string[];
  languages: string[];
  meetLink?: string;
}

interface AdminCounsellingCompletion {
  id: string;
  appointmentId: string;
  requestId: string;
  targetCounsellorId: string;
  selectedAttendeeIds: string[];
  sessionNotes?: string;
  status: string;
  adminReviewNote?: string;
  reviewedAt?: string;
  submittedAt: string;
  memberName?: string;
  memberCode?: string;
  guardianName?: string;
  targetCounsellorName?: string;
  attendees: { id: string; displayName: string }[];
  appointment?: { id: string; startsAt: string; endsAt: string; status: string; meetingLink?: string };
  commissionSnapshot?: {
    ruleId: string;
    ruleVersion: number;
    targetAmountPaise: number;
    attendeeAmountPaise: number;
    capturedAt: string;
  };
}

interface AdminCounsellingCommissionRule {
  id: string;
  version: number;
  targetAmountPaise: number;
  attendeeAmountPaise: number;
  effectiveFrom: string;
  active: boolean;
  createdAt: string;
}

interface AdminReferralCommissionRule {
  id: string;
  version: number;
  type: "PERCENT" | "FIXED";
  value: number;
  basis: "DISCOUNTED_AMOUNT" | "NET_EXCLUDING_TAX";
  applicableTestIds: string[];
  applicableCategoryIds: string[];
  effectiveFrom: string;
  active: boolean;
  createdAt: string;
}

interface AdminReferralAttribution {
  userId: string;
  fullName?: string;
  mobile: string;
  referralCodeUsed?: string;
  attributedReferralPartnerId?: string;
}

// Phase 8: per-account wallet balances reconciled against the immutable ledger (Spec 15).
interface AdminWalletSummary {
  userId: string;
  walletId: string;
  pendingLienPaise: number;
  availableMainPaise: number;
  lifetimePaise: number;
  paidNetPaise: number;
  tdsWithheldPaise: number;
  ledgerLienPaise: number;
  ledgerMainPaise: number;
  consistent: boolean;
}

export default function AdminPortalPage() {
  const router = useRouter();
  const [me, setMe] = useState<{
    user: { id: string; fullName?: string; mobile: string; activeRole: string; roles: string[] };
    notifications: { id: string; title: string; body: string; createdAt: string; readAt?: string }[];
  } | null>(null);
  const [data, setData] = useState<AdminDashboardData | null>(null);
  const [tab, setTab] = useState("analytics");
  const { notify } = useToast();

  // Forms
  const [couponForm, setCouponForm] = useState({ code: "", discountType: "PERCENT", value: 15 });
  const [courseForm, setCourseForm] = useState({
    title: "",
    category: "Career Clarity",
    audience: "MEMBERS_ONLY",
    description: "",
    pricePaise: 0,
  });
  const [ruleForm, setRuleForm] = useState({ scope: "GLOBAL", targetKey: "", percent: 22 });
  const [catForm, setCatForm] = useState({ name: "", description: "" });
  const [settingsDraft, setSettingsDraft] = useState<AdminDashboardData["settings"] | null>(null);

  // Popup modal visibility (create/edit/action forms)
  const [commissionRuleModal, setCommissionRuleModal] = useState(false);
  const [payoutDecisionId, setPayoutDecisionId] = useState<string | null>(null);
  const [assignModal, setAssignModal] = useState(false);
  const [ccRuleModal, setCcRuleModal] = useState(false);
  const [completionModalId, setCompletionModalId] = useState<string | null>(null);
  const [referralRuleModal, setReferralRuleModal] = useState(false);
  const [attributionModalId, setAttributionModalId] = useState<string | null>(null);
  const [couponModal, setCouponModal] = useState(false);
  const [courseModal, setCourseModal] = useState(false);
  const [categoryModal, setCategoryModal] = useState(false);
  const [testMappingModalId, setTestMappingModalId] = useState<string | null>(null);
  const [settingsModal, setSettingsModal] = useState(false);
  const [userStatusModalId, setUserStatusModalId] = useState<string | null>(null);
  const [counsellorModalId, setCounsellorModalId] = useState<string | null>(null);
  const [ticketModalId, setTicketModalId] = useState<string | null>(null);

  // Counselling request review & assignment (Spec 10/11)
  const [counsellingRequests, setCounsellingRequests] = useState<AdminCounsellingRequest[]>([]);
  const [eligibleCounsellors, setEligibleCounsellors] = useState<EligibleCounsellor[]>([]);
  const [assignForm, setAssignForm] = useState({
    requestId: "",
    targetCounsellorId: "",
    additionalCounsellorIds: [] as string[],
    startsAt: "",
    endsAt: "",
    meetingLink: "",
  });

  // Phase 6: Meeting completion approval & versioned counselling commission rules
  const [completions, setCompletions] = useState<AdminCounsellingCompletion[]>([]);
  const [counsellingCommissionRules, setCounsellingCommissionRules] = useState<AdminCounsellingCommissionRule[]>([]);
  const [completionReview, setCompletionReview] = useState<Record<string, string>>({});
  const [ccRuleForm, setCcRuleForm] = useState({ targetRupees: 1000, attendeeRupees: 300 });

  // Phase 7: Referral Partner lifetime attribution & versioned commission rules
  const [referralCommissionRules, setReferralCommissionRules] = useState<AdminReferralCommissionRule[]>([]);
  const [referralGuardians, setReferralGuardians] = useState<AdminReferralAttribution[]>([]);
  const [referralPartners, setReferralPartners] = useState<
    { id: string; displayName: string; partnerCode: string }[]
  >([]);
  const [referralRuleForm, setReferralRuleForm] = useState<{
    type: "PERCENT" | "FIXED";
    value: number;
    basis: "DISCOUNTED_AMOUNT" | "NET_EXCLUDING_TAX";
  }>({ type: "PERCENT", value: 15, basis: "DISCOUNTED_AMOUNT" });
  const [attributionDraft, setAttributionDraft] = useState<Record<string, { partnerId: string; reason: string }>>({});

  // Phase 8: wallet management & ledger reconciliation (Spec 15/20)
  const [walletSummaries, setWalletSummaries] = useState<AdminWalletSummary[]>([]);
  const [walletInconsistentCount, setWalletInconsistentCount] = useState(0);

  // Phase 9: filters & reporting (Spec 20/24). Free-text search is handled by DataTable.
  const [userStatusFilter, setUserStatusFilter] = useState("ALL");
  const [ticketStatusFilter, setTicketStatusFilter] = useState("ALL");
  const [ticketReply, setTicketReply] = useState<Record<string, string>>({});

  const load = useCallback(async () => {
    try {
      const [authRes, adminRes] = await Promise.all([
        apiFetch<NonNullable<typeof me>>("/api/auth/me"),
        apiFetch<AdminDashboardData>("/api/admin/dashboard"),
      ]);
      setMe(authRes);
      setData(adminRes);
      setSettingsDraft(adminRes.settings);
    } catch {
      router.replace("/login");
    }
  }, [router]);

  useEffect(() => {
    void load();
  }, [load]);

  const loadCounselling = useCallback(async () => {
    try {
      const res = await apiFetch<{ requests: AdminCounsellingRequest[] }>("/api/admin/counselling/requests");
      setCounsellingRequests(res.requests || []);
    } catch {
      setCounsellingRequests([]);
    }
  }, []);

  const loadCompletions = useCallback(async () => {
    try {
      const res = await apiFetch<{ completions: AdminCounsellingCompletion[]; commissionRules: AdminCounsellingCommissionRule[] }>(
        "/api/admin/counselling/completions",
      );
      setCompletions(res.completions || []);
      setCounsellingCommissionRules(res.commissionRules || []);
    } catch {
      setCompletions([]);
    }
  }, []);

  useEffect(() => {
    if (tab !== "counselling") return;
    void loadCounselling();
    void loadCompletions();
  }, [tab, loadCounselling, loadCompletions]);

  const loadReferral = useCallback(async () => {
    try {
      const [rulesRes, attrRes] = await Promise.all([
        apiFetch<{ rules: AdminReferralCommissionRule[] }>("/api/admin/referral/commission-rules"),
        apiFetch<{ guardians: AdminReferralAttribution[]; partners: { id: string; displayName: string; partnerCode: string }[] }>(
          "/api/admin/referral/attributions",
        ),
      ]);
      setReferralCommissionRules(rulesRes.rules || []);
      setReferralGuardians(attrRes.guardians || []);
      setReferralPartners(attrRes.partners || []);
    } catch {
      setReferralCommissionRules([]);
      setReferralGuardians([]);
    }
  }, []);

  useEffect(() => {
    if (tab !== "referral") return;
    void loadReferral();
  }, [tab, loadReferral]);

  const loadWallets = useCallback(async () => {
    try {
      const res = await apiFetch<{ summaries: AdminWalletSummary[]; inconsistentCount: number }>("/api/admin/wallets");
      setWalletSummaries(res.summaries || []);
      setWalletInconsistentCount(res.inconsistentCount || 0);
    } catch {
      setWalletSummaries([]);
    }
  }, []);

  useEffect(() => {
    if (tab !== "finance") return;
    void loadWallets();
  }, [tab, loadWallets]);

  async function createReferralRule(e: React.FormEvent) {
    e.preventDefault();
    try {
      await apiFetch("/api/admin/referral/commission-rules", {
        method: "POST",
        body: JSON.stringify({
          type: referralRuleForm.type,
          // PERCENT value is a percentage; FIXED value is entered in ₹ and sent as paise.
          value: referralRuleForm.type === "FIXED" ? Math.round(referralRuleForm.value * 100) : referralRuleForm.value,
          basis: referralRuleForm.basis,
        }),
      });
      notify("ok", "New referral commission rule version published.");
      await loadReferral();
    } catch (err) {
      notify("err", err instanceof Error ? err.message : "Could not publish rule");
    }
  }

  async function correctAttribution(guardianUserId: string) {
    const draft = attributionDraft[guardianUserId];
    if (!draft?.reason || draft.reason.trim().length < 3) {
      notify("err", "A reason is required to correct attribution.");
      return;
    }
    try {
      await apiFetch(`/api/admin/referral/attributions/${guardianUserId}`, {
        method: "POST",
        body: JSON.stringify({ partnerId: draft.partnerId || undefined, reason: draft.reason.trim() }),
      });
      notify("ok", "Guardian referral attribution corrected (audited).");
      setAttributionDraft((d) => ({ ...d, [guardianUserId]: { partnerId: "", reason: "" } }));
      await loadReferral();
    } catch (err) {
      notify("err", err instanceof Error ? err.message : "Could not correct attribution");
    }
  }

  async function reviewCounselling(
    id: string,
    decision: "UNDER_REVIEW" | "AWAITING_ASSIGNMENT" | "REJECTED",
    note?: string,
  ) {
    try {
      await apiFetch(`/api/admin/counselling/requests/${id}/review`, {
        method: "POST",
        body: JSON.stringify({ decision, note }),
      });
      notify("ok", `Counselling request marked ${decision.replace(/_/g, " ").toLowerCase()}.`);
      await loadCounselling();
    } catch (err) {
      notify("err", err instanceof Error ? err.message : "Could not update request");
    }
  }

  async function loadEligibleCounsellors(requestId: string, startsAt?: string, endsAt?: string) {
    const params = new URLSearchParams({ requestId });
    if (startsAt && endsAt) {
      params.set("startsAt", new Date(startsAt).toISOString());
      params.set("endsAt", new Date(endsAt).toISOString());
    }
    const res = await apiFetch<{ counsellors: EligibleCounsellor[] }>(
      `/api/admin/counselling/eligible-counsellors?${params.toString()}`,
    );
    setEligibleCounsellors(res.counsellors || []);
  }

  async function assignCounselling(e: React.FormEvent) {
    e.preventDefault();
    if (!assignForm.requestId || !assignForm.targetCounsellorId || !assignForm.startsAt || !assignForm.endsAt) {
      notify("err", "Select a counsellor and a valid appointment window.");
      return;
    }
    try {
      await apiFetch(`/api/admin/counselling/requests/${assignForm.requestId}/assign`, {
        method: "POST",
        body: JSON.stringify({
          targetCounsellorId: assignForm.targetCounsellorId,
          additionalCounsellorIds: assignForm.additionalCounsellorIds,
          startsAt: new Date(assignForm.startsAt).toISOString(),
          endsAt: new Date(assignForm.endsAt).toISOString(),
          meetingLink: assignForm.meetingLink.trim() || undefined,
        }),
      });
      setAssignForm({
        requestId: "",
        targetCounsellorId: "",
        additionalCounsellorIds: [],
        startsAt: "",
        endsAt: "",
        meetingLink: "",
      });
      setEligibleCounsellors([]);
      notify("ok", "Counsellor assigned & appointment confirmed. Guardian notified.");
      await loadCounselling();
    } catch (err) {
      notify("err", err instanceof Error ? err.message : "Could not assign counsellor");
    }
  }

  async function reviewCompletion(id: string, decision: "APPROVE" | "REJECT") {
    try {
      const note = (completionReview[id] || "").trim() || undefined;
      const res = await apiFetch<{ commission?: { creditedCount: number; totalPaise: number } }>(
        `/api/admin/counselling/completions/${id}/review`,
        { method: "POST", body: JSON.stringify({ decision, note }) },
      );
      if (decision === "APPROVE") {
        notify("ok", `Completion approved. ${res.commission?.creditedCount || 0} commission(s) credited (${inr(res.commission?.totalPaise || 0)}).`);
      } else {
        notify("ok", "Completion rejected — target counsellor notified to resubmit.");
      }
      setCompletionReview((r) => ({ ...r, [id]: "" }));
      await Promise.all([loadCompletions(), loadCounselling()]);
    } catch (err) {
      notify("err", err instanceof Error ? err.message : "Could not review completion");
    }
  }

  async function createCounsellingCommissionRule(e: React.FormEvent) {
    e.preventDefault();
    try {
      await apiFetch("/api/admin/counselling/commission-rules", {
        method: "POST",
        body: JSON.stringify({
          targetAmountPaise: Math.round(ccRuleForm.targetRupees * 100),
          attendeeAmountPaise: Math.round(ccRuleForm.attendeeRupees * 100),
        }),
      });
      notify("ok", "New counselling commission rule version created (applies to future assignments).");
      await loadCompletions();
    } catch (err) {
      notify("err", err instanceof Error ? err.message : "Could not create commission rule");
    }
  }

  async function toggleUserStatus(userId: string, current: string) {
    await apiFetch(`/api/admin/users/${userId}`, {
      method: "PATCH",
      body: JSON.stringify({ status: current === "ACTIVE" ? "SUSPENDED" : "ACTIVE" }),
    });
    notify("ok", "User status updated.");
    await load();
  }

  async function impersonateUser(userId: string) {
    const res = await apiFetch<{ accessToken: string; user: { activeRole: string } }>(
      `/api/admin/users/${userId}/impersonate`,
      { method: "POST" },
    );
    const raw = localStorage.getItem("kareer360-auth");
    const prev = raw ? JSON.parse(raw) : {};
    setStoredTokens({ accessToken: res.accessToken, refreshToken: prev.refreshToken || "" });
    router.push(roleHome(res.user.activeRole));
  }

  async function updateCounsellor(id: string, patch: Record<string, unknown>) {
    await apiFetch(`/api/admin/counsellors/${id}`, {
      method: "PATCH",
      body: JSON.stringify(patch),
    });
    notify("ok", "Counsellor updated & audited.");
    await load();
  }

  async function recalculateTiers() {
    await apiFetch("/api/admin/counsellors/recalculate-tiers", { method: "POST" });
    notify("ok", "Counsellor scores and Gold/Silver/Bronze tiers recalculated.");
    await load();
  }

  async function createCoupon(e: React.FormEvent) {
    e.preventDefault();
    await apiFetch("/api/admin/coupons", {
      method: "POST",
      body: JSON.stringify(couponForm),
    });
    setCouponForm({ code: "", discountType: "PERCENT", value: 15 });
    notify("ok", "Coupon published.");
    await load();
  }

  async function createCourse(e: React.FormEvent) {
    e.preventDefault();
    await apiFetch("/api/admin/courses", {
      method: "POST",
      body: JSON.stringify(courseForm),
    });
    setCourseForm({ title: "", category: "Career Clarity", audience: "MEMBERS_ONLY", description: "", pricePaise: 0 });
    notify("ok", "Course published with audience RBAC.");
    await load();
  }

  async function createCommissionRule(e: React.FormEvent) {
    e.preventDefault();
    await apiFetch("/api/admin/commission-rules", {
      method: "POST",
      body: JSON.stringify({
        ...ruleForm,
        targetKey: ruleForm.targetKey || undefined,
      }),
    });
    notify("ok", "Versioned commission rule created (applies to future orders only).");
    await load();
  }

  async function runSettlement() {
    const res = await apiFetch<{ totalReleasedPaise: number; releasedCount: number }>("/api/admin/settlements/run", {
      method: "POST",
      body: JSON.stringify({ forceAll: true }),
    });
    notify("ok", `Settlement executed: ${inr(res.totalReleasedPaise)} released across ${res.releasedCount} item(s).`);
    await load();
  }

  async function decidePayout(id: string, approve: boolean) {
    await apiFetch(`/api/admin/payouts/${id}/decision`, {
      method: "POST",
      body: JSON.stringify({ approve }),
    });
    notify("ok", approve ? "Payout approved & executed." : "Payout reversed to Main Wallet.");
    await load();
  }

  // Phase 9: client-side CSV reporting export (Spec 20/24).
  function exportCsv(filename: string, rows: (string | number)[][]) {
    const escape = (v: string | number) => `"${String(v ?? "").replace(/"/g, '""')}"`;
    const csv = rows.map((r) => r.map(escape).join(",")).join("\r\n");
    const blob = new Blob([`\uFEFF${csv}`], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  }

  async function updateTicket(id: string, status: string) {
    const reply = ticketReply[id]?.trim();
    await apiFetch(`/api/admin/support-tickets/${id}`, {
      method: "PATCH",
      body: JSON.stringify(reply ? { status, reply } : { status }),
    });
    setTicketReply((prev) => ({ ...prev, [id]: "" }));
    notify("ok", `Support ticket marked ${status.replace(/_/g, " ").toLowerCase()}.`);
    await load();
  }

  function exportPayouts() {
    exportCsv(`kareer360-payouts-${new Date().toISOString().slice(0, 10)}.csv`, [
      ["Payout ID", "User ID", "Gross INR", "TDS INR", "Net INR", "Status", "Destination"],
      ...data!.payouts.map((p) => [
        p.id,
        p.userId,
        (p.amountPaise / 100).toFixed(2),
        (p.tdsPaise / 100).toFixed(2),
        (p.netPaise / 100).toFixed(2),
        p.status,
        p.destination,
      ]),
    ]);
  }

  async function saveSettings(e: React.FormEvent) {
    e.preventDefault();
    if (!settingsDraft) return;
    await apiFetch("/api/admin/settings", {
      method: "PATCH",
      body: JSON.stringify(settingsDraft),
    });
    notify("ok", "Global Kareer360 settings saved.");
    await load();
  }

  async function createCategory(e: React.FormEvent) {
    e.preventDefault();
    await apiFetch("/api/admin/categories", { method: "POST", body: JSON.stringify(catForm) });
    setCatForm({ name: "", description: "" });
    notify("ok", "Category created.");
    await load();
  }

  async function toggleCategoryActive(id: string, active: boolean) {
    await apiFetch(`/api/admin/categories/${id}`, { method: "PATCH", body: JSON.stringify({ active }) });
    await load();
  }

  async function toggleCounsellorCategory(cns: AdminDashboardData["counsellors"][number], catId: string) {
    const next = cns.categoryIds.includes(catId)
      ? cns.categoryIds.filter((id) => id !== catId)
      : [...cns.categoryIds, catId];
    await updateCounsellor(cns.id, { categoryIds: next });
  }

  async function toggleTestCategory(test: AdminDashboardData["tests"][number], catId: string) {
    const next = test.categoryIds.includes(catId)
      ? test.categoryIds.filter((id) => id !== catId)
      : [...test.categoryIds, catId];
    await apiFetch(`/api/admin/tests/${test.id}`, { method: "PATCH", body: JSON.stringify({ categoryIds: next }) });
    notify("ok", "Assessment category mapping updated.");
    await load();
  }

  if (!me || !data) {
    return <div className="grid min-h-screen place-items-center bg-[#F5F7FB] text-slate-600">Loading Admin Control Plane...</div>;
  }

  // Phase 9: derived filtered lists for the status dropdowns (Spec 20/24). Free-text search is handled by DataTable.
  const filteredUsers = data.users.filter((u) => userStatusFilter === "ALL" || u.status === userStatusFilter);
  const filteredTickets = data.tickets.filter((t) => ticketStatusFilter === "ALL" || t.status === ticketStatusFilter);
  const selectedUser = data.users.find((u) => u.id === userStatusModalId) || null;
  const selectedCounsellor = data.counsellors.find((c) => c.id === counsellorModalId) || null;
  const selectedTest = data.tests.find((t) => t.id === testMappingModalId) || null;
  const selectedTicket = data.tickets.find((t) => t.id === ticketModalId) || null;
  const selectedCompletion = completions.find((c) => c.id === completionModalId) || null;
  const selectedGuardian = referralGuardians.find((g) => g.userId === attributionModalId) || null;
  const selectedPayout = data.payouts.find((p) => p.id === payoutDecisionId) || null;

  // Column definitions for the paginated tables
  type CommissionRuleRow = AdminDashboardData["commissionRules"][number];
  type PayoutRow = AdminDashboardData["payouts"][number];
  type ReferralTxRow = AdminDashboardData["referralTransactions"][number];
  type CounsellorRow = AdminDashboardData["counsellors"][number];
  type UserRow = AdminDashboardData["users"][number];
  type CouponRow = AdminDashboardData["coupons"][number];
  type CourseRow = AdminDashboardData["courses"][number];
  type CategoryRow = AdminDashboardData["categories"][number];
  type TestRow = AdminDashboardData["tests"][number];
  type AuditRow = AdminDashboardData["auditLogs"][number];
  type TicketRow = AdminDashboardData["tickets"][number];

  const walletCols: Column<AdminWalletSummary>[] = [
    { key: "account", header: "Account", render: (w) => <span className="font-mono text-[11px] font-semibold text-slate-700">{w.userId}</span> },
    { key: "lien", header: "Pending Lien", align: "right", render: (w) => inr(w.pendingLienPaise) },
    { key: "main", header: "Available (Main)", align: "right", render: (w) => inr(w.availableMainPaise) },
    { key: "tds", header: "TDS Withheld", align: "right", className: "text-amber-700", render: (w) => inr(w.tdsWithheldPaise) },
    { key: "lifetime", header: "Lifetime", align: "right", render: (w) => inr(w.lifetimePaise) },
    { key: "paid", header: "Paid (Net)", align: "right", className: "text-emerald-700", render: (w) => inr(w.paidNetPaise) },
    { key: "state", header: "Status", render: (w) => (
      <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${w.consistent ? "bg-emerald-100 text-emerald-800" : "bg-red-100 text-red-700"}`}>
        {w.consistent ? "Reconciled" : "Mismatch"}
      </span>
    ) },
  ];

  const commissionRuleCols: Column<CommissionRuleRow>[] = [
    { key: "scope", header: "Scope", render: (r) => <strong className="text-slate-800">{r.scope}</strong> },
    { key: "target", header: "Target Key", render: (r) => r.targetKey || "—" },
    { key: "percent", header: "Commission", align: "right", render: (r) => `${r.percent}%` },
    { key: "from", header: "Effective From", render: (r) => fmtDate(r.effectiveFrom) },
  ];

  const payoutCols: Column<PayoutRow>[] = [
    { key: "gross", header: "Gross", align: "right", render: (p) => <span className="font-bold text-slate-900">{inr(p.amountPaise)}</span> },
    { key: "net", header: "Net (after TDS)", align: "right", render: (p) => inr(p.netPaise) },
    { key: "dest", header: "Destination", render: (p) => <span className="text-slate-500">{p.destination}</span> },
    { key: "status", header: "Status", render: (p) => p.status },
    { key: "actions", header: "Actions", render: (p) => p.status === "REQUESTED" ? (
      <button type="button" onClick={() => setPayoutDecisionId(p.id)} className="rounded-lg bg-teal-600 px-3 py-1.5 font-bold text-white">Review</button>
    ) : <span className="text-[11px] text-slate-400">—</span> },
  ];

  const referralTxCols: Column<ReferralTxRow>[] = [
    { key: "order", header: "Order", render: (rt) => <span className="font-bold text-slate-900">{rt.orderNumber}</span> },
    { key: "tx", header: "Tx #", align: "center", render: (rt) => rt.transactionNumber },
    { key: "pct", header: "Commission %", align: "center", render: (rt) => `${rt.commissionPct}%` },
    { key: "amount", header: "Commission", align: "right", render: (rt) => <span className="font-bold text-emerald-700">{inr(rt.commissionPaise)}</span> },
    { key: "status", header: "Status", render: (rt) => rt.status },
  ];

  const counsellorCols: Column<CounsellorRow>[] = [
    { key: "name", header: "Counsellor", render: (c) => (
      <div className="flex items-center gap-2">
        <span className="font-bold text-slate-900">{c.displayName}</span>
        {c.counsellorCode && <span className="rounded-full bg-slate-200 px-2 py-0.5 font-mono text-[10px] text-slate-700">{c.counsellorCode}</span>}
      </div>
    ) },
    { key: "tier", header: "Tier", render: (c) => <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-800">{c.tier} ({c.tierScore})</span> },
    { key: "kyc", header: "KYC", render: (c) => c.kycStatus },
    { key: "status", header: "Status", render: (c) => c.onboardingStatus },
    { key: "rating", header: "Rating", align: "center", render: (c) => c.averageRating },
    { key: "cats", header: "Categories", render: (c) => <span className="text-slate-500">{data.categories.filter((cat) => c.categoryIds?.includes(cat.id)).map((cat) => cat.name).join(", ") || "—"}</span> },
    { key: "actions", header: "Actions", render: (c) => (
      <div className="flex flex-wrap gap-2">
        <button type="button" onClick={() => setCounsellorModalId(c.id)} className="inline-flex items-center gap-1 rounded-lg border border-slate-300 px-2.5 py-1 font-bold hover:bg-slate-50"><Pencil className="h-3 w-3" /> Edit</button>
        <button type="button" onClick={() => updateCounsellor(c.id, { kycStatus: "VERIFIED", onboardingStatus: "ACTIVE" })} className="rounded-lg bg-[#0F213A] px-2.5 py-1 font-bold text-white">Verify KYC</button>
      </div>
    ) },
  ];

  const userCols: Column<UserRow>[] = [
    { key: "name", header: "User", render: (u) => <span className="font-bold text-slate-900">{u.fullName || "Unnamed"}</span> },
    { key: "mobile", header: "Mobile", render: (u) => <span className="font-mono">{u.mobile}</span> },
    { key: "roles", header: "Roles", render: (u) => u.roles.join(", ") },
    { key: "status", header: "Status", render: (u) => <span className="font-bold">{u.status}</span> },
    { key: "actions", header: "Actions", render: (u) => (
      <div className="flex flex-wrap gap-2">
        <button type="button" onClick={() => impersonateUser(u.id)} className="inline-flex items-center gap-1 rounded-lg border border-slate-300 px-2.5 py-1 font-bold hover:bg-slate-50"><Eye className="h-3 w-3" /> Impersonate</button>
        <button type="button" onClick={() => setUserStatusModalId(u.id)} className="rounded-lg border border-slate-200 px-2.5 py-1 font-semibold text-slate-600">Change Status</button>
      </div>
    ) },
  ];

  const counsellingRequestCols: Column<AdminCounsellingRequest>[] = [
    { key: "member", header: "Member", render: (r) => (
      <div>
        <div className="font-bold text-slate-900">{r.memberName || r.profileId}</div>
        <div className="text-[11px] text-slate-500">{r.guardianName}</div>
      </div>
    ) },
    { key: "assess", header: "Assessment", render: (r) => r.testSlug || "—" },
    { key: "reason", header: "Reason", className: "max-w-[240px]", render: (r) => r.reason },
    { key: "status", header: "Status", render: (r) => (
      <>
        <span className="rounded-full bg-slate-100 px-2.5 py-0.5 font-bold text-slate-700">{r.status.replace(/_/g, " ")}</span>
        {r.adminReviewNote && <div className="mt-1 text-[11px] text-slate-400">{r.adminReviewNote}</div>}
      </>
    ) },
    { key: "appt", header: "Appointment", render: (r) => r.appointment ? (
      <>
        <div>{new Date(r.appointment.startsAt).toLocaleString("en-IN")}</div>
        <div className="text-[11px] text-slate-400">{r.appointment.status.replace(/_/g, " ")}</div>
      </>
    ) : "—" },
    { key: "actions", header: "Actions", render: (r) => ["COMPLETED", "CANCELLED", "REJECTED", "ASSIGNED"].includes(r.status) ? (
      <span className="text-[11px] text-slate-400">{r.status === "ASSIGNED" ? "Assigned" : "Closed"}</span>
    ) : (
      <div className="flex flex-wrap gap-1.5">
        <button type="button" onClick={() => reviewCounselling(r.id, "UNDER_REVIEW")} className="rounded-lg border border-slate-200 bg-white px-2 py-1 font-bold text-slate-700">Under Review</button>
        <button type="button" onClick={() => reviewCounselling(r.id, "AWAITING_ASSIGNMENT")} className="rounded-lg border border-slate-200 bg-white px-2 py-1 font-bold text-slate-700">Awaiting</button>
        <button type="button" onClick={() => reviewCounselling(r.id, "REJECTED", "Not eligible for counselling")} className="rounded-lg border border-red-200 bg-white px-2 py-1 font-bold text-red-600">Reject</button>
      </div>
    ) },
  ];

  const completionCols: Column<AdminCounsellingCompletion>[] = [
    { key: "member", header: "Member", render: (c) => (
      <div className="flex items-center gap-2">
        <span className="font-bold text-slate-900">{c.memberName || "Member"}</span>
        {c.memberCode && <span className="rounded-full bg-slate-100 px-2 py-0.5 font-mono text-[10px] font-bold text-slate-600">{c.memberCode}</span>}
      </div>
    ) },
    { key: "status", header: "Status", render: (c) => (
      <span className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
        c.status === "APPROVED" ? "bg-emerald-100 text-emerald-800" : c.status === "REJECTED" ? "bg-red-100 text-red-700" : "bg-amber-100 text-amber-800"
      }`}>
        {c.status.replace(/_/g, " ")}
      </span>
    ) },
    { key: "people", header: "Guardian / Target", render: (c) => (
      <div className="text-[11px] text-slate-600">
        <div>Guardian: {c.guardianName || "—"}</div>
        <div>Target: {c.targetCounsellorName || "—"}</div>
      </div>
    ) },
    { key: "session", header: "Session", render: (c) => c.appointment ? <span className="text-[11px]">{new Date(c.appointment.startsAt).toLocaleString("en-IN")}</span> : "—" },
    { key: "attendees", header: "Attendees", render: (c) => (
      <div className="text-[11px]">
        {c.selectedAttendeeIds.length === 0 ? "None (target only)" : c.attendees.map((a) => a.displayName).join(", ")}
        {c.sessionNotes && <div className="text-slate-400">Notes: {c.sessionNotes}</div>}
      </div>
    ) },
    { key: "snapshot", header: "Snapshot", render: (c) => c.commissionSnapshot ? (
      <div className="text-right text-[11px] text-slate-600">
        <div className="font-bold text-slate-700">Rule v{c.commissionSnapshot.ruleVersion}</div>
        <div>Target {inr(c.commissionSnapshot.targetAmountPaise)}</div>
        <div>Attendee {inr(c.commissionSnapshot.attendeeAmountPaise)}</div>
      </div>
    ) : "—" },
    { key: "actions", header: "Actions", render: (c) => c.status === "COMPLETION_REQUESTED" ? (
      <button type="button" onClick={() => setCompletionModalId(c.id)} className="rounded-xl bg-teal-600 px-4 py-2 font-bold text-white">Review</button>
    ) : c.adminReviewNote ? (
      <span className="text-[11px] text-slate-500">Note: {c.adminReviewNote}</span>
    ) : <span className="text-[11px] text-slate-400">—</span> },
  ];

  const ccRuleCols: Column<AdminCounsellingCommissionRule>[] = [
    { key: "version", header: "Version", render: (r) => <span className="font-bold text-slate-700">v{r.version}</span> },
    { key: "target", header: "Target", align: "right", render: (r) => inr(r.targetAmountPaise) },
    { key: "attendee", header: "Per Attendee", align: "right", render: (r) => inr(r.attendeeAmountPaise) },
    { key: "from", header: "Effective From", render: (r) => fmtDate(r.effectiveFrom) },
    { key: "state", header: "State", render: (r) => (
      <span className={`rounded-full px-2.5 py-0.5 font-bold ${r.active ? "bg-emerald-100 text-emerald-800" : "bg-slate-100 text-slate-500"}`}>{r.active ? "Active" : "Superseded"}</span>
    ) },
  ];

  const referralRuleCols: Column<AdminReferralCommissionRule>[] = [
    { key: "version", header: "Version", render: (r) => <span className="font-bold text-slate-700">v{r.version}</span> },
    { key: "type", header: "Type", render: (r) => r.type },
    { key: "value", header: "Value", align: "right", render: (r) => <span className="font-bold text-slate-700">{r.type === "FIXED" ? inr(r.value) : `${r.value}%`}</span> },
    { key: "basis", header: "Basis", render: (r) => <span className="text-slate-500">{r.basis.replace(/_/g, " ").toLowerCase()}</span> },
    { key: "from", header: "Effective From", render: (r) => fmtDate(r.effectiveFrom) },
    { key: "state", header: "State", render: (r) => (
      <span className={`rounded-full px-2.5 py-0.5 font-bold ${r.active ? "bg-emerald-100 text-emerald-800" : "bg-slate-100 text-slate-500"}`}>{r.active ? "Active" : "Superseded"}</span>
    ) },
  ];

  const attributionCols: Column<AdminReferralAttribution>[] = [
    { key: "guardian", header: "Guardian", render: (g) => <span className="font-bold text-slate-800">{g.fullName || g.userId}</span> },
    { key: "mobile", header: "Mobile", render: (g) => <span className="font-mono text-slate-500">{g.mobile}</span> },
    { key: "partner", header: "Current Partner", render: (g) => {
      const partner = referralPartners.find((p) => p.id === g.attributedReferralPartnerId);
      return <span className="text-slate-600">{partner ? `${partner.displayName} (${partner.partnerCode})` : "— none —"}</span>;
    } },
    { key: "actions", header: "Actions", render: (g) => (
      <button type="button" onClick={() => setAttributionModalId(g.userId)} className="inline-flex items-center gap-1 rounded-lg bg-[#0F213A] px-3 py-1.5 text-[11px] font-bold text-white"><Pencil className="h-3 w-3" /> Correct</button>
    ) },
  ];

  const couponCols: Column<CouponRow>[] = [
    { key: "code", header: "Code", render: (c) => <span className="font-mono font-bold text-slate-900">{c.code}</span> },
    { key: "type", header: "Type", render: (c) => c.discountType },
    { key: "value", header: "Value", align: "right", render: (c) => c.value },
    { key: "used", header: "Used", align: "right", render: (c) => c.usedCount },
    { key: "state", header: "State", render: (c) => (
      <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${c.active ? "bg-emerald-100 text-emerald-800" : "bg-slate-200 text-slate-600"}`}>{c.active ? "Active" : "Inactive"}</span>
    ) },
  ];

  const courseCols: Column<CourseRow>[] = [
    { key: "title", header: "Course", render: (c) => <span className="font-semibold text-slate-900">{c.title}</span> },
    { key: "category", header: "Category", render: (c) => c.category },
    { key: "audience", header: "Audience", render: (c) => <span className="rounded-full bg-indigo-50 px-2 py-0.5 text-[10px] font-bold text-indigo-700">{c.audience}</span> },
    { key: "mandatory", header: "Mandatory", align: "center", render: (c) => (c.isMandatory ? "Yes" : "No") },
    { key: "price", header: "Price", align: "right", render: (c) => inr(c.pricePaise) },
  ];

  const categoryCols: Column<CategoryRow>[] = [
    { key: "name", header: "Category", render: (c) => <strong className="text-slate-900">{c.name}</strong> },
    { key: "slug", header: "Slug", render: (c) => <span className="font-mono text-[11px] text-slate-500">{c.slug}</span> },
    { key: "desc", header: "Description", render: (c) => <span className="text-slate-500">{c.description}</span> },
    { key: "state", header: "State", render: (c) => (
      <button type="button" onClick={() => toggleCategoryActive(c.id, !c.active)} className={`rounded-lg px-2 py-0.5 text-[10px] font-bold ${c.active ? "bg-emerald-100 text-emerald-800" : "bg-slate-200 text-slate-600"}`}>{c.active ? "Active" : "Inactive"}</button>
    ) },
  ];

  const testCols: Column<TestRow>[] = [
    { key: "title", header: "Assessment", render: (t) => <span className="font-bold text-slate-900">{t.title}</span> },
    { key: "category", header: "Category", render: (t) => t.category },
    { key: "price", header: "Price", align: "right", render: (t) => inr(t.pricePaise) },
    { key: "questions", header: "Questions", align: "center", render: (t) => t.questionCount },
    { key: "mapped", header: "Mapped Categories", render: (t) => <span className="text-slate-500">{data.categories.filter((cat) => t.categoryIds?.includes(cat.id)).map((cat) => cat.name).join(", ") || "—"}</span> },
    { key: "actions", header: "Actions", render: (t) => (
      <button type="button" onClick={() => setTestMappingModalId(t.id)} className="inline-flex items-center gap-1 rounded-lg border border-slate-300 px-2.5 py-1 font-bold hover:bg-slate-50"><Pencil className="h-3 w-3" /> Map</button>
    ) },
  ];

  const auditCols: Column<AuditRow>[] = [
    { key: "action", header: "Action", render: (log) => <span className="font-bold text-slate-900">{log.action}</span> },
    { key: "actor", header: "Actor", render: (log) => log.actorName || "—" },
    { key: "entity", header: "Entity", render: (log) => <span className="text-slate-500">{log.entityType} ({log.entityId})</span> },
    { key: "at", header: "When", align: "right", render: (log) => <span className="text-slate-400">{fmtDate(log.createdAt)}</span> },
  ];

  const ticketCols: Column<TicketRow>[] = [
    { key: "subject", header: "Subject", render: (t) => <span className="font-bold text-slate-900">{t.subject}</span> },
    { key: "message", header: "Message", className: "max-w-[260px]", render: (t) => <span className="text-slate-600">{t.message}</span> },
    { key: "user", header: "User", render: (t) => <span className="font-mono text-[11px] text-slate-500">{t.userId}</span> },
    { key: "created", header: "Created", render: (t) => fmtDate(t.createdAt) },
    { key: "status", header: "Status", render: (t) => (
      <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
        t.status === "RESOLVED" ? "bg-emerald-100 text-emerald-800" : t.status === "IN_PROGRESS" ? "bg-amber-100 text-amber-800" : "bg-red-100 text-red-700"
      }`}>{t.status}</span>
    ) },
    { key: "actions", header: "Actions", render: (t) => t.status !== "RESOLVED" ? (
      <button type="button" onClick={() => setTicketModalId(t.id)} className="rounded-xl bg-teal-600 px-3 py-1.5 font-bold text-white">Respond</button>
    ) : <span className="text-[11px] text-slate-400">Closed</span> },
  ];

  return (
    <PortalShell
      user={me.user}
      notifications={me.notifications}
      activeTab={tab}
      onTabChange={setTab}
      onUserUpdated={load}
      title="Kareer360 Control Plane"
      subtitle={`Signed in as ${data.role} · RBAC-enforced operations, finance & CMS`}
      tabs={[
        { id: "analytics", label: "Executive Analytics", icon: <BarChart3 className="h-4 w-4" /> },
        { id: "finance", label: "Finance & Settlements", icon: <Landmark className="h-4 w-4" />, badge: data.payouts.filter((p) => p.status === "REQUESTED").length },
        { id: "users", label: "Users & Counsellors", icon: <Users className="h-4 w-4" /> },
        {
          id: "counselling",
          label: "Counselling Requests",
          icon: <Video className="h-4 w-4" />,
          badge: counsellingRequests.filter((r) => ["REQUESTED", "UNDER_REVIEW", "AWAITING_ASSIGNMENT"].includes(r.status)).length || undefined,
        },
        { id: "cms", label: "Coupons & Courses CMS", icon: <Tag className="h-4 w-4" /> },
        { id: "referral", label: "Referral Program", icon: <Share2 className="h-4 w-4" /> },
        {
          id: "support",
          label: "Support Tickets",
          icon: <Activity className="h-4 w-4" />,
          badge: data.tickets.filter((t) => t.status === "OPEN").length || undefined,
        },
        { id: "settings", label: "Settings & Audit Log", icon: <Settings className="h-4 w-4" /> },
      ]}
    >
      {tab === "analytics" && (
        <div className="space-y-6">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {[
              { label: "Platform Revenue", val: inr(data.analytics.totalRevenuePaise), sub: `${data.analytics.ordersCount} paid orders` },
              { label: "Assessment Completion", val: `${data.analytics.completionRate}%`, sub: `${data.analytics.totalProfiles} active family profiles` },
              { label: "Pending Lien Liability", val: inr(data.analytics.pendingLienTotalPaise), sub: "Awaiting settlement day" },
              { label: "Withdrawable Main Pool", val: inr(data.analytics.mainWalletTotalPaise), sub: `${data.analytics.activeCounsellors} active counsellors` },
            ].map((k) => (
              <div key={k.label} className="card-smooth rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                <div className="text-xs font-bold uppercase tracking-wider text-slate-400">{k.label}</div>
                <div className="mt-2 text-2xl font-extrabold text-slate-900">{k.val}</div>
                <div className="mt-1 text-xs text-slate-500">{k.sub}</div>
              </div>
            ))}
          </div>

          <div className="grid gap-6 lg:grid-cols-2">
            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
              <h3 className="text-base font-bold text-slate-900">Revenue Velocity (INR)</h3>
              <p className="text-xs text-slate-500 mb-3">Assessments, family plans &amp; counselling packages</p>
              <TrendAreaChart
                series={[
                  { label: "W1", value: 18500 },
                  { label: "W2", value: 29400 },
                  { label: "W3", value: 26100 },
                  { label: "W4", value: 42800 },
                  { label: "W5", value: 53900 },
                  { label: "Current", value: Math.round(data.analytics.totalRevenuePaise / 100) },
                ]}
              />
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-5">
              <div>
                <h3 className="text-base font-bold text-slate-900">Demand by City &amp; Age Band</h3>
                <div className="mt-3 space-y-2">
                  {data.analytics.cityDemand.map((c) => (
                    <div key={c.city} className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-slate-700">{c.city}</span>
                      <span className="rounded-full bg-teal-50 px-2.5 py-0.5 font-bold text-teal-800">{c.count} profile(s)</span>
                    </div>
                  ))}
                </div>
              </div>
              <div className="border-t border-slate-100 pt-4">
                <h4 className="text-xs font-bold uppercase text-slate-500">Age Band Distribution</h4>
                <div className="mt-2 flex flex-wrap gap-2">
                  {data.analytics.ageDemand.map((a) => (
                    <span key={a.ageBand} className="rounded-xl bg-slate-100 px-3 py-1.5 text-xs font-bold text-slate-700">
                      {a.ageBand}: {a.count}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {tab === "finance" && (
        <div className="space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-[#0F213A] p-6 text-white shadow-lg">
            <div>
              <h3 className="text-lg font-bold">Monthly Lien-to-Main Settlement Engine</h3>
              <p className="mt-1 text-xs text-slate-300">
                Releases eligible pending Lien wallet commissions to Main withdrawable balance across all counsellors &amp; partners.
              </p>
            </div>
            <button
              type="button"
              onClick={runSettlement}
              className="inline-flex items-center gap-2 rounded-xl bg-teal-500 px-5 py-2.5 text-xs font-extrabold text-slate-950 hover:bg-teal-400"
            >
              <Coins className="h-4 w-4" /> Run Settlement Batch Now
            </button>
          </div>

          {/* Phase 8: Wallet balances reconciled against the immutable ledger (Spec 15 & 16) */}
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="text-base font-bold text-slate-900">Wallet Management &amp; Ledger Reconciliation</h3>
                <p className="mt-1 text-xs text-slate-500">
                  Every account balance is recomputed from its ledger entries. TDS withheld and net paid are derived from the ledger, never edited directly.
                </p>
              </div>
              <div className="flex items-center gap-2">
                <span
                  className={`rounded-full px-3 py-1 text-[11px] font-bold ${
                    walletInconsistentCount === 0 ? "bg-emerald-100 text-emerald-800" : "bg-red-100 text-red-700"
                  }`}
                >
                  {walletInconsistentCount === 0 ? "All balances reconciled" : `${walletInconsistentCount} inconsistent`}
                </span>
                <button
                  type="button"
                  onClick={() => void loadWallets()}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 px-3 py-1.5 text-xs font-bold text-slate-700"
                >
                  <RefreshCw className="h-3.5 w-3.5" /> Refresh
                </button>
              </div>
            </div>
            <div className="mt-4">
              <DataTable
                rows={walletSummaries}
                columns={walletCols}
                getRowKey={(w) => w.walletId}
                searchableText={(w) => `${w.userId} ${w.walletId} ${w.consistent ? "reconciled" : "mismatch"}`}
                searchPlaceholder="Search account or status…"
                emptyMessage="No wallets recorded yet."
              />
            </div>
          </div>

          <div className="grid gap-6 lg:grid-cols-2">
            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="text-base font-bold text-slate-900">Versioned Commission Rules</h3>
                  <p className="text-xs text-slate-500">Applies strictly to future orders; past ledger history remains immutable.</p>
                </div>
                <button
                  type="button"
                  onClick={() => setCommissionRuleModal(true)}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#0F213A] px-3.5 py-2 text-xs font-bold text-white"
                >
                  <Plus className="h-3.5 w-3.5" /> New Rule Version
                </button>
              </div>
              <div className="mt-4">
                <DataTable
                  rows={data.commissionRules}
                  columns={commissionRuleCols}
                  getRowKey={(r) => r.id}
                  searchableText={(r) => `${r.scope} ${r.targetKey || ""} ${r.percent}`}
                  searchPlaceholder="Search scope or target…"
                  emptyMessage="No commission rules configured."
                />
              </div>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-base font-bold text-slate-900">Payout Requests &amp; Approvals</h3>
                <button
                  type="button"
                  onClick={exportPayouts}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 px-3 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-50"
                >
                  <FileText className="h-3.5 w-3.5" /> Export CSV
                </button>
              </div>
              <div className="mt-4">
                <DataTable
                  rows={data.payouts}
                  columns={payoutCols}
                  getRowKey={(p) => p.id}
                  searchableText={(p) => `${p.userId} ${p.destination} ${p.status}`}
                  searchPlaceholder="Search payouts…"
                  emptyMessage="No payout requests yet."
                />
              </div>
            </div>
          </div>

          {/* Dynamic Referral Commission Slabs & Transactions (Requirement 9) */}
          <div className="grid gap-6 lg:grid-cols-2">
            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-3">
              <h3 className="text-base font-bold text-slate-900">Dynamic Referral Commission Slabs</h3>
              <p className="text-xs text-slate-500">Step-down commission per referred user transaction until fixed floor percentage.</p>
              <div className="space-y-2">
                {(settingsDraft?.referralSlabs || []).map((slab, idx) => (
                  <div key={idx} className="flex items-center gap-3 text-xs">
                    <span className="w-36 font-semibold text-slate-700">
                      {idx === (settingsDraft?.referralSlabs?.length || 1) - 1
                        ? `Tx #${slab.transactionFrom}+ (Fixed Floor)`
                        : `Transaction #${slab.transactionFrom}`}
                    </span>
                    <input
                      type="number"
                      min={0}
                      max={80}
                      value={slab.percent}
                      onChange={(e) => {
                        if (!settingsDraft) return;
                        const next = [...(settingsDraft.referralSlabs || [])];
                        next[idx] = { ...next[idx], percent: Number(e.target.value) };
                        setSettingsDraft({ ...settingsDraft, referralSlabs: next });
                      }}
                      className="w-24 rounded-xl border border-slate-300 px-3 py-1.5 font-bold"
                    />
                    <span>%</span>
                  </div>
                ))}
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => {
                    if (!settingsDraft) return;
                    const current = settingsDraft.referralSlabs || [];
                    const nextTx = current.length ? current[current.length - 1].transactionFrom + 1 : 1;
                    setSettingsDraft({
                      ...settingsDraft,
                      referralSlabs: [...current, { transactionFrom: nextTx, percent: 10 }],
                    });
                  }}
                  className="rounded-xl border border-slate-300 px-3 py-2 text-xs font-bold text-slate-700"
                >
                  + Add Slab
                </button>
                <button
                  type="button"
                  onClick={saveSettings}
                  className="rounded-xl bg-teal-600 px-4 py-2 text-xs font-bold text-white"
                >
                  Save Referral Slabs
                </button>
              </div>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
              <h3 className="text-base font-bold text-slate-900">Referral Commission Ledger</h3>
              <div className="mt-4">
                <DataTable
                  rows={data.referralTransactions}
                  columns={referralTxCols}
                  getRowKey={(rt) => rt.id}
                  searchableText={(rt) => `${rt.orderNumber} ${rt.transactionNumber} ${rt.status}`}
                  searchPlaceholder="Search orders…"
                  emptyMessage="No referral transactions recorded yet."
                />
              </div>
            </div>
          </div>
        </div>
      )}

      {tab === "users" && (
        <div className="space-y-6">
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
              <h3 className="text-base font-bold text-slate-900">Counsellor Management, KYC &amp; Tiers</h3>
              <button type="button" onClick={recalculateTiers} className="inline-flex items-center gap-1.5 rounded-xl bg-teal-600 px-3.5 py-2 text-xs font-bold text-white">
                <RefreshCw className="h-3.5 w-3.5" /> Run Nightly Tier Recalculation
              </button>
            </div>
            <DataTable
              rows={data.counsellors}
              columns={counsellorCols}
              getRowKey={(c) => c.id}
              searchableText={(c) => `${c.displayName} ${c.counsellorCode || ""} ${c.tier} ${c.kycStatus} ${c.onboardingStatus}`}
              searchPlaceholder="Search by name, code, tier or status…"
              emptyMessage="No counsellors found."
            />
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
              <h3 className="text-base font-bold text-slate-900">All Users (Audited Impersonation &amp; Access)</h3>
            </div>
            <DataTable
              rows={filteredUsers}
              columns={userCols}
              getRowKey={(u) => u.id}
              searchableText={(u) => `${u.fullName || ""} ${u.mobile} ${u.roles.join(" ")} ${u.status}`}
              searchPlaceholder="Search name, mobile or role…"
              emptyMessage="No users found."
              toolbar={
                <select
                  value={userStatusFilter}
                  onChange={(e) => setUserStatusFilter(e.target.value)}
                  className="rounded-xl border border-slate-200 bg-white px-2.5 py-2 text-xs font-semibold text-slate-700 outline-none focus:border-teal-500"
                >
                  <option value="ALL">All statuses</option>
                  <option value="APPROVED">Approved</option>
                  <option value="PENDING_APPROVAL">Pending approval</option>
                  <option value="SUSPENDED">Suspended</option>
                  <option value="INACTIVE">Inactive</option>
                </select>
              }
            />
          </div>
        </div>
      )}

      {tab === "counselling" && (
        <div className="space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <div>
              <h3 className="text-base font-bold text-slate-900">Counselling Assignments</h3>
              <p className="mt-1 text-xs text-slate-500">
                Assign a reviewed request to a target counsellor (with optional additional attendees) and confirm the
                appointment window. Overlapping appointments are blocked automatically.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setAssignModal(true)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#0F213A] px-4 py-2.5 text-xs font-bold text-white"
            >
              <Plus className="h-3.5 w-3.5" /> Assign Counsellor
            </button>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <h3 className="text-base font-bold text-slate-900">Counselling Requests</h3>
            <div className="mt-4">
              <DataTable
                rows={counsellingRequests}
                columns={counsellingRequestCols}
                getRowKey={(r) => r.id}
                searchableText={(r) => `${r.memberName || ""} ${r.profileId} ${r.guardianName || ""} ${r.testSlug || ""} ${r.status}`}
                searchPlaceholder="Search member, assessment or status…"
                emptyMessage="No counselling requests yet."
              />
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <h3 className="text-base font-bold text-slate-900">Meeting Completion Requests</h3>
            <p className="mb-4 text-xs text-slate-500">
              Target counsellors submit these after a session, listing who actually attended. Approve to credit fixed
              commissions from the immutable snapshot; reject to let the counsellor resubmit.
            </p>
            <DataTable
              rows={completions}
              columns={completionCols}
              getRowKey={(c) => c.id}
              searchableText={(c) => `${c.memberName || ""} ${c.memberCode || ""} ${c.guardianName || ""} ${c.targetCounsellorName || ""} ${c.status}`}
              searchPlaceholder="Search member, counsellor or status…"
              emptyMessage="No completion requests submitted yet."
            />
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-base font-bold text-slate-900">Counselling Commission Rules</h3>
                <p className="text-xs text-slate-500">
                  Fixed commission model. Each new rule creates a new version; existing appointments keep their captured
                  snapshot, so historical payouts never change.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setCcRuleModal(true)}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#0F213A] px-3.5 py-2 text-xs font-bold text-white"
              >
                <Plus className="h-3.5 w-3.5" /> New Version
              </button>
            </div>
            <div className="mt-4">
              <DataTable
                rows={[...counsellingCommissionRules].sort((a, b) => b.version - a.version)}
                columns={ccRuleCols}
                getRowKey={(r) => r.id}
                searchableText={(r) => `v${r.version} ${r.active ? "active" : "superseded"}`}
                searchPlaceholder="Search version or state…"
                emptyMessage="No commission rules configured."
              />
            </div>
          </div>
        </div>
      )}

      {tab === "referral" && (
        <div className="space-y-6">
          <div className="rounded-2xl border border-indigo-200 bg-indigo-50 p-5">
            <div className="flex items-center gap-2 text-sm font-bold text-indigo-900">
              <Shield className="h-4 w-4" /> Referral Partner Lifetime Attribution
            </div>
            <p className="mt-1 text-xs text-indigo-800">
              Each Guardian is attributed to exactly one Referral Partner permanently. Every qualifying purchase by
              the Guardian or any member under it earns lifetime commission. Only Admins may correct attribution,
              with a mandatory reason recorded in the audit log.
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-base font-bold text-slate-900">Referral Partner Commission Rules</h3>
                <p className="text-xs text-slate-500">
                  Fixed or percentage commission with a documented calculation basis. Each publish creates a new version;
                  historical purchases keep the rule version applied at the time.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setReferralRuleModal(true)}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#0F213A] px-3.5 py-2 text-xs font-bold text-white"
              >
                <Plus className="h-3.5 w-3.5" /> Publish New Version
              </button>
            </div>
            <div className="mt-4">
              <DataTable
                rows={[...referralCommissionRules].sort((a, b) => b.version - a.version)}
                columns={referralRuleCols}
                getRowKey={(r) => r.id}
                searchableText={(r) => `v${r.version} ${r.type} ${r.basis} ${r.active ? "active" : "superseded"}`}
                searchPlaceholder="Search version, type or state…"
                emptyMessage="No referral commission rules configured."
              />
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <h3 className="text-base font-bold text-slate-900">Guardian Attributions</h3>
            <p className="mb-4 text-xs text-slate-500">
              Correct a Guardian's permanent referral partner when required. A reason is mandatory and is recorded in the audit log.
            </p>
            <DataTable
              rows={referralGuardians}
              columns={attributionCols}
              getRowKey={(g) => g.userId}
              searchableText={(g) => `${g.fullName || ""} ${g.userId} ${g.mobile}`}
              searchPlaceholder="Search guardian or mobile…"
              emptyMessage="No guardian attributions found."
            />
          </div>
        </div>
      )}

      {tab === "cms" && (
        <div className="grid gap-6 lg:grid-cols-2">
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-base font-bold text-slate-900">Coupon Engine</h3>
              <button type="button" onClick={() => setCouponModal(true)} className="inline-flex items-center gap-1.5 rounded-xl bg-[#0F213A] px-3.5 py-2 text-xs font-bold text-white">
                <Plus className="h-3.5 w-3.5" /> Create Coupon
              </button>
            </div>
            <div className="mt-4">
              <DataTable
                rows={data.coupons}
                columns={couponCols}
                getRowKey={(c) => c.id}
                searchableText={(c) => `${c.code} ${c.discountType}`}
                searchPlaceholder="Search coupons…"
                emptyMessage="No coupons published yet."
              />
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-base font-bold text-slate-900">LMS &amp; Training Builder (Audience RBAC)</h3>
              <button type="button" onClick={() => setCourseModal(true)} className="inline-flex items-center gap-1.5 rounded-xl bg-teal-600 px-3.5 py-2 text-xs font-bold text-white">
                <Plus className="h-3.5 w-3.5" /> Publish Course
              </button>
            </div>
            <div className="mt-4">
              <DataTable
                rows={data.courses}
                columns={courseCols}
                getRowKey={(c) => c.id}
                searchableText={(c) => `${c.title} ${c.category} ${c.audience}`}
                searchPlaceholder="Search courses…"
                emptyMessage="No courses published yet."
              />
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-base font-bold text-slate-900">Career &amp; Counsellor Categories</h3>
              <button type="button" onClick={() => setCategoryModal(true)} className="inline-flex items-center gap-1.5 rounded-xl bg-[#0F213A] px-3.5 py-2 text-xs font-bold text-white">
                <Plus className="h-3.5 w-3.5" /> Add Category
              </button>
            </div>
            <div className="mt-4">
              <DataTable
                rows={data.categories}
                columns={categoryCols}
                getRowKey={(c) => c.id}
                searchableText={(c) => `${c.name} ${c.slug} ${c.active ? "active" : "inactive"}`}
                searchPlaceholder="Search categories…"
                emptyMessage="No categories configured."
              />
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <h3 className="text-base font-bold text-slate-900">Assessment Category Mapping</h3>
            <p className="mt-1 mb-4 text-xs text-slate-500">Map each assessment to one or more categories so Guardians only see matching counsellors.</p>
            <DataTable
              rows={data.tests}
              columns={testCols}
              getRowKey={(t) => t.id}
              searchableText={(t) => `${t.title} ${t.category}`}
              searchPlaceholder="Search assessments…"
              emptyMessage="No assessments found."
            />
          </div>
        </div>
      )}

      {tab === "settings" && settingsDraft && (
        <div className="space-y-6">
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-base font-bold text-slate-900">Global Platform Settings</h3>
                <p className="mt-1 text-xs text-slate-500">Settlement day, refund window, TDS rate and family profile limits apply platform-wide.</p>
              </div>
              <button
                type="button"
                onClick={() => setSettingsModal(true)}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#0F213A] px-3.5 py-2 text-xs font-bold text-white"
              >
                <Pencil className="h-3.5 w-3.5" /> Edit Global Settings
              </button>
            </div>
            <div className="mt-4 grid gap-4 text-xs sm:grid-cols-2 lg:grid-cols-4">
              <div>
                <div className="font-bold uppercase tracking-wider text-slate-400">Settlement Day</div>
                <div className="mt-1 text-sm font-bold text-slate-800">{settingsDraft.settlementDayOfMonth}</div>
              </div>
              <div>
                <div className="font-bold uppercase tracking-wider text-slate-400">Refund Window</div>
                <div className="mt-1 text-sm font-bold text-slate-800">{settingsDraft.refundWindowDays} days</div>
              </div>
              <div>
                <div className="font-bold uppercase tracking-wider text-slate-400">TDS Rate</div>
                <div className="mt-1 text-sm font-bold text-slate-800">{settingsDraft.tdsRatePercent}%</div>
              </div>
              <div>
                <div className="font-bold uppercase tracking-wider text-slate-400">Max Family Profiles</div>
                <div className="mt-1 text-sm font-bold text-slate-800">{settingsDraft.maxProfilesPerAccount}</div>
              </div>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="mb-4 flex items-center gap-2">
              <Activity className="h-4 w-4 text-teal-600" />
              <h3 className="text-base font-bold text-slate-900">Immutable Audit Logs</h3>
            </div>
            <DataTable
              rows={data.auditLogs}
              columns={auditCols}
              getRowKey={(log) => log.id}
              searchableText={(log) => `${log.action} ${log.entityType} ${log.entityId} ${log.actorName || ""}`}
              searchPlaceholder="Filter by action, entity or actor…"
              emptyMessage="No audit entries recorded."
            />
          </div>
        </div>
      )}

      {tab === "support" && (
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="mb-4">
            <h3 className="text-base font-bold text-slate-900">Support Management</h3>
            <p className="mt-1 text-xs text-slate-500">Review Guardian/Counsellor/Partner support tickets, reply, and update status.</p>
          </div>
          <DataTable
            rows={filteredTickets}
            columns={ticketCols}
            getRowKey={(t) => t.id}
            searchableText={(t) => `${t.subject} ${t.message} ${t.userId} ${t.status}`}
            searchPlaceholder="Search tickets…"
            emptyMessage="No support tickets found."
            toolbar={
              <select
                value={ticketStatusFilter}
                onChange={(e) => setTicketStatusFilter(e.target.value)}
                className="rounded-xl border border-slate-200 bg-white px-2.5 py-2 text-xs font-semibold text-slate-700 outline-none focus:border-teal-500"
              >
                <option value="ALL">All statuses</option>
                <option value="OPEN">Open</option>
                <option value="IN_PROGRESS">In progress</option>
                <option value="RESOLVED">Resolved</option>
              </select>
            }
          />
        </div>
      )}

      {/* ================= Create / Edit / Action popup modals ================= */}

      <Modal
        open={commissionRuleModal}
        onClose={() => setCommissionRuleModal(false)}
        title="Create Versioned Commission Rule"
        subtitle="Applies strictly to future orders; past ledger history remains immutable."
        size="md"
      >
        <form onSubmit={createCommissionRule} className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-2">
            <select value={ruleForm.scope} onChange={(e) => setRuleForm({ ...ruleForm, scope: e.target.value })} className="rounded-xl border border-slate-300 px-3 py-2 text-xs">
              <option value="GLOBAL">GLOBAL</option>
              <option value="TIER">TIER</option>
              <option value="TEST">TEST</option>
              <option value="COUNSELLOR">COUNSELLOR</option>
              <option value="PARTNER">PARTNER</option>
            </select>
            <input placeholder="Target Key (e.g. GOLD)" value={ruleForm.targetKey} onChange={(e) => setRuleForm({ ...ruleForm, targetKey: e.target.value })} className="rounded-xl border border-slate-300 px-3 py-2 text-xs" />
            <input type="number" placeholder="Commission %" value={ruleForm.percent} onChange={(e) => setRuleForm({ ...ruleForm, percent: Number(e.target.value) })} className="rounded-xl border border-slate-300 px-3 py-2 text-xs" />
          </div>
          <ModalFooter>
            <button type="button" onClick={() => setCommissionRuleModal(false)} className="rounded-xl border border-slate-300 px-4 py-2 text-xs font-bold text-slate-700">Cancel</button>
            <button type="submit" className="rounded-xl bg-[#0F213A] px-4 py-2 text-xs font-bold text-white">Save New Rule Version</button>
          </ModalFooter>
        </form>
      </Modal>

      <Modal
        open={selectedPayout !== null}
        onClose={() => setPayoutDecisionId(null)}
        title="Review Payout Request"
        subtitle={selectedPayout ? `Gross ${inr(selectedPayout.amountPaise)} · Net ${inr(selectedPayout.netPaise)} after TDS` : undefined}
        size="sm"
      >
        {selectedPayout && (
          <div className="space-y-4 text-xs">
            <div className="space-y-2">
              <div className="flex items-center justify-between"><span className="text-slate-500">Destination</span><span className="font-semibold text-slate-800">{selectedPayout.destination}</span></div>
              <div className="flex items-center justify-between"><span className="text-slate-500">TDS withheld</span><span className="font-semibold text-slate-800">{inr(selectedPayout.tdsPaise)}</span></div>
              <div className="flex items-center justify-between"><span className="text-slate-500">Current status</span><span className="font-semibold text-slate-800">{selectedPayout.status}</span></div>
            </div>
            <ModalFooter>
              <button type="button" onClick={() => setPayoutDecisionId(null)} className="rounded-xl border border-slate-300 px-4 py-2 text-xs font-bold text-slate-700">Cancel</button>
              <button type="button" onClick={() => { void decidePayout(selectedPayout.id, false).then(() => setPayoutDecisionId(null)).catch(() => {}); }} className="rounded-xl border border-red-200 px-4 py-2 text-xs font-bold text-red-600">Reject</button>
              <button type="button" onClick={() => { void decidePayout(selectedPayout.id, true).then(() => setPayoutDecisionId(null)).catch(() => {}); }} className="rounded-xl bg-teal-600 px-4 py-2 text-xs font-bold text-white">Approve &amp; Execute</button>
            </ModalFooter>
          </div>
        )}
      </Modal>

      <Modal
        open={assignModal}
        onClose={() => setAssignModal(false)}
        title="Assign a Counsellor"
        subtitle="Pick a reviewed request, a target counsellor (with optional attendees) and the appointment window."
        size="lg"
      >
        <form onSubmit={assignCounselling} className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="block">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Request</span>
              <select
                value={assignForm.requestId}
                onChange={async (e) => {
                  const requestId = e.target.value;
                  setAssignForm({
                    requestId,
                    targetCounsellorId: "",
                    additionalCounsellorIds: [],
                    startsAt: "",
                    endsAt: "",
                    meetingLink: "",
                  });
                  if (requestId) await loadEligibleCounsellors(requestId);
                  else setEligibleCounsellors([]);
                }}
                className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-xs"
              >
                <option value="">Select a request</option>
                {counsellingRequests
                  .filter((r) => !["COMPLETED", "CANCELLED", "REJECTED", "ASSIGNED"].includes(r.status))
                  .map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.memberName || r.profileId} · {r.testSlug || "Counselling"}
                    </option>
                  ))}
              </select>
            </label>
            <label className="block">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Target Counsellor</span>
              <select
                value={assignForm.targetCounsellorId}
                onChange={(e) => setAssignForm((f) => ({ ...f, targetCounsellorId: e.target.value }))}
                disabled={!assignForm.requestId}
                className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-xs disabled:bg-slate-100"
              >
                <option value="">Select counsellor</option>
                {eligibleCounsellors.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.displayName}
                  </option>
                ))}
              </select>
            </label>
            <label className="block">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Starts At</span>
              <input
                type="datetime-local"
                value={assignForm.startsAt}
                onChange={(e) => setAssignForm((f) => ({ ...f, startsAt: e.target.value }))}
                className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-xs"
              />
            </label>
            <label className="block">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Ends At</span>
              <input
                type="datetime-local"
                value={assignForm.endsAt}
                onChange={(e) => setAssignForm((f) => ({ ...f, endsAt: e.target.value }))}
                className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-xs"
              />
            </label>
          </div>
          {assignForm.requestId && assignForm.startsAt && assignForm.endsAt && (
            <button
              type="button"
              onClick={async () => {
                await loadEligibleCounsellors(assignForm.requestId, assignForm.startsAt, assignForm.endsAt);
                notify("ok", "Availability re-checked for the selected window.");
              }}
              className="rounded-xl border border-teal-300 bg-teal-50 px-4 py-2 text-xs font-bold text-teal-800"
            >
              Re-check availability for window
            </button>
          )}
          <div>
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Additional Counsellors (optional)</span>
            <div className="mt-1.5 flex flex-wrap gap-2">
              {eligibleCounsellors.filter((c) => c.id !== assignForm.targetCounsellorId).length === 0 ? (
                <span className="text-xs text-slate-400">No additional eligible counsellors.</span>
              ) : (
                eligibleCounsellors
                  .filter((c) => c.id !== assignForm.targetCounsellorId)
                  .map((c) => {
                    const selected = assignForm.additionalCounsellorIds.includes(c.id);
                    return (
                      <button
                        key={c.id}
                        type="button"
                        onClick={() =>
                          setAssignForm((f) => ({
                            ...f,
                            additionalCounsellorIds: selected
                              ? f.additionalCounsellorIds.filter((id) => id !== c.id)
                              : [...f.additionalCounsellorIds, c.id],
                          }))
                        }
                        className={`rounded-xl border px-3 py-1.5 text-xs font-bold ${
                          selected ? "border-teal-400 bg-teal-600 text-white" : "border-slate-200 bg-white text-slate-700"
                        }`}
                      >
                        {c.displayName}
                      </button>
                    );
                  })
              )}
            </div>
          </div>
          <label className="block">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Meeting Link (optional override)</span>
            <input
              type="url"
              value={assignForm.meetingLink}
              onChange={(e) => setAssignForm((f) => ({ ...f, meetingLink: e.target.value }))}
              placeholder="https://meet.google.com/..."
              className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-xs"
            />
          </label>
          <ModalFooter>
            <button type="button" onClick={() => setAssignModal(false)} className="rounded-xl border border-slate-300 px-4 py-2 text-xs font-bold text-slate-700">Cancel</button>
            <button type="submit" className="rounded-xl bg-[#0F213A] px-5 py-2.5 text-xs font-bold text-white">Assign &amp; Confirm Appointment</button>
          </ModalFooter>
        </form>
      </Modal>

      <Modal
        open={ccRuleModal}
        onClose={() => setCcRuleModal(false)}
        title="New Counselling Commission Rule"
        subtitle="Creates a new version; existing appointments keep their captured snapshot."
        size="sm"
      >
        <form onSubmit={createCounsellingCommissionRule} className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="block">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Target (₹)</span>
              <input type="number" min={0} value={ccRuleForm.targetRupees} onChange={(e) => setCcRuleForm((f) => ({ ...f, targetRupees: Number(e.target.value) }))} className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-xs" />
            </label>
            <label className="block">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Per Attendee (₹)</span>
              <input type="number" min={0} value={ccRuleForm.attendeeRupees} onChange={(e) => setCcRuleForm((f) => ({ ...f, attendeeRupees: Number(e.target.value) }))} className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-xs" />
            </label>
          </div>
          <ModalFooter>
            <button type="button" onClick={() => setCcRuleModal(false)} className="rounded-xl border border-slate-300 px-4 py-2 text-xs font-bold text-slate-700">Cancel</button>
            <button type="submit" className="rounded-xl bg-[#0F213A] px-4 py-2 text-xs font-bold text-white">Publish New Version</button>
          </ModalFooter>
        </form>
      </Modal>

      <Modal
        open={selectedCompletion !== null}
        onClose={() => setCompletionModalId(null)}
        title="Review Meeting Completion"
        subtitle={selectedCompletion ? selectedCompletion.memberName || "Member session" : undefined}
        size="lg"
      >
        {selectedCompletion && (
          <div className="space-y-4 text-xs">
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-sm font-bold text-slate-900">{selectedCompletion.memberName || "Member"}</span>
                {selectedCompletion.memberCode && (
                  <span className="rounded-full bg-slate-100 px-2 py-0.5 font-mono text-[10px] font-bold text-slate-600">{selectedCompletion.memberCode}</span>
                )}
              </div>
              <p className="text-slate-500">Guardian: {selectedCompletion.guardianName || "—"} · Target: {selectedCompletion.targetCounsellorName || "—"}</p>
              {selectedCompletion.appointment && (
                <p className="text-slate-400">Session {new Date(selectedCompletion.appointment.startsAt).toLocaleString("en-IN")}</p>
              )}
            </div>
            {selectedCompletion.commissionSnapshot && (
              <div className="rounded-xl bg-slate-50 px-3 py-2 text-slate-600">
                <div className="font-bold text-slate-700">Rule v{selectedCompletion.commissionSnapshot.ruleVersion}</div>
                <div>Target {inr(selectedCompletion.commissionSnapshot.targetAmountPaise)} · Attendee {inr(selectedCompletion.commissionSnapshot.attendeeAmountPaise)} each</div>
              </div>
            )}
            <div className="text-slate-600">
              <strong>Attendees selected:</strong>{" "}
              {selectedCompletion.selectedAttendeeIds.length === 0
                ? "None (target only)"
                : selectedCompletion.attendees.map((a) => a.displayName).join(", ")}
            </div>
            {selectedCompletion.sessionNotes && (
              <div className="text-slate-500"><strong>Notes:</strong> {selectedCompletion.sessionNotes}</div>
            )}
            <label className="block">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Review note (reason if rejecting)</span>
              <input
                placeholder="Review note"
                value={completionReview[selectedCompletion.id] || ""}
                onChange={(e) => setCompletionReview((r) => ({ ...r, [selectedCompletion.id]: e.target.value }))}
                className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-xs"
              />
            </label>
            <ModalFooter>
              <button type="button" onClick={() => setCompletionModalId(null)} className="rounded-xl border border-slate-300 px-4 py-2 text-xs font-bold text-slate-700">Cancel</button>
              <button type="button" onClick={() => { void reviewCompletion(selectedCompletion.id, "REJECT").then(() => setCompletionModalId(null)).catch(() => {}); }} className="rounded-xl border border-red-200 px-4 py-2 text-xs font-bold text-red-600">Reject</button>
              <button type="button" onClick={() => { void reviewCompletion(selectedCompletion.id, "APPROVE").then(() => setCompletionModalId(null)).catch(() => {}); }} className="rounded-xl bg-teal-600 px-4 py-2 text-xs font-bold text-white">Approve &amp; Credit Commission</button>
            </ModalFooter>
          </div>
        )}
      </Modal>

      <Modal
        open={referralRuleModal}
        onClose={() => setReferralRuleModal(false)}
        title="Publish Referral Commission Rule"
        subtitle="Fixed or percentage commission with a documented calculation basis. Each publish creates a new version."
        size="md"
      >
        <form onSubmit={createReferralRule} className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-3">
            <label className="block">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Type</span>
              <select
                value={referralRuleForm.type}
                onChange={(e) => setReferralRuleForm((f) => ({ ...f, type: e.target.value as "PERCENT" | "FIXED" }))}
                className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-xs"
              >
                <option value="PERCENT">Percentage (%)</option>
                <option value="FIXED">Fixed (₹)</option>
              </select>
            </label>
            <label className="block">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                {referralRuleForm.type === "PERCENT" ? "Percent (%)" : "Amount (₹)"}
              </span>
              <input
                type="number"
                min={0}
                value={referralRuleForm.value}
                onChange={(e) => setReferralRuleForm((f) => ({ ...f, value: Number(e.target.value) }))}
                className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-xs"
              />
            </label>
            <label className="block">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Basis</span>
              <select
                value={referralRuleForm.basis}
                onChange={(e) => setReferralRuleForm((f) => ({ ...f, basis: e.target.value as "DISCOUNTED_AMOUNT" | "NET_EXCLUDING_TAX" }))}
                className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-xs"
              >
                <option value="DISCOUNTED_AMOUNT">Discounted amount (excl. tax)</option>
                <option value="NET_EXCLUDING_TAX">Net payable (excl. tax)</option>
              </select>
            </label>
          </div>
          <ModalFooter>
            <button type="button" onClick={() => setReferralRuleModal(false)} className="rounded-xl border border-slate-300 px-4 py-2 text-xs font-bold text-slate-700">Cancel</button>
            <button type="submit" className="rounded-xl bg-[#0F213A] px-4 py-2 text-xs font-bold text-white">Publish New Version</button>
          </ModalFooter>
        </form>
      </Modal>

      <Modal
        open={selectedGuardian !== null}
        onClose={() => setAttributionModalId(null)}
        title="Correct Referral Attribution"
        subtitle={selectedGuardian ? `${selectedGuardian.fullName || selectedGuardian.userId} · ${selectedGuardian.mobile}` : undefined}
        size="md"
      >
        {selectedGuardian && (
          <div className="space-y-4 text-xs">
            <div className="flex items-center justify-between">
              <span className="text-slate-500">Current partner</span>
              <span className="text-slate-600">
                {(() => {
                  const p = referralPartners.find((x) => x.id === selectedGuardian.attributedReferralPartnerId);
                  return p ? `${p.displayName} (${p.partnerCode})` : "— none —";
                })()}
              </span>
            </div>
            <label className="block">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">New Referral Partner</span>
              <select
                value={(attributionDraft[selectedGuardian.userId] || { partnerId: "", reason: "" }).partnerId}
                onChange={(e) =>
                  setAttributionDraft((d) => ({
                    ...d,
                    [selectedGuardian.userId]: { ...(d[selectedGuardian.userId] || { partnerId: "", reason: "" }), partnerId: e.target.value },
                  }))
                }
                className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-xs"
              >
                <option value="">Remove attribution</option>
                {referralPartners.map((p) => (
                  <option key={p.id} value={p.id}>{p.displayName} ({p.partnerCode})</option>
                ))}
              </select>
            </label>
            <label className="block">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Reason (mandatory)</span>
              <input
                value={(attributionDraft[selectedGuardian.userId] || { partnerId: "", reason: "" }).reason}
                onChange={(e) =>
                  setAttributionDraft((d) => ({
                    ...d,
                    [selectedGuardian.userId]: { ...(d[selectedGuardian.userId] || { partnerId: "", reason: "" }), reason: e.target.value },
                  }))
                }
                placeholder="Reason recorded in the audit log"
                className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-xs"
              />
            </label>
            <ModalFooter>
              <button type="button" onClick={() => setAttributionModalId(null)} className="rounded-xl border border-slate-300 px-4 py-2 text-xs font-bold text-slate-700">Cancel</button>
              <button type="button" onClick={() => { void correctAttribution(selectedGuardian.userId).then(() => setAttributionModalId(null)).catch(() => {}); }} className="rounded-xl bg-[#0F213A] px-4 py-2 text-xs font-bold text-white">Apply Correction</button>
            </ModalFooter>
          </div>
        )}
      </Modal>

      <Modal open={couponModal} onClose={() => setCouponModal(false)} title="Create Coupon" size="md">
        <form onSubmit={createCoupon} className="space-y-4">
          <div className="grid gap-2 sm:grid-cols-3">
            <input required placeholder="CODE (e.g. FEST30)" value={couponForm.code} onChange={(e) => setCouponForm({ ...couponForm, code: e.target.value })} className="rounded-xl border border-slate-300 px-3 py-2 text-xs font-bold uppercase" />
            <select value={couponForm.discountType} onChange={(e) => setCouponForm({ ...couponForm, discountType: e.target.value })} className="rounded-xl border border-slate-300 px-3 py-2 text-xs">
              <option value="PERCENT">PERCENT</option>
              <option value="FLAT">FLAT (Paise)</option>
              <option value="FREE_TEST">FREE_TEST</option>
            </select>
            <input type="number" required value={couponForm.value} onChange={(e) => setCouponForm({ ...couponForm, value: Number(e.target.value) })} className="rounded-xl border border-slate-300 px-3 py-2 text-xs" />
          </div>
          <ModalFooter>
            <button type="button" onClick={() => setCouponModal(false)} className="rounded-xl border border-slate-300 px-4 py-2 text-xs font-bold text-slate-700">Cancel</button>
            <button type="submit" className="rounded-xl bg-[#0F213A] px-4 py-2 text-xs font-bold text-white">Create Coupon</button>
          </ModalFooter>
        </form>
      </Modal>

      <Modal open={courseModal} onClose={() => setCourseModal(false)} title="Publish Course" subtitle="LMS &amp; training builder with audience RBAC." size="md">
        <form onSubmit={createCourse} className="space-y-4">
          <input required placeholder="Course / Training Title" value={courseForm.title} onChange={(e) => setCourseForm({ ...courseForm, title: e.target.value })} className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs" />
          <div className="grid gap-2 sm:grid-cols-2">
            <select value={courseForm.audience} onChange={(e) => setCourseForm({ ...courseForm, audience: e.target.value })} className="rounded-xl border border-slate-300 px-3 py-2 text-xs font-bold">
              <option value="MEMBERS_ONLY">MEMBERS_ONLY</option>
              <option value="COUNSELLORS_ONLY">COUNSELLORS_ONLY</option>
              <option value="BOTH">BOTH</option>
            </select>
            <input placeholder="Category" value={courseForm.category} onChange={(e) => setCourseForm({ ...courseForm, category: e.target.value })} className="rounded-xl border border-slate-300 px-3 py-2 text-xs" />
          </div>
          <textarea required rows={2} placeholder="Description" value={courseForm.description} onChange={(e) => setCourseForm({ ...courseForm, description: e.target.value })} className="w-full rounded-xl border border-slate-300 p-2.5 text-xs" />
          <ModalFooter>
            <button type="button" onClick={() => setCourseModal(false)} className="rounded-xl border border-slate-300 px-4 py-2 text-xs font-bold text-slate-700">Cancel</button>
            <button type="submit" className="rounded-xl bg-teal-600 px-4 py-2 text-xs font-bold text-white">Publish Course</button>
          </ModalFooter>
        </form>
      </Modal>

      <Modal open={categoryModal} onClose={() => setCategoryModal(false)} title="Add Category" size="md">
        <form onSubmit={createCategory} className="space-y-4">
          <input required placeholder="Category Name (e.g. Law & Policy)" value={catForm.name} onChange={(e) => setCatForm({ ...catForm, name: e.target.value })} className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs" />
          <input required placeholder="Description" value={catForm.description} onChange={(e) => setCatForm({ ...catForm, description: e.target.value })} className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs" />
          <ModalFooter>
            <button type="button" onClick={() => setCategoryModal(false)} className="rounded-xl border border-slate-300 px-4 py-2 text-xs font-bold text-slate-700">Cancel</button>
            <button type="submit" className="rounded-xl bg-[#0F213A] px-4 py-2 text-xs font-bold text-white">Add Category</button>
          </ModalFooter>
        </form>
      </Modal>

      <Modal
        open={selectedTest !== null}
        onClose={() => setTestMappingModalId(null)}
        title="Assessment Category Mapping"
        subtitle={selectedTest ? selectedTest.title : undefined}
        size="md"
      >
        {selectedTest && (
          <div className="space-y-4">
            <p className="text-xs text-slate-500">Tap categories to map this assessment so Guardians only see matching counsellors.</p>
            <div className="flex flex-wrap gap-1.5">
              {data.categories.map((cat) => {
                const mapped = selectedTest.categoryIds?.includes(cat.id);
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => { void toggleTestCategory(selectedTest, cat.id).catch(() => {}); }}
                    className={`rounded-lg px-2 py-0.5 text-[10px] font-bold transition ${
                      mapped ? "bg-indigo-600 text-white" : "border border-slate-200 bg-white text-slate-500"
                    }`}
                  >
                    {cat.name}
                  </button>
                );
              })}
            </div>
            <ModalFooter>
              <button type="button" onClick={() => setTestMappingModalId(null)} className="rounded-xl bg-[#0F213A] px-4 py-2 text-xs font-bold text-white">Done</button>
            </ModalFooter>
          </div>
        )}
      </Modal>

      <Modal open={settingsModal} onClose={() => setSettingsModal(false)} title="Global Platform Settings" subtitle="Changes apply platform-wide." size="md">
        {settingsDraft && (
          <form onSubmit={saveSettings} className="space-y-4">
            <div className="grid gap-3 sm:grid-cols-2 text-xs">
              <label className="block">
                <span className="font-bold text-slate-600">Settlement Day of Month</span>
                <input type="number" value={settingsDraft.settlementDayOfMonth} onChange={(e) => setSettingsDraft({ ...settingsDraft, settlementDayOfMonth: Number(e.target.value) })} className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2" />
              </label>
              <label className="block">
                <span className="font-bold text-slate-600">Refund Hold Window (Days)</span>
                <input type="number" value={settingsDraft.refundWindowDays} onChange={(e) => setSettingsDraft({ ...settingsDraft, refundWindowDays: Number(e.target.value) })} className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2" />
              </label>
              <label className="block">
                <span className="font-bold text-slate-600">TDS Rate (%)</span>
                <input type="number" value={settingsDraft.tdsRatePercent} onChange={(e) => setSettingsDraft({ ...settingsDraft, tdsRatePercent: Number(e.target.value) })} className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2" />
              </label>
              <label className="block">
                <span className="font-bold text-slate-600">Max Family Profiles</span>
                <input type="number" value={settingsDraft.maxProfilesPerAccount} onChange={(e) => setSettingsDraft({ ...settingsDraft, maxProfilesPerAccount: Number(e.target.value) })} className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2" />
              </label>
            </div>
            <ModalFooter>
              <button type="button" onClick={() => setSettingsModal(false)} className="rounded-xl border border-slate-300 px-4 py-2 text-xs font-bold text-slate-700">Cancel</button>
              <button type="submit" className="rounded-xl bg-[#0F213A] px-5 py-2.5 text-xs font-bold text-white">Save Global Settings</button>
            </ModalFooter>
          </form>
        )}
      </Modal>

      <Modal
        open={selectedUser !== null}
        onClose={() => setUserStatusModalId(null)}
        title="Change User Status"
        subtitle={selectedUser ? `${selectedUser.fullName || "Unnamed"} · ${selectedUser.mobile}` : undefined}
        size="sm"
      >
        {selectedUser && (
          <div className="space-y-4 text-xs">
            <div className="flex items-center justify-between">
              <span className="text-slate-500">Current status</span>
              <span className="font-bold text-slate-800">{selectedUser.status}</span>
            </div>
            <p className="text-slate-500">
              This user will be set to <strong>{selectedUser.status === "ACTIVE" ? "SUSPENDED" : "ACTIVE"}</strong>. The change is audited.
            </p>
            <ModalFooter>
              <button type="button" onClick={() => setUserStatusModalId(null)} className="rounded-xl border border-slate-300 px-4 py-2 text-xs font-bold text-slate-700">Cancel</button>
              <button type="button" onClick={() => { void toggleUserStatus(selectedUser.id, selectedUser.status).then(() => setUserStatusModalId(null)).catch(() => {}); }} className="rounded-xl bg-[#0F213A] px-4 py-2 text-xs font-bold text-white">
                {selectedUser.status === "ACTIVE" ? "Suspend User" : "Activate User"}
              </button>
            </ModalFooter>
          </div>
        )}
      </Modal>

      <Modal
        open={selectedCounsellor !== null}
        onClose={() => setCounsellorModalId(null)}
        title="Edit Counsellor"
        subtitle={selectedCounsellor ? selectedCounsellor.displayName : undefined}
        size="md"
      >
        {selectedCounsellor && (
          <div className="space-y-4 text-xs">
            <div className="space-y-1 text-slate-500">
              <div>KYC: <strong className="text-slate-700">{selectedCounsellor.kycStatus}</strong> · Status: <strong className="text-slate-700">{selectedCounsellor.onboardingStatus}</strong></div>
              <div>Tier: <strong className="text-slate-700">{selectedCounsellor.tier} ({selectedCounsellor.tierScore})</strong> · Rating: <strong className="text-slate-700">{selectedCounsellor.averageRating}</strong></div>
            </div>
            <div>
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Category Mapping</span>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {data.categories.map((cat) => {
                  const assigned = selectedCounsellor.categoryIds?.includes(cat.id);
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => { void toggleCounsellorCategory(selectedCounsellor, cat.id).catch(() => {}); }}
                      className={`rounded-lg px-2 py-0.5 text-[10px] font-bold transition ${
                        assigned ? "bg-teal-600 text-white" : "border border-slate-200 bg-white text-slate-500"
                      }`}
                    >
                      {cat.name}
                    </button>
                  );
                })}
              </div>
            </div>
            <ModalFooter>
              <button type="button" onClick={() => setCounsellorModalId(null)} className="rounded-xl border border-slate-300 px-4 py-2 text-xs font-bold text-slate-700">Close</button>
              <button type="button" onClick={() => { void updateCounsellor(selectedCounsellor.id, { kycStatus: "VERIFIED", onboardingStatus: "ACTIVE" }).then(() => setCounsellorModalId(null)).catch(() => {}); }} className="rounded-xl bg-[#0F213A] px-4 py-2 text-xs font-bold text-white">Verify KYC &amp; Activate</button>
            </ModalFooter>
          </div>
        )}
      </Modal>

      <Modal
        open={selectedTicket !== null}
        onClose={() => setTicketModalId(null)}
        title="Respond to Support Ticket"
        subtitle={selectedTicket ? selectedTicket.subject : undefined}
        size="md"
      >
        {selectedTicket && (
          <div className="space-y-4 text-xs">
            <div className="rounded-xl bg-slate-50 p-3 text-slate-600">{selectedTicket.message}</div>
            <div className="text-[11px] text-slate-400">User: {selectedTicket.userId} · {fmtDate(selectedTicket.createdAt)}</div>
            <label className="block">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Reply (optional)</span>
              <textarea
                rows={3}
                value={ticketReply[selectedTicket.id] || ""}
                onChange={(e) => setTicketReply((prev) => ({ ...prev, [selectedTicket.id]: e.target.value }))}
                placeholder="Optional reply to the user"
                className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-xs"
              />
            </label>
            <ModalFooter>
              <button type="button" onClick={() => setTicketModalId(null)} className="rounded-xl border border-slate-300 px-4 py-2 text-xs font-bold text-slate-700">Cancel</button>
              {selectedTicket.status === "OPEN" && (
                <button type="button" onClick={() => { void updateTicket(selectedTicket.id, "IN_PROGRESS").then(() => setTicketModalId(null)).catch(() => {}); }} className="rounded-xl border border-amber-300 bg-white px-4 py-2 text-xs font-bold text-amber-700">Mark In Progress</button>
              )}
              <button type="button" onClick={() => { void updateTicket(selectedTicket.id, "RESOLVED").then(() => setTicketModalId(null)).catch(() => {}); }} className="rounded-xl bg-teal-600 px-4 py-2 text-xs font-bold text-white">Resolve</button>
            </ModalFooter>
          </div>
        )}
      </Modal>
    </PortalShell>
  );
}
