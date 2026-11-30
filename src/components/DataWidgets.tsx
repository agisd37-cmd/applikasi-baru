import React, {useMemo, useState} from 'react';
import {ArrowLeft, Search, TrendingDown, TrendingUp, X} from 'lucide-react';
import {formatNumber} from '../data/area7Data';

export function achColor(pct: number | null | undefined): string {
  if (pct == null || !Number.isFinite(pct)) return 'var(--a7-mut)';
  if (pct >= 100) return '#10b981';
  if (pct >= 90) return '#f59e0b';
  return '#ef4444';
}

export function achBadgeClass(pct: number | null | undefined): string {
  if (pct == null || !Number.isFinite(pct)) return 'bg-slate-500/15 text-slate-400';
  if (pct >= 100) return 'bg-emerald-500/15 text-emerald-500';
  if (pct >= 90) return 'bg-amber-500/15 text-amber-500';
  return 'bg-rose-500/15 text-rose-500';
}

export const RingProgress: React.FC<{
  pct: number | null | undefined;
  size?: number;
  stroke?: number;
  color?: string;
  trackColor?: string;
  labelColor?: string;
}> = ({
  pct,
  size = 64,
  stroke = 7,
  color = 'currentColor',
  trackColor = 'rgba(255,255,255,0.22)',
  labelColor = 'currentColor',
}) => {
  const safe = pct != null && Number.isFinite(pct) ? pct : 0;
  const r = (size - stroke) / 2;
  const circ = 2 * Math.PI * r;
  const clamped = Math.max(0, Math.min(100, safe));
  const offset = circ - (clamped / 100) * circ;
  return (
    <svg width={size} height={size} className="shrink-0">
      <circle
        cx={size / 2}
        cy={size / 2}
        r={r}
        fill="none"
        stroke={trackColor}
        strokeWidth={stroke}
      />
      <circle
        cx={size / 2}
        cy={size / 2}
        r={r}
        fill="none"
        stroke={color}
        strokeWidth={stroke}
        strokeLinecap="round"
        strokeDasharray={circ}
        strokeDashoffset={offset}
        transform={`rotate(-90 ${size / 2} ${size / 2})`}
      />
      <text
        x="50%"
        y="50%"
        dominantBaseline="central"
        textAnchor="middle"
        fill={labelColor}
        style={{fontSize: size >= 78 ? 14 : 11, fontWeight: 800}}
        className="tabular-nums"
      >
        {pct == null || !Number.isFinite(pct) ? '-' : `${Math.round(pct)}%`}
      </text>
    </svg>
  );
};

