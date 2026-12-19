/**
 * IMG/IPI intervention forecasting.
 *
 * Answers: "if the institution fixes X, what happens to its IMG and IPI?"
 * Each candidate intervention is simulated by re-running the Section 2.7
 * equations on the assessment inputs with that single item improved —
 * exact framework mathematics, not an AI estimate.
 */
import { computeIMGIPI, IMGIPIInputs, IMGIPIResult, imgBandOf, ipiBandOf, Band, type DimensionResult } from '@/lib/imgIpi';

export interface Intervention {
  id: string;
  title: string;
  description: string;
  irisModule: string; // which IRIS module (or governance action) delivers it
  apply: (inp: IMGIPIInputs) => IMGIPIInputs;
  applicable: (inp: IMGIPIInputs) => boolean;
}

export interface ForecastEntry {
  intervention: Intervention;
  img: number;
  imgDelta: number; // negative = improvement
  imgBand: Band;
  ipi: number;
  ipiDelta: number; // positive = improvement
  ipiBand: Band;
  bandChange: boolean;
}

export interface Forecast {
  baseline: IMGIPIResult;
  entries: ForecastEntry[]; // sorted by IMG improvement, best first
  combined: { img: number; imgBand: Band; ipi: number; ipiBand: Band } | null; // all applicable interventions together
}

const round3 = (x: number) => Math.round(x * 1000) / 1000;

export const INTERVENTIONS: Intervention[] = [
  {
    id: 'item7-software',
    title: 'Deploy purpose-built partnership software (Item 7)',
    description: 'Replace email/Excel with a dedicated partnership management platform as the primary tool.',
    irisModule: 'IRIS platform (Partners + MOU Management)',
    applicable: (i) => !i.item7_purposeBuiltSoftware,
    apply: (i) => ({ ...i, item7_purposeBuiltSoftware: true }),
  },
  {
    id: 'item8-records',
    title: 'Centralise partnership records digitally (Item 8)',
    description: 'One searchable repository for all partnership communications, documents and MOU versions.',
    irisModule: 'IRIS Documentation + Data Library',
    applicable: (i) => !i.item8_centralisedRecords,
    apply: (i) => ({ ...i, item8_centralisedRecords: true }),
  },
  {
    id: 'item9-mobility',
    title: 'Digitise mobility tracking (Item 9)',
    description: 'Track all student and faculty mobility in a digital system instead of spreadsheets.',
    irisModule: 'IRIS Mobility module',
    applicable: (i) => !i.item9_mobilityTracking,
    apply: (i) => ({ ...i, item9_mobilityTracking: true }),
  },
  {
    id: 'item10-integration',
    title: 'Integrate with national systems (Item 10)',
    description: 'Automatic data flow with YÖK, Erasmus+ or TÜBİTAK instead of manual entry.',
    irisModule: 'Integration roadmap',
    applicable: (i) => !i.item10_nationalIntegration,
    apply: (i) => ({ ...i, item10_nationalIntegration: true }),
  },
  {
    id: 'item11-dashboard',
    title: 'Adopt a performance dashboard (Item 11)',
    description: 'Live reporting on international partnership performance for leadership.',
    irisModule: 'IRIS Dashboard + Partner Analytics',
    applicable: (i) => !i.item11_dashboard,
    apply: (i) => ({ ...i, item11_dashboard: true }),
  },
  {
    id: 'item3-process',
    title: 'Document the partner-discovery process (Item 3)',
    description: 'A written, structured procedure for responding to faculty partner requests.',
    irisModule: 'IRIS Partners workflow + office policy',
    applicable: (i) => !i.item3_documentedProcess,
    apply: (i) => ({ ...i, item3_documentedProcess: true }),
  },
  {
    id: 'item2-platforms',
    title: 'Expand partner-search platform coverage (Item 2)',
    description: 'Actively use at least three additional partner-search databases (IAU WHED, Erasmus+ Partner Finder, U-Multirank…).',
    irisModule: 'IRIS Partner Discovery',
    applicable: (i) => i.item2_platformCount < 10,
    apply: (i) => ({ ...i, item2_platformCount: Math.min(10, i.item2_platformCount + 3) }),
  },
  {
    id: 'item1-response',
    title: 'Cut partner-candidate response time to one week (Item 1)',
    description: 'Digital discovery workflows bring the faculty-request-to-candidates cycle under 7 days.',
    irisModule: 'IRIS Partners (AI-assisted discovery)',
    applicable: (i) => i.item1_daysToCandidates > 7,
    apply: (i) => ({ ...i, item1_daysToCandidates: 7 }),
  },
  {
    id: 'item5-mou-cycle',
    title: 'Halve the MOU signature cycle (Item 5)',
    description: 'Templates, digital routing and status tracking compress request-to-signature time.',
    irisModule: 'IRIS MOU Management',
    applicable: (i) => i.item5_daysToSignedMOU > 30,
    apply: (i) => ({ ...i, item5_daysToSignedMOU: Math.max(21, Math.round(i.item5_daysToSignedMOU / 2)) }),
  },
  {
    id: 'lc1-strategy',
    title: 'Secure a rector-approved internationalization strategy (LC1)',
    description: 'A formally signed strategy document, dated within the past three years.',
    irisModule: 'Governance action (raises IPI directly)',
    applicable: (i) => !i.lc1_strategyDocument,
    apply: (i) => ({ ...i, lc1_strategyDocument: true }),
  },
  {
    id: 'lc2-office',
    title: 'Establish a dedicated International Relations office (LC2)',
    description: 'At least one full-time staff member with a formal mandate.',
    irisModule: 'Governance action (raises IPI directly)',
    applicable: (i) => !i.lc2_dedicatedOffice,
    apply: (i) => ({ ...i, lc2_dedicatedOffice: true }),
  },
  {
    id: 'lc3-budget',
    title: 'Allocate a dedicated internationalization budget line (LC3)',
    description: 'A budget line for internationalization in the current fiscal year.',
    irisModule: 'Governance action (raises IPI directly)',
    applicable: (i) => !i.lc3_budgetLine,
    apply: (i) => ({ ...i, lc3_budgetLine: true }),
  },
];

