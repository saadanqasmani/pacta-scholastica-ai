import type { LucideIcon } from 'lucide-react';
import { Link } from 'react-router-dom';
import { TONE, type Tone } from './tones';
import { ProgressRing } from './ProgressRing';

/** Tiny SVG trend line. */
export function Sparkline({
  data,
  tone = 'blue',
  width = 88,
  height = 28,
}: {
  data: number[];
  tone?: Tone;
  width?: number;
  height?: number;
}) {
  if (data.length < 2) return null;
  const min = Math.min(...data);
  const max = Math.max(...data);
  const span = max - min || 1;
  const step = width / (data.length - 1);
  const pts = data.map((v, i) => [i * step, height - 2 - ((v - min) / span) * (height - 4)] as const);
  const line = pts.map(([x, y], i) => `${i ? 'L' : 'M'}${x.toFixed(1)},${y.toFixed(1)}`).join(' ');
  const area = `${line} L${width},${height} L0,${height} Z`;
  const t = TONE[tone];
  return (
    <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`} aria-hidden className="overflow-visible">
      <path d={area} fill={t.soft} opacity={0.7} />
      <path d={line} fill="none" stroke={t.stroke} strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" />
      <circle cx={pts[pts.length - 1][0]} cy={pts[pts.length - 1][1]} r={2.5} fill={t.stroke} />
    </svg>
  );
}

interface StatTileProps {
  icon: LucideIcon;
  label: string;
  value: React.ReactNode;
  hint?: React.ReactNode;
  tone?: Tone;
  /** Shows a progress ring instead of / beside the value. */
  ring?: { value: number; max?: number; label?: React.ReactNode; title?: string };
  spark?: number[];
  to?: string;
  className?: string;
}

/** KPI tile: coloured icon chip, big number, one short hint, optional ring or sparkline. */
export function StatTile({ icon: Icon, label, value, hint, tone = 'blue', ring, spark, to, className }: StatTileProps) {
  const t = TONE[tone];
  const body = (
    <div
      className={`glass flex h-full items-center gap-3 rounded-2xl p-4 transition-shadow ${to ? 'hover:shadow-md' : ''} ${className ?? ''}`}
    >
      <div className="min-w-0 flex-1 space-y-1.5">
        <div className="flex items-center gap-2">
          <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl ${t.chip}`}>
            <Icon className="h-4 w-4" />
          </span>
          <span className="truncate text-xs font-medium text-muted-foreground">{label}</span>
        </div>
        <div className="text-2xl font-bold tabular-nums leading-none tracking-tight">{value}</div>
        {hint && <div className="truncate text-xs text-muted-foreground">{hint}</div>}
      </div>
      {ring ? (
        <ProgressRing value={ring.value} max={ring.max} tone={tone} size={60} stroke={7} label={ring.label} title={ring.title} />
      ) : spark && spark.length > 1 ? (
        <Sparkline data={spark} tone={tone} />
      ) : null}
    </div>
  );
  return to ? (
    <Link to={to} className="block h-full rounded-2xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
      {body}
    </Link>
  ) : (
    body
  );
}
