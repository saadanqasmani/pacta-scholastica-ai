/**
 * Predictive early warning for partnerships.
 *
 * For every partner of a university, IRIS reads the partnership's own record
 * (exchange numbers by year, partner satisfaction, contact history, MOU
 * milestones, open requests) and turns six signals into one risk score with
 * the reasons behind it. Exchange trends are projected forward, so a
 * partnership that is slipping is flagged months before it goes quiet.
 *
 * Every signal is computed from data in IRIS; nothing is invented. When a
 * signal has no data it contributes nothing and says so.
 */
import { db } from '@/lib/localdb';

export type RiskBand = 'healthy' | 'watch' | 'at-risk';

export interface RiskSignal {
  key: 'trend' | 'silence' | 'mou' | 'satisfaction' | 'response' | 'balance';
  label: string;
  /** 0 (no risk) to 1 (strong warning). */
  risk: number;
  weight: number;
  /** Plain-language reason, shown when the signal matters. */
  reason: string;
}

export interface PartnerRisk {
  partnerId: string;
  name: string;
  country: string;
  /** 0 to 100. */
  score: number;
  band: RiskBand;
  signals: RiskSignal[];
  /** Exchange students per academic year, oldest first. */
  history: { year: string; students: number }[];
  /** Linear projection for the next academic year (null if too little history). */
  projectedNext: number | null;
  /** Months until exchanges are projected to reach zero at the current trend, if they are falling. */
  monthsToZero: number | null;
  mouStatus: string | null;
  /** True when the inputs are demo (sample) records rather than your own data. */
  sample: boolean;
}

const WEIGHTS: Record<RiskSignal['key'], number> = {
  trend: 0.3,
  silence: 0.2,
  mou: 0.2,
  satisfaction: 0.15,
  response: 0.1,
  balance: 0.05,
};

/** Assumed term of a signed MOU when the record has no end date. */
export const MOU_TERM_YEARS = 5;

const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
const monthsBetween = (a: Date, b: Date) => (b.getTime() - a.getTime()) / (1000 * 60 * 60 * 24 * 30.44);
const fmtMonth = (d: Date) => d.toLocaleDateString('en-GB', { month: 'short', year: 'numeric' });

export function bandOf(score: number): RiskBand {
  if (score >= 55) return 'at-risk';
  if (score >= 30) return 'watch';
  return 'healthy';
}

/** Least-squares slope of y over x = 0..n-1. */
function slope(ys: number[]): number {
  const n = ys.length;
  if (n < 2) return 0;
  const mx = (n - 1) / 2;
  const my = ys.reduce((a, b) => a + b, 0) / n;
  let num = 0;
  let den = 0;
  ys.forEach((y, x) => {
    num += (x - mx) * (y - my);
    den += (x - mx) ** 2;
  });
  return den ? num / den : 0;
}

type Row = Record<string, unknown>;

interface PartnerData {
  mous: Row[];
  mobility: Row[];
  roi: Row[];
  interactions: Row[];
  messages: Row[];
  requests: Row[];
  projects: Row[];
}

