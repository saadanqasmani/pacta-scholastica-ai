/**
 * Partner matchmaker driven by IMG/IPI.
 *
 * Every university in the network has an IMG/IPI assessment. IMG splits into
 * three gaps (IA information asymmetry, WF workflow fragmentation, DID digital
 * infrastructure deficit; higher = bigger gap) and IPI rests on two capacities
 * (LC leadership commitment, RF faculty readiness; higher = stronger).
 *
 * A match is scored from both sides, so a suggestion is good for the partner
 * too:
 *  - Complementarity (40): the candidate is strong where you are weak, and
 *    you are strong where they are weak. The two directions are combined with
 *    a harmonic mean, so a one-sided match scores low.
 *  - Capacity (25): both institutions can act on an agreement (IPI).
 *  - Stage fit (15): IMG levels close enough to work together.
 *  - Strategic fit (20): a country or region your network does not reach yet
 *    (domestic partners count for less), similar maturity, and no existing
 *    agreement.
 */
import type { IMGIPIResult } from '@/lib/imgIpi';

export interface Institution {
  id: string;
  name: string;
  country: string;
  region?: string | null;
  type?: string | null;
  internationalization_maturity?: string | null;
}

type Dim = 'ia' | 'wf' | 'did' | 'lc' | 'rf';

export const DIM_LABEL: Record<Dim, string> = {
  ia: 'Information flow',
  wf: 'Agreement workflow',
  did: 'Digital infrastructure',
  lc: 'Leadership commitment',
  rf: 'Faculty readiness',
};

export interface MatchPart {
  key: 'complementarity' | 'capacity' | 'stage' | 'strategic';
  label: string;
  /** Points earned out of max. */
  points: number;
  max: number;
}

export interface Match {
  partner: Institution;
  score: number;
  parts: MatchPart[];
  /** Why this match, strongest first. */
  reasons: string[];
  /** What each side gains, by dimension. */
  youGain: { dim: Dim; label: string; yours: number; theirs: number }[];
  theyGain: { dim: Dim; label: string; yours: number; theirs: number }[];
  img: number;
  ipi: number;
  existing: boolean;
  /** Percentage points of your gap profile this partner adds to your network's coverage. */
  coverageAdds?: number;
}

/** Strength 0..1 per dimension (gaps are inverted). */
function strengths(r: IMGIPIResult): Record<Dim, number> {
  return {
    ia: 1 - r.ia.score,
    wf: 1 - r.wf.score,
    did: 1 - r.did.score,
    lc: r.lc,
    rf: r.rf,
  };
}

const DIMS: Dim[] = ['ia', 'wf', 'did', 'lc', 'rf'];
const MATURITY = ['low', 'medium', 'high'];

/** How much `b` covers `a`'s weaknesses: weighted by how weak `a` is. */
function coverage(a: Record<Dim, number>, b: Record<Dim, number>) {
  let num = 0;
  let den = 0;
  const gains: { dim: Dim; label: string; yours: number; theirs: number }[] = [];
  for (const d of DIMS) {
    const need = 1 - a[d];
    num += need * Math.max(0, b[d] - a[d]);
    den += need;
    if (b[d] - a[d] >= 0.15) gains.push({ dim: d, label: DIM_LABEL[d], yours: a[d], theirs: b[d] });
  }
  return { value: den ? Math.min(1, (num / den) * 3) : 0, gains: gains.sort((x, y) => y.theirs - y.yours - (x.theirs - x.yours)) };
}