/** Simulate every applicable single intervention plus the combined scenario. */
export function forecastInterventions(inputs: IMGIPIInputs): Forecast {
  const baseline = computeIMGIPI(inputs);

  const entries: ForecastEntry[] = INTERVENTIONS.filter((iv) => iv.applicable(inputs)).map((iv) => {
    const result = computeIMGIPI(iv.apply(inputs));
    return {
      intervention: iv,
      img: result.img,
      imgDelta: round3(result.img - baseline.img),
      imgBand: result.imgBand,
      ipi: result.ipi,
      ipiDelta: round3(result.ipi - baseline.ipi),
      ipiBand: result.ipiBand,
      bandChange: result.imgBand !== baseline.imgBand || result.ipiBand !== baseline.ipiBand,
    };
  });

  // Best first: largest IMG reduction, then largest IPI gain.
  entries.sort((a, b) => a.imgDelta - b.imgDelta || b.ipiDelta - a.ipiDelta);

  let combined: Forecast['combined'] = null;
  if (entries.length > 0) {
    let all = inputs;
    for (const iv of INTERVENTIONS) if (iv.applicable(all)) all = iv.apply(all);
    const r = computeIMGIPI(all);
    combined = { img: r.img, imgBand: imgBandOf(r.img), ipi: r.ipi, ipiBand: ipiBandOf(r.ipi) };
  }

  return { baseline, entries, combined };
}

export interface RoadmapStep {
  intervention: Intervention;
  img: number;
  imgBand: Band;
  ipi: number;
  ipiBand: Band;
}

/**
 * A step-by-step plan: the best single intervention, then the best next one
 * on top of it, and so on, each simulated with the framework equations.
 */
export function roadmapInterventions(inputs: IMGIPIInputs, steps = 3): RoadmapStep[] {
  const out: RoadmapStep[] = [];
  let current = inputs;
  for (let k = 0; k < steps; k++) {
    const next = forecastInterventions(current).entries.find((e) => e.imgDelta < -0.0005 || e.ipiDelta > 0.0005);
    if (!next) break;
    current = next.intervention.apply(current);
    const r = computeIMGIPI(current);
    out.push({ intervention: next.intervention, img: r.img, imgBand: r.imgBand, ipi: r.ipi, ipiBand: r.ipiBand });
  }
  return out;
}

// ── Action plan: the diagnosis turned into who fixes what, and in which order ──
export type PlanTier = 'now' | 'next' | 'keep';
export interface PlanEntry {
  key: string;
  label: string;
  raw: string;
  score: number;
  /** Share of the total gap (IMG) or of the capacity shortfall (IPI) this item explains. */
  share: number;
  side: 'gap' | 'capacity';
  area: string;
  fix: string;
  route?: string;
  tier: PlanTier;
}