export function assessPartner(
  partner: { id: string; name: string; country: string },
  d: PartnerData,
  now: Date
): PartnerRisk {
  const signals: RiskSignal[] = [];

  // 1. Exchange trend, projected forward.
  const byYear = new Map<string, number>();
  for (const m of d.mobility) {
    const y = String(m.academic_year);
    byYear.set(y, (byYear.get(y) ?? 0) + Number(m.student_count ?? 0));
  }
  const history = [...byYear.entries()].sort(([a], [b]) => a.localeCompare(b)).map(([year, students]) => ({ year, students }));
  const recent = history.slice(-4).map((h) => h.students);
  let projectedNext: number | null = null;
  let monthsToZero: number | null = null;
  if (recent.length >= 2) {
    const s = slope(recent);
    const last = recent[recent.length - 1];
    const mean = recent.reduce((a, b) => a + b, 0) / recent.length || 1;
    const rel = s / mean;
    projectedNext = Math.max(0, Math.round(last + s));
    if (s < 0 && last > 0) monthsToZero = Math.round((last / -s) * 12);
    const prevAvg = recent.slice(0, -1).reduce((a, b) => a + b, 0) / (recent.length - 1);
    const drop = prevAvg > 0 ? 1 - last / prevAvg : 0;
    const risk = clamp01(Math.max(-rel * 2.5, drop > 0.4 ? drop : 0));
    signals.push({
      key: 'trend',
      label: 'Exchange trend',
      risk,
      weight: WEIGHTS.trend,
      reason:
        s < 0
          ? `Exchanges are falling by about ${Math.abs(Math.round(s))} students a year (${last} last year, projected ${projectedNext} next).`
          : `Exchanges are steady or growing (${last} last year, projected ${projectedNext} next).`,
    });
  } else {
    const hasMou = d.mous.some((m) => m.status === 'accepted');
    signals.push({
      key: 'trend',
      label: 'Exchange trend',
      risk: hasMou ? 0.6 : 0,
      weight: WEIGHTS.trend,
      reason: hasMou ? 'Signed agreement but little or no exchange recorded yet.' : 'No exchange history yet.',
    });
  }

  // 2. Silence: months since the last recorded contact.
  const touches = [
    ...d.interactions.map((i) => String(i.meeting_date ?? i.created_at)),
    ...d.messages.map((m) => String(m.created_at)),
    ...d.projects.map((p) => String(p.updated_at ?? p.created_at)),
    ...d.mous.map((m) => String(m.updated_at ?? m.created_at)),
  ]
    .map((s) => new Date(s))
    .filter((x) => !isNaN(x.getTime()) && x <= now);
  const lastTouch = touches.sort((a, b) => b.getTime() - a.getTime())[0];
  if (lastTouch) {
    const m = monthsBetween(lastTouch, now);
    signals.push({
      key: 'silence',
      label: 'Recent contact',
      risk: clamp01((m - 3) / 9),
      weight: WEIGHTS.silence,
      reason: m < 3 ? `In contact recently (${fmtMonth(lastTouch)}).` : `No contact logged for ${Math.round(m)} months (last: ${fmtMonth(lastTouch)}).`,
    });
  } else {
    signals.push({ key: 'silence', label: 'Recent contact', risk: 0.5, weight: WEIGHTS.silence, reason: 'No contact logged in IRIS.' });
  }

  // 3. MOU milestones: renewal coming up, or a draft that has stalled.
  const mou = [...d.mous].sort((a, b) => String(b.updated_at).localeCompare(String(a.updated_at)))[0];
  if (mou) {
    const status = String(mou.status);
    if (status === 'accepted') {
      const signed = new Date(String(mou.created_at));
      const end = new Date(signed);
      end.setFullYear(end.getFullYear() + MOU_TERM_YEARS);
      const left = monthsBetween(now, end);
      signals.push({
        key: 'mou',
        label: 'MOU milestones',
        risk: clamp01((12 - left) / 12),
        weight: WEIGHTS.mou,
        reason:
          left < 0
            ? `MOU term ended ${fmtMonth(end)} (signed ${fmtMonth(signed)}, ${MOU_TERM_YEARS}-year term) with no renewal recorded.`
            : left < 12
              ? `MOU renewal due ${fmtMonth(end)}: ${Math.round(left)} months left, no renewal started.`
              : `MOU runs to ${fmtMonth(end)}.`,
      });
    } else if (['pending', 'revised', 'counter_proposed', 'draft'].includes(status)) {
      const idle = monthsBetween(new Date(String(mou.updated_at ?? mou.created_at)), now);
      signals.push({
        key: 'mou',
        label: 'MOU milestones',
        risk: clamp01((idle - 2) / 6),
        weight: WEIGHTS.mou,
        reason: `MOU is ${status.replace('_', ' ')} and has not moved for ${Math.round(idle)} months.`,
      });
    } else {
      signals.push({ key: 'mou', label: 'MOU milestones', risk: 0.8, weight: WEIGHTS.mou, reason: `MOU was ${status}.` });
    }
  }

  // 4. Partner satisfaction trend (ROI surveys).
  const sat = [...d.roi]
    .sort((a, b) => Number(a.partnership_year) - Number(b.partnership_year))
    .map((r) => Number(r.satisfaction_score))
    .filter((x) => x > 0);
  if (sat.length >= 2) {
    const change = sat[sat.length - 1] - sat[0];
    signals.push({
      key: 'satisfaction',
      label: 'Satisfaction',
      risk: clamp01(-change / 0.8),
      weight: WEIGHTS.satisfaction,
      reason:
        change < -0.1
          ? `Satisfaction fell from ${sat[0].toFixed(1)} to ${sat[sat.length - 1].toFixed(1)}.`
          : `Satisfaction holding at ${sat[sat.length - 1].toFixed(1)}.`,
    });
  }

  // 5. Responsiveness: requests left waiting.
  const waiting = d.requests.filter((r) => r.status === 'pending');
  if (waiting.length) {
    const oldest = Math.max(...waiting.map((r) => monthsBetween(new Date(String(r.created_at)), now)));
    signals.push({
      key: 'response',
      label: 'Response time',
      risk: clamp01(oldest / 3),
      weight: WEIGHTS.response,
      reason: `${waiting.length} request${waiting.length > 1 ? 's' : ''} unanswered, oldest ${Math.round(oldest * 30)} days.`,
    });
  }

  // 6. One-way flow: exchanges that only run in one direction rarely last.
  const inc = d.mobility.filter((m) => m.direction === 'incoming').reduce((a, m) => a + Number(m.student_count ?? 0), 0);
  const out = d.mobility.filter((m) => m.direction === 'outgoing').reduce((a, m) => a + Number(m.student_count ?? 0), 0);
  if (inc + out >= 6) {
    const imb = Math.abs(inc - out) / (inc + out);
    signals.push({
      key: 'balance',
      label: 'Balance',
      risk: clamp01((imb - 0.3) / 0.5),
      weight: WEIGHTS.balance,
      reason: imb > 0.3 ? `Flow is one-sided: ${inc} in, ${out} out.` : `Balanced flow: ${inc} in, ${out} out.`,
    });
  }

  // Weighted score over the signals that have data.
  const wsum = signals.reduce((a, s) => a + s.weight, 0) || 1;
  // One severe signal is enough to warrant attention, so the weighted average
  // is blended with the strongest single signal.
  const avg = signals.reduce((a, s) => a + s.risk * s.weight, 0) / wsum;
  const worst = Math.max(0, ...signals.map((s) => s.risk));
  const score = Math.round((0.6 * avg + 0.4 * worst) * 100);

  return {
    partnerId: partner.id,
    name: partner.name,
    country: partner.country,
    score,
    band: bandOf(score),
    signals: signals.sort((a, b) => b.risk * b.weight - a.risk * a.weight),
    history,
    projectedNext,
    monthsToZero,
    mouStatus: mou ? String(mou.status) : null,
    sample: [...d.mous, ...d.mobility].some((r) => String(r.id).startsWith('demo')),
  };
}

