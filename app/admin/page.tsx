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
  RefreshCw,
  Settings,
  Shield,
  Tag,
  Users,
} from "lucide-react";
import { TrendAreaChart } from "../components/Charts";
import { PortalShell } from "../components/PortalShell";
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
    isSenior: boolean;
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
  commissionRules: { id: string; scope: string; targetKey?: string; percent: number; escalationSplit: number; effectiveFrom: string }[];
  escalations: { id: string; studentName: string; reason: string; status: string; splitPercentSenior: number }[];
  reviews: { id: string; rating?: number; reviewComment?: string; reviewFlagged?: boolean }[];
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

export default function AdminPortalPage() {
  const router = useRouter();
  const [me, setMe] = useState<{
    user: { id: string; fullName?: string; mobile: string; activeRole: string; roles: string[] };
    notifications: { id: string; title: string; body: string; createdAt: string; readAt?: string }[];
  } | null>(null);
  const [data, setData] = useState<AdminDashboardData | null>(null);
  const [tab, setTab] = useState("analytics");
  const [toast, setToast] = useState<{ type: "ok" | "err"; msg: string } | null>(null);

  // Forms
  const [couponForm, setCouponForm] = useState({ code: "", discountType: "PERCENT", value: 15 });
  const [courseForm, setCourseForm] = useState({
    title: "",
    category: "Career Clarity",
    audience: "MEMBERS_ONLY",
    description: "",
    pricePaise: 0,
  });
  const [ruleForm, setRuleForm] = useState({ scope: "GLOBAL", targetKey: "", percent: 22, escalationSplit: 35 });
  const [catForm, setCatForm] = useState({ name: "", description: "" });
  const [settingsDraft, setSettingsDraft] = useState<AdminDashboardData["settings"] | null>(null);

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

  function notify(type: "ok" | "err", msg: string) {
    setToast({ type, msg });
    setTimeout(() => setToast(null), 4500);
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
    const raw = localStorage.getItem("disha360-auth");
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

  async function saveSettings(e: React.FormEvent) {
    e.preventDefault();
    if (!settingsDraft) return;
    await apiFetch("/api/admin/settings", {
      method: "PATCH",
      body: JSON.stringify(settingsDraft),
    });
    notify("ok", "Global Disha360 settings saved.");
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

  const isFinanceOnly = data.role === "FINANCE_ADMIN";

  return (
    <PortalShell
      user={me.user}
      notifications={me.notifications}
      activeTab={tab}
      onTabChange={setTab}
      onUserUpdated={load}
      title="Disha360 Control Plane"
      subtitle={`Signed in as ${data.role} · RBAC-enforced operations, finance & CMS`}
      tabs={[
        { id: "analytics", label: "Executive Analytics", icon: <BarChart3 className="h-4 w-4" /> },
        { id: "finance", label: "Finance & Settlements", icon: <Landmark className="h-4 w-4" />, badge: data.payouts.filter((p) => p.status === "REQUESTED").length },
        ...(!isFinanceOnly
          ? [
              { id: "users", label: "Users & Counsellors", icon: <Users className="h-4 w-4" /> },
              { id: "cms", label: "Coupons & Courses CMS", icon: <Tag className="h-4 w-4" /> },
              { id: "settings", label: "Settings & Audit Log", icon: <Settings className="h-4 w-4" /> },
            ]
          : []),
      ]}
    >
      {toast && (
        <div className={`mb-5 rounded-2xl border px-4 py-3 text-sm font-semibold ${toast.type === "ok" ? "border-emerald-200 bg-emerald-50 text-emerald-800" : "border-red-200 bg-red-50 text-red-800"}`}>
          {toast.msg}
        </div>
      )}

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

          <div className="grid gap-6 lg:grid-cols-2">
            <form onSubmit={createCommissionRule} className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-3">
              <h3 className="text-base font-bold text-slate-900">Create Versioned Commission Rule</h3>
              <p className="text-xs text-slate-500">Applies strictly to future orders; past ledger history remains immutable.</p>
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
                <input type="number" placeholder="Senior Escalation Split %" value={ruleForm.escalationSplit} onChange={(e) => setRuleForm({ ...ruleForm, escalationSplit: Number(e.target.value) })} className="rounded-xl border border-slate-300 px-3 py-2 text-xs" />
              </div>
              <button type="submit" className="rounded-xl bg-[#0F213A] px-4 py-2 text-xs font-bold text-white">Save New Rule Version</button>

              <div className="mt-4 space-y-2 border-t border-slate-100 pt-3">
                {data.commissionRules.map((r) => (
                  <div key={r.id} className="flex items-center justify-between rounded-xl bg-slate-50 px-3 py-2 text-xs">
                    <span><strong>{r.scope}</strong> {r.targetKey ? `(${r.targetKey})` : ""} · {r.percent}%</span>
                    <span className="text-slate-400">From {fmtDate(r.effectiveFrom)}</span>
                  </div>
                ))}
              </div>
            </form>

            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
              <h3 className="text-base font-bold text-slate-900">Payout Requests &amp; Approvals</h3>
              <div className="mt-4 space-y-3">
                {data.payouts.map((p) => (
                  <div key={p.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-100 bg-slate-50 p-3.5 text-xs">
                    <div>
                      <div className="font-bold text-slate-900">{inr(p.amountPaise)} (Net {inr(p.netPaise)} after TDS)</div>
                      <div className="text-slate-500">{p.destination} · {p.status}</div>
                    </div>
                    {p.status === "REQUESTED" && (
                      <div className="flex gap-2">
                        <button type="button" onClick={() => decidePayout(p.id, true)} className="rounded-lg bg-teal-600 px-3 py-1.5 font-bold text-white">Approve</button>
                        <button type="button" onClick={() => decidePayout(p.id, false)} className="rounded-lg border border-red-200 px-3 py-1.5 font-bold text-red-600">Reject</button>
                      </div>
                    )}
                  </div>
                ))}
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
              <div className="mt-3 space-y-2 text-xs max-h-60 overflow-y-auto">
                {data.referralTransactions.length === 0 ? (
                  <p className="text-slate-400">No referral transactions recorded yet.</p>
                ) : (
                  data.referralTransactions.map((rt) => (
                    <div key={rt.id} className="flex items-center justify-between rounded-xl bg-slate-50 px-3 py-2">
                      <div>
                        <span className="font-bold text-slate-900">{rt.orderNumber}</span>
                        <span className="ml-2 text-slate-500">Tx #{rt.transactionNumber} · {rt.commissionPct}%</span>
                      </div>
                      <span className="font-bold text-emerald-700">{inr(rt.commissionPaise)} ({rt.status})</span>
                    </div>
                  ))
                )}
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
            <div className="space-y-3">
              {data.counsellors.map((c) => (
                <div key={c.id} className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-slate-100 bg-slate-50 p-4 text-xs">
                  <div>
                    <div className="flex items-center gap-2 font-bold text-sm text-slate-900">
                      <span>{c.displayName}</span>
                      <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] text-amber-800">{c.tier} ({c.tierScore})</span>
                      {c.isSenior && <span className="rounded-full bg-indigo-100 px-2 py-0.5 text-[10px] text-indigo-800">Senior</span>}
                    </div>
                    <div className="text-slate-500">KYC: {c.kycStatus} · Status: {c.onboardingStatus} · Rating: {c.averageRating}</div>
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {data.categories.map((cat) => {
                        const assigned = c.categoryIds?.includes(cat.id);
                        return (
                          <button
                            key={cat.id}
                            type="button"
                            onClick={() => toggleCounsellorCategory(c, cat.id)}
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
                  <div className="flex flex-wrap gap-2">
                    <button type="button" onClick={() => updateCounsellor(c.id, { isSenior: !c.isSenior })} className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 font-bold">
                      {c.isSenior ? "Unmark Senior" : "Mark Senior"}
                    </button>
                    <button type="button" onClick={() => updateCounsellor(c.id, { kycStatus: "VERIFIED", onboardingStatus: "ACTIVE" })} className="rounded-lg bg-[#0F213A] px-3 py-1.5 font-bold text-white">
                      Verify KYC
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <h3 className="text-base font-bold text-slate-900">All Users (Audited Impersonation &amp; Access)</h3>
            <div className="mt-4 overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-slate-200 text-slate-500">
                  <tr>
                    <th className="py-2">User</th>
                    <th className="py-2">Mobile</th>
                    <th className="py-2">Roles</th>
                    <th className="py-2">Status</th>
                    <th className="py-2">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {data.users.map((u) => (
                    <tr key={u.id}>
                      <td className="py-2.5 font-bold text-slate-900">{u.fullName || "Unnamed"}</td>
                      <td className="py-2.5 font-mono">{u.mobile}</td>
                      <td className="py-2.5">{u.roles.join(", ")}</td>
                      <td className="py-2.5 font-bold">{u.status}</td>
                      <td className="py-2.5 flex gap-2">
                        <button type="button" onClick={() => impersonateUser(u.id)} className="inline-flex items-center gap-1 rounded-lg border border-slate-300 px-2.5 py-1 font-bold hover:bg-slate-50">
                          <Eye className="h-3 w-3" /> Impersonate
                        </button>
                        <button type="button" onClick={() => toggleUserStatus(u.id, u.status)} className="rounded-lg border border-slate-200 px-2.5 py-1 font-semibold text-slate-600">
                          {u.status === "ACTIVE" ? "Suspend" : "Activate"}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {tab === "cms" && (
        <div className="grid gap-6 lg:grid-cols-2">
          <form onSubmit={createCoupon} className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-3">
            <h3 className="text-base font-bold text-slate-900">Coupon Engine</h3>
            <div className="grid gap-2 sm:grid-cols-3">
              <input required placeholder="CODE (e.g. FEST30)" value={couponForm.code} onChange={(e) => setCouponForm({ ...couponForm, code: e.target.value })} className="rounded-xl border border-slate-300 px-3 py-2 text-xs font-bold uppercase" />
              <select value={couponForm.discountType} onChange={(e) => setCouponForm({ ...couponForm, discountType: e.target.value })} className="rounded-xl border border-slate-300 px-3 py-2 text-xs">
                <option value="PERCENT">PERCENT</option>
                <option value="FLAT">FLAT (Paise)</option>
                <option value="FREE_TEST">FREE_TEST</option>
              </select>
              <input type="number" required value={couponForm.value} onChange={(e) => setCouponForm({ ...couponForm, value: Number(e.target.value) })} className="rounded-xl border border-slate-300 px-3 py-2 text-xs" />
            </div>
            <button type="submit" className="rounded-xl bg-[#0F213A] px-4 py-2 text-xs font-bold text-white">Create Coupon</button>

            <div className="mt-4 space-y-2 border-t border-slate-100 pt-3">
              {data.coupons.map((c) => (
                <div key={c.id} className="flex items-center justify-between rounded-xl bg-slate-50 px-3 py-2 text-xs">
                  <span><strong className="font-mono">{c.code}</strong> · {c.discountType} ({c.value})</span>
                  <span className="text-slate-500">Used: {c.usedCount}</span>
                </div>
              ))}
            </div>
          </form>

          <form onSubmit={createCourse} className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-3">
            <h3 className="text-base font-bold text-slate-900">LMS &amp; Training Builder (Audience RBAC)</h3>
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
            <button type="submit" className="rounded-xl bg-teal-600 px-4 py-2 text-xs font-bold text-white">Publish Course</button>

            <div className="mt-4 space-y-2 border-t border-slate-100 pt-3">
              {data.courses.map((c) => (
                <div key={c.id} className="flex items-center justify-between rounded-xl bg-slate-50 px-3 py-2 text-xs">
                  <span className="font-semibold text-slate-900">{c.title}</span>
                  <span className="rounded-full bg-indigo-50 px-2 py-0.5 text-[10px] font-bold text-indigo-700">{c.audience}</span>
                </div>
              ))}
            </div>
          </form>

          {/* Counsellor Category Management & Assessment Category Mapping (Req 7 & 8) */}
          <form onSubmit={createCategory} className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-3">
            <h3 className="text-base font-bold text-slate-900">Career &amp; Counsellor Categories</h3>
            <div className="grid gap-2 sm:grid-cols-2">
              <input required placeholder="Category Name (e.g. Law & Policy)" value={catForm.name} onChange={(e) => setCatForm({ ...catForm, name: e.target.value })} className="rounded-xl border border-slate-300 px-3 py-2 text-xs" />
              <input required placeholder="Description" value={catForm.description} onChange={(e) => setCatForm({ ...catForm, description: e.target.value })} className="rounded-xl border border-slate-300 px-3 py-2 text-xs" />
            </div>
            <button type="submit" className="rounded-xl bg-[#0F213A] px-4 py-2 text-xs font-bold text-white">+ Add Category</button>
            <div className="mt-3 space-y-2 border-t border-slate-100 pt-3">
              {data.categories.map((cat) => (
                <div key={cat.id} className="flex items-center justify-between rounded-xl bg-slate-50 px-3 py-2 text-xs">
                  <span><strong>{cat.name}</strong> · <span className="text-slate-500">{cat.description}</span></span>
                  <button
                    type="button"
                    onClick={() => toggleCategoryActive(cat.id, !cat.active)}
                    className={`rounded-lg px-2 py-0.5 text-[10px] font-bold ${cat.active ? "bg-emerald-100 text-emerald-800" : "bg-slate-200 text-slate-600"}`}
                  >
                    {cat.active ? "Active" : "Inactive"}
                  </button>
                </div>
              ))}
            </div>
          </form>

          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-3">
            <h3 className="text-base font-bold text-slate-900">Assessment Category Mapping</h3>
            <p className="text-xs text-slate-500">Map each assessment to one or more categories so Guardians only see matching counsellors.</p>
            <div className="space-y-3">
              {data.tests.map((test) => (
                <div key={test.id} className="rounded-xl border border-slate-100 bg-slate-50 p-3 text-xs">
                  <div className="font-bold text-slate-900">{test.title}</div>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {data.categories.map((cat) => {
                      const mapped = test.categoryIds?.includes(cat.id);
                      return (
                        <button
                          key={cat.id}
                          type="button"
                          onClick={() => toggleTestCategory(test, cat.id)}
                          className={`rounded-lg px-2 py-0.5 text-[10px] font-bold transition ${
                            mapped ? "bg-indigo-600 text-white" : "border border-slate-200 bg-white text-slate-500"
                          }`}
                        >
                          {cat.name}
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {tab === "settings" && settingsDraft && (
        <div className="grid gap-6 lg:grid-cols-2">
          <form onSubmit={saveSettings} className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-4">
            <h3 className="text-base font-bold text-slate-900">Global Platform Settings</h3>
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
            <button type="submit" className="rounded-xl bg-[#0F213A] px-5 py-2.5 text-xs font-bold text-white">Save Global Settings</button>
          </form>

          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="flex items-center gap-2 mb-3">
              <Activity className="h-4 w-4 text-teal-600" />
              <h3 className="text-base font-bold text-slate-900">Immutable Audit Logs</h3>
            </div>
            <div className="max-h-80 space-y-2 overflow-y-auto text-xs">
              {data.auditLogs.map((log) => (
                <div key={log.id} className="rounded-xl border border-slate-100 bg-slate-50 px-3 py-2">
                  <div className="flex justify-between font-bold text-slate-900">
                    <span>{log.action}</span>
                    <span className="font-normal text-slate-400">{fmtDate(log.createdAt)}</span>
                  </div>
                  <div className="text-slate-500">
                    Actor: {log.actorName} · {log.entityType} ({log.entityId})
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </PortalShell>
  );
}