export const Sparkline: React.FC<{
  data: number[];
  color?: string;
  width?: number;
  height?: number;
}> = ({data, color = 'var(--a7-p1)', width = 92, height = 34}) => {
  if (!data.length) return null;
  const min = Math.min(...data);
  const max = Math.max(...data);
  const span = Math.max(1e-6, max - min);
  const pad = 3;
  const points = data
    .map((v, i) => {
      const x = pad + (i / Math.max(1, data.length - 1)) * (width - pad * 2);
      const y = height - pad - ((v - min) / span) * (height - pad * 2);
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(' ');
  const areaPoints = `${pad},${height - pad} ${points} ${width - pad},${height - pad}`;
  return (
    <svg width={width} height={height} className="shrink-0 overflow-visible">
      <polygon points={areaPoints} fill={color} fillOpacity={0.14} />
      <polyline
        fill="none"
        stroke={color}
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
        points={points}
      />
    </svg>
  );
};

export const GrowthChip: React.FC<{
  value: number | null | undefined;
  suffix?: string;
  compact?: boolean;
}> = ({value, suffix = '%', compact = false}) => {
  if (value == null || !Number.isFinite(value)) {
    return (
      <span className="inline-flex items-center rounded-md bg-slate-500/15 px-1.5 py-0.5 text-[10px] font-semibold text-slate-400">
        -
      </span>
    );
  }
  const pos = value >= 0;
  return (
    <span
      className={`inline-flex items-center gap-0.5 rounded-md px-1.5 py-0.5 text-[10.5px] font-bold tabular-nums whitespace-nowrap ${
        pos ? 'bg-emerald-500/15 text-emerald-500' : 'bg-rose-500/15 text-rose-500'
      }`}
    >
      {!compact && (pos ? <TrendingUp className="h-3 w-3" /> : <TrendingDown className="h-3 w-3" />)}
      {pos ? '+' : '−'}
      {Math.abs(value).toFixed(1)}
      {suffix}
    </span>
  );
};

export const VsChips: React.FC<{
  lw?: number | null;
  lm?: number | null;
  ly?: number | null;
  onCard?: boolean;
}> = ({lw, lm, ly, onCard = false}) => {
  const fmt = (v: number | null | undefined) =>
    v == null || !Number.isFinite(v) ? '-' : `${v >= 0 ? '▲' : '▼'} ${Math.abs(v).toFixed(1)}%`;
  const itemClass = onCard
    ? 'rounded-lg bg-white/15 px-2 py-1 text-[10.5px] font-semibold backdrop-blur-xs'
    : 'a7-card-soft rounded-lg border px-2 py-1 text-[10.5px] font-semibold';
  return (
    <div className="mt-2.5 flex flex-wrap gap-1.5 tabular-nums">
      {lw !== undefined && (
        <span className={itemClass}>
          <span className="opacity-75">LW </span>
          <span className={onCard ? '' : lw != null && lw >= 0 ? 'text-emerald-500' : 'text-rose-500'}>
            {fmt(lw)}
          </span>
        </span>
      )}
      {lm !== undefined && (
        <span className={itemClass}>
          <span className="opacity-75">LM </span>
          <span className={onCard ? '' : lm != null && lm >= 0 ? 'text-emerald-500' : 'text-rose-500'}>
            {fmt(lm)}
          </span>
        </span>
      )}
      {ly !== undefined && (
        <span className={itemClass}>
          <span className="opacity-75">LY </span>
          <span className={onCard ? '' : ly != null && ly >= 0 ? 'text-emerald-500' : 'text-rose-500'}>
            {fmt(ly)}
          </span>
        </span>
      )}
    </div>
  );
};

export const ProgressBar: React.FC<{
  pct: number;
  projPct?: number;
  markPct?: number;
  color?: string;
  height?: number;
}> = ({pct, projPct, markPct, color, height = 8}) => {
  const fillCol = color || achColor(pct);
  const w = Math.max(0, Math.min(100, pct));
  const pw = projPct != null ? Math.max(0, Math.min(100, projPct)) : null;
  return (
    <div
      className="a7-card-soft relative w-full overflow-visible rounded-full"
      style={{height}}
    >
      {pw != null && (
        <div
          className="absolute inset-y-0 left-0 rounded-full"
          style={{width: `${pw}%`, backgroundColor: fillCol, opacity: 0.28}}
        />
      )}
      <div
        className="relative h-full rounded-full transition-all"
        style={{width: `${w}%`, backgroundColor: fillCol}}
      />
      {markPct != null && (
        <span
          title="Garis target / acuan"
          className="absolute -top-1 -bottom-1 w-0.5 rounded-full"
          style={{
            left: `${Math.max(2, Math.min(98, markPct))}%`,
            backgroundColor: 'var(--a7-ink)',
            opacity: 0.5,
          }}
        />
      )}
    </div>
  );
};

export interface SegmentedItem {
  label: string;
  value: number;
  color: string;
  tip?: string;
  onClick?: () => void;
}

export const SegmentedBar: React.FC<{
  items: SegmentedItem[];
  markPct?: number;
  height?: number;
}> = ({items, markPct, height = 14}) => {
  const total = Math.max(1e-6, items.reduce((a, b) => a + Math.max(0, b.value), 0));
  return (
    <div className="a7-card-soft relative flex w-full overflow-visible rounded-full p-0.5" style={{height}}>
      <div className="flex h-full w-full overflow-hidden rounded-full">
        {items.map((it) => {
          const w = (Math.max(0, it.value) / total) * 100;
          return (
            <button
              key={it.label}
              type="button"
              onClick={it.onClick}
              title={it.tip || `${it.label}: ${it.value.toFixed(1)}%`}
              style={{width: `${w}%`, backgroundColor: it.color}}
              className={`h-full transition-opacity hover:opacity-85 ${
                it.onClick ? 'cursor-pointer' : 'cursor-default'
              }`}
            />
          );
        })}
      </div>
      {markPct != null && (
        <span
          className="pointer-events-none absolute -top-1 -bottom-1 w-0.5 rounded-full"
          style={{
            left: `${Math.max(2, Math.min(98, markPct))}%`,
            backgroundColor: 'var(--a7-ink)',
            opacity: 0.65,
          }}
        />
      )}
    </div>
  );
};

export interface HorizontalBarRow {
  label: string;
  subLabel?: string;
  value: number; // relative 0..100 for bar width
  valueText: string;
  color?: string;
  markPct?: number;
  onClick?: () => void;
}

export const HorizontalBarList: React.FC<{
  rows: HorizontalBarRow[];
}> = ({rows}) => {
  if (!rows.length) {
    return <div className="a7-text-mut py-4 text-center text-xs">Belum ada data</div>;
  }
  return (
    <div className="space-y-2.5 text-xs tabular-nums">
      {rows.map((r, idx) => (
        <button
          key={`${r.label}-${idx}`}
          type="button"
          onClick={r.onClick}
          className={`block w-full rounded-xl px-1.5 py-1 text-left transition ${
            r.onClick
              ? 'cursor-pointer hover:bg-black/[0.04] dark:hover:bg-white/[0.05]'
              : 'cursor-default'
          }`}
        >
          <div className="flex items-baseline justify-between gap-2">
            <span className="a7-text-main truncate font-semibold">
              {r.label}
              {r.subLabel && (
                <span className="a7-text-mut ml-1.5 font-normal text-[11px]">{r.subLabel}</span>
              )}
            </span>
            <span className="a7-text-main shrink-0 font-bold">{r.valueText}</span>
          </div>
          <div className="mt-1.5">
            <ProgressBar
              pct={Math.max(3, Math.min(100, r.value))}
              color={r.color || 'var(--a7-p1)'}
              markPct={r.markPct}
              height={7}
            />
          </div>
        </button>
      ))}
    </div>
  );
};

export interface DonutSlice {
  label: string;
  value: number;
  color: string;
  sub?: string;
  onClick?: () => void;
}

export const DonutChart: React.FC<{
  slices: DonutSlice[];
  centerTitle?: string;
  centerValue?: string;
  size?: number;
  thickness?: number;
}> = ({slices, centerTitle, centerValue, size = 180, thickness = 28}) => {
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);
  const total = Math.max(1e-6, slices.reduce((a, s) => a + Math.max(0, s.value), 0));
  const r = (size - thickness) / 2 - 4;
  const circ = 2 * Math.PI * r;
  let accum = 0;

  const active = hoverIdx != null ? slices[hoverIdx] : null;

  return (
    <div className="flex flex-col items-center gap-3">
      <div className="relative flex items-center justify-center" style={{width: size, height: size}}>
        <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
          <circle
            cx={size / 2}
            cy={size / 2}
            r={r}
            fill="none"
            stroke="var(--a7-card2)"
            strokeWidth={thickness}
          />
          {slices.map((s, idx) => {
            const val = Math.max(0, s.value);
            const len = (val / total) * circ;
            const offset = -accum;
            accum += len;
            const isHover = hoverIdx === idx;
            return (
              <circle
                key={s.label}
                cx={size / 2}
                cy={size / 2}
                r={r}
                fill="none"
                stroke={s.color}
                strokeWidth={isHover ? thickness + 4 : thickness}
                strokeDasharray={`${Math.max(0, len - 1.5)} ${circ}`}
                strokeDashoffset={offset}
                transform={`rotate(-90 ${size / 2} ${size / 2})`}
                className={s.onClick ? 'cursor-pointer transition-all' : 'transition-all'}
                onMouseEnter={() => setHoverIdx(idx)}
                onMouseLeave={() => setHoverIdx(null)}
                onClick={s.onClick}
              />
            );
          })}
        </svg>
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center px-4 text-center">
          <span className="a7-text-mut max-w-[110px] truncate text-[10px] font-semibold">
            {active ? active.label : centerTitle || 'Total'}
          </span>
          <span className="a7-text-main mt-0.5 font-display text-sm font-extrabold tabular-nums">
            {active
              ? active.sub || `${((active.value / total) * 100).toFixed(1)}%`
              : centerValue || formatNumber(Math.round(total))}
          </span>
        </div>
      </div>

      <div className="flex w-full flex-wrap justify-center gap-1.5 text-[11px]">
        {slices.map((s, idx) => {
          const pct = (Math.max(0, s.value) / total) * 100;
          return (
            <button
              key={s.label}
              type="button"
              onClick={s.onClick}
              onMouseEnter={() => setHoverIdx(idx)}
              onMouseLeave={() => setHoverIdx(null)}
              className={`a7-card-soft inline-flex items-center gap-1.5 rounded-lg border px-2 py-1 text-left transition ${
                s.onClick ? 'cursor-pointer hover:brightness-95' : 'cursor-default'
              }`}
            >
              <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{backgroundColor: s.color}} />
              <span className="a7-text-main font-semibold">{s.label}</span>
              <span className="a7-text-mut tabular-nums">{pct.toFixed(1)}%</span>
            </button>
          );
        })}
      </div>
    </div>
  );
};

