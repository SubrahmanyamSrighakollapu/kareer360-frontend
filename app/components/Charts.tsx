"use client";

import { useState } from "react";

export function RingGauge({
  value,
  max = 100,
  size = 96,
  stroke = 9,
  color = "#0D9488",
  label,
  sublabel,
}: {
  value: number;
  max?: number;
  size?: number;
  stroke?: number;
  color?: string;
  label?: string;
  sublabel?: string;
}) {
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const pct = Math.max(0, Math.min(1, value / max));
  const offset = circumference * (1 - pct);

  return (
    <div className="relative inline-flex items-center justify-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="#E2E8F0"
          strokeWidth={stroke}
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={color}
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          style={{ transition: "stroke-dashoffset 0.7s cubic-bezier(0.22, 1, 0.36, 1)" }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
        <span className="text-lg font-extrabold tracking-tight text-slate-900">
          {label ?? `${Math.round(value)}%`}
        </span>
        {sublabel && <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">{sublabel}</span>}
      </div>
    </div>
  );
}

export function RadarChart({
  data,
  maxVal = 20,
  accent = "#0D9488",
  size = 270,
}: {
  data: { label: string; value: number }[];
  maxVal?: number;
  accent?: string;
  size?: number;
}) {
  const [hovered, setHovered] = useState<number | null>(null);
  if (!data.length) return null;

  const cx = size / 2;
  const cy = size / 2;
  const rMax = size * 0.34;
  const n = data.length;

  const pointAt = (idx: number, val: number) => {
    const angle = (Math.PI * 2 * idx) / n - Math.PI / 2;
    const ratio = Math.min(1, Math.max(0, val / maxVal));
    return {
      x: cx + Math.cos(angle) * rMax * ratio,
      y: cy + Math.sin(angle) * rMax * ratio,
      lx: cx + Math.cos(angle) * (rMax + 24),
      ly: cy + Math.sin(angle) * (rMax + 20),
    };
  };

  const rings = [0.25, 0.5, 0.75, 1];
  const polyPoints = data.map((d, i) => {
    const p = pointAt(i, d.value);
    return `${p.x},${p.y}`;
  }).join(" ");

  return (
    <div className="relative flex flex-col items-center">
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="overflow-visible">
        {rings.map((ring) => {
          const ringPts = data
            .map((_, i) => {
              const p = pointAt(i, maxVal * ring);
              return `${p.x},${p.y}`;
            })
            .join(" ");
          return (
            <polygon
              key={ring}
              points={ringPts}
              fill="none"
              stroke="#E2E8F0"
              strokeWidth={1}
              strokeDasharray={ring < 1 ? "3 3" : undefined}
            />
          );
        })}

        {data.map((_, i) => {
          const edge = pointAt(i, maxVal);
          return (
            <line
              key={i}
              x1={cx}
              y1={cy}
              x2={edge.x}
              y2={edge.y}
              stroke="#E2E8F0"
              strokeWidth={1}
            />
          );
        })}

        <polygon
          points={polyPoints}
          fill={accent}
          fillOpacity={0.18}
          stroke={accent}
          strokeWidth={2.5}
          strokeLinejoin="round"
        />

        {data.map((d, i) => {
          const p = pointAt(i, d.value);
          const short = d.label.split(/[–\s]/)[0];
          return (
            <g
              key={d.label}
              onMouseEnter={() => setHovered(i)}
              onMouseLeave={() => setHovered(null)}
              className="cursor-pointer"
            >
              <circle
                cx={p.x}
                cy={p.y}
                r={hovered === i ? 6 : 4}
                fill={hovered === i ? "#0F213A" : accent}
                stroke="#fff"
                strokeWidth={2}
              />
              <text
                x={p.lx}
                y={p.ly}
                textAnchor="middle"
                dominantBaseline="middle"
                className="fill-slate-600 text-[10px] font-semibold"
              >
                {short}
              </text>
            </g>
          );
        })}
      </svg>
      <div className="mt-1 h-5 text-xs font-semibold text-slate-700">
        {hovered !== null ? (
          <span className="rounded-full bg-slate-900 px-2.5 py-0.5 text-white">
            {data[hovered].label}: {data[hovered].value.toFixed(1)}
          </span>
        ) : (
          <span className="text-slate-400">Hover points to inspect dimension scores</span>
        )}
      </div>
    </div>
  );
}

export function TrendAreaChart({
  series,
  color = "#0D9488",
  height = 140,
}: {
  series: { label: string; value: number }[];
  color?: string;
  height?: number;
}) {
  const [active, setActive] = useState<number | null>(null);
  if (!series.length) return null;

  const w = 420;
  const padX = 16;
  const padY = 16;
  const max = Math.max(...series.map((s) => s.value), 1);

  const pts = series.map((s, i) => ({
    x: padX + (i / Math.max(1, series.length - 1)) * (w - padX * 2),
    y: height - padY - (s.value / max) * (height - padY * 2),
    ...s,
  }));

  const linePath = pts
    .map((p, i) => (i === 0 ? `M ${p.x} ${p.y}` : `L ${p.x} ${p.y}`))
    .join(" ");
  const areaPath = `${linePath} L ${pts[pts.length - 1].x} ${height - padY} L ${pts[0].x} ${height - padY} Z`;

  return (
    <div className="w-full">
      <svg viewBox={`0 0 ${w} ${height}`} className="w-full overflow-visible">
        <defs>
          <linearGradient id="kareerTrendGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={color} stopOpacity="0.28" />
            <stop offset="100%" stopColor={color} stopOpacity="0.02" />
          </linearGradient>
        </defs>
        <path d={areaPath} fill="url(#kareerTrendGrad)" />
        <path d={linePath} fill="none" stroke={color} strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round" />
        {pts.map((p, i) => (
          <g key={p.label} onMouseEnter={() => setActive(i)} onMouseLeave={() => setActive(null)} className="cursor-pointer">
            <circle
              cx={p.x}
              cy={p.y}
              r={active === i ? 5.5 : 3.5}
              fill={active === i ? "#0F213A" : "#fff"}
              stroke={color}
              strokeWidth={2.5}
            />
          </g>
        ))}
      </svg>
      <div className="mt-1 flex items-center justify-between text-[11px] font-medium text-slate-500">
        {series.map((s, i) => (
          <span key={s.label} className={active === i ? "font-bold text-slate-900" : ""}>
            {s.label}
          </span>
        ))}
      </div>
    </div>
  );
}

export function FunnelChart({
  stages,
}: {
  stages: { label: string; value: number; color?: string }[];
}) {
  const max = Math.max(...stages.map((s) => s.value), 1);
  return (
    <div className="space-y-3">
      {stages.map((stage, idx) => {
        const pct = Math.max(8, Math.round((stage.value / max) * 100));
        const conv =
          idx > 0 && stages[idx - 1].value > 0
            ? `${Math.round((stage.value / stages[idx - 1].value) * 100)}% step`
            : "100%";
        return (
          <div key={stage.label} className="space-y-1">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-slate-700">{stage.label}</span>
              <span className="tabular-nums text-slate-500">
                <strong className="text-slate-900">{stage.value}</strong> · {conv}
              </span>
            </div>
            <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
              <div
                className="h-full rounded-full transition-all duration-500"
                style={{
                  width: `${pct}%`,
                  background: stage.color || "linear-gradient(90deg, #0F213A, #0D9488)",
                }}
              />
            </div>
          </div>
        );
      })}
    </div>
  );
}
