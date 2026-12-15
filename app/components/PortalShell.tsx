"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Bell,
  ChevronDown,
  LogOut,
  Menu,
  RefreshCw,
  ShieldAlert,
  Sparkles,
  X,
} from "lucide-react";
import { Logo } from "./Logo";
import { apiFetch, clearStoredTokens, roleHome, roleLabel, setStoredTokens } from "../lib/api";

export interface NavTab {
  id: string;
  label: string;
  icon: React.ReactNode;
  badge?: string | number;
}

export function PortalShell({
  user,
  notifications = [],
  tabs,
  activeTab,
  onTabChange,
  title,
  subtitle,
  headerActions,
  onUserUpdated,
  children,
}: {
  user: {
    id: string;
    fullName?: string;
    mobile: string;
    activeRole: string;
    roles: string[];
  };
  notifications?: { id: string; title: string; body: string; createdAt: string; readAt?: string }[];
  tabs: NavTab[];
  activeTab: string;
  onTabChange: (id: string) => void;
  title: string;
  subtitle?: string;
  headerActions?: React.ReactNode;
  onUserUpdated?: () => void;
  children: React.ReactNode;
}) {
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [roleOpen, setRoleOpen] = useState(false);

  const unread = notifications.filter((n) => !n.readAt).length;

  async function switchRole(role: string) {
    try {
      const res = await apiFetch<{ accessToken: string; user: { activeRole: string } }>("/api/auth/switch-role", {
        method: "POST",
        body: JSON.stringify({ role }),
      });
      const raw = localStorage.getItem("disha360-auth");
      const prev = raw ? JSON.parse(raw) : {};
      setStoredTokens({ accessToken: res.accessToken, refreshToken: prev.refreshToken || "" });
      setRoleOpen(false);
      const target = roleHome(role);
      router.push(target);
      onUserUpdated?.();
    } catch {
      // handled silently
    }
  }

  async function quickSwitchDemo(role: string) {
    const res = await apiFetch<{ accessToken: string; refreshToken: string; user: { activeRole: string } }>(
      "/api/auth/demo-login",
      { method: "POST", body: JSON.stringify({ role }) },
    );
    setStoredTokens({ accessToken: res.accessToken, refreshToken: res.refreshToken });
    setRoleOpen(false);
    router.push(roleHome(res.user.activeRole));
    onUserUpdated?.();
  }

  async function markAllRead() {
    await apiFetch("/api/member/notifications/read-all", { method: "POST" }).catch(() => undefined);
    onUserUpdated?.();
  }

  function logout() {
    clearStoredTokens();
    router.push("/login");
  }

  const sidebarBody = (
    <div className="flex h-full flex-col bg-[#0B182C] text-slate-100">
      <div className="flex items-center justify-between border-b border-white/10 px-5 py-5">
        <Link href="/" className="focus-ring rounded-lg">
          <Logo dark showTagline />
        </Link>
        <button
          type="button"
          onClick={() => setMobileOpen(false)}
          className="rounded-lg p-1.5 text-slate-400 hover:bg-white/10 lg:hidden"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      <div className="mx-4 mt-4 rounded-xl border border-white/10 bg-white/5 p-3">
        <div className="flex items-center justify-between">
          <span className="text-[10px] font-bold uppercase tracking-widest text-teal-400">
            Active Workspace
          </span>
          <span className="h-2 w-2 rounded-full bg-emerald-400" />
        </div>
        <div className="mt-1 truncate text-sm font-bold text-white">
          {user.fullName || user.mobile}
        </div>
        <div className="text-xs text-slate-400">{roleLabel(user.activeRole)}</div>
      </div>

      <nav className="mt-5 flex-1 space-y-1 overflow-y-auto px-3">
        {tabs.map((tab) => {
          const active = tab.id === activeTab;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => {
                onTabChange(tab.id);
                setMobileOpen(false);
              }}
              className={`focus-ring flex w-full items-center justify-between rounded-xl px-3.5 py-2.5 text-left text-sm font-medium transition ${
                active
                  ? "bg-gradient-to-r from-teal-500/20 to-teal-400/10 text-white shadow-[inset_3px_0_0_#14B8A6]"
                  : "text-slate-300 hover:bg-white/5 hover:text-white"
              }`}
            >
              <span className="flex items-center gap-3">
                <span className={active ? "text-teal-400" : "text-slate-400"}>{tab.icon}</span>
                <span>{tab.label}</span>
              </span>
              {tab.badge !== undefined && (
                <span className="rounded-full bg-white/10 px-2 py-0.5 text-[11px] font-bold text-teal-300">
                  {tab.badge}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      <div className="border-t border-white/10 p-4 space-y-2">
        <Link
          href="/assessment"
          className="flex items-center justify-center gap-2 rounded-xl border border-teal-400/30 bg-teal-500/10 px-3 py-2 text-xs font-semibold text-teal-300 transition hover:bg-teal-500/20"
        >
          <Sparkles className="h-3.5 w-3.5" /> Assessment Runner
        </Link>
        <button
          type="button"
          onClick={logout}
          className="flex w-full items-center justify-center gap-2 rounded-xl border border-white/10 px-3 py-2 text-xs font-semibold text-slate-300 transition hover:bg-white/10 hover:text-white"
        >
          <LogOut className="h-3.5 w-3.5" /> Sign out
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#F5F7FB] text-slate-900 lg:flex">
      {/* Desktop Sidebar */}
      <aside className="hidden w-64 shrink-0 lg:sticky lg:top-0 lg:block lg:h-screen">
        {sidebarBody}
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div className="fixed inset-0 bg-slate-950/60 backdrop-blur-sm" onClick={() => setMobileOpen(false)} />
          <div className="relative z-10 w-72 max-w-[85vw]">{sidebarBody}</div>
        </div>
      )}

      {/* Main Content */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/85 backdrop-blur-md">
          <div className="flex items-center justify-between gap-4 px-4 py-3.5 sm:px-7">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setMobileOpen(true)}
                className="rounded-lg border border-slate-200 p-2 text-slate-600 hover:bg-slate-50 lg:hidden"
                aria-label="Open navigation"
              >
                <Menu className="h-5 w-5" />
              </button>
              <div>
                <h1 className="text-lg font-bold tracking-tight text-slate-900 sm:text-xl">{title}</h1>
                {subtitle && <p className="hidden text-xs text-slate-500 sm:block">{subtitle}</p>}
              </div>
            </div>

            <div className="flex items-center gap-2.5">
              {headerActions}

              {/* Notifications */}
              <div className="relative">
                <button
                  type="button"
                  onClick={() => {
                    setNotifOpen((o) => !o);
                    setRoleOpen(false);
                  }}
                  className="focus-ring relative rounded-xl border border-slate-200 bg-white p-2 text-slate-600 hover:bg-slate-50"
                  aria-label="Notifications"
                >
                  <Bell className="h-4 w-4" />
                  {unread > 0 && (
                    <span className="absolute -right-1 -top-1 grid h-4 w-4 place-items-center rounded-full bg-teal-600 text-[10px] font-bold text-white">
                      {unread}
                    </span>
                  )}
                </button>
                {notifOpen && (
                  <div className="absolute right-0 mt-2 w-80 rounded-2xl border border-slate-200 bg-white p-3 shadow-xl">
                    <div className="mb-2 flex items-center justify-between px-1">
                      <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
                        Notifications
                      </span>
                      <button
                        type="button"
                        onClick={markAllRead}
                        className="text-xs font-semibold text-teal-600 hover:underline"
                      >
                        Mark all read
                      </button>
                    </div>
                    <div className="max-h-72 space-y-2 overflow-y-auto">
                      {notifications.length === 0 ? (
                        <p className="py-4 text-center text-xs text-slate-400">No notifications yet.</p>
                      ) : (
                        notifications.map((n) => (
                          <div
                            key={n.id}
                            className={`rounded-xl border p-2.5 text-xs ${
                              n.readAt ? "border-slate-100 bg-slate-50/60" : "border-teal-100 bg-teal-50/40"
                            }`}
                          >
                            <div className="font-semibold text-slate-900">{n.title}</div>
                            <div className="mt-0.5 text-slate-600">{n.body}</div>
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                )}
              </div>

              {/* Role & Demo Switcher */}
              <div className="relative">
                <button
                  type="button"
                  onClick={() => {
                    setRoleOpen((o) => !o);
                    setNotifOpen(false);
                  }}
                  className="focus-ring inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  <RefreshCw className="h-3.5 w-3.5 text-teal-600" />
                  <span className="hidden sm:inline">{roleLabel(user.activeRole)}</span>
                  <ChevronDown className="h-3.5 w-3.5 text-slate-400" />
                </button>
                {roleOpen && (
                  <div className="absolute right-0 mt-2 w-64 rounded-2xl border border-slate-200 bg-white p-2 shadow-xl">
                    {user.roles.length > 1 && (
                      <>
                        <div className="px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                          Your Assigned Roles
                        </div>
                        {user.roles.map((r) => (
                          <button
                            key={r}
                            type="button"
                            onClick={() => switchRole(r)}
                            className={`flex w-full items-center justify-between rounded-xl px-2.5 py-2 text-left text-xs font-semibold ${
                              r === user.activeRole ? "bg-teal-50 text-teal-800" : "text-slate-700 hover:bg-slate-50"
                            }`}
                          >
                            <span>{roleLabel(r)}</span>
                            {r === user.activeRole && <span className="text-[10px] text-teal-600">Active</span>}
                          </button>
                        ))}
                        <div className="my-1.5 border-t border-slate-100" />
                      </>
                    )}
                    <div className="flex items-center gap-1 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-amber-600">
                      <ShieldAlert className="h-3 w-3" /> Sandbox Role Preview
                    </div>
                    {["MEMBER", "COUNSELLOR", "SENIOR_COUNSELLOR", "REFERRAL_PARTNER", "ADMIN", "FINANCE_ADMIN"].map(
                      (r) => (
                        <button
                          key={r}
                          type="button"
                          onClick={() => quickSwitchDemo(r)}
                          className="flex w-full items-center justify-between rounded-xl px-2.5 py-1.5 text-left text-xs font-medium text-slate-600 hover:bg-slate-50 hover:text-slate-900"
                        >
                          <span>{roleLabel(r)}</span>
                          <span className="text-[10px] text-slate-400">Switch</span>
                        </button>
                      ),
                    )}
                  </div>
                )}
              </div>
            </div>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-7 animate-enter">{children}</main>
      </div>
    </div>
  );
}
