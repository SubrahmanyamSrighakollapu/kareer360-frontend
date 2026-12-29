"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2, Copy, Home, Link2, ShieldCheck, TrendingUp, Users, Wallet } from "lucide-react";
import { RingGauge, TrendAreaChart } from "../components/Charts";
import { PortalShell } from "../components/PortalShell";
import { DataTable, type Column } from "../components/DataTable";
import { Modal, ModalFooter } from "../components/Modal";
import { useToast } from "../components/Toast";
import { apiFetch, fmtDate, inr } from "../lib/api";

interface PartnerData {
  partner: {
    id: string;
    displayName: string;
    partnerCode: string;
    organization: string;
    kycStatus: string;
    commissionPct: number;
    totalClicks: number;
    totalSignups: number;
    paidConversions: number;
  };
  conversionRate: number;
  slabNextTarget: number;
  slabBonusPct: number;
  wallet: { lienBalancePaise: number; mainBalancePaise: number; lifetimePaise: number };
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
    balanceAfterPaise: number;
    createdAt: string;
  }[];
  payouts: { id: string; amountPaise: number; netPaise: number; status: string; requestedAt: string }[];
  referralTransactions: {
    id: string;
    orderNumber: string;
    referredUserId: string;
    basisPaise: number;
    commissionPct: number;
    commissionType: string;
    commissionPaise: number;
    ruleId?: string;
    ruleVersion?: number;
    status: string;
    createdAt: string;
  }[];
  attributedGuardianCount: number;
  attributedGuardians: { userId: string; fullName?: string; mobileMasked?: string; attributedSince: string }[];
  // Spec 19: qualifying purchase history.
  orders: { id: string; orderNumber: string; totalPaise: number; status: string; createdAt: string }[];
}

type Guardian = PartnerData["attributedGuardians"][number];
type ReferralTxn = PartnerData["referralTransactions"][number];
type Order = PartnerData["orders"][number];
type LedgerEntry = PartnerData["ledger"][number];
type Payout = PartnerData["payouts"][number];

