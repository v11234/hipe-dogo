"use client";

import * as React from "react";

export function SvgBarChart({
  data,
  defaultColor = "#13462B",
  valueFormatter = (v: number) => String(v),
  height = 240,
}: {
  data: { label: string; value: number; color?: string }[];
  defaultColor?: string;
  valueFormatter?: (v: number) => string;
  height?: number;
}) {
  const [hovered, setHovered] = React.useState<number | null>(null);
  const maxVal = Math.max(1, ...data.map((d) => d.value));
  const vbWidth = 520;
  const vbHeight = height;
  const pad = { top: 24, right: 16, bottom: 34, left: 40 };
  const plotW = vbWidth - pad.left - pad.right;
  const plotH = vbHeight - pad.top - pad.bottom;
  const slotW = plotW / Math.max(1, data.length);
  const barW = Math.min(48, Math.max(16, slotW * 0.56));
  const ticks = [0, 0.25, 0.5, 0.75, 1];

  return (
    <div className="relative w-full">
      <svg
        viewBox={`0 0 ${vbWidth} ${vbHeight}`}
        className="h-auto w-full overflow-visible"
        role="img"
        aria-label="Bar chart"
      >
        {ticks.map((t, i) => {
          const y = pad.top + plotH * (1 - t);
          const tv = Math.round(maxVal * t);
          return (
            <g key={i}>
              <line
                x1={pad.left}
                x2={vbWidth - pad.right}
                y1={y}
                y2={y}
                stroke="currentColor"
                strokeOpacity={0.12}
                strokeDasharray="3 3"
              />
              <text
                x={pad.left - 8}
                y={y + 4}
                textAnchor="end"
                className="fill-muted-foreground text-[10px]"
              >
                {tv}
              </text>
            </g>
          );
        })}

        {data.map((d, idx) => {
          const h = Math.max(d.value > 0 ? 4 : 0, (d.value / maxVal) * plotH);
          const x = pad.left + idx * slotW + (slotW - barW) / 2;
          const y = pad.top + plotH - h;
          const isHover = hovered === idx;

          return (
            <g
              key={d.label}
              onMouseEnter={() => setHovered(idx)}
              onMouseLeave={() => setHovered(null)}
              className="cursor-pointer"
            >
              <rect
                x={x}
                y={y}
                width={barW}
                height={h}
                rx={5}
                fill={d.color ?? defaultColor}
                opacity={hovered === null || isHover ? 1 : 0.65}
              />
              <text
                x={x + barW / 2}
                y={y - 6}
                textAnchor="middle"
                className="fill-foreground text-[10px] font-semibold"
              >
                {valueFormatter(d.value)}
              </text>
              <text
                x={x + barW / 2}
                y={vbHeight - 10}
                textAnchor="middle"
                className="fill-muted-foreground text-[11px]"
              >
                {d.label.length > 10 ? d.label.slice(0, 9) + "…" : d.label}
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}

export function SvgAreaChart({
  data,
  color = "#13462B",
  valueFormatter = (v: number) => v.toLocaleString(),
  height = 240,
}: {
  data: { label: string; value: number }[];
  color?: string;
  valueFormatter?: (v: number) => string;
  height?: number;
}) {
  const [hovered, setHovered] = React.useState<number | null>(null);
  const maxVal = Math.max(1, ...data.map((d) => d.value));
  const vbWidth = 520;
  const vbHeight = height;
  const pad = { top: 24, right: 20, bottom: 34, left: 48 };
  const plotW = vbWidth - pad.left - pad.right;
  const plotH = vbHeight - pad.top - pad.bottom;

  const pts = data.map((d, i) => {
    const x =
      data.length > 1
        ? pad.left + (i / (data.length - 1)) * plotW
        : pad.left + plotW / 2;
    const y = pad.top + plotH - (d.value / maxVal) * plotH;
    return { ...d, x, y };
  });

  const linePath = pts
    .map((p, i) => `${i === 0 ? "M" : "L"} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`)
    .join(" ");
  const areaPath =
    pts.length > 0
      ? `${linePath} L ${pts[pts.length - 1].x.toFixed(1)} ${(pad.top + plotH).toFixed(1)} L ${pts[0].x.toFixed(1)} ${(pad.top + plotH).toFixed(1)} Z`
      : "";

  const ticks = [0, 0.5, 1];
  const gradId = React.useId();

  return (
    <div className="relative w-full">
      <svg
        viewBox={`0 0 ${vbWidth} ${vbHeight}`}
        className="h-auto w-full overflow-visible"
        role="img"
        aria-label="Area trend chart"
      >
        <defs>
          <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="5%" stopColor={color} stopOpacity={0.32} />
            <stop offset="95%" stopColor={color} stopOpacity={0.02} />
          </linearGradient>
        </defs>

        {ticks.map((t, i) => {
          const y = pad.top + plotH * (1 - t);
          const tv = Math.round(maxVal * t);
          return (
            <g key={i}>
              <line
                x1={pad.left}
                x2={vbWidth - pad.right}
                y1={y}
                y2={y}
                stroke="currentColor"
                strokeOpacity={0.12}
                strokeDasharray="3 3"
              />
              <text
                x={pad.left - 8}
                y={y + 4}
                textAnchor="end"
                className="fill-muted-foreground text-[10px]"
              >
                {tv >= 1000 ? `${Math.round(tv / 1000)}k` : tv}
              </text>
            </g>
          );
        })}

        {areaPath && <path d={areaPath} fill={`url(#${gradId})`} />}
        {linePath && (
          <path
            d={linePath}
            fill="none"
            stroke={color}
            strokeWidth={2.5}
            strokeLinejoin="round"
            strokeLinecap="round"
          />
        )}

        {pts.map((p, i) => (
          <g
            key={p.label}
            onMouseEnter={() => setHovered(i)}
            onMouseLeave={() => setHovered(null)}
            className="cursor-pointer"
          >
            <circle
              cx={p.x}
              cy={p.y}
              r={hovered === i ? 6 : 4}
              fill={color}
              stroke="white"
              strokeWidth={1.5}
            />
            {(hovered === i || p.value > 0) && (
              <text
                x={p.x}
                y={p.y - 10}
                textAnchor="middle"
                className="fill-foreground text-[10px] font-semibold"
              >
                {valueFormatter(p.value)}
              </text>
            )}
            <text
              x={p.x}
              y={vbHeight - 10}
              textAnchor="middle"
              className="fill-muted-foreground text-[11px]"
            >
              {p.label}
            </text>
          </g>
        ))}
      </svg>
    </div>
  );
}

export function SvgDonutChart({
  data,
  valueFormatter = (v: number) => String(v),
  centerLabel = "Total",
}: {
  data: { label: string; value: number; color: string }[];
  valueFormatter?: (v: number) => string;
  centerLabel?: string;
}) {
  const total = data.reduce((s, d) => s + d.value, 0);
  const size = 180;
  const r = 64;
  const circ = 2 * Math.PI * r;
  let offset = 0;

  return (
    <div className="flex flex-col items-center gap-5 sm:flex-row sm:justify-around">
      <div className="relative flex h-[180px] w-[180px] shrink-0 items-center justify-center">
        <svg viewBox={`0 0 ${size} ${size}`} className="h-full w-full -rotate-90">
          <circle
            cx={size / 2}
            cy={size / 2}
            r={r}
            fill="none"
            stroke="currentColor"
            strokeOpacity={0.1}
            strokeWidth={22}
          />
          {total > 0 &&
            data.map((d) => {
              const frac = d.value / total;
              const dash = frac * circ;
              const seg = (
                <circle
                  key={d.label}
                  cx={size / 2}
                  cy={size / 2}
                  r={r}
                  fill="none"
                  stroke={d.color}
                  strokeWidth={22}
                  strokeDasharray={`${dash} ${circ - dash}`}
                  strokeDashoffset={-offset}
                />
              );
              offset += dash;
              return seg;
            })}
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
          <span className="text-[11px] uppercase tracking-wider text-muted-foreground">
            {centerLabel}
          </span>
          <span className="max-w-[110px] truncate text-sm font-bold text-foreground">
            {valueFormatter(total)}
          </span>
        </div>
      </div>

      <div className="w-full max-w-xs space-y-2.5">
        {data.map((d) => {
          const pct = total > 0 ? Math.round((d.value / total) * 100) : 0;
          return (
            <div
              key={d.label}
              className="flex items-center justify-between gap-3 text-sm"
            >
              <div className="flex items-center gap-2">
                <span
                  className="h-3 w-3 shrink-0 rounded-full"
                  style={{ backgroundColor: d.color }}
                />
                <span className="text-foreground">{d.label}</span>
              </div>
              <span className="font-semibold text-foreground">
                {valueFormatter(d.value)}{" "}
                <span className="text-xs font-normal text-muted-foreground">
                  ({pct}%)
                </span>
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function SvgStackedBarChart({
  data,
  maxValue = 100,
  height = 240,
}: {
  data: { label: string; partA: number; partB: number }[];
  maxValue?: number;
  height?: number;
}) {
  const vbWidth = 520;
  const vbHeight = height;
  const pad = { top: 24, right: 16, bottom: 34, left: 36 };
  const plotW = vbWidth - pad.left - pad.right;
  const plotH = vbHeight - pad.top - pad.bottom;
  const slotW = plotW / Math.max(1, data.length);
  const barW = Math.min(44, Math.max(16, slotW * 0.54));

  return (
    <div className="space-y-3">
      <svg viewBox={`0 0 ${vbWidth} ${vbHeight}`} className="h-auto w-full">
        {[0, 0.5, 1].map((t, i) => {
          const y = pad.top + plotH * (1 - t);
          return (
            <g key={i}>
              <line
                x1={pad.left}
                x2={vbWidth - pad.right}
                y1={y}
                y2={y}
                stroke="currentColor"
                strokeOpacity={0.12}
                strokeDasharray="3 3"
              />
              <text
                x={pad.left - 6}
                y={y + 4}
                textAnchor="end"
                className="fill-muted-foreground text-[10px]"
              >
                {Math.round(maxValue * t)}
              </text>
            </g>
          );
        })}

        {data.map((d, idx) => {
          const hA = (d.partA / maxValue) * plotH;
          const hB = (d.partB / maxValue) * plotH;
          const x = pad.left + idx * slotW + (slotW - barW) / 2;
          const yA = pad.top + plotH - hA;
          const yB = yA - hB;
          const total = Number((d.partA + d.partB).toFixed(1));
          return (
            <g key={d.label}>
              <rect x={x} y={yA} width={barW} height={hA} fill="#F4A71D" />
              <rect
                x={x}
                y={yB}
                width={barW}
                height={hB}
                rx={4}
                fill="#13462B"
              />
              <text
                x={x + barW / 2}
                y={yB - 6}
                textAnchor="middle"
                className="fill-foreground text-[10px] font-semibold"
              >
                {total}
              </text>
              <text
                x={x + barW / 2}
                y={vbHeight - 10}
                textAnchor="middle"
                className="fill-muted-foreground text-[11px]"
              >
                {d.label}
              </text>
            </g>
          );
        })}
      </svg>
      <div className="flex items-center justify-center gap-5 text-xs text-muted-foreground">
        <span className="flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-sm bg-[#F4A71D]" /> CA (/30)
        </span>
        <span className="flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-sm bg-[#13462B]" /> Exam (/70)
        </span>
      </div>
    </div>
  );
}
