"use client";

import { createContext, useCallback, useContext, useState } from "react";
import { CheckCircle2, Info, X, XCircle } from "lucide-react";

export type ToastType = "ok" | "err" | "info";

interface ToastItem {
  id: number;
  type: ToastType;
  msg: string;
}

interface ToastApi {
  notify: (type: ToastType, msg: string) => void;
  success: (msg: string) => void;
  error: (msg: string) => void;
  info: (msg: string) => void;
}

const ToastContext = createContext<ToastApi | null>(null);

export function useToast(): ToastApi {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error("useToast must be used within <ToastProvider>");
  return ctx;
}

let seq = 0;

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<ToastItem[]>([]);

  const remove = useCallback((id: number) => {
    setItems((list) => list.filter((t) => t.id !== id));
  }, []);

  const notify = useCallback(
    (type: ToastType, msg: string) => {
      const id = ++seq;
      setItems((list) => [...list, { id, type, msg }]);
      setTimeout(() => remove(id), 5000);
    },
    [remove],
  );

  const api: ToastApi = {
    notify,
    success: (msg) => notify("ok", msg),
    error: (msg) => notify("err", msg),
    info: (msg) => notify("info", msg),
  };

  return (
    <ToastContext.Provider value={api}>
      {children}
      <div className="pointer-events-none fixed right-4 top-4 z-[200] flex w-[min(92vw,380px)] flex-col gap-2.5">
        {items.map((t) => (
          <ToastCard key={t.id} item={t} onClose={() => remove(t.id)} />
        ))}
      </div>
    </ToastContext.Provider>
  );
}

function ToastCard({ item, onClose }: { item: ToastItem; onClose: () => void }) {
  const styles: Record<ToastType, { ring: string; icon: React.ReactNode; accent: string }> = {
    ok: {
      ring: "border-emerald-200 bg-white",
      accent: "bg-emerald-500",
      icon: <CheckCircle2 className="h-5 w-5 text-emerald-600" />,
    },
    err: {
      ring: "border-red-200 bg-white",
      accent: "bg-red-500",
      icon: <XCircle className="h-5 w-5 text-red-600" />,
    },
    info: {
      ring: "border-slate-200 bg-white",
      accent: "bg-slate-500",
      icon: <Info className="h-5 w-5 text-slate-600" />,
    },
  };
  const s = styles[item.type];
  return (
    <div
      role="status"
      className={`pointer-events-auto relative flex items-start gap-3 overflow-hidden rounded-2xl border ${s.ring} p-3.5 shadow-[0_12px_40px_rgba(15,33,58,0.18)] animate-toast-in`}
    >
      <span className={`absolute left-0 top-0 h-full w-1 ${s.accent}`} />
      <span className="mt-0.5 shrink-0">{s.icon}</span>
      <p className="min-w-0 flex-1 text-sm font-semibold leading-snug text-slate-800">{item.msg}</p>
      <button
        type="button"
        onClick={onClose}
        aria-label="Dismiss notification"
        className="shrink-0 rounded-lg p-1 text-slate-400 transition hover:bg-slate-100 hover:text-slate-600"
      >
        <X className="h-4 w-4" />
      </button>
    </div>
  );
}