export interface ComboBarSeries {
  name: string;
  data: number[];
  color?: string;
  colorFn?: (index: number, value: number) => string;
}

export interface ComboLineSeries {
  name: string;
  data: Array<number | null>;
  color: string;
  dashed?: boolean;
  dots?: boolean;
}

export const ComboChart: React.FC<{
  labels: string[];
  bars?: ComboBarSeries[];
  lines?: ComboLineSeries[];
  stacked?: boolean;
  height?: number;
  formatValue?: (v: number) => string;
  barTopLabels?: Array<string | null>;
  onBarClick?: (index: number) => void;
  tooltipFormatter?: (index: number) => string;
}> = ({
  labels,
  bars = [],
  lines = [],
  stacked = false,
  height = 230,
  formatValue = (v) => formatNumber(Math.round(v)),
  barTopLabels,
  onBarClick,
  tooltipFormatter,
}) => {
  const [activeIdx, setActiveIdx] = useState<number | null>(null);
  const n = labels.length;

  const {maxVal, minVal} = useMemo(() => {
    let mx = 0;
    let mn = 0;
    for (let i = 0; i < n; i++) {
      if (stacked && bars.length) {
        const s = bars.reduce((a, b) => a + Math.max(0, b.data[i] || 0), 0);
        if (s > mx) mx = s;
      } else {
        bars.forEach((b) => {
          const v = b.data[i] || 0;
          if (v > mx) mx = v;
        });
      }
      lines.forEach((l) => {
        const v = l.data[i];
        if (v != null && Number.isFinite(v)) {
          if (v > mx) mx = v;
          if (v < mn) mn = v;
        }
      });
    }
    if (mx <= mn) mx = mn + 1;
    return {maxVal: mx * 1.1, minVal: Math.min(0, mn)};
  }, [bars, lines, n, stacked]);

  const W = Math.max(540, n * 34);
  const H = height;
  const padL = 56;
  const padR = 16;
  const padT = 22;
  const padB = 28;
  const plotW = W - padL - padR;
  const plotH = H - padT - padB;
  const span = Math.max(1e-6, maxVal - minVal);
  const yOf = (v: number) => padT + plotH - ((v - minVal) / span) * plotH;
  const colW = plotW / Math.max(1, n);

  const labelStep = n > 20 ? 3 : n > 12 ? 2 : 1;

  return (
    <div className="w-full min-w-0 max-w-full space-y-2">
      {activeIdx != null && (
        <div className="a7-card-soft flex items-center justify-between gap-2 rounded-xl border px-3 py-1.5 text-xs tabular-nums">
          <span className="a7-text-main min-w-0 truncate font-semibold">
            {tooltipFormatter
              ? tooltipFormatter(activeIdx)
              : `${labels[activeIdx]} · ${bars
                  .map((b) => `${b.name}: ${formatValue(b.data[activeIdx] || 0)}`)
                  .join(' · ')}`}
          </span>
          {onBarClick && (
            <button
              type="button"
              onClick={() => onBarClick(activeIdx)}
              className="a7-accent shrink-0 font-bold underline"
            >
              Rincian →
            </button>
          )}
        </div>
      )}

      <div className="w-full max-w-full overflow-x-auto no-scrollbar">
        <svg
          viewBox={`0 0 ${W} ${H}`}
          className={n > 16 ? 'w-full min-w-[460px]' : 'w-full'}
          style={{height}}
        >
          {/* Horizontal grid lines */}
          {[0, 0.25, 0.5, 0.75, 1].map((t) => {
            const val = minVal + span * t;
            const y = yOf(val);
            return (
              <g key={t}>
                <line
                  x1={padL}
                  y1={y}
                  x2={W - padR}
                  y2={y}
                  stroke="var(--a7-border)"
                  strokeDasharray="3 3"
                />
                <text
                  x={padL - 6}
                  y={y + 3}
                  textAnchor="end"
                  fill="var(--a7-mut)"
                  style={{fontSize: 10}}
                  className="tabular-nums"
                >
                  {formatValue(val)}
                </text>
              </g>
            );
          })}

          {/* Bars */}
          {Array.from({length: n}, (_, i) => {
            const xCenter = padL + i * colW + colW / 2;
            const bw = Math.min(26, Math.max(8, colW * 0.62));
            let stackBaseY = yOf(0);
            const topLabel = barTopLabels?.[i];

            return (
              <g
                key={i}
                className={onBarClick ? 'cursor-pointer' : ''}
                onMouseEnter={() => setActiveIdx(i)}
                onClick={() => {
                  setActiveIdx(i);
                  onBarClick?.(i);
                }}
              >
                {activeIdx === i && (
                  <rect
                    x={padL + i * colW + 2}
                    y={padT}
                    width={Math.max(4, colW - 4)}
                    height={plotH}
                    rx={6}
                    fill="var(--a7-p1)"
                    fillOpacity={0.08}
                  />
                )}
                {stacked
                  ? bars.map((b, bi) => {
                      const val = Math.max(0, b.data[i] || 0);
                      const barH = (val / span) * plotH;
                      const y = stackBaseY - barH;
                      stackBaseY = y;
                      const col = b.colorFn ? b.colorFn(i, val) : b.color || 'var(--a7-p1)';
                      return (
                        <rect
                          key={bi}
                          x={xCenter - bw / 2}
                          y={y}
                          width={bw}
                          height={Math.max(0, barH)}
                          rx={bi === bars.length - 1 ? 4 : 0}
                          fill={col}
                        />
                      );
                    })
                  : bars.map((b, bi) => {
                      const val = Math.max(0, b.data[i] || 0);
                      const subW = bw / Math.max(1, bars.length);
                      const y = yOf(val);
                      const h = Math.max(1, yOf(0) - y);
                      const col = b.colorFn ? b.colorFn(i, val) : b.color || 'var(--a7-p1)';
                      return (
                        <rect
                          key={bi}
                          x={xCenter - bw / 2 + bi * subW}
                          y={y}
                          width={Math.max(3, subW - 1)}
                          height={h}
                          rx={4}
                          fill={col}
                        />
                      );
                    })}

                {topLabel && bars.length > 0 && (
                  <text
                    x={xCenter}
                    y={Math.max(12, yOf(bars[0].data[i] || 0) - 5)}
                    textAnchor="middle"
                    fill="var(--a7-mut)"
                    style={{fontSize: 9.5, fontWeight: 700}}
                    className="tabular-nums"
                  >
                    {topLabel}
                  </text>
                )}

                {i % labelStep === 0 && (
                  <text
                    x={xCenter}
                    y={H - 8}
                    textAnchor="middle"
                    fill="var(--a7-mut)"
                    style={{fontSize: 10}}
                    className="tabular-nums"
                  >
                    {labels[i]}
                  </text>
                )}
              </g>
            );
          })}

          {/* Lines */}
          {lines.map((line) => {
            const pts: Array<{x: number; y: number; idx: number}> = [];
            line.data.forEach((v, i) => {
              if (v != null && Number.isFinite(v)) {
                pts.push({
                  x: padL + i * colW + colW / 2,
                  y: yOf(v),
                  idx: i,
                });
              }
            });
            if (!pts.length) return null;
            const pathD = pts
              .map((p, idx) => `${idx === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`)
              .join(' ');
            return (
              <g key={line.name}>
                <path
                  d={pathD}
                  fill="none"
                  stroke={line.color}
                  strokeWidth={2.5}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeDasharray={line.dashed ? '5 4' : undefined}
                />
                {line.dots &&
                  pts.map((p) => (
                    <circle
                      key={p.idx}
                      cx={p.x}
                      cy={p.y}
                      r={activeIdx === p.idx ? 5 : 3.2}
                      fill={line.color}
                      stroke="var(--a7-card)"
                      strokeWidth={1.5}
                      className="cursor-pointer"
                      onClick={() => {
                        setActiveIdx(p.idx);
                        onBarClick?.(p.idx);
                      }}
                    />
                  ))}
              </g>
            );
          })}
        </svg>
      </div>
    </div>
  );
};