export function scoreMatch(
  self: Institution,
  selfR: IMGIPIResult,
  cand: Institution,
  candR: IMGIPIResult,
  ctx: { coveredCountries: Set<string>; coveredRegions: Set<string>; existing: boolean }
): Match {
  const a = strengths(selfR);
  const b = strengths(candR);
  const forYou = coverage(a, b);
  const forThem = coverage(b, a);
  const hm = forYou.value + forThem.value > 0 ? (2 * forYou.value * forThem.value) / (forYou.value + forThem.value) : 0;
  // Mostly reciprocal, with some credit for what you gain alone.
  const comp = 0.5 * hm + 0.5 * forYou.value;

  const capacity = Math.sqrt(Math.max(0, selfR.ipi) * Math.max(0, candR.ipi));
  const capScore = Math.min(1, capacity / 0.6);

  const stage = 1 - Math.min(1, Math.abs(selfR.img - candR.img) / 0.5);

  // International offices look abroad: a partner in your own country counts for less,
  // and a country (or region) your network does not reach yet counts for more.
  const domestic = cand.country === self.country;
  const newCountry = !domestic && !ctx.coveredCountries.has(cand.country);
  const newRegion = newCountry && !!cand.region && !ctx.coveredRegions.has(cand.region);
  const mA = MATURITY.indexOf(self.internationalization_maturity ?? '');
  const mB = MATURITY.indexOf(cand.internationalization_maturity ?? '');
  const matFit = mA >= 0 && mB >= 0 ? 1 - Math.abs(mA - mB) / 2 : 0.5;
  const reach = domestic ? 0 : newRegion ? 0.5 : newCountry ? 0.4 : 0.2;
  const strategic = reach + 0.3 * matFit + (ctx.existing ? 0 : 0.2);

  const parts: MatchPart[] = [
    { key: 'complementarity', label: 'Complementarity', points: Math.round(comp * 40), max: 40 },
    { key: 'capacity', label: 'Capacity', points: Math.round(capScore * 25), max: 25 },
    { key: 'stage', label: 'Stage fit', points: Math.round(stage * 15), max: 15 },
    { key: 'strategic', label: 'Strategic fit', points: Math.round(Math.min(1, strategic) * 20), max: 20 },
  ];
  const score = parts.reduce((s, p) => s + p.points, 0);

  const reasons: { w: number; text: string }[] = [];
  const g = forYou.gains[0];
  if (g) reasons.push({ w: comp * 40, text: `Strong where you are weakest: ${g.label.toLowerCase()} (${g.theirs.toFixed(2)} vs your ${g.yours.toFixed(2)}).` });
  const t = forThem.gains[0];
  if (t) reasons.push({ w: hm * 30, text: `You bring ${t.label.toLowerCase()} they lack (${t.yours.toFixed(2)} vs their ${t.theirs.toFixed(2)}), so the benefit runs both ways.` });
  if (capScore >= 0.6) reasons.push({ w: capScore * 25, text: `Both can deliver: their IPI is ${candR.ipi.toFixed(2)} (${candR.ipiBand.toLowerCase()} capacity).` });
  else reasons.push({ w: 2, text: `Their capacity to act is limited (IPI ${candR.ipi.toFixed(2)}): plan a small first step.` });
  if (stage >= 0.7) reasons.push({ w: stage * 15, text: `Similar internationalization stage (IMG ${candR.img.toFixed(2)} vs your ${selfR.img.toFixed(2)}).` });
  if (newRegion) reasons.push({ w: 10, text: `Opens a new region for your network: ${cand.region}.` });
  else if (newCountry) reasons.push({ w: 8, text: `Opens a new country for your network: ${cand.country}.` });
  if (domestic) reasons.push({ w: 0.5, text: 'Domestic partner: useful for joint bids, less for international reach.' });
  if (ctx.existing) reasons.push({ w: 1, text: 'You already have an agreement: this is a deepening opportunity.' });

  return {
    partner: cand,
    score,
    parts,
    reasons: reasons.sort((x, y) => y.w - x.w).map((r) => r.text),
    youGain: forYou.gains,
    theyGain: forThem.gains,
    img: candR.img,
    ipi: candR.ipi,
    existing: ctx.existing,
  };
}

// ---------------------------------------------------------------------------
// Portfolio Coverage Index (PCI)
// ---------------------------------------------------------------------------

export interface Coverage {
  /** 0..1: how much of your gap profile the partner network covers, weighted by how big each gap is. */
  value: number;
  /** Per dimension, 0..1 of that gap covered by the best partner in it. */
  per: Record<Dim, number>;
}

/**
 * How much of `self`'s weaknesses its partner network covers as a whole.
 * In each dimension only the strongest partner's surplus counts, so a
 * second partner strong in the same place adds nothing (diminishing
 * returns). Dimensions are weighted by how weak `self` is in them.
 */
export function portfolioCoverage(selfR: IMGIPIResult, partners: IMGIPIResult[]): Coverage {
  const h = strengths(selfR);
  const per = {} as Record<Dim, number>;
  let num = 0;
  let den = 0;
  for (const d of DIMS) {
    const need = 1 - h[d];
    const best = partners.reduce((m, p) => Math.max(m, strengths(p)[d] - h[d]), 0);
    const cov = need > 0 ? Math.min(1, best / need) : 1;
    per[d] = Math.round(cov * 100) / 100;
    num += need * cov;
    den += need;
  }
  return { value: den ? num / den : 1, per };
}

