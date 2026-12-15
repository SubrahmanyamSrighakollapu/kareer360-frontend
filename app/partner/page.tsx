"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Copy, Home, Link2, ShieldCheck, TrendingUp, Wallet } from "lucide-react";
import { RingGauge, TrendAreaChart } from "../components/Charts";
import { PortalShell } from "../components/PortalShell";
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
}

export default function PartnerPortalPage() {
  const router = useRouter();
  const [me, setMe] = useState<{
    user: { id: string; fullName?: string; mobile: string; activeRole: string; roles: string[] };
    notifications: { id: string; title: string; body: string; createdAt: string; readAt?: string }[];
  } | null>(null);
  const [data, setData] = useState<PartnerData | null>(null);
  const [tab, setTab] = useState("overview");
  const [payoutAmt, setPayoutAmt] = useState("1000");
  const [msg, setMsg] = useState("");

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
      setMsg("Payout submitted successfully.");
      await load();
    } catch (err) {
      setMsg(err instanceof Error ? err.message : "Payout failed");
    }
  }

  if (!me || !data) {
    return <div className="grid min-h-screen place-items-center bg-[#F5F7FB] text-slate-600">Loading Referral Partner Portal...</div>;
  }

  const refUrl = `https://disha360.in/login?ref=${data.partner.partnerCode}`;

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
        { id: "links", label: "Links & Anti-Fraud", icon: <Link2 className="h-4 w-4" /> },
        { id: "wallet", label: "Wallet & Payouts", icon: <Wallet className="h-4 w-4" /> },
      ]}
    >
      {msg && <div className="mb-4 rounded-2xl border border-teal-200 bg-teal-50 px-4 py-3 text-sm font-semibold text-teal-800">{msg}</div>}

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

      {tab === "links" && (
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-4">
          <h3 className="text-base font-bold text-slate-900">Your Personal Referral Link &amp; Code</h3>
          <div className="flex flex-wrap items-center gap-3 rounded-xl border border-slate-200 bg-slate-50 p-4">
            <code className="flex-1 text-xs font-bold text-teal-700">{refUrl}</code>
            <button
              type="button"
              onClick={() => {
                void navigator.clipboard?.writeText(refUrl);
                setMsg("Referral link copied!");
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
            <form onSubmit={requestPayout} className="rounded-2xl border border-slate-200 bg-white p-5 space-y-2">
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
                  Request
                </button>
              </div>
            </form>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <h3 className="text-base font-bold text-slate-900">Partner Wallet Ledger</h3>
            <table className="mt-4 w-full text-left text-xs">
              <thead className="border-b border-slate-200 text-slate-500">
                <tr>
                  <th className="py-2">Date</th>
                  <th className="py-2">Bucket</th>
                  <th className="py-2">Type</th>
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
                    <td className="py-2.5 font-bold text-emerald-700">{inr(l.amountPaise)}</td>
                    <td className="py-2.5">{inr(l.balanceAfterPaise)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </PortalShell>
  );
}