export interface HeatmapRow {
  id: string;
  label: string;
  values: Array<number | null>;
  onRowClick?: () => void;
  onCellClick?: (colIndex: number) => void;
}

export const HeatmapTable: React.FC<{
  columns: string[];
  rows: HeatmapRow[];
  formatCell?: (v: number | null) => string;
  bandFn?: (v: number | null) => string;
}> = ({
  columns,
  rows,
  formatCell = (v) => (v == null ? '·' : `${v.toFixed(0)}%`),
  bandFn,
}) => {
  const cellTone = (v: number | null) => {
    if (bandFn) return bandFn(v);
    if (v == null || !Number.isFinite(v)) return 'bg-slate-500/10 text-slate-400';
    if (v >= 105) return 'bg-emerald-500/25 text-emerald-600 dark:text-emerald-300 font-bold';
    if (v >= 100) return 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 font-semibold';
    if (v >= 90) return 'bg-amber-500/18 text-amber-600 dark:text-amber-300 font-semibold';
    return 'bg-rose-500/18 text-rose-600 dark:text-rose-400 font-semibold';
  };

  return (
    <div className="w-full min-w-0 max-w-full overflow-x-auto">
      <table className="w-full border-separate border-spacing-1 text-[11px] tabular-nums">
        <thead>
          <tr>
            <th className="a7-text-mut sticky left-0 z-10 min-w-[130px] bg-[color:var(--a7-card)] px-2 py-1.5 text-left font-semibold">
              Item
            </th>
            {columns.map((c) => (
              <th key={c} className="a7-text-mut min-w-[46px] px-1.5 py-1.5 text-center font-semibold">
                {c}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.id}>
              <td className="sticky left-0 z-10 bg-[color:var(--a7-card)] pr-2">
                <button
                  type="button"
                  onClick={r.onRowClick}
                  className={`a7-text-main block w-full truncate py-1 text-left font-semibold ${
                    r.onRowClick ? 'cursor-pointer hover:underline' : 'cursor-default'
                  }`}
                >
                  {r.label}
                </button>
              </td>
              {r.values.map((val, ci) => (
                <td key={ci} className="text-center">
                  <button
                    type="button"
                    onClick={() => (r.onCellClick ? r.onCellClick(ci) : r.onRowClick?.())}
                    className={`w-full rounded-md px-1.5 py-1.5 transition ${cellTone(val)} ${
                      r.onCellClick || r.onRowClick ? 'cursor-pointer hover:brightness-95' : 'cursor-default'
                    }`}
                  >
                    {formatCell(val)}
                  </button>
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
};

export interface TableColumn<T> {
  key: string;
  header: React.ReactNode;
  align?: 'left' | 'right' | 'center';
  sortValue?: (row: T) => number | string | null | undefined;
  render: (row: T, index: number) => React.ReactNode;
  searchText?: (row: T) => string;
}

export function SearchableTable<T>({
  rows,
  columns,
  defaultSortKey,
  defaultSortDir = 'desc',
  searchable = false,
  searchPlaceholder = 'Cari...',
  maxRows,
  maxHeightClass,
  onRowClick,
  emptyText = 'Tidak ada data',
}: {
  rows: T[];
  columns: TableColumn<T>[];
  defaultSortKey?: string;
  defaultSortDir?: 'asc' | 'desc';
  searchable?: boolean;
  searchPlaceholder?: string;
  maxRows?: number;
  maxHeightClass?: string;
  onRowClick?: (row: T) => void;
  emptyText?: string;
}) {
  const [query, setQuery] = useState('');
  const [sortKey, setSortKey] = useState<string | undefined>(defaultSortKey);
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>(defaultSortDir);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const base = !q
      ? rows
      : rows.filter((r) =>
          columns.some((c) => (c.searchText ? c.searchText(r).toLowerCase().includes(q) : false)),
        );

    const activeCol = columns.find((c) => c.key === sortKey);
    const sorted =
      activeCol && activeCol.sortValue
        ? [...base].sort((a, b) => {
            const va = activeCol.sortValue!(a);
            const vb = activeCol.sortValue!(b);
            if (va == null && vb == null) return 0;
            if (va == null) return 1;
            if (vb == null) return -1;
            const cmp =
              typeof va === 'string' && typeof vb === 'string'
                ? va.localeCompare(vb, 'id')
                : Number(va) - Number(vb);
            return sortDir === 'asc' ? cmp : -cmp;
          })
        : base;

    return maxRows ? sorted.slice(0, maxRows) : sorted;
  }, [rows, columns, query, sortKey, sortDir, maxRows]);

  const handleSort = (c: TableColumn<T>) => {
    if (!c.sortValue) return;
    if (sortKey === c.key) {
      setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortKey(c.key);
      const sample = rows[0] ? c.sortValue(rows[0]) : 0;
      setSortDir(typeof sample === 'string' ? 'asc' : 'desc');
    }
  };

  return (
    <div className="w-full min-w-0 max-w-full space-y-3">
      {searchable && (
        <div className="relative w-full max-w-xs">
          <Search className="a7-text-mut absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={searchPlaceholder}
            className="a7-input min-h-[38px] w-full rounded-xl border pl-8 pr-3 text-xs"
          />
        </div>
      )}

      {!filtered.length ? (
        <div className="a7-text-mut py-6 text-center text-xs">{emptyText}</div>
      ) : (
        <div className={`w-full max-w-full overflow-x-auto ${maxHeightClass ?? ''}`}>
          <table className="w-full min-w-[540px] text-left text-xs tabular-nums">
            <thead className={maxHeightClass ? 'a7-card sticky top-0 z-10' : undefined}>
              <tr className="a7-divider a7-text-mut border-b">
                {columns.map((c) => {
                  const alignClass =
                    c.align === 'right' ? 'text-right' : c.align === 'center' ? 'text-center' : 'text-left';
                  return (
                    <th
                      key={c.key}
                      onClick={() => handleSort(c)}
                      className={`pb-2.5 pr-2 font-semibold whitespace-nowrap ${alignClass} ${
                        c.sortValue ? 'cursor-pointer select-none hover:opacity-80' : ''
                      }`}
                    >
                      {c.header}
                      {sortKey === c.key ? (sortDir === 'desc' ? ' ▼' : ' ▲') : ''}
                    </th>
                  );
                })}
              </tr>
            </thead>
            <tbody className="divide-y divide-[color:var(--a7-border)]">
              {filtered.map((row, idx) => (
                <tr
                  key={idx}
                  onClick={() => onRowClick?.(row)}
                  className={
                    onRowClick
                      ? 'cursor-pointer transition hover:bg-black/[0.03] dark:hover:bg-white/[0.04]'
                      : 'hover:bg-black/[0.02] dark:hover:bg-white/[0.02]'
                  }
                >
                  {columns.map((c) => {
                    const alignClass =
                      c.align === 'right' ? 'text-right' : c.align === 'center' ? 'text-center' : 'text-left';
                    return (
                      <td key={c.key} className={`py-2.5 pr-2 ${alignClass}`}>
                        {c.render(row, idx)}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

export const DrillModalShell: React.FC<{
  title: string;
  subtitle?: string;
  canGoBack?: boolean;
  onBack?: () => void;
  onClose: () => void;
  children: React.ReactNode;
}> = ({title, subtitle, canGoBack, onBack, onClose, children}) => (
  <div
    className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/60 p-0 backdrop-blur-sm sm:items-center sm:p-4"
    onClick={onClose}
  >
    <div
      className="a7-card pb-safe flex max-h-[92vh] w-full min-w-0 max-w-4xl flex-col overflow-hidden rounded-t-3xl border shadow-2xl sm:rounded-3xl"
      onClick={(e) => e.stopPropagation()}
    >
      <div className="mx-auto mt-2.5 h-1.5 w-10 rounded-full bg-slate-400/40 sm:hidden" />
      <div className="a7-divider flex items-start justify-between gap-3 border-b px-4 py-3.5 sm:px-5 sm:py-4">
        <div className="min-w-0">
          {canGoBack && onBack && (
            <button
              type="button"
              onClick={onBack}
              className="a7-btn-soft mb-2 inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-[11px] font-semibold"
            >
              <ArrowLeft className="h-3 w-3" />
              Kembali
            </button>
          )}
          <h2 className="a7-text-main font-display text-base font-bold leading-snug sm:text-lg">{title}</h2>
          {subtitle && <p className="a7-text-mut mt-0.5 text-xs">{subtitle}</p>}
        </div>
        <button
          type="button"
          onClick={onClose}
          className="a7-text-mut flex min-h-[40px] min-w-[40px] shrink-0 items-center justify-center rounded-xl hover:bg-black/5 dark:hover:bg-white/10"
          aria-label="Tutup rincian"
        >
          <X className="h-5 w-5" />
        </button>
      </div>
      <div className="min-w-0 flex-1 space-y-4 overflow-y-auto p-4 sm:p-5">{children}</div>
    </div>
  </div>
);
