import { lazy, Suspense } from 'react';
import type { LucideIcon } from 'lucide-react';
import type { MapPoint } from './NetworkMap';
import type { Tone } from './tones';
import { TONE } from './tones';

export { ProgressRing } from './ProgressRing';
export { StatTile, Sparkline } from './StatTile';
export { MiniDonut, BarList, SplitBar } from './MiniDonut';
export { MoreDetails } from './MoreDetails';
export { RiskMeter, TrendLine, riskTone } from './RiskMeter';
export type { MapPoint } from './NetworkMap';
export type { Tone } from './tones';

const NetworkMapImpl = lazy(() => import('./NetworkMap'));

/** The map and its outline data load only on pages that show a map. */
export function NetworkMap(props: React.ComponentProps<typeof NetworkMapImpl> & { points: MapPoint[] }) {
  return (
    <Suspense
      fallback={<div className="w-full animate-pulse rounded-xl bg-slate-100" style={{ height: props.height ?? 260 }} />}
    >
      <NetworkMapImpl {...props} />
    </Suspense>
  );
}

/**
 * Page header with an illustration: icon badge, title, one short line, and
 * room for a few stat pills. Replaces long intro paragraphs.
 */
export function PageHero({
  icon: Icon,
  title,
  subtitle,
  tone = 'blue',
  actions,
  children,
}: {
  icon: LucideIcon;
  title: string;
  subtitle?: React.ReactNode;
  tone?: Tone;
  actions?: React.ReactNode;
  children?: React.ReactNode;
}) {
  const t = TONE[tone];
  return (
    <section className="glass relative overflow-hidden rounded-3xl p-5 md:p-6">
      <HeroArt color={t.stroke} soft={t.soft} />
      <div className="relative flex flex-wrap items-start justify-between gap-4">
        <div className="flex min-w-0 items-start gap-3 md:gap-4">
          <span
            className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl text-white shadow-sm md:h-14 md:w-14"
            style={{ background: `linear-gradient(135deg, ${t.fill}, ${t.stroke})` }}
          >
            <Icon className="h-6 w-6 md:h-7 md:w-7" />
          </span>
          <div className="min-w-0">
            <h1 className="text-2xl font-bold tracking-tight md:text-3xl">{title}</h1>
            {subtitle && <p className="mt-1 max-w-2xl text-sm text-muted-foreground md:text-base">{subtitle}</p>}
          </div>
        </div>
        {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
      </div>
      {children && <div className="relative mt-4 flex flex-wrap gap-2">{children}</div>}
    </section>
  );
}

/** Small stat pill for PageHero. */
export function HeroStat({ icon: Icon, value, label, tone = 'blue' }: { icon?: LucideIcon; value: React.ReactNode; label: string; tone?: Tone }) {
  return (
    <span className="flex items-center gap-2 rounded-full border border-white/70 bg-white/80 px-3 py-1.5 text-sm shadow-sm">
      {Icon && <Icon className={`h-4 w-4 ${TONE[tone].text}`} />}
      <b className="tabular-nums">{value}</b>
      <span className="text-muted-foreground">{label}</span>
    </span>
  );
}

/** Decorative orbit illustration in the hero's corner (pure SVG, aria-hidden). */
function HeroArt({ color, soft }: { color: string; soft: string }) {
  return (
    <svg
      aria-hidden
      viewBox="0 0 220 160"
      className="pointer-events-none absolute -right-6 -top-6 h-40 w-56 opacity-90 md:h-48 md:w-64"
    >
      <defs>
        <radialGradient id="hero-glow" cx="70%" cy="30%" r="70%">
          <stop offset="0%" stopColor={soft} />
          <stop offset="100%" stopColor={soft} stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect width="220" height="160" fill="url(#hero-glow)" />
      <circle cx="150" cy="60" r="46" fill="none" stroke={color} strokeOpacity="0.18" strokeWidth="1.5" />
      <circle cx="150" cy="60" r="28" fill="none" stroke={color} strokeOpacity="0.25" strokeWidth="1.5" strokeDasharray="3 5" />
      <ellipse cx="150" cy="60" rx="70" ry="22" fill="none" stroke={color} strokeOpacity="0.16" strokeWidth="1.2" transform="rotate(-18 150 60)" />
      <circle cx="150" cy="60" r="7" fill={color} fillOpacity="0.35" />
      <circle cx="96" cy="44" r="4" fill={color} fillOpacity="0.45" />
      <circle cx="196" cy="88" r="5" fill={color} fillOpacity="0.4" />
      <circle cx="176" cy="18" r="3" fill={color} fillOpacity="0.5" />
      <path d="M96 44 Q 124 20 150 60 T 196 88" fill="none" stroke={color} strokeOpacity="0.3" strokeWidth="1.2" />
    </svg>
  );
}