/** Which part of the organization owns each item, and the concrete fix. */
const ITEM_OWNER: Record<string, { area: string; fix: string; route?: string }> = {
  '1': { area: 'International office (partner search)', fix: 'Shortlist partner candidates within a week, using Partner Discovery and the Matchmaker.', route: '/matchmaker' },
  '2': { area: 'International office (search tools)', fix: 'Widen the partner-search sources the office actually uses; IRIS brings them into one search.', route: '/partners' },
  '3': { area: 'International office (procedures)', fix: 'Write down the partner discovery steps and share them with every faculty.', route: '/library' },
  '4': { area: 'Rectorate, legal office and faculty boards', fix: 'Cut the number of sign-offs an MOU needs and run approvals in parallel.', route: '/mou' },
  '5': { area: 'Legal office and the approval chain', fix: 'Use standard MOU templates and give each approver a deadline.', route: '/mou' },
  '6': { area: 'Partnerships team (follow-up)', fix: 'Log every partnership conversation and follow up on the stalled ones each month.', route: '/partnerships' },
  '7': { area: 'IT and the international office', fix: 'Run partnership work on purpose-built software instead of email and spreadsheets.', route: '/' },
  '8': { area: 'Records and archives', fix: 'Keep every MOU and partner record in one searchable place.', route: '/library' },
  '9': { area: 'Mobility office', fix: 'Track every outgoing and incoming student digitally, stage by stage.', route: '/mobility' },
  '10': { area: 'Registrar and IT (national systems)', fix: 'Connect records to YÖK, Erasmus+ and TÜBİTAK reporting so data is entered once.', route: '/settings' },
  '11': { area: 'Senior leadership reporting', fix: 'Review partnership performance on a shared dashboard each term.', route: '/' },
  lc1: { area: 'Senior leadership (Rectorate)', fix: 'Approve a current internationalization strategy with targets.', route: '/profile' },
  lc2: { area: 'Senior leadership (organization)', fix: 'Give international relations a dedicated office and staff.', route: '/profile' },
  lc3: { area: 'Finance office and senior leadership', fix: 'Add a dedicated budget line for internationalization.', route: '/profile' },
  rf: { area: 'Academic staff (faculty readiness)', fix: 'Run short hands-on sessions on the digital and AI tools and share early wins with faculties.', route: '/library' },
};

function tierOf(score: number): PlanTier {
  if (score >= 0.6) return 'now';
  if (score >= 0.3) return 'next';
  return 'keep';
}

export function buildActionPlan(inputs: IMGIPIInputs, r: IMGIPIResult): PlanEntry[] {
  const out: PlanEntry[] = [];
  const dims: [DimensionResult, number][] = [[r.ia, 3], [r.wf, 3], [r.did, 5]];
  for (const [dim, n] of dims) {
    for (const it of dim.items) {
      const owner = ITEM_OWNER[it.id];
      if (!owner) continue;
      out.push({
        key: it.id, label: it.label, raw: it.raw, score: it.score,
        share: r.img > 0 ? it.score / n / 3 / r.img : 0,
        side: 'gap', area: owner.area, fix: owner.fix, route: owner.route, tier: tierOf(it.score),
      });
    }
  }
  // Capacity side: IPI = ((LC + RF) / 2) × (1 − IMG). Each missing LC item
  // costs a third of LC; a low RF costs its distance from 1.
  const lcItems: [string, string, boolean][] = [
    ['lc1', 'Rector-approved internationalization strategy', inputs.lc1_strategyDocument],
    ['lc2', 'Dedicated international relations office', inputs.lc2_dedicatedOffice],
    ['lc3', 'Internationalization budget line', inputs.lc3_budgetLine],
  ];
  const capShort = Math.max(1e-9, (1 - r.lc) + (1 - r.rf));
  for (const [key, label, has] of lcItems) {
    const owner = ITEM_OWNER[key];
    out.push({
      key, label, raw: has ? 'In place' : 'Missing', score: has ? 0 : 1,
      share: has ? 0 : (1 / 3) / capShort,
      side: 'capacity', area: owner.area, fix: owner.fix, route: owner.route, tier: has ? 'keep' : 'now',
    });
  }
  const rfGap = 1 - r.rf;
  out.push({
    key: 'rf', label: 'Faculty readiness for digital and AI tools', raw: `RF ${r.rf.toFixed(2)} from ${inputs.surveyRespondents} survey answers`,
    score: rfGap, share: rfGap / capShort, side: 'capacity',
    area: ITEM_OWNER.rf.area, fix: ITEM_OWNER.rf.fix, route: ITEM_OWNER.rf.route, tier: tierOf(rfGap),
  });
  return out.sort((a, b) => b.score - a.score || b.share - a.share);
}
