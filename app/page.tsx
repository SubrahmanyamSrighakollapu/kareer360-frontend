"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  Award,
  BarChart3,
  BookOpen,
  CheckCircle2,
  Compass,
  ShieldCheck,
  Sparkles,
  Users,
  Wallet,
} from "lucide-react";
import { Logo } from "./components/Logo";
import { apiFetch, roleHome, setStoredTokens } from "./lib/api";

export default function HomePage() {
  const router = useRouter();

  async function launchDemo(role: string) {
    try {
      const res = await apiFetch<{
        accessToken: string;
        refreshToken: string;
        user: { activeRole: string };
      }>("/api/auth/demo-login", {
        method: "POST",
        body: JSON.stringify({ role }),
      });
      setStoredTokens({ accessToken: res.accessToken, refreshToken: res.refreshToken });
      router.push(roleHome(res.user.activeRole));
    } catch {
      router.push("/login");
    }
  }

  return (
    <div className="min-h-screen bg-[#091527] text-white">
      {/* Top Navbar */}
      <header className="sticky top-0 z-30 border-b border-white/10 bg-[#091527]/85 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-5 py-4">
          <Logo dark showTagline />
          <nav className="hidden items-center gap-7 text-sm font-medium text-slate-300 md:flex">
            <a href="#assessments" className="hover:text-white transition">Assessments</a>
            <a href="#roles" className="hover:text-white transition">Ecosystem Roles</a>
            <a href="#counselling" className="hover:text-white transition">Counselling</a>
            <Link href="/assessments" className="hover:text-white transition">Quick Test</Link>
          </nav>
          <div className="flex items-center gap-3">
            <Link
              href="/login"
              className="focus-ring rounded-xl border border-white/15 bg-white/5 px-4 py-2 text-sm font-semibold text-white transition hover:bg-white/10"
            >
              OTP Login
            </Link>
            <button
              type="button"
              onClick={() => launchDemo("MEMBER")}
              className="focus-ring inline-flex items-center gap-2 rounded-xl bg-teal-500 px-4 py-2 text-sm font-bold text-slate-950 transition hover:bg-teal-400"
            >
              Open Dashboard <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="relative overflow-hidden border-b border-white/10">
        <div className="noise absolute inset-0 opacity-60" />
        <div className="pointer-events-none absolute -right-24 -top-24 h-[460px] w-[460px] rounded-full bg-teal-500/15 blur-3xl" />
        <div className="pointer-events-none absolute -left-24 bottom-0 h-[360px] w-[360px] rounded-full bg-amber-400/10 blur-3xl" />

        <div className="relative mx-auto grid max-w-7xl items-center gap-12 px-5 py-16 lg:grid-cols-[1.15fr_.85fr] lg:py-24">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full border border-teal-400/30 bg-teal-500/10 px-3.5 py-1.5 text-xs font-bold uppercase tracking-[0.16em] text-teal-300">
              <Compass className="h-3.5 w-3.5" /> Disha360 · Career Assessment &amp; Counselling
            </div>
            <h1 className="mt-6 text-4xl font-extrabold leading-[1.04] tracking-tight sm:text-6xl">
              Discover strengths.{" "}
              <span className="bg-gradient-to-r from-amber-300 via-teal-300 to-emerald-300 bg-clip-text text-transparent">
                Decide direction.
              </span>{" "}
              Direct every step.
            </h1>
            <p className="mt-6 max-w-xl text-base leading-relaxed text-slate-300 sm:text-lg">
              A complete psychometric assessment, family learning, and certified 1:1 career counselling
              ecosystem—built for students, parents, certified counsellors, and referral partners.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-3.5">
              <Link
                href="/login"
                className="focus-ring inline-flex items-center gap-2.5 rounded-2xl bg-gradient-to-r from-amber-400 to-amber-300 px-7 py-3.5 text-sm font-extrabold text-slate-950 shadow-lg shadow-amber-500/20 transition hover:brightness-105"
              >
                Sign in with Mobile OTP <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href="/assessments"
                className="focus-ring inline-flex items-center gap-2 rounded-2xl border border-white/20 bg-white/5 px-6 py-3.5 text-sm font-semibold text-white transition hover:bg-white/10"
              >
                <Sparkles className="h-4 w-4 text-teal-300" /> Take Instant Assessment
              </Link>
            </div>

            <div className="mt-9 grid max-w-lg grid-cols-3 gap-4 border-t border-white/10 pt-6">
              <div>
                <div className="text-2xl font-extrabold text-teal-300">8 MI + 6</div>
                <div className="text-xs text-slate-400">Intelligences &amp; RIASEC</div>
              </div>
              <div>
                <div className="text-2xl font-extrabold text-amber-300">V1 + V2</div>
                <div className="text-xs text-slate-400">Versioned PDF Reports</div>
              </div>
              <div>
                <div className="text-2xl font-extrabold text-emerald-300">6 Roles</div>
                <div className="text-xs text-slate-400">Full RBAC Platform</div>
              </div>
            </div>
          </div>

          {/* Interactive Role Sandbox Launcher Card */}
          <div className="rounded-3xl border border-white/15 bg-white/[0.04] p-6 shadow-2xl backdrop-blur-xl">
            <div className="flex items-center justify-between border-b border-white/10 pb-4">
              <div>
                <p className="text-xs font-bold uppercase tracking-widest text-teal-300">
                  Live Role Workspaces
                </p>
                <h2 className="mt-1 text-xl font-bold">Explore any Disha360 Portal</h2>
              </div>
              <ShieldCheck className="h-6 w-6 text-teal-400" />
            </div>

            <div className="mt-4 grid gap-2.5">
              {[
                {
                  role: "MEMBER",
                  title: "Member & Family Dashboard",
                  desc: "Family profile switcher, tests, radar insights, courses & 1:1 bookings",
                  badge: "Priya & Aarav",
                },
                {
                  role: "COUNSELLOR",
                  title: "Counsellor Portal",
                  desc: "Conversion funnel, invites, slots, notes -> Report v2, dual wallet",
                  badge: "Gold Tier · 86/100",
                },
                {
                  role: "SENIOR_COUNSELLOR",
                  title: "Senior Counsellor Escalations",
                  desc: "Second-opinion escalation inbox, revenue splits & senior notes",
                  badge: "Senior Advisor",
                },
                {
                  role: "REFERRAL_PARTNER",
                  title: "Referral Partner Portal",
                  desc: "Attribution analytics, slab progress, referral QR & wallet ledger",
                  badge: "15% Commission",
                },
                {
                  role: "ADMIN",
                  title: "Super Admin & Finance Control",
                  desc: "Analytics, KYC approvals, coupons, versioned rules & settlements",
                  badge: "Full RBAC",
                },
              ].map((item) => (
                <button
                  key={item.role}
                  type="button"
                  onClick={() => launchDemo(item.role)}
                  className="focus-ring group flex w-full items-center justify-between rounded-2xl border border-white/10 bg-white/[0.03] px-4 py-3 text-left transition hover:border-teal-400/50 hover:bg-teal-500/10"
                >
                  <div className="min-w-0 pr-3">
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-bold text-white">{item.title}</span>
                      <span className="rounded-full bg-white/10 px-2 py-0.5 text-[10px] font-semibold text-teal-300">
                        {item.badge}
                      </span>
                    </div>
                    <p className="mt-0.5 truncate text-xs text-slate-400">{item.desc}</p>
                  </div>
                  <ArrowRight className="h-4 w-4 shrink-0 text-slate-400 transition group-hover:translate-x-1 group-hover:text-teal-300" />
                </button>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Capabilities Strip */}
      <section id="assessments" className="bg-[#F5F7FB] py-16 text-slate-900">
        <div className="mx-auto max-w-7xl px-5">
          <div className="max-w-2xl">
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-teal-700">
              Blended Platform Architecture
            </p>
            <h2 className="mt-2 text-3xl font-extrabold tracking-tight sm:text-4xl">
              From scientific assessment to lifelong career direction.
            </h2>
          </div>

          <div id="roles" className="mt-10 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            {[
              {
                icon: <Users className="h-5 w-5 text-teal-600" />,
                title: "Family Profiles & DPDP Consent",
                copy: "Manage up to 6 child/spouse/parent sub-profiles under one OTP login with age-band test gating and minor guardian consent.",
              },
              {
                icon: <BarChart3 className="h-5 w-5 text-indigo-600" />,
                title: "Psychometric & VAK Engines",
                copy: "Excel-parity Multiple Intelligences, Mackenzie Domains, RIASEC, Career Compatibility & Learning Styles with auto-save and review.",
              },
              {
                icon: <Award className="h-5 w-5 text-amber-600" />,
                title: "Versioned Hybrid PDF Reports",
                copy: "Immutable raw responses & scores with cached A4 PDFs (v1) and post-counselling remarks editions (v2).",
              },
              {
                icon: <Compass className="h-5 w-5 text-teal-600" />,
                title: "Counselling & Senior Escalations",
                copy: "Slot publishing, 10-min checkout holds, meeting links, counsellor notes, and second-opinion senior escalation splits.",
              },
              {
                icon: <Wallet className="h-5 w-5 text-emerald-600" />,
                title: "Dual Wallets & Double-Entry Ledger",
                copy: "Pending Lien credits release on settlement day to Main withdrawable balance with TDS handling and versioned commission rules.",
              },
              {
                icon: <BookOpen className="h-5 w-5 text-violet-600" />,
                title: "Member Courses & Counsellor Training",
                copy: "Role-isolated LMS for student career clarity courses and mandatory counsellor certification with QR-verified certificates.",
              },
            ].map((card) => (
              <div
                key={card.title}
                className="card-smooth rounded-2xl border border-slate-200/80 bg-white p-6 shadow-sm"
              >
                <div className="grid h-11 w-11 place-items-center rounded-xl bg-slate-100">
                  {card.icon}
                </div>
                <h3 className="mt-4 text-lg font-bold text-slate-900">{card.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-600">{card.copy}</p>
              </div>
            ))}
          </div>

          <div
            id="counselling"
            className="mt-10 flex flex-wrap items-center justify-between gap-4 rounded-3xl bg-[#0F213A] p-7 text-white shadow-xl"
          >
            <div className="flex items-start gap-4">
              <CheckCircle2 className="mt-1 h-7 w-7 shrink-0 text-teal-400" />
              <div>
                <h3 className="text-xl font-bold">Payment Gateway Sandbox Mode Active</h3>
                <p className="mt-1 max-w-2xl text-sm text-slate-300">
                  Orders, coupons (try <code className="rounded bg-white/10 px-1.5 py-0.5 text-amber-300">DISHA20</code> or{" "}
                  <code className="rounded bg-white/10 px-1.5 py-0.5 text-amber-300">DISHA100FREE</code>), invoices, and payouts run via
                  the built-in sandbox adapter until live Razorpay / Cashfree merchant keys are added.
                </p>
              </div>
            </div>
            <Link
              href="/login"
              className="focus-ring rounded-xl bg-teal-500 px-5 py-3 text-sm font-bold text-slate-950 transition hover:bg-teal-400"
            >
              Launch Disha360
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