/**
 * Re-orders the best new-partner matches so the top of the list covers
 * different gaps: each pick is the one (among the 20 best by score) that
 * adds the most network coverage, with the match score as tie-break.
 */
function diversify(matches: Match[], selfR: IMGIPIResult, current: IMGIPIResult[], assessments: Map<string, IMGIPIResult>, picks = 9): Match[] {
  const fresh = matches.filter((m) => !m.existing);
  const pool = fresh.slice(0, 20);
  const chosen: Match[] = [];
  const network = [...current];
  let base = portfolioCoverage(selfR, network).value;
  while (chosen.length < Math.min(picks, pool.length)) {
    let best: Match | null = null;
    let bestValue = -1;
    let bestAdds = 0;
    for (const m of pool) {
      if (chosen.includes(m)) continue;
      const r = assessments.get(m.partner.id);
      if (!r) continue;
      const value = portfolioCoverage(selfR, [...network, r]).value;
      const v = value + m.score / 1000;
      if (v > bestValue) {
        bestValue = v;
        best = m;
        bestAdds = value - base;
      }
    }
    if (!best) break;
    const r = assessments.get(best.partner.id)!;
    network.push(r);
    base = portfolioCoverage(selfR, network).value;
    const adds = Math.round(bestAdds * 100);
    chosen.push(adds >= 1 ? { ...best, coverageAdds: adds, reasons: [`Covers ${adds}% more of your gaps that your network does not cover yet.`, ...best.reasons] } : { ...best, coverageAdds: Math.max(0, adds) });
  }
  const rest = matches.filter((m) => !chosen.some((c) => c.partner.id === m.partner.id));
  return [...chosen, ...rest];
}

// ---------------------------------------------------------------------------
// Suggested starting terms for an agreement
// ---------------------------------------------------------------------------

export interface SuggestedTerms {
  years: number;
  scopes: string[];
  studentsPerYear: number;
  review: 'annual' | 'mid-term';
  /** Joint capacity, sqrt(IPI × IPI). */
  capacity: number;
}

/**
 * Starting MOU terms sized to what both sides can deliver (their IPI and its
 * parts). A suggestion only: it has not yet been checked against real
 * outcomes.
 */
export function suggestTerms(selfR: IMGIPIResult, candR: IMGIPIResult): SuggestedTerms {
  const capacity = Math.sqrt(Math.max(0, selfR.ipi) * Math.max(0, candR.ipi));
  const weakest = Math.min(selfR.ipi, candR.ipi);
  const rf = Math.min(selfR.rf, candR.rf);
  const lc = Math.min(selfR.lc, candR.lc);
  const scopes = ['student_exchange'];
  if (rf >= 0.45) scopes.push('faculty_exchange');
  if (rf >= 0.6 && lc >= 0.5) scopes.push('research');
  if (lc >= 0.8 && capacity >= 0.4) scopes.push('joint_programs');
  return {
    years: capacity < 0.2 ? 2 : capacity < 0.35 ? 3 : 5,
    scopes,
    studentsPerYear: Math.max(2, Math.round(2 + 18 * weakest)),
    review: capacity < 0.35 ? 'annual' : 'mid-term',
    capacity: Math.round(capacity * 1000) / 1000,
  };
}

/** Best matches for `self` among `candidates`: the top new partners chosen to cover different gaps, then by score. */
export function findMatches(
  self: Institution,
  assessments: Map<string, IMGIPIResult>,
  candidates: Institution[],
  partnerIds: Set<string>
): Match[] {
  const selfR = assessments.get(self.id);
  if (!selfR) return [];
  const current = candidates.filter((c) => partnerIds.has(c.id));
  const coveredRegions = new Set(current.filter((c) => c.region).map((c) => c.region as string));
  const coveredCountries = new Set(current.map((c) => c.country));
  if (self.region) coveredRegions.add(self.region);
  const ranked = candidates
    .filter((c) => c.id !== self.id && assessments.has(c.id))
    .map((c) => scoreMatch(self, selfR, c, assessments.get(c.id)!, { coveredCountries, coveredRegions, existing: partnerIds.has(c.id) }))
    .sort((x, y) => y.score - x.score);
  const network = current.map((c) => assessments.get(c.id)).filter((r): r is IMGIPIResult => !!r);
  return diversify(ranked, selfR, network, assessments);
}
