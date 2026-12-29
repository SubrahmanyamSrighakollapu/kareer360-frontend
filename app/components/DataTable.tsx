"use client";

import { useMemo, useState } from "react";
import { ChevronLeft, ChevronRight, Inbox, Search } from "lucide-react";

export interface Column<T> {
  key: string;
  header: React.ReactNode;
  render: (row: T, index: number) => React.ReactNode;
  className?: string;
  headerClassName?: string;
  align?: "left" | "right" | "center";
}

const PAGE_SIZE_OPTIONS = [10, 25, 50, 100];

function pageWindow(current: number, total: number): (number | "…")[] {
  if (total <= 7) return Array.from({ length: total }, (_, i) => i + 1);
  const pages: (number | "…")[] = [1];
  const start = Math.max(2, current - 1);
  const end = Math.min(total - 1, current + 1);
  if (start > 2) pages.push("…");
  for (let p = start; p <= end; p++) pages.push(p);
  if (end < total - 1) pages.push("…");
  pages.push(total);
  return pages;
}

export function DataTable<T>({
  rows,
  columns,
  getRowKey,
  searchableText,
  searchPlaceholder = "Search…",
  initialPageSize = 10,
  emptyMessage = "No records found.",
  emptyHint,
  toolbar,
  footerNote,
}: {
  rows: T[];
  columns: Column<T>[];
  getRowKey: (row: T, index: number) => string;
  searchableText?: (row: T) => string;
  searchPlaceholder?: string;
  initialPageSize?: number;
  emptyMessage?: string;
  emptyHint?: string;
  toolbar?: React.ReactNode;
  footerNote?: React.ReactNode;
}) {
  const [query, setQuery] = useState("");
  const [pageSize, setPageSize] = useState(initialPageSize);
  const [page, setPage] = useState(1);

  const filtered = useMemo(() => {
    if (!searchableText || !query.trim()) return rows;
    const q = query.trim().toLowerCase();
    return rows.filter((r) => searchableText(r).toLowerCase().includes(q));
  }, [rows, query, searchableText]);

  const total = filtered.length;
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const current = Math.min(page, totalPages);
  const startIdx = (current - 1) * pageSize;
  const pageRows = filtered.slice(startIdx, startIdx + pageSize);

  function updateQuery(v: string) {
    setQuery(v);
    setPage(1);
  }
  function updatePageSize(v: number) {
    setPageSize(v);
    setPage(1);
  }

  const showSearch = Boolean(searchableText);

  return (
    <div className="min-w-0">
      {(showSearch || toolbar) && (
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            {showSearch && (
              <div className="relative">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                <input
                  value={query}
                  onChange={(e) => updateQuery(e.target.value)}
                  placeholder={searchPlaceholder}
                  className="w-56 rounded-xl border border-slate-200 bg-white py-2 pl-9 pr-3 text-xs font-medium text-slate-700 outline-none transition focus:border-teal-500"
                />
              </div>
            )}
            {toolbar}
          </div>
          <div className="flex items-center gap-2 text-xs text-slate-500">
            <span className="hidden sm:inline">Rows</span>
            <select
              value={pageSize}
              onChange={(e) => updatePageSize(Number(e.target.value))}
              className="rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 outline-none focus:border-teal-500"
              aria-label="Rows per page"
            >
              {PAGE_SIZE_OPTIONS.map((n) => (
                <option key={n} value={n}>
                  {n}
                </option>
              ))}
            </select>
          </div>
        </div>
      )}

      <div className="min-w-0 overflow-x-auto rounded-2xl border border-slate-200/80 bg-white">
        <table className="w-full min-w-[640px] border-collapse text-left text-sm">
          <thead>
            <tr className="border-b border-slate-200 bg-slate-50/80">
              {columns.map((c) => (
                <th
                  key={c.key}
                  className={`whitespace-nowrap px-4 py-3 text-[11px] font-bold uppercase tracking-wider text-slate-500 ${
                    c.align === "right" ? "text-right" : c.align === "center" ? "text-center" : "text-left"
                  } ${c.headerClassName || ""}`}
                >
                  {c.header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {pageRows.length === 0 ? (
              <tr>
                <td colSpan={columns.length} className="px-4 py-12">
                  <div className="flex flex-col items-center gap-2 text-center">
                    <Inbox className="h-7 w-7 text-slate-300" />
                    <p className="text-sm font-semibold text-slate-500">{emptyMessage}</p>
                    {emptyHint && <p className="text-xs text-slate-400">{emptyHint}</p>}
                  </div>
                </td>
              </tr>
            ) : (
              pageRows.map((row, i) => (
                <tr
                  key={getRowKey(row, startIdx + i)}
                  className="border-b border-slate-100 transition last:border-0 hover:bg-slate-50/70"
                >
                  {columns.map((c) => (
                    <td
                      key={c.key}
                      className={`px-4 py-3 align-middle text-slate-700 ${
                        c.align === "right" ? "text-right" : c.align === "center" ? "text-center" : "text-left"
                      } ${c.className || ""}`}
                    >
                      {c.render(row, startIdx + i)}
                    </td>
                  ))}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
        <p className="text-xs text-slate-500">
          {total === 0
            ? "No results"
            : `Showing ${startIdx + 1}–${Math.min(startIdx + pageSize, total)} of ${total}`}
          {footerNote ? <span className="ml-2 text-slate-400">{footerNote}</span> : null}
        </p>
        {totalPages > 1 && (
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => setPage(current - 1)}
              disabled={current <= 1}
              className="grid h-8 w-8 place-items-center rounded-lg border border-slate-200 bg-white text-slate-600 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
              aria-label="Previous page"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            {pageWindow(current, totalPages).map((p, i) =>
              p === "…" ? (
                <span key={`gap-${i}`} className="px-1.5 text-xs text-slate-400">
                  …
                </span>
              ) : (
                <button
                  key={p}
                  type="button"
                  onClick={() => setPage(p)}
                  className={`h-8 min-w-8 rounded-lg border px-2.5 text-xs font-bold transition ${
                    p === current
                      ? "border-teal-600 bg-teal-600 text-white"
                      : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                  }`}
                >
                  {p}
                </button>
              ),
            )}
            <button
              type="button"
              onClick={() => setPage(current + 1)}
              disabled={current >= totalPages}
              className="grid h-8 w-8 place-items-center rounded-lg border border-slate-200 bg-white text-slate-600 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
              aria-label="Next page"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