export default function PartnerPortalPage() {
  const router = useRouter();
  const { notify } = useToast();
  const [me, setMe] = useState<{
    user: { id: string; fullName?: string; mobile: string; activeRole: string; roles: string[] };
    notifications: { id: string; title: string; body: string; createdAt: string; readAt?: string }[];
  } | null>(null);
  const [data, setData] = useState<PartnerData | null>(null);
  const [tab, setTab] = useState("overview");
  const [payoutAmt, setPayoutAmt] = useState("1000");
  const [payoutOpen, setPayoutOpen] = useState(false);

  const load = useCallback(async () => {
    try {
      const [authRes, partnerRes] = await Promise.all([
        apiFetch<NonNullable<typeof me>>("/api/auth/me"),
        apiFetch<PartnerData>("/api/partner/dashboard"),
      ]);
      setMe(authRes);
      setData(partnerRes);
    } catch {
      router.replace("/login");
    }
  }, [router]);

  useEffect(() => {
    void load();
  }, [load]);

  async function requestPayout(e: React.FormEvent) {
    e.preventDefault();
    try {
      await apiFetch("/api/partner/payouts", {
        method: "POST",
        body: JSON.stringify({ amountPaise: Math.round(Number(payoutAmt) * 100) }),
      });
      setPayoutOpen(false);
      notify("ok", "Payout submitted successfully.");
      await load();
    } catch (err) {
      notify("err", err instanceof Error ? err.message : "Payout failed");
    }
  }

  const guardianCols: Column<Guardian>[] = [
    {
      key: "guardian",
      header: "Guardian",
      render: (g) => <span className="font-bold text-slate-800">{g.fullName || g.userId}</span>,
    },
    {
      key: "mobile",
      header: "Mobile",
      render: (g) => <span className="font-mono text-slate-500">{g.mobileMasked || "—"}</span>,
    },
    {
      key: "since",
      header: "Attributed Since",
      render: (g) => <span className="text-slate-500">{fmtDate(g.attributedSince)}</span>,
    },
  ];

  const referralCols: Column<ReferralTxn>[] = [
    { key: "date", header: "Date", render: (t) => <span className="text-slate-500">{fmtDate(t.createdAt)}</span> },
    {
      key: "order",
      header: "Order",
      render: (t) => <span className="font-mono text-slate-700">{t.orderNumber}</span>,
    },
    { key: "basis", header: "Basis", render: (t) => inr(t.basisPaise) },
    {
      key: "rate",
      header: "Rate",
      render: (t) => <span className="font-bold">{t.commissionType === "FIXED" ? "Fixed" : `${t.commissionPct}%`}</span>,
    },
    { key: "rule", header: "Rule", render: (t) => <span className="text-slate-500">{t.ruleVersion ? `v${t.ruleVersion}` : "—"}</span> },
    {
      key: "commission",
      header: "Commission",
      render: (t) => <span className="font-bold text-emerald-700">{inr(t.commissionPaise)}</span>,
    },
    {
      key: "status",
      header: "Status",
      render: (t) => (
        <span
          className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
            t.status === "REVERSED"
              ? "bg-rose-100 text-rose-700"
              : t.status === "RELEASED" || t.status === "PAID"
                ? "bg-emerald-100 text-emerald-700"
                : "bg-amber-100 text-amber-700"
          }`}
        >
          {t.status}
        </span>
      ),
    },
  ];

  const orderCols: Column<Order>[] = [
    { key: "date", header: "Date", render: (o) => <span className="text-slate-500">{fmtDate(o.createdAt)}</span> },
    {
      key: "order",
      header: "Order",
      render: (o) => <span className="font-mono text-slate-700">{o.orderNumber}</span>,
    },
    {
      key: "amount",
      header: "Amount",
      render: (o) => <span className="font-bold text-slate-800">{inr(o.totalPaise)}</span>,
    },
    {
      key: "status",
      header: "Status",
      render: (o) => (
        <span
          className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
            o.status === "PAID" ? "bg-emerald-100 text-emerald-700" : "bg-amber-100 text-amber-700"
          }`}
        >
          {o.status}
        </span>
      ),
    },
  ];

  const ledgerCols: Column<LedgerEntry>[] = [
    { key: "date", header: "Date", render: (l) => <span className="text-slate-500">{fmtDate(l.createdAt)}</span> },
    { key: "bucket", header: "Bucket", render: (l) => <span className="font-bold">{l.bucket}</span> },
    { key: "type", header: "Type", render: (l) => l.entryType },
    {
      key: "amount",
      header: "Amount",
      render: (l) => <span className="font-bold text-emerald-700">{inr(l.amountPaise)}</span>,
    },
    { key: "balanceAfter", header: "Balance After", render: (l) => inr(l.balanceAfterPaise) },
  ];

  const payoutCols: Column<Payout>[] = [
    { key: "date", header: "Requested", render: (p) => <span className="text-slate-500">{fmtDate(p.requestedAt)}</span> },
    {
      key: "amount",
      header: "Amount",
      render: (p) => <span className="font-bold text-slate-800">{inr(p.amountPaise)}</span>,
    },
    {
      key: "net",
      header: "Net Payout",
      render: (p) => <span className="font-bold text-emerald-700">{inr(p.netPaise)}</span>,
    },
    {
      key: "status",
      header: "Status",
      render: (p) => (
        <span
          className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
            p.status === "PAID" || p.status === "PROCESSED"
              ? "bg-emerald-100 text-emerald-700"
              : p.status === "REJECTED" || p.status === "FAILED"
                ? "bg-rose-100 text-rose-700"
                : "bg-amber-100 text-amber-700"
          }`}
        >
          {p.status}
        </span>
      ),
    },
  ];

  if (!me || !data) {
    return <div className="grid min-h-screen place-items-center bg-[#F5F7FB] text-slate-600">Loading Referral Partner Portal...</div>;
  }

  const refUrl = `https://kareer360.in/login?ref=${data.partner.partnerCode}`;

  return (
    <PortalShell
      user={me.user}
      notifications={me.notifications}
      activeTab={tab}
      onTabChange={setTab}
      onUserUpdated={load}
      title={data.partner.displayName}
      subtitle={`${data.partner.organization} · ${data.partner.commissionPct}% Commission · KYC ${data.partner.kycStatus}`}
      tabs={[
        { id: "overview", label: "Referral Analytics", icon: <Home className="h-4 w-4" /> },
        { id: "attributions", label: "Lifetime Attributions", icon: <Users className="h-4 w-4" />, badge: data.attributedGuardianCount },
        { id: "links", label: "Links & Anti-Fraud", icon: <Link2 className="h-4 w-4" /> },
        { id: "wallet", label: "Wallet & Payouts", icon: <Wallet className="h-4 w-4" /> },
        { id: "profile", label: "Profile & Onboarding", icon: <ShieldCheck className="h-4 w-4" /> },
      ]}
    >
      {tab === "overview" && (
        <div className="space-y-6">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {[
              { label: "Link Clicks", val: String(data.partner.totalClicks) },
              { label: "Sign-Ups", val: String(data.partner.totalSignups) },
              { label: "Paid Conversions", val: String(data.partner.paidConversions) },
              { label: "Lifetime Commission", val: inr(data.wallet.lifetimePaise) },
            ].map((k) => (
              <div key={k.label} className="card-smooth rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                <div className="text-xs font-bold uppercase tracking-wider text-slate-400">{k.label}</div>
                <div className="mt-2 text-2xl font-extrabold text-slate-900">{k.val}</div>
              </div>
            ))}
          </div>

          <div className="grid gap-6 lg:grid-cols-2">
            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
              <div className="flex items-center justify-between mb-3">
                <div>
                  <h3 className="text-base font-bold text-slate-900">Monthly Paid Conversions</h3>
                  <p className="text-xs text-slate-500">30-day first-touch attribution trend</p>
                </div>
                <TrendingUp className="h-5 w-5 text-teal-600" />
              </div>
              <TrendAreaChart
                series={[
                  { label: "Jul", value: 3 },
                  { label: "Aug", value: 5 },
                  { label: "Sep", value: 4 },
                  { label: "Oct", value: 7 },
                  { label: "Nov", value: 8 },
                  { label: "Dec", value: data.partner.paidConversions },
                ]}
              />
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm flex items-center gap-6">
              <RingGauge
                value={data.partner.paidConversions}
                max={data.slabNextTarget}
                size={112}
                color="#0D9488"
                label={`${data.partner.paidConversions}/${data.slabNextTarget}`}
                sublabel="Slab Goal"
              />
              <div>
                <h3 className="text-base font-bold text-slate-900">Commission Slab Progress</h3>
                <p className="mt-1 text-xs text-slate-600">
                  Reach <strong>{data.slabNextTarget} conversions</strong> to unlock{" "}
                  <strong>{data.slabBonusPct}% partner commission</strong>. Current conversion rate:{" "}
                  <strong>{data.conversionRate}%</strong>.
                </p>
                <div className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-700">
                  <ShieldCheck className="h-3.5 w-3.5" /> Self-referral &amp; duplicate mobile protection active
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {tab === "attributions" && (
        <div className="space-y-6">
          <div className="rounded-2xl border border-indigo-200 bg-indigo-50 p-5">
            <div className="flex items-center gap-2 text-sm font-bold text-indigo-900">
              <ShieldCheck className="h-4 w-4" /> Permanent Lifetime Attribution
            </div>
            <p className="mt-1 text-xs text-indigo-800">
              Once a Guardian is attributed to your referral code, every qualifying purchase by the Guardian
              and any member under the same Guardian earns you commission for life. Attribution can only be
              corrected by Kareer360 Admins with a documented reason.
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <h3 className="text-base font-bold text-slate-900">
              Attributed Guardians ({data.attributedGuardianCount})
            </h3>
            <div className="mt-4">
              <DataTable
                rows={data.attributedGuardians}
                columns={guardianCols}
                getRowKey={(g) => g.userId}
                searchableText={(g) => `${g.fullName || ""} ${g.userId} ${g.mobileMasked || ""}`}
                searchPlaceholder="Search guardians…"
                initialPageSize={10}
                emptyMessage="No Guardians are attributed yet."
              />
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <h3 className="text-base font-bold text-slate-900">Lifetime Commission Transactions</h3>
            <div className="mt-4">
              <DataTable
                rows={data.referralTransactions}
                columns={referralCols}
                getRowKey={(t) => t.id}
                searchableText={(t) => `${t.orderNumber} ${t.referredUserId} ${t.status}`}
                searchPlaceholder="Search transactions…"
                initialPageSize={10}
                emptyMessage="No referral commission has been earned yet."
              />
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <h3 className="text-base font-bold text-slate-900">Qualifying Purchase History ({data.orders.length})</h3>
            <p className="mt-1 text-xs text-slate-500">Purchases by your attributed Guardians and their members that qualify for commission.</p>
            <div className="mt-4">
              <DataTable
                rows={data.orders}
                columns={orderCols}
                getRowKey={(o) => o.id}
                searchableText={(o) => `${o.orderNumber} ${o.status}`}
                searchPlaceholder="Search purchases…"
                initialPageSize={10}
                emptyMessage="No qualifying purchases yet."
              />
            </div>
          </div>
        </div>
      )}

      {tab === "profile" && (
        <div className="space-y-6">
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <h3 className="text-base font-bold text-slate-900">Partner Profile &amp; Onboarding</h3>
            <div className="mt-4 grid gap-4 text-xs sm:grid-cols-2">
              <div>
                <div className="text-[11px] font-bold uppercase text-slate-400">Display Name</div>
                <div className="mt-1 font-bold text-slate-900">{data.partner.displayName}</div>
              </div>
              <div>
                <div className="text-[11px] font-bold uppercase text-slate-400">Organisation</div>
                <div className="mt-1 font-bold text-slate-900">{data.partner.organization || "—"}</div>
              </div>
              <div>
                <div className="text-[11px] font-bold uppercase text-slate-400">Referral Partner Code</div>
                <div className="mt-1 font-mono font-bold text-slate-900">{data.partner.partnerCode}</div>
              </div>
              <div>
                <div className="text-[11px] font-bold uppercase text-slate-400">Commission Type</div>
                <div className="mt-1 font-bold text-slate-900">{data.partner.commissionPct}% · Lifetime</div>
              </div>
            </div>
            <div className="mt-5 space-y-2">
              {[
                { label: "Account registered", done: true },
                { label: "KYC submitted & verified", done:data.partner.kycStatus === "VERIFIED" },
                { label: "Referral code activated", done: true },
                { label: "First attributed Guardian", done: data.attributedGuardianCount > 0 },
                { label: "First qualifying purchase", done: data.orders.length > 0 },
                { label: "First payout requested", done: data.payouts.length > 0 },
              ].map((s) => (
                <div key={s.label} className="flex items-center gap-2 text-xs">
                  <CheckCircle2 className={`h-4 w-4 ${s.done ? "text-emerald-600" : "text-slate-300"}`} />
                  <span className={s.done ? "font-semibold text-slate-800" : "text-slate-400"}>{s.label}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-3">
            <h3 className="text-base font-bold text-slate-900">Your Referral Link &amp; Code</h3>
            <div className="flex flex-wrap items-center gap-3 rounded-xl border border-slate-200 bg-slate-50 p-4">
              <code className="flex-1 text-xs font-bold text-teal-700">{refUrl}</code>
              <button
                type="button"
                onClick={() => {
                  void navigator.clipboard?.writeText(refUrl);
                  notify("info", "Referral link copied!");
                }}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#0F213A] px-3.5 py-2 text-xs font-bold text-white"
              >
                <Copy className="h-3.5 w-3.5" /> Copy Link
              </button>
            </div>
            <div className="text-xs text-slate-500">Partner Code: <strong className="font-mono text-slate-900">{data.partner.partnerCode}</strong></div>
          </div>
        </div>
      )}

      {tab === "links" && (
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-4">
          <h3 className="text-base font-bold text-slate-900">Your Personal Referral Link &amp; Code</h3>
          <div className="flex flex-wrap items-center gap-3 rounded-xl border border-slate-200 bg-slate-50 p-4">
            <code className="flex-1 text-xs font-bold text-teal-700">{refUrl}</code>
            <button
              type="button"
              onClick={() => {
                void navigator.clipboard?.writeText(refUrl);
                notify("info", "Referral link copied!");
              }}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#0F213A] px-3.5 py-2 text-xs font-bold text-white"
            >
              <Copy className="h-3.5 w-3.5" /> Copy Link
            </button>
          </div>
          <div className="text-xs text-slate-600">
            Partner Code: <strong className="font-mono text-slate-900">{data.partner.partnerCode}</strong> · Attribution Window: <strong>30 days (First-Touch)</strong>
          </div>
        </div>
      )}

      {tab === "wallet" && (
        <div className="space-y-6">
          <div className="grid gap-5 md:grid-cols-3">
            <div className="rounded-2xl border border-amber-200 bg-amber-50 p-5">
              <div className="text-xs font-bold uppercase text-amber-800">Lien Balance</div>
              <div className="mt-1 text-3xl font-extrabold">{inr(data.wallet.lienBalancePaise)}</div>
            </div>
            <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-5">
              <div className="text-xs font-bold uppercase text-emerald-800">Main Wallet</div>
              <div className="mt-1 text-3xl font-extrabold">{inr(data.wallet.mainBalancePaise)}</div>
            </div>
            <div className="card-smooth rounded-2xl border border-slate-200 bg-white p-5 flex flex-col justify-between gap-3 shadow-sm">
              <div>
                <div className="text-xs font-bold uppercase text-slate-500">Request Payout</div>
                <p className="mt-1 text-xs text-slate-500">Withdraw from your available main wallet balance (minimum ₹500).</p>
              </div>
              <button
                type="button"
                onClick={() => setPayoutOpen(true)}
                className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#0F213A] px-4 py-2 text-xs font-bold text-white"
              >
                <Wallet className="h-3.5 w-3.5" /> Request Payout
              </button>
            </div>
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
            <h3 className="text-base font-bold text-slate-900">Payout Requests</h3>
            <div className="mt-4">
              <DataTable
                rows={data.payouts}
                columns={payoutCols}
                getRowKey={(p) => p.id}
                searchableText={(p) => p.status}
                searchPlaceholder="Search payouts…"
                initialPageSize={10}
                emptyMessage="No payout requests yet."
              />
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <h3 className="text-base font-bold text-slate-900">Partner Wallet Ledger</h3>
            <div className="mt-4">
              <DataTable
                rows={data.ledger}
                columns={ledgerCols}
                getRowKey={(l) => l.id}
                searchableText={(l) => `${l.bucket} ${l.entryType} ${l.studentReference || ""}`}
                searchPlaceholder="Search ledger…"
                initialPageSize={10}
                emptyMessage="No ledger entries yet."
              />
            </div>
          </div>
        </div>
      )}

      <Modal
        open={payoutOpen}
        onClose={() => setPayoutOpen(false)}
        title="Request Payout"
        subtitle="Minimum ₹500 · Funds are transferred to your registered bank account."
        size="sm"
      >
        <form onSubmit={requestPayout} className="space-y-3">
          <label className="block text-xs font-bold uppercase text-slate-500" htmlFor="payoutAmt">
            Amount (INR)
          </label>
          <input
            id="payoutAmt"
            type="number"
            min={500}
            value={payoutAmt}
            onChange={(e) => setPayoutAmt(e.target.value)}
            className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm font-bold"
          />
          <div className="text-xs text-slate-500">
            Available main wallet: <strong className="font-bold text-emerald-700">{inr(data.wallet.mainBalancePaise)}</strong>
          </div>
          <ModalFooter>
            <button
              type="button"
              onClick={() => setPayoutOpen(false)}
              className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-bold text-slate-600 transition hover:bg-slate-50"
            >
              Cancel
            </button>
            <button type="submit" className="rounded-xl bg-[#0F213A] px-4 py-2 text-xs font-bold text-white">
              Request Payout
            </button>
          </ModalFooter>
        </form>
      </Modal>
    </PortalShell>
  );
}
