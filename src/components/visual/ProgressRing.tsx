import { TONE, type Tone } from './tones';

interface ProgressRingProps {
  /** 0..max */
  value: number;
  max?: number;
  size?: number;
  stroke?: number;
  tone?: Tone;
  /** Text in the middle; defaults to the percentage. */
  label?: React.ReactNode;
  sublabel?: React.ReactNode;
  className?: string;
  /** Accessible description, e.g. "62% of agreements active". */
  title?: string;
}

/** A light SVG progress ring: no chart library, cheap on phones. */
export function ProgressRing({
  value,
  max = 100,
  size = 76,
  stroke = 8,
  tone = 'blue',
  label,
  sublabel,
  className,
  title,
}: ProgressRingProps) {
  const pct = max > 0 ? Math.max(0, Math.min(1, value / max)) : 0;
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const t = TONE[tone];
  return (
    <div
      className={`relative inline-flex shrink-0 items-center justify-center ${className ?? ''}`}
      style={{ width: size, height: size }}
      role="img"
      aria-label={title ?? `${Math.round(pct * 100)}%`}
    >
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={t.soft} strokeWidth={stroke} />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke={t.stroke}
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={c * (1 - pct)}
          style={{ transition: 'stroke-dashoffset 600ms ease-out' }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center leading-none">
        <span className="text-sm font-bold tabular-nums text-foreground">
          {label ?? `${Math.round(pct * 100)}%`}
        </span>
        {sublabel && <span className="mt-0.5 text-[10px] text-muted-foreground">{sublabel}</span>}
      </div>
    </div>
  );
}
