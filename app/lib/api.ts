export const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000";

export type Role =
  | "GUARDIAN"
  | "COUNSELLOR"
  | "REFERRAL_PARTNER"
  | "ADMIN"
  | "SUPER_ADMIN";

export interface AuthTokens {
  accessToken: string;
  refreshToken: string;
}

const TOKEN_KEY = "kareer360-auth";

export function getStoredTokens(): AuthTokens | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = localStorage.getItem(TOKEN_KEY);
    return raw ? (JSON.parse(raw) as AuthTokens) : null;
  } catch {
    return null;
  }
}

export function setStoredTokens(tokens: AuthTokens) {
  if (typeof window === "undefined") return;
  localStorage.setItem(TOKEN_KEY, JSON.stringify(tokens));
}

export function clearStoredTokens() {
  if (typeof window === "undefined") return;
  localStorage.removeItem(TOKEN_KEY);
}

export function roleHome(role?: string): string {
  switch (role) {
    case "COUNSELLOR":
      return "/counsellor";
    case "REFERRAL_PARTNER":
      return "/partner";
    case "ADMIN":
    case "SUPER_ADMIN":
      return "/admin";
    default:
      return "/dashboard";
  }
}

export function roleLabel(role: string): string {
  const labels: Record<string, string> = {
    GUARDIAN: "Guardian",
    COUNSELLOR: "Counsellor",
    REFERRAL_PARTNER: "Referral Partner",
    ADMIN: "Admin",
    SUPER_ADMIN: "Super Admin",
  };
  return labels[role] || role;
}

export function inr(paise: number): string {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format((paise || 0) / 100);
}

export function fmtDate(iso?: string): string {
  if (!iso) return "—";
  return new Date(iso).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

export async function apiFetch<T>(
  path: string,
  options: RequestInit = {},
  retryOnAuth = true,
): Promise<T> {
  const tokens = getStoredTokens();
  const headers = new Headers(options.headers || {});
  if (!headers.has("Content-Type") && options.body) {
    headers.set("Content-Type", "application/json");
  }
  if (tokens?.accessToken && !headers.has("Authorization")) {
    headers.set("Authorization", `Bearer ${tokens.accessToken}`);
  }

  const res = await fetch(`${API_URL}${path}`, { ...options, headers });

  if (res.status === 401 && retryOnAuth && tokens?.refreshToken) {
    const refreshRes = await fetch(`${API_URL}/api/auth/refresh`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ refreshToken: tokens.refreshToken }),
    });
    if (refreshRes.ok) {
      const next = (await refreshRes.json()) as AuthTokens;
      setStoredTokens({ accessToken: next.accessToken, refreshToken: next.refreshToken });
      return apiFetch<T>(path, options, false);
    } else {
      clearStoredTokens();
    }
  }

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data?.error?.message || `Request failed (${res.status})`);
  }
  return data as T;
}
