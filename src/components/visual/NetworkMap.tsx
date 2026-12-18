import { useEffect, useMemo, useRef, useState } from 'react';
import { COUNTRY_SHAPES, locate, shapeNameFor } from './geo';
import { TONE, type Tone } from './tones';

export interface MapPoint {
  id: string;
  name: string;
  country: string;
  /** Size of the pin: e.g. number of agreements or students. */
  weight?: number;
  tone?: Tone;
  detail?: string;
}

// Equirectangular projection, cropped to inhabited latitudes.
const W = 1000;
const LAT_TOP = 76;
const LAT_BOTTOM = -50;
const H = Math.round((W * (LAT_TOP - LAT_BOTTOM)) / 360);
const project = (lon: number, lat: number): [number, number] => [
  ((lon + 180) / 360) * W,
  ((LAT_TOP - lat) / (LAT_TOP - LAT_BOTTOM)) * H,
];

/**
 * World map with real country shapes (Natural Earth 1:110m): plain SVG, no
 * map tiles or map library, so it loads fast on phones. Pins group by
 * country, countries with pins are tinted, and arcs run from home.
 */
export default function NetworkMap({
  points,
  homeCountry,
  homeLabel = 'Home',
  height = 260,
  tone = 'blue',
  emptyText = 'No partners to map yet.',
  arcs = true,
  unit = 'partner',
}: {
  points: MapPoint[];
  homeCountry?: string | null;
  homeLabel?: string;
  height?: number;
  tone?: Tone;
  emptyText?: string;
  /** Draw arcs from home to each pin. */
  arcs?: boolean;
  /** What a pin counts, for labels: "partner", "fair", ... */
  unit?: string;
}) {
  const [active, setActive] = useState<string | null>(null);
  const boxRef = useRef<HTMLDivElement>(null);
  const [aspect, setAspect] = useState(2.4);
  const [boxW, setBoxW] = useState(600);
  useEffect(() => {
    const el = boxRef.current;
    if (!el || typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(([e]) => {
      const { width, height } = e.contentRect;
      if (width > 0 && height > 0) {
        setAspect(width / height);
        setBoxW(width);
      }
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  // On narrow screens the box shrinks to the map's shape instead of leaving empty space.
  const boxH = Math.round(Math.min(height, Math.max(200, boxW / 1.45)));
  const home = locate(homeCountry);

  // One pin per country, summing weights and listing names.
  const groups = useMemo(() => {
    const m = new Map<string, { country: string; weight: number; names: string[]; details: (string | undefined)[]; tone?: Tone }>();
    for (const p of points) {
      if (!locate(p.country)) continue;
      const g = m.get(p.country) ?? { country: p.country, weight: 0, names: [], details: [], tone: p.tone };
      g.weight += p.weight ?? 1;
      g.names.push(p.name);
      g.details.push(p.detail);
      m.set(p.country, g);
    }
    return Array.from(m.values()).sort((a, b) => b.weight - a.weight);
  }, [points]);

  const maxW = Math.max(1, ...groups.map((g) => g.weight));

  // Zoom to the network: fit every pin and home, keep the container's shape.
  const ASPECT = aspect;
  const view = useMemo(() => {
    const xy = groups.map((g) => {
      const c = locate(g.country)!;
      return project(c[0], c[1]);
    });
    if (home) xy.push(project(home[0], home[1]));
    if (xy.length === 0) return { x: 0, y: 0, w: W, h: H };
    const xs = xy.map((p) => p[0]);
    const ys = xy.map((p) => p[1]);
    const pad = 60;
    let w = Math.max(240, Math.max(...xs) - Math.min(...xs) + pad * 2);
    let h = Math.max(...ys) - Math.min(...ys) + pad * 2;
    if (w / h < ASPECT) w = h * ASPECT;
    else h = w / ASPECT;
    w = Math.min(w, W);
    h = Math.min(h, H);
    const cx = (Math.max(...xs) + Math.min(...xs)) / 2;
    const cy = (Math.max(...ys) + Math.min(...ys)) / 2;
    const x = Math.min(Math.max(0, cx - w / 2), W - w);
    const y = Math.min(Math.max(0, cy - h / 2), H - h);
    return { x, y, w, h };
  }, [groups, home, ASPECT]);
  // Map units per screen pixel: pins and lines keep the same on-screen size at any zoom.
  // Smaller pins on narrow screens so neighbours stay apart.
  const k = (view.w / Math.max(1, boxW)) * Math.min(1, Math.max(0.6, boxW / 700));
  const t = TONE[tone];
  const homeXY = home ? project(home[0], home[1]) : null;
  const activeGroup = groups.find((g) => g.country === active) ?? null;
  // Countries with pins get a tint of their pin's colour.
  const tinted = useMemo(() => {
    const m = new Map<string, (typeof groups)[number]>();
    for (const g of groups) {
      const n = shapeNameFor(g.country);
      if (n) m.set(n, g);
    }
    return m;
  }, [groups]);

  return (
    <div ref={boxRef} className="relative w-full overflow-hidden rounded-xl bg-gradient-to-b from-sky-50 to-white" style={{ height: boxH }}>
      <svg viewBox={`${view.x} ${view.y} ${view.w} ${view.h}`} preserveAspectRatio="xMidYMid meet" className="h-full w-full" role="img"
        aria-label={`Map of ${groups.length} partner countries`}>
        {COUNTRY_SHAPES.map((c) => {
          const g = tinted.get(c.n);
          return (
            <path
              key={c.n}
              d={c.d}
              fill={g ? TONE[g.tone ?? tone].soft : '#e8edf3'}
              stroke={g ? TONE[g.tone ?? tone].fill : '#ffffff'}
              strokeOpacity={g ? 0.6 : 1}
              strokeWidth={0.7 * k}
              strokeLinejoin="round"
            >
              <title>{c.n}</title>
            </path>
          );
        })}
        {arcs && homeXY &&
          groups.map((g) => {
            const c = locate(g.country)!;
            const [x, y] = project(c[0], c[1]);
            if (Math.abs(x - homeXY[0]) < 2 && Math.abs(y - homeXY[1]) < 2) return null;
            const mx = (x + homeXY[0]) / 2;
            const my = (y + homeXY[1]) / 2 - Math.hypot(x - homeXY[0], y - homeXY[1]) * 0.25;
            return (
              <path
                key={`arc-${g.country}`}
                d={`M${homeXY[0]},${homeXY[1]} Q${mx},${my} ${x},${y}`}
                fill="none"
                stroke={TONE[g.tone ?? tone].stroke}
                strokeOpacity={active && active !== g.country ? 0.12 : 0.45}
                strokeWidth={1.6 * k}
              />
            );
          })}
        {groups.map((g) => {
          const c = locate(g.country)!;
          const [x, y] = project(c[0], c[1]);
          const r = (4 + Math.sqrt(g.weight / maxW) * 8) * k;
          const gt = TONE[g.tone ?? tone];
          return (
            <g
              key={g.country}
              tabIndex={0}
              role="button"
              aria-label={`${g.country}: ${g.names.length} ${unit}${g.names.length === 1 ? '' : 's'}`}
              onMouseEnter={() => setActive(g.country)}
              onMouseLeave={() => setActive(null)}
              onFocus={() => setActive(g.country)}
              onBlur={() => setActive(null)}
              onClick={() => setActive((a) => (a === g.country ? null : g.country))}
              className="cursor-pointer outline-none"
            >
              <circle cx={x} cy={y} r={r + 4 * k} fill={gt.fill} opacity={active === g.country ? 0.3 : 0.15} pointerEvents="none" />
              <circle cx={x} cy={y} r={r} fill={gt.fill} stroke="#fff" strokeWidth={2 * k} />
            </g>
          );
        })}
        {homeXY && (
          <g aria-label={homeLabel}>
            <circle cx={homeXY[0]} cy={homeXY[1]} r={11 * k} fill={t.stroke} opacity={0.15} />
            <circle cx={homeXY[0]} cy={homeXY[1]} r={5.5 * k} fill="#0f172a" stroke="#fff" strokeWidth={2 * k} />
          </g>
        )}
      </svg>

      {groups.length === 0 && (
        <div className="absolute inset-0 flex items-center justify-center text-sm text-muted-foreground">{emptyText}</div>
      )}

      <div className="pointer-events-none absolute bottom-2 left-2 flex flex-wrap gap-1.5 text-[11px]">
        {homeXY && (
          <span className="glass-pill flex items-center gap-1 px-2 py-0.5">
            <span className="h-2 w-2 rounded-full bg-slate-900" /> {homeLabel}
          </span>
        )}
        <span className="glass-pill px-2 py-0.5">
          {groups.length} countr{groups.length === 1 ? 'y' : 'ies'}
        </span>
      </div>

      {activeGroup && (
        <div className="glass-strong absolute right-2 top-2 max-w-[70%] rounded-xl px-3 py-2 text-xs shadow-lg">
          <p className="font-semibold">{activeGroup.country}</p>
          <ul className="mt-1 space-y-1">
            {activeGroup.names.slice(0, 4).map((n, i) => (
              <li key={i} className="leading-snug">
                <span>{n}</span>
                {activeGroup.details[i] && <span className="block text-muted-foreground">{activeGroup.details[i]}</span>}
              </li>
            ))}
          </ul>
          {activeGroup.names.length > 4 && <p className="mt-1 text-muted-foreground">+{activeGroup.names.length - 4} more</p>}
        </div>
      )}
    </div>
  );
}
