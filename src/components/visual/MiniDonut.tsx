import { TONE, SERIES, type Tone } from './tones';

export interface DonutSlice {
  label: string;
  value: number;
  tone?: Tone;
}

/** Lightweight SVG donut with a legend. Empty slices are skipped. */
export function MiniDonut({
  data,
  size = 120,
  stroke = 16,
  center,
  centerLabel,
  legend = true,
}: {
  data: DonutSlice[];
  size?: number;
  stroke?: number;
  center?: React.ReactNode;
  centerLabel?: React.ReactNode;
  legend?: boolean;
}) {
  const slices = data.filter((d) => d.value > 0);
  const total = slices.reduce((s, d) => s + d.value, 0);
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  let offset = 0;
  return (
    <div className="flex flex-wrap items-center gap-4">
      <div className="relative shrink-0" style={{ width: size, height: size }}>
        <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="-rotate-90" role="img"
          aria-label={slices.map((s) => `${s.label}: ${s.value}`).join(', ') || 'No data'}>
          <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="#eef2f7" strokeWidth={stroke} />
          {total > 0 &&
            slices.map((s, i) => {
              const len = (s.value / total) * c;
              const gap = slices.length > 1 ? Math.min(3, len / 3) : 0;
              const el = (
                <circle
                  key={s.label}
                  cx={size / 2}
                  cy={size / 2}
                  r={r}
                  fill="none"
                  stroke={TONE[s.tone ?? SERIES[i % SERIES.length]].stroke}
                  strokeWidth={stroke}
                  strokeDasharray={`${Math.max(0, len - gap)} ${c}`}
                  strokeDashoffset={-offset}
                />
              );
              offset += len;
              return el;
            })}
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center leading-none">
          <span className="text-xl font-bold tabular-nums">{center ?? total}</span>
          {centerLabel && <span className="mt-1 text-[10px] text-muted-foreground">{centerLabel}</span>}
        </div>
      </div>
      {legend && (
        <ul className="min-w-[8rem] flex-1 space-y-1.5 text-sm">
          {slices.map((s, i) => (
            <li key={s.label} className="flex items-center gap-2">
              <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: TONE[s.tone ?? SERIES[i % SERIES.length]].stroke }} />
              <span className="flex-1 truncate text-muted-foreground">{s.label}</span>
              <span className="font-semibold tabular-nums">{s.value}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

/** Horizontal bars as plain divs: readable on phones, no chart library. */
export function BarList({
  data,
  tone = 'blue',
  max: maxProp,
  format = (v: number) => String(v),
  limit,
}: {
  data: { label: string; value: number; hint?: string }[];
  tone?: Tone;
  max?: number;
  format?: (v: number) => string;
  limit?: number;
}) {
  const rows = limit ? data.slice(0, limit) : data;
  const max = maxProp ?? Math.max(1, ...rows.map((d) => d.value));
  const t = TONE[tone];
  return (
    <ul className="space-y-2.5">
      {rows.map((d) => (
        <li key={d.label} className="space-y-1">
          <div className="flex items-baseline justify-between gap-2 text-sm">
            <span className="truncate">{d.label}</span>
            <span className="shrink-0 font-semibold tabular-nums">{format(d.value)}</span>
          </div>
          <div className="h-2 overflow-hidden rounded-full" style={{ background: t.soft }}>
            <div
              className="h-full rounded-full"
              style={{ width: `${Math.max(2, (d.value / max) * 100)}%`, background: t.stroke, transition: 'width 500ms ease-out' }}
            />
          </div>
          {d.hint && <p className="text-xs text-muted-foreground">{d.hint}</p>}
        </li>
      ))}
    </ul>
  );
}

/** Two-sided bar for in vs out comparisons. */
export function SplitBar({
  left,
  right,
  leftLabel,
  rightLabel,
  leftTone = 'blue',
  rightTone = 'amber',
}: {
  left: number;
  right: number;
  leftLabel: string;
  rightLabel: string;
  leftTone?: Tone;
  rightTone?: Tone;
}) {
  const total = left + right || 1;
  return (
    <div className="space-y-1.5">
      <div className="flex h-3 overflow-hidden rounded-full bg-muted">
        <div style={{ width: `${(left / total) * 100}%`, background: TONE[leftTone].stroke }} />
        <div style={{ width: `${(right / total) * 100}%`, background: TONE[rightTone].stroke }} />
      </div>
      <div className="flex justify-between text-xs">
        <span className="flex items-center gap-1.5">
          <span className="h-2 w-2 rounded-full" style={{ background: TONE[leftTone].stroke }} />
          {leftLabel} <b className="tabular-nums">{left}</b>
        </span>
        <span className="flex items-center gap-1.5">
          {rightLabel} <b className="tabular-nums">{right}</b>
          <span className="h-2 w-2 rounded-full" style={{ background: TONE[rightTone].stroke }} />
        </span>
      </div>
    </div>
  );
}