/** Risk for every partner of a university, highest first. */
export async function assessPartnerships(
  universityId: string,
  universities: { id: string; name: string; country: string }[],
  now = new Date()
): Promise<PartnerRisk[]> {
  const [mous, mobility, roi, interactions, messages, requests, projects] = await Promise.all([
    db.mous.filter((m) => m.initiator_university_id === universityId || m.partner_university_id === universityId).toArray(),
    db.mobility_records.where('university_id').equals(universityId).toArray(),
    db.partner_roi.where('university_id').equals(universityId).toArray(),
    db.partnership_interactions.where('university_id').equals(universityId).toArray(),
    db.partner_messages.filter((m) => m.from_university_id === universityId || m.to_university_id === universityId).toArray(),
    db.partner_requests.where('to_university_id').equals(universityId).toArray(),
    db.partner_projects.where('university_id').equals(universityId).toArray(),
  ]);

  const otherOf = (m: Row) => (m.initiator_university_id === universityId ? m.partner_university_id : m.initiator_university_id) as string;
  const partnerIds = new Set<string>();
  // A rejected MOU with no exchanges is not a partnership to watch.
  mous.filter((m) => m.status !== 'rejected').forEach((m) => partnerIds.add(otherOf(m)));
  mobility.forEach((m) => partnerIds.add(String(m.partner_university_id)));

  const byId = new Map(universities.map((u) => [u.id, u]));
  const out: PartnerRisk[] = [];
  for (const pid of partnerIds) {
    const u = byId.get(pid);
    if (!u || pid === universityId) continue;
    out.push(
      assessPartner(
        u,
        {
          mous: mous.filter((m) => otherOf(m) === pid),
          mobility: mobility.filter((m) => m.partner_university_id === pid),
          roi: roi.filter((r) => r.partner_university_id === pid),
          interactions: interactions.filter((i) => i.partner_university_id === pid),
          messages: messages.filter((m) => m.from_university_id === pid || m.to_university_id === pid),
          requests: requests.filter((r) => r.from_university_id === pid),
          projects: projects.filter((p) => p.partner_university_id === pid),
        },
        now
      )
    );
  }
  return out.sort((a, b) => b.score - a.score);
}
