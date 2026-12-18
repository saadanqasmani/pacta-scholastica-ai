import type { Tone } from './tones';
import { TONE } from './tones';

/** Tone for a 0-100 risk score: green, amber, red. */
export function riskTone(score: number): Tone {
  return score >= 55 ? 'rose' : score >= 30 ? 'amber' : 'emerald';
}

/**
 * Half-circle gauge for a 0-100 risk score. Three coloured zones
 * (healthy, watch, at risk) with a needle; the number sits underneath.
 */
export function RiskMeter({ score, size = 96, label = 'risk' }: { score: number; size?: number; label?: string }) {
  const w = size;
  const h = size * 0.62;
  const cx = w / 2;
  const cy = h - 4;
  const r = w / 2 - 8;
  const arc = (from: number, to: number) => {
    const a0 = Math.PI * (1 - from / 100);
    const a1 = Math.PI * (1 - to / 100);
    const x0 = cx + r * Math.cos(a0);
    const y0 = cy - r * Math.sin(a0);
    const x1 = cx + r * Math.cos(a1);
    const y1 = cy - r * Math.sin(a1);
    return `M${x0},${y0} A${r},${r} 0 0 1 ${x1},${y1}`;
  };
  const s = Math.max(0, Math.min(100, score));
  const a = Math.PI * (1 - s / 100);
  const nx = cx + (r - 6) * Math.cos(a);
  const ny = cy - (r - 6) * Math.sin(a);
  const t = TONE[riskTone(s)];
  return (
    <div className="flex shrink-0 flex-col items-center" style={{ width: w }} role="img" aria-label={`${label} ${s} out of 100`}>
      <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`} aria-hidden>
        <path d={arc(0, 30)} stroke={TONE.emerald.fill} strokeWidth={8} fill="none" strokeLinecap="round" opacity={0.35} />
        <path d={arc(31, 55)} stroke={TONE.amber.fill} strokeWidth={8} fill="none" opacity={0.35} />
        <path d={arc(56, 100)} stroke={TONE.rose.fill} strokeWidth={8} fill="none" strokeLinecap="round" opacity={0.35} />
        <path d={arc(0, Math.max(1, s))} stroke={t.stroke} strokeWidth={8} fill="none" strokeLinecap="round" />
        <line x1={cx} y1={cy} x2={nx} y2={ny} stroke="#0f172a" strokeWidth={2.5} strokeLinecap="round" />
        <circle cx={cx} cy={cy} r={4} fill="#0f172a" />
      </svg>
      <span className={`-mt-1 text-lg font-bold tabular-nums ${t.text}`}>{s}</span>
      <span className="text-[10px] uppercase tracking-wide text-muted-foreground">{label}</span>
    </div>
  );
}

/**
 * Small trend line with a dashed projection to the next period.
 * `values` are oldest first; `projected` is the next value, if any.
 */
export function TrendLine({
  values,
  projected,
  tone = 'blue',
  width = 140,
  height = 44,
  labels,
}: {
  values: number[];
  projected?: number | null;
  tone?: Tone;
  width?: number;
  height?: number;
  labels?: [string, string];
}) {
  const all = projected != null ? [...values, projected] : values;
  if (all.length < 2) return <div style={{ width, height }} />;
  const max = Math.max(1, ...all);
  const pad = 4;
  const step = (width - pad * 2) / (all.length - 1);
  const pt = (v: number, i: number): [number, number] => [pad + i * step, height - pad - (v / max) * (height - pad * 2)];
  const pts = values.map(pt);
  const t = TONE[tone];
  const line = pts.map(([x, y], i) => `${i ? 'L' : 'M'}${x.toFixed(1)},${y.toFixed(1)}`).join('');
  const area = `${line}L${pts[pts.length - 1][0]},${height - pad}L${pts[0][0]},${height - pad}Z`;
  const last = pts[pts.length - 1];
  const proj = projected != null ? pt(projected, values.length) : null;
  return (
    <div className="shrink-0">
      <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`} aria-hidden>
        <path d={area} fill={t.soft} />
        <path d={line} fill="none" stroke={t.stroke} strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" />
        {proj && (
          <>
            <path d={`M${last[0]},${last[1]}L${proj[0]},${proj[1]}`} stroke={t.stroke} strokeWidth={2} strokeDasharray="3 3" fill="none" />
            <circle cx={proj[0]} cy={proj[1]} r={3} fill="#fff" stroke={t.stroke} strokeWidth={1.5} />
          </>
        )}
        <circle cx={last[0]} cy={last[1]} r={2.5} fill={t.stroke} />
      </svg>
      {labels && (
        <div className="flex justify-between text-[10px] text-muted-foreground" style={{ width }}>
          <span>{labels[0]}</span>
          <span>{labels[1]}</span>
        </div>
      )}
    </div>
  );
}
