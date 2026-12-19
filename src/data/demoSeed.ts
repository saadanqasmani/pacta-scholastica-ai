/**
 * Demo operational dataset for the IRIS desktop proof of concept.
 *
 * Generates a coherent, deterministic network of MOUs, mobility flows,
 * partnership ROI, projects, interactions and research collaborations,
 * centred on the home institution (İstanbul Nişantaşı University), plus a
 * baseline IMG/IPI assessment for every university in the registry.
 *
 * Deterministic on purpose: the same data appears on every machine and every
 * launch (no randomness), so a rehearsed demo never changes under the
 * presenter. Seeding only fills EMPTY tables — real user data is never
 * touched or duplicated.
 */
import { db, newId } from '@/lib/localdb';
import { computeIMGIPI, IMGIPIInputs } from '@/lib/imgIpi';
import { chunkText } from '@/lib/libraryIndex';
import { LITERATURE_LIBRARY, type LiteratureEntry } from '@/data/literatureLibrary';
import { LITERATURE_UPDATES_2026 } from '@/data/literatureUpdates2026';
import { academicYearStart } from '@/lib/academicYear';
import { COMPREHENSIVE_TASKS } from '@/components/mobility/StudentMobilityTracking';

export const HOME_ID = '54dfc8d0-8e29-4ef8-ace4-147df5c9557d';

/** Deterministic 0..1 from a string (FNV-style). */
function h01(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return ((h >>> 0) % 10000) / 10000;
}

const pick = <T,>(arr: T[], seed: string): T => arr[Math.floor(h01(seed) * arr.length) % arr.length];
// The demo narrative was authored with "today" = 20 June 2026. Every date is
// shifted by (now − that reference) at seed time, so the demo always reads
// as current: renewals due soon, recent meetings, this year's mobility.
const DEMO_REFERENCE = Date.UTC(2026, 5, 20, 10, 0, 0);
const SHIFT_MS = Math.max(0, Date.now() - DEMO_REFERENCE);
const iso = (y: number, m: number, d: number) =>
  new Date(Date.UTC(y, m - 1, d, 10, 0, 0) + SHIFT_MS).toISOString();
/** Whole academic years elapsed since the reference (2025-2026). */
const AY_SHIFT = Math.max(0, academicYearStart() - 2025);
/** Shift an authored academic-year label ("2025-2026") to the present. */
const ayLabel = (label: string) => {
  const [a, b] = label.split('-').map(Number);
  return `${a + AY_SHIFT}-${b + AY_SHIFT}`;
};

// The home institution's partner network for the demo (mix of Turkish and
// international, chosen for a realistic mid-size private university).
const HOME_PARTNERS: { id: string; status: string; since: number }[] = [
  { id: 'int-warsaw', status: 'accepted', since: 2021 },
  { id: 'int-bucharest', status: 'accepted', since: 2021 },
  { id: 'int-sofia', status: 'accepted', since: 2022 },
  { id: 'int-tirana', status: 'accepted', since: 2022 },
  { id: 'int-sarajevo', status: 'accepted', since: 2023 },
  { id: 'int-baku', status: 'accepted', since: 2022 },
  { id: 'int-alfarabi', status: 'accepted', since: 2023 },
  { id: 'int-jordan', status: 'accepted', since: 2023 },
  { id: 'int-cairo', status: 'accepted', since: 2024 },
  { id: 'tr-bahcesehir', status: 'accepted', since: 2022 },
  { id: 'int-charles', status: 'pending', since: 2025 },
  { id: 'int-groningen', status: 'pending', since: 2025 },
  { id: 'int-qatar', status: 'counter_proposed', since: 2025 },
  { id: 'int-lagos', status: 'draft', since: 2025 },
  { id: 'int-polimi', status: 'rejected', since: 2024 },
];

const SCOPES = [
  ['student_exchange', 'faculty_mobility'],
  ['student_exchange', 'joint_research'],
  ['student_exchange', 'faculty_mobility', 'joint_research'],
  ['student_exchange', 'dual_degree'],
];

const YEARS = ['2022-2023', '2023-2024', '2024-2025', '2025-2026'];
const PROGRAMS: ('erasmus' | 'bilateral' | 'exchange')[] = ['erasmus', 'bilateral', 'exchange'];

function demoClauses(mouId: string, initiator: string): Record<string, unknown>[] {
  return [
    {
      id: `${mouId}-c1`,
      title: 'Student Exchange',
      content:
        'Each party may nominate up to ten (10) students per academic year for exchange periods of one or two semesters, with tuition payable only to the home institution.',
      proposed_by: initiator,
    },
    {
      id: `${mouId}-c2`,
      title: 'Credit Recognition (ECTS)',
      content:
        'Credits earned at the host institution shall be recognized in accordance with ECTS, on the basis of a Learning Agreement signed prior to each exchange period.',
      proposed_by: initiator,
    },
  ];
}

async function seedHomeNetwork(): Promise<void> {
  const now = iso(2026, 6, 20);
  const mous: Record<string, unknown>[] = [];
  const mobility: Record<string, unknown>[] = [];
  const roi: Record<string, unknown>[] = [];
  const projects: Record<string, unknown>[] = [];
  const interactions: Record<string, unknown>[] = [];
  const research: Record<string, unknown>[] = [];
  const requests: Record<string, unknown>[] = [];
  const messages: Record<string, unknown>[] = [];

  for (const p of HOME_PARTNERS) {
    const mouId = `demo-mou-${p.id}`;
    const s = h01(mouId);
    mous.push({
      id: mouId,
      initiator_university_id: s > 0.5 ? HOME_ID : p.id,
      partner_university_id: s > 0.5 ? p.id : HOME_ID,
      status: p.status,
      cooperation_scope: pick(SCOPES, mouId),
      clauses: demoClauses(mouId, HOME_ID),
      created_at: iso(p.since, 3 + Math.floor(s * 8), 1 + Math.floor(s * 25)),
      updated_at: now,
    });

    if (p.status !== 'accepted') continue;

    // Mobility: active partners exchange students each year since signing.
    for (const year of YEARS) {
      const startYear = Number(year.slice(0, 4));
      if (startYear < p.since) continue;
      for (const direction of ['incoming', 'outgoing'] as const) {
        const seed = `${mouId}-${year}-${direction}`;
        const v = h01(seed);
        if (v < 0.2) continue; // not every partner sends both ways every year
        mobility.push({
          id: `demo-mob-${seed}`,
          university_id: HOME_ID,
          partner_university_id: p.id,
          department_id: null,
          program_type: pick(PROGRAMS, seed),
          direction,
          student_count: 2 + Math.floor(v * 9),
          academic_year: ayLabel(year),
          completion_status: year === '2025-2026' ? 'ongoing' : 'completed',
          created_at: iso(startYear, 9, 15),
        });
      }
    }

    // ROI per partnership-year.
    for (const year of [2023, 2024, 2025]) {
      if (year < p.since) continue;
      const seed = `${mouId}-roi-${year}`;
      const v = h01(seed);
      roi.push({
        id: `demo-roi-${seed}`,
        university_id: HOME_ID,
        partner_university_id: p.id,
        partnership_year: year + AY_SHIFT,
        student_exchange_count: 4 + Math.floor(v * 14),
        research_collaborations: Math.floor(v * 3),
        joint_publications: Math.floor(v * 5),
        grant_funding_usd: Math.floor(v * 90) * 1000,
        satisfaction_score: Math.round((3.2 + v * 1.6) * 10) / 10,
        created_at: iso(year, 12, 20),
      });
    }
  }

  // Joint projects with the strongest partners.
  const projectDefs: [string, string, string, string, number, number][] = [
    ['int-warsaw', 'Erasmus+ KA171 Mobility Consortium', 'mobility', 'active', 65, 42000],
    ['int-baku', 'Caspian Business Studies Dual Curriculum', 'academic', 'active', 40, 25000],
    ['int-jordan', 'Joint Summer School on Health Sciences', 'academic', 'completed', 100, 18000],
    ['int-alfarabi', 'Central Asia Student Recruitment Initiative', 'recruitment', 'active', 55, 30000],
    ['int-sofia', 'Balkan Digital Humanities Research Network', 'research', 'planning', 10, 60000],
  ];
  for (const [pid, name, type, status, progress, budget] of projectDefs) {
    projects.push({
      id: `demo-prj-${pid}`,
      university_id: HOME_ID,
      partner_university_id: pid,
      project_name: name,
      project_type: type,
      description: `${name} — joint initiative under the bilateral cooperation agreement.`,
      status,
      progress,
      start_date: iso(2025, 2, 1),
      end_date: iso(2026, 12, 31),
      budget_usd: budget,
      created_at: iso(2025, 1, 15),
      updated_at: now,
    });
  }

  // Interaction history for the two most active relationships.
  const interactionDefs: [string, string, string, string, string][] = [
    ['int-warsaw', 'Annual coordination meeting', 'meeting', 'completed', 'implementation'],
    ['int-warsaw', 'KA171 application planning call', 'video_call', 'completed', 'expansion'],
    ['int-charles', 'Initial partnership discussion', 'video_call', 'completed', 'negotiation'],
    ['int-charles', 'MOU draft review', 'email', 'in_progress', 'negotiation'],
    ['int-qatar', 'Counter-proposal discussion', 'meeting', 'scheduled', 'negotiation'],
  ];
  interactionDefs.forEach(([pid, title, type, status, stage], i) => {
    interactions.push({
      id: `demo-int-${pid}-${i}`,
      university_id: HOME_ID,
      partner_university_id: pid,
      title,
      interaction_type: type,
      status,
      stage,
      meeting_date: iso(2026, 1 + i, 10),
      discussion_notes: `${title} with the partner's international office.`,
      outcomes: status === 'completed' ? 'Action items agreed and recorded.' : null,
      goals: 'Advance the partnership to the next stage.',
      created_at: iso(2026, 1 + i, 10),
    });
  });

  // Research collaborations (drive the Analytics module).
  const researchDefs: [string, string, number, number][] = [
    ['int-warsaw', 'Comparative Study of Student Mobility Outcomes', 3, 45000],
    ['int-baku', 'Caspian Region Trade and Education Corridors', 2, 22000],
    ['int-jordan', 'Public Health Education in the Eastern Mediterranean', 4, 61000],
    ['int-alfarabi', 'Digital Transformation of University Administration', 1, 15000],
  ];
  for (const [pid, title, pubs, funding] of researchDefs) {
    research.push({
      id: `demo-res-${pid}`,
      university_id: HOME_ID,
      partner_university_id: pid,
      title,
      status: 'active',
      publications_count: pubs,
      funding_amount: funding,
      created_at: iso(2025, 5, 1),
    });
  }

  // A live inbox: incoming requests and messages.
  requests.push(
    {
      id: 'demo-req-1',
      from_university_id: 'int-indonesia',
      to_university_id: HOME_ID,
      request_type: 'partnership',
      subject: 'Exploring a student exchange agreement',
      message:
        'Universitas Indonesia is expanding its European and Turkish partner network and would welcome a conversation about a bilateral exchange agreement.',
      status: 'pending',
      priority: 'normal',
      created_at: iso(2026, 6, 12),
    },
    {
      id: 'demo-req-2',
      from_university_id: 'int-nazarbayev',
      to_university_id: HOME_ID,
      request_type: 'joint_research',
      subject: 'Joint application: Horizon Europe education call',
      message:
        'We are assembling a consortium for the upcoming Horizon Europe call on digital education and would like to include your institution.',
      status: 'pending',
      priority: 'high',
      created_at: iso(2026, 6, 18),
    }
  );
  messages.push({
    id: 'demo-msg-1',
    from_university_id: 'int-warsaw',
    to_university_id: HOME_ID,
    subject: 'Nomination deadline reminder',
    message: 'Kind reminder that spring semester nominations close on 15 October.',
    message_type: 'administrative',
    is_read: false,
    created_at: iso(2026, 6, 19),
  });

  await db.mous.bulkPut(mous as { id: string }[]);
  await db.mobility_records.bulkPut(mobility as { id: string }[]);
  await db.partner_roi.bulkPut(roi as { id: string }[]);
  await db.partner_projects.bulkPut(projects as { id: string }[]);
  await db.partnership_interactions.bulkPut(interactions as { id: string }[]);
  await db.research_collaborations.bulkPut(research as { id: string }[]);
  await db.partner_requests.bulkPut(requests as { id: string }[]);
  await db.partner_messages.bulkPut(messages as { id: string }[]);
}

/** A cross-network of MOUs among the other universities, so "Viewing as" any
 *  institution shows a living system rather than an empty one. */
async function seedCrossNetwork(): Promise<void> {
  const unis = (await db.universities.toArray()) as { id: string; internationalization_maturity?: string }[];
  const ids = unis.map((u) => u.id).filter((id) => id !== HOME_ID);
  const mous: Record<string, unknown>[] = [];
  for (const a of ids) {
    const links = 2 + Math.floor(h01('deg' + a) * 3); // 2-4 partners each
    for (let k = 0; k < links; k++) {
      const b = ids[Math.floor(h01(`${a}-link-${k}`) * ids.length) % ids.length];
      if (b === a) continue;
      const [x, y] = a < b ? [a, b] : [b, a];
      const mouId = `demo-net-${x}-${y}`;
      const v = h01(mouId);
      mous.push({
        id: mouId,
        initiator_university_id: x,
        partner_university_id: y,
        status: v < 0.75 ? 'accepted' : 'pending',
        cooperation_scope: pick(SCOPES, mouId),
        clauses: [],
        created_at: iso(2021 + Math.floor(v * 4), 1 + Math.floor(v * 11), 5),
        updated_at: iso(2026, 5, 1),
      });
    }
  }
  await db.mous.bulkPut(mous as { id: string }[]); // bulkPut dedupes on id
}

/** Baseline IMG/IPI assessment for every university, derived from its
 *  maturity tier with deterministic per-institution variation. */
async function seedAssessments(): Promise<void> {
  const unis = (await db.universities.toArray()) as {
    id: string;
    internationalization_maturity?: string;
  }[];
  const existing = new Set(
    ((await db.img_ipi_assessments.toArray()) as { university_id?: string }[]).map((a) =>
      String(a.university_id)
    )
  );

  const rows: Record<string, unknown>[] = [];
  for (const u of unis) {
    if (existing.has(u.id)) continue; // never overwrite a real assessment
    const v = h01('imgipi' + u.id);
    const tier = u.internationalization_maturity ?? 'low';

    let inputs: IMGIPIInputs;
    if (u.id === HOME_ID) {
      // The home institution's baseline narrative: a real, moderate-to-high
      // gap with clear, fixable digital-infrastructure deficits.
      inputs = {
        item1_daysToCandidates: 21,
        item2_platformCount: 3,
        item3_documentedProcess: false,
        item4_approvalDepartments: 5,
        item5_daysToSignedMOU: 95,
        item6_initiated: 24,
        item6_signed: 15,
        item7_purposeBuiltSoftware: false,
        item8_centralisedRecords: false,
        item9_mobilityTracking: true,
        item10_nationalIntegration: false,
        item11_dashboard: true,
        item12_toolCount: 2,
        lc1_strategyDocument: true,
        lc2_dedicatedOffice: true,
        lc3_budgetLine: false,
        item13_digitalComfort: 3.6,
        item14_aiFamiliarity: 3.1,
        item15_aiTrust: 3.0,
        item16_aiConcern: 3.2,
        item17_likelihoodOfUse: 4.1,
        surveyRespondents: 26,
        rfStdDev: 0.16,
      };
    } else if (tier === 'high') {
      inputs = {
        item1_daysToCandidates: 2 + Math.round(v * 8),
        item2_platformCount: 6 + Math.round(v * 3),
        item3_documentedProcess: true,
        item4_approvalDepartments: 2 + Math.round(v * 2),
        item5_daysToSignedMOU: 20 + Math.round(v * 40),
        item6_initiated: 30 + Math.round(v * 30),
        item6_signed: 26 + Math.round(v * 26),
        item7_purposeBuiltSoftware: v > 0.4,
        item8_centralisedRecords: true,
        item9_mobilityTracking: true,
        item10_nationalIntegration: v > 0.6,
        item11_dashboard: true,
        item12_toolCount: 4,
        lc1_strategyDocument: true,
        lc2_dedicatedOffice: true,
        lc3_budgetLine: true,
        item13_digitalComfort: 3.8 + v * 0.8,
        item14_aiFamiliarity: 3.4 + v * 0.8,
        item15_aiTrust: 3.2 + v * 0.8,
        item16_aiConcern: 2.4 + v * 0.6,
        item17_likelihoodOfUse: 4.0 + v * 0.7,
        surveyRespondents: 24 + Math.round(v * 30),
        rfStdDev: 0.14,
      };
    } else if (tier === 'medium') {
      inputs = {
        item1_daysToCandidates: 15 + Math.round(v * 30),
        item2_platformCount: 2 + Math.round(v * 3),
        item3_documentedProcess: v > 0.55,
        item4_approvalDepartments: 4 + Math.round(v * 3),
        item5_daysToSignedMOU: 75 + Math.round(v * 80),
        item6_initiated: 15 + Math.round(v * 20),
        item6_signed: 9 + Math.round(v * 12),
        item7_purposeBuiltSoftware: false,
        item8_centralisedRecords: v > 0.5,
        item9_mobilityTracking: v > 0.35,
        item10_nationalIntegration: false,
        item11_dashboard: v > 0.7,
        item12_toolCount: 2,
        lc1_strategyDocument: v > 0.3,
        lc2_dedicatedOffice: true,
        lc3_budgetLine: v > 0.55,
        item13_digitalComfort: 3.0 + v * 0.9,
        item14_aiFamiliarity: 2.6 + v * 0.9,
        item15_aiTrust: 2.5 + v * 0.9,
        item16_aiConcern: 3.0 + v * 0.8,
        item17_likelihoodOfUse: 3.2 + v * 0.9,
        surveyRespondents: 20 + Math.round(v * 15),
        rfStdDev: 0.17,
      };
    } else {
      inputs = {
        item1_daysToCandidates: 45 + Math.round(v * 90),
        item2_platformCount: Math.round(v * 2),
        item3_documentedProcess: false,
        item4_approvalDepartments: 6 + Math.round(v * 3),
        item5_daysToSignedMOU: 140 + Math.round(v * 120),
        item6_initiated: 8 + Math.round(v * 14),
        item6_signed: 3 + Math.round(v * 7),
        item7_purposeBuiltSoftware: false,
        item8_centralisedRecords: false,
        item9_mobilityTracking: v > 0.75,
        item10_nationalIntegration: false,
        item11_dashboard: false,
        item12_toolCount: v > 0.6 ? 1 : 0,
        lc1_strategyDocument: v > 0.7,
        lc2_dedicatedOffice: v > 0.25,
        lc3_budgetLine: v > 0.8,
        item13_digitalComfort: 2.4 + v * 0.9,
        item14_aiFamiliarity: 2.0 + v * 0.9,
        item15_aiTrust: 2.0 + v * 0.9,
        item16_aiConcern: 3.4 + v * 0.9,
        item17_likelihoodOfUse: 2.6 + v * 1.0,
        surveyRespondents: 20 + Math.round(v * 8),
        rfStdDev: 0.19,
      };
    }

    // Bound derived fields to valid ranges.
    inputs.item6_signed = Math.min(inputs.item6_signed, inputs.item6_initiated);
    const capped = (x: number) => Math.min(5, Math.round(x * 10) / 10);
    inputs.item13_digitalComfort = capped(inputs.item13_digitalComfort);
    inputs.item14_aiFamiliarity = capped(inputs.item14_aiFamiliarity);
    inputs.item15_aiTrust = capped(inputs.item15_aiTrust);
    inputs.item16_aiConcern = capped(inputs.item16_aiConcern);
    inputs.item17_likelihoodOfUse = capped(inputs.item17_likelihoodOfUse);

    rows.push({
      id: `demo-imgipi-${u.id}`,
      university_id: u.id,
      inputs,
      result: computeIMGIPI(inputs),
      created_at: iso(2026, 3, 3 + Math.floor(v * 20)),
    });
  }
  await db.img_ipi_assessments.bulkPut(rows as { id: string }[]);
}


/** Operational life for EVERY university in the network: each accepted
 *  cross-network MOU produces mobility, ROI and (for a subset) projects,
 *  research, interactions and inbox items on BOTH sides — so "Viewing as"
 *  any institution shows a fully populated system. Deterministic ids make
 *  this idempotent under bulkPut. */
async function seedCrossOperational(): Promise<void> {
  const mous = (await db.mous.filter((m) => String(m.id).startsWith('demo-net-')).toArray()) as Record<
    string,
    unknown
  >[];
  const mobility: Record<string, unknown>[] = [];
  const roi: Record<string, unknown>[] = [];
  const projects: Record<string, unknown>[] = [];
  const research: Record<string, unknown>[] = [];
  const interactions: Record<string, unknown>[] = [];
  const requests: Record<string, unknown>[] = [];
  const messages: Record<string, unknown>[] = [];

  const PROJECT_NAMES = [
    'Joint Summer School Programme',
    'Double Degree Feasibility Study',
    'Erasmus+ KA171 Mobility Project',
    'Joint Research Seed Fund',
    'Staff Training Week Exchange',
  ];
  const RESEARCH_TITLES = [
    'Comparative Higher Education Systems Study',
    'Sustainable Campus Operations Research',
    'Digital Learning Outcomes Analysis',
    'Regional Labour Market Alignment Study',
  ];

  for (const mou of mous) {
    if (mou.status !== 'accepted') continue;
    const a = String(mou.initiator_university_id);
    const b = String(mou.partner_university_id);
    const mouId = String(mou.id);
    const startYear = Math.max(2022, new Date(String(mou.created_at)).getUTCFullYear());

    for (const [self, other] of [
      [a, b],
      [b, a],
    ] as const) {
      // Mobility: both directions for the last two academic years.
      for (const year of YEARS) {
        if (Number(year.slice(0, 4)) < startYear) continue;
        for (const direction of ['incoming', 'outgoing'] as const) {
          const seed = `${mouId}-${self}-${year}-${direction}`;
          const v = h01(seed);
          if (v < 0.35) continue;
          mobility.push({
            id: `demo-xmob-${seed}`,
            university_id: self,
            partner_university_id: other,
            department_id: null,
            program_type: pick(PROGRAMS, seed),
            direction,
            student_count: 1 + Math.floor(v * 7),
            academic_year: ayLabel(year),
            completion_status: year === '2025-2026' ? 'ongoing' : 'completed',
            created_at: iso(Number(year.slice(0, 4)), 9, 20),
          });
        }
      }
      // ROI for the most recent full year.
      const rv = h01(`${mouId}-${self}-roi`);
      roi.push({
        id: `demo-xroi-${mouId}-${self}`,
        university_id: self,
        partner_university_id: other,
        partnership_year: 2025 + AY_SHIFT,
        student_exchange_count: 2 + Math.floor(rv * 10),
        research_collaborations: Math.floor(rv * 3),
        joint_publications: Math.floor(rv * 4),
        grant_funding_usd: Math.floor(rv * 60) * 1000,
        satisfaction_score: Math.round((3.0 + rv * 1.8) * 10) / 10,
        created_at: iso(2025, 12, 15),
      });
      // A subset get projects / research / an interaction on record.
      if (h01(`${mouId}-${self}-prj`) > 0.7) {
        const pv = h01(`${mouId}-${self}-prjv`);
        projects.push({
          id: `demo-xprj-${mouId}-${self}`,
          university_id: self,
          partner_university_id: other,
          project_name: pick(PROJECT_NAMES, `${mouId}-${self}`),
          project_type: 'academic',
          description: 'Joint initiative under the bilateral cooperation agreement.',
          status: pv > 0.5 ? 'active' : 'planning',
          progress: Math.floor(pv * 80),
          start_date: iso(2025, 3, 1),
          end_date: iso(2026, 12, 31),
          budget_usd: 10000 + Math.floor(pv * 40) * 1000,
          created_at: iso(2025, 2, 10),
          updated_at: iso(2026, 6, 1),
        });
      }
      if (h01(`${mouId}-${self}-res`) > 0.75) {
        const rv2 = h01(`${mouId}-${self}-resv`);
        research.push({
          id: `demo-xres-${mouId}-${self}`,
          university_id: self,
          partner_university_id: other,
          title: pick(RESEARCH_TITLES, `${mouId}-${self}`),
          status: 'active',
          publications_count: 1 + Math.floor(rv2 * 4),
          funding_amount: 8000 + Math.floor(rv2 * 50) * 1000,
          created_at: iso(2025, 5, 20),
        });
      }
      if (h01(`${mouId}-${self}-int`) > 0.8) {
        interactions.push({
          id: `demo-xint-${mouId}-${self}`,
          university_id: self,
          partner_university_id: other,
          title: 'Annual partnership review meeting',
          interaction_type: 'video_call',
          status: 'completed',
          stage: 'implementation',
          meeting_date: iso(2026, 4, 14),
          discussion_notes: 'Reviewed exchange numbers and agreed next-year nomination quotas.',
          outcomes: 'Quotas confirmed; joint activity calendar drafted.',
          goals: 'Maintain balanced two-way mobility.',
          created_at: iso(2026, 4, 14),
        });
      }
    }
  }

  // A small live inbox for every university.
  const unis = (await db.universities.toArray()) as { id: string; name: string }[];
  for (const u of unis) {
    if (u.id === HOME_ID) continue; // home inbox is richer, seeded separately
    const v = h01('inbox' + u.id);
    const from = unis[Math.floor(v * unis.length) % unis.length];
    if (from.id === u.id) continue;
    requests.push({
      id: `demo-xreq-${u.id}`,
      from_university_id: from.id,
      to_university_id: u.id,
      request_type: 'partnership',
      subject: 'Interest in a bilateral exchange agreement',
      message: `${from.name} would welcome a conversation about establishing a student exchange agreement.`,
      status: 'pending',
      priority: v > 0.6 ? 'high' : 'normal',
      created_at: iso(2026, 6, 1 + Math.floor(v * 25)),
    });
    messages.push({
      id: `demo-xmsg-${u.id}`,
      from_university_id: from.id,
      to_university_id: u.id,
      subject: 'Nomination period opening soon',
      message: 'Our spring nomination window opens next month — please confirm your coordinator contact.',
      message_type: 'administrative',
      is_read: v > 0.5,
      created_at: iso(2026, 6, 5 + Math.floor(v * 20)),
    });
  }

  await db.mobility_records.bulkPut(mobility as { id: string }[]);
  await db.partner_roi.bulkPut(roi as { id: string }[]);
  await db.partner_projects.bulkPut(projects as { id: string }[]);
  await db.research_collaborations.bulkPut(research as { id: string }[]);
  await db.partnership_interactions.bulkPut(interactions as { id: string }[]);
  await db.partner_requests.bulkPut(requests as { id: string }[]);
  await db.partner_messages.bulkPut(messages as { id: string }[]);
}

/** Pre-load the Data Library with realistic institutional documents so
 *  Ask AI and library search have content out of the box. */
async function seedLibrary(): Promise<void> {
  if (await db.library_documents.get('demo-handbook-partnership-handbook.md')) return;

  const DOCS: { title: string; filename: string; text: string }[] = [
    {
      title: 'International Partnership Handbook — İstanbul Nişantaşı University',
      filename: 'partnership-handbook.md',
      text: `International Partnership Handbook. İstanbul Nişantaşı University, International Relations Office, ${2026 + AY_SHIFT} edition.
Partner nominations: partner universities must submit student nominations by 15 May for the fall semester and 15 October for the spring semester. Late nominations are accepted only with written approval from the International Relations Office director.
Tuition policy: exchange students under a bilateral MOU or Erasmus+ agreement pay tuition only to their home institution. No tuition fees are charged by Nişantaşı to incoming exchange students.
Credit recognition: all exchange study is governed by a Learning Agreement signed before mobility begins. Credits are recognized using ECTS. A minimum of 30 ECTS per semester constitutes a full study load.
Language of instruction: exchange students may take courses in English from the approved English-medium course catalogue. A B2 level of English (or equivalent) is required; no TOEFL or IELTS certificate is required if the home university certifies the student's level.
Accommodation: the university does not guarantee dormitory placement for exchange students but provides a verified list of private housing providers and a buddy-programme contact within 48 hours of nomination acceptance.
Insurance and visas: incoming students must hold health insurance valid in Turkey for the entire mobility period and are responsible for obtaining a student visa before arrival. The office issues acceptance letters within 10 working days of complete nomination.
Contacts: International Relations Office, Maslak Campus. Erasmus institutional coordinator: erasmus@nisantasi.edu.tr. Bilateral agreements: partnerships@nisantasi.edu.tr.`,
    },
    {
      title: 'Erasmus+ KA171 Quick Reference Guide',
      filename: 'erasmus-ka171-guide.md',
      text: `Erasmus+ KA171 (International Credit Mobility) quick reference.
What it funds: student mobility for studies (2 to 12 months), student mobility for traineeships, staff mobility for teaching, and staff mobility for training between programme countries and partner countries.
Student grant rates: incoming students to Turkey receive a monthly grant of approximately 800 EUR plus a distance-based travel contribution between 275 and 820 EUR. Outgoing rates depend on the destination country group.
Staff mobility: teaching assignments require a minimum of 8 teaching hours per week. Staff mobility duration is typically 5 days plus travel.
Application windows: institutional applications are submitted to the National Agency in February each year. Inter-institutional agreements must be signed before any mobility begins.
Selection principles: transparent and documented selection criteria, equal treatment, and priority for participants with fewer opportunities. Selection results must be published and an appeals channel provided.
Reporting: participants must complete the EU Survey within 30 days of completing mobility. Institutions report through the Beneficiary Module.
Recognition: full academic recognition of satisfactorily completed mobility is mandatory, using ECTS and the Learning Agreement.`,
    },
    {
      title: `International Student Admission Requirements ${2026 + AY_SHIFT}`,
      filename: 'admission-requirements.txt',
      text: `International student admission requirements, ${2026 + AY_SHIFT} intake.
Undergraduate applicants must provide: a high school diploma (attested by apostille for Hague Convention countries, or Ministry of Foreign Affairs plus Turkish Consulate attestation otherwise), a complete official transcript, a valid passport copy, two biometric photographs, and a completed application form.
Diploma equivalency: a Denklik (equivalency) certificate from the Turkish Ministry of National Education is required before final registration. Applications can be started online through the e-Denklik system and typically take 4 to 12 weeks.
Language requirements: programmes taught in Turkish require TÖMER C1 or completion of the university's Turkish preparatory year. Programmes taught in English require B2 proficiency, demonstrated by TOEFL iBT 72, IELTS 5.5 (specific programmes may require higher), or the university's own English proficiency examination.
Application deadlines: early admission closes 30 April ${2026 + AY_SHIFT}; regular admission closes 31 July ${2026 + AY_SHIFT}; late applications are considered until 5 September ${2026 + AY_SHIFT} subject to quota availability.
Tuition deposits: admitted students confirm their place with a 500 USD deposit, deducted from first-semester tuition. The deposit is refundable only if a student visa is refused, upon presentation of the refusal letter.
Scholarships: merit scholarships between 25 and 100 percent of tuition are available based on academic standing; applications are automatic with admission. Sibling and early-payment discounts cannot be combined with merit scholarships above 50 percent.
Residence permits: after arrival, students must apply for a student residence permit (ikamet) within 30 days through e-ikamet, with university enrollment certificate and valid health insurance.`,
    },
  ];

  const now = iso(2026, 5, 10);
  for (const doc of DOCS) {
    const docId = `demo-handbook-${doc.filename}`;
    const chunks = chunkText(doc.text);
    await db.library_documents.add({
      id: docId,
      title: doc.title,
      filename: doc.filename,
      filetype: doc.filename.split('.').pop()?.toUpperCase() ?? 'MD',
      size: doc.text.length,
      university_id: HOME_ID,
      chunk_count: chunks.length,
      created_at: now,
    });
    await db.library_chunks.bulkAdd(
      chunks.map((text, seq) => ({ id: `${docId}-${seq}`, document_id: docId, seq, text }))
    );
    await db.storage_files.put({
      id: `library/${docId}/${doc.filename}`,
      bucket: 'library',
      path: `${docId}/${doc.filename}`,
      blob: new Blob([doc.text], { type: 'text/plain' }),
      created_at: now,
    });
  }
}


/** A knowledge brief for EVERY university, generated from its structured
 *  data and baseline assessment, ingested into the Data Library — so
 *  library search and Ask IRIS can answer questions about any institution. */
// ── Sample student mobility applications + document tracking (v7) ─────────
// Twelve outgoing students spread across every mobility stage, so the
// Student Mobility Tracking screen and Documentation > Student Tracking
// never open empty in the demo. Dates are relative to the seed day.
type MobilityStage = 'applied' | 'pre_departure' | 'pre_arrival' | 'arrival' | 'during' | 'post' | 'completed';

const SAMPLE_STUDENTS: {
  key: string; name: string; host: string; program: string; semester: string;
  stage: MobilityStage; startIn: number; months: number; done: number; note: string;
}[] = [
  { key: 'elif', name: 'Elif Yıldız', host: 'int-warsaw', program: 'erasmus', semester: 'fall', stage: 'applied', startIn: 230, months: 5, done: 0.15, note: 'Application received. Waiting on transcript from the registrar.' },
  { key: 'mert', name: 'Mert Aydın', host: 'int-sofia', program: 'erasmus', semester: 'spring', stage: 'pre_departure', startIn: 75, months: 5, done: 0.35, note: 'Nominated. Learning Agreement in draft with the host coordinator.' },
  { key: 'zeynep', name: 'Zeynep Kaya', host: 'int-bucharest', program: 'erasmus', semester: 'spring', stage: 'pre_departure', startIn: 60, months: 5, done: 0.55, note: 'Language certificate submitted. Grant agreement to be signed.' },
  { key: 'can', name: 'Can Demir', host: 'int-jordan', program: 'bilateral', semester: 'spring', stage: 'pre_departure', startIn: 45, months: 5, done: 0.75, note: 'Visa appointment booked. Insurance quote pending.' },
  { key: 'ayse', name: 'Ayşe Çelik', host: 'int-sarajevo', program: 'erasmus', semester: 'spring', stage: 'pre_arrival', startIn: 18, months: 5, done: 0.92, note: 'Visa approved. Flight and dorm confirmed. Pre-departure briefing next week.' },
  { key: 'yusuf', name: 'Yusuf Arslan', host: 'int-baku', program: 'bilateral', semester: 'spring', stage: 'pre_arrival', startIn: 9, months: 5, done: 0.97, note: 'All documents in. Airport pickup arranged by host buddy programme.' },
  { key: 'selin', name: 'Selin Öztürk', host: 'int-tirana', program: 'erasmus', semester: 'fall', stage: 'arrival', startIn: -6, months: 5, done: 0.4, note: 'Arrived safely. Residence permit appointment on Monday.' },
  { key: 'emre', name: 'Emre Şahin', host: 'int-alfarabi', program: 'internship', semester: 'fall', stage: 'arrival', startIn: -12, months: 3, done: 0.7, note: 'Certificate of arrival sent. Local SIM and bank account sorted.' },
  { key: 'deniz', name: 'Deniz Koç', host: 'int-warsaw', program: 'erasmus', semester: 'fall', stage: 'during', startIn: -80, months: 5, done: 0.5, note: 'Learning Agreement changes approved. Mid-term check-in done.' },
  { key: 'buse', name: 'Buse Erdoğan', host: 'int-cairo', program: 'bilateral', semester: 'full-year', stage: 'during', startIn: -100, months: 10, done: 0.3, note: 'Settled in. Asked for help with course registration for spring.' },
  { key: 'kerem', name: 'Kerem Polat', host: 'int-bucharest', program: 'summer', semester: 'fall', stage: 'post', startIn: -120, months: 3, done: 0.45, note: 'Back home. Waiting on host transcript for credit recognition.' },
  { key: 'irem', name: 'İrem Aksoy', host: 'int-sofia', program: 'erasmus', semester: 'spring', stage: 'completed', startIn: -300, months: 5, done: 1, note: 'Credits recognised. Final report and survey submitted.' },
];

/** Share of each phase complete, by stage (before, during, after). */
function stageProgress(stage: MobilityStage, done: number): [number, number, number] {
  switch (stage) {
    case 'applied': return [done, 0, 0];
    case 'pre_departure': return [done, 0, 0];
    case 'pre_arrival': return [done, 0, 0];
    case 'arrival': return [1, done * 0.4, 0];
    case 'during': return [1, 0.4 + done * 0.5, 0];
    case 'post': return [1, 1, done];
    default: return [1, 1, 1];
  }
}

async function seedStudentMobility(): Promise<void> {
  const DAY = 86400000;
  const now = Date.now();
  const at = (days: number) => new Date(now + days * DAY).toISOString();
  const ay = `${academicYearStart()}-${academicYearStart() + 1}`;
  const nextAy = `${academicYearStart() + 1}-${academicYearStart() + 2}`;
  const apps: Record<string, unknown>[] = [];
  const tasks: Record<string, unknown>[] = [];

  SAMPLE_STUDENTS.forEach((s, i) => {
    const id = `demo-app-${s.key}`;
    const endIn = s.startIn + Math.round(s.months * 30.4);
    const status =
      s.stage === 'applied' ? 'pending'
      : s.stage === 'completed' ? 'completed'
      : s.stage === 'pre_departure' || s.stage === 'pre_arrival' ? 'accepted'
      : 'in_progress';
    apps.push({
      id,
      university_id: HOME_ID,
      host_university_id: s.host,
      student_name: s.name,
      student_email: `${s.key}.${i + 1}@student.example.edu`,
      student_id_number: `2023${String(1040 + i * 37).padStart(5, '0')}`,
      program_type: s.program,
      academic_year: s.startIn > 200 ? nextAy : ay,
      semester: s.semester,
      status,
      application_date: at(Math.min(s.startIn - 120, -5)),
      start_date: at(s.startIn),
      end_date: at(endIn),
      notes: s.note,
      created_at: at(Math.min(s.startIn - 120, -5)),
      updated_at: at(-1),
    });

    const share = stageProgress(s.stage, s.done);
    let order = 0;
    (['before', 'during', 'after'] as const).forEach((phase, pi) => {
      const list = COMPREHENSIVE_TASKS[phase];
      const doneCount = Math.round(list.length * share[pi]);
      list.forEach((t, ti) => {
        const isDone = ti < doneCount;
        // Spread due dates across the phase window.
        const due =
          phase === 'before' ? s.startIn - 90 + Math.round((ti / list.length) * 85)
          : phase === 'during' ? s.startIn + Math.round((ti / list.length) * (endIn - s.startIn))
          : endIn + 5 + ti * 4;
        tasks.push({
          id: `${id}-t${order}`,
          application_id: id,
          task_name: t.task_name,
          description: t.description,
          phase,
          sort_order: order++,
          requires_document: t.requires_document,
          is_completed: isDone,
          due_date: at(due).slice(0, 10),
          completed_at: isDone ? at(Math.min(due, -1)) : null,
          document_url: null,
          document_name: null,
          created_at: at(Math.min(s.startIn - 120, -5)),
        });
      });
    });
  });

  await db.student_applications.bulkPut(apps);
  await db.mobility_tasks.bulkPut(tasks);
}

const SAMPLE_DOC_STUDENTS: {
  key: string; name: string; country: string; edu: string; stage: string; degree: string;
  status: string; note: string; items: [string, string, string][];
}[] = [
  { key: 'ahmed', name: 'Ahmed Raza', country: 'Pakistan', edu: 'cambridge', stage: 'new_admission', degree: 'bachelors', status: 'in_review', note: 'A-level certificates need IBCC equivalence stamp.',
    items: [['Passport copy', 'Identity', 'verified'], ['A-level certificate', 'Academic', 'submitted'], ['IBCC equivalence', 'Academic', 'pending'], ['Turkish Consulate attestation', 'Legalization', 'pending'], ['Photo (biometric)', 'Identity', 'verified']] },
  { key: 'chioma', name: 'Chioma Okafor', country: 'Nigeria', edu: 'waec', stage: 'new_admission', degree: 'bachelors', status: 'incomplete', note: 'WAEC scratch card PIN missing for online check.',
    items: [['Passport copy', 'Identity', 'verified'], ['WAEC result', 'Academic', 'rejected'], ['Birth certificate', 'Identity', 'submitted'], ['Bank statement', 'Financial', 'pending']] },
  { key: 'aigerim', name: 'Aigerim Nurlanovna', country: 'Kazakhstan', edu: 'national', stage: 'transfer_in', degree: 'bachelors', status: 'in_review', note: 'Course matching for 48 ECTS under review by the faculty.',
    items: [['Transcript (apostilled)', 'Academic', 'verified'], ['Course descriptions', 'Academic', 'submitted'], ['Good standing letter', 'Academic', 'submitted'], ['Passport copy', 'Identity', 'verified']] },
  { key: 'omar', name: 'Omar Haddad', country: 'Jordan', edu: 'national', stage: 'enrolled', degree: 'masters', status: 'verified', note: 'All documents verified. Residence permit renewed.',
    items: [['Bachelor diploma (apostilled)', 'Academic', 'verified'], ['Transcript', 'Academic', 'verified'], ['YÖK recognition', 'Legalization', 'verified'], ['Residence permit', 'Legal', 'verified']] },
  { key: 'farah', name: 'Farah Siddiqui', country: 'India', edu: 'cbse', stage: 'freeze', degree: 'bachelors', status: 'in_review', note: 'Freeze request for medical reasons, one semester.',
    items: [['Freeze petition', 'Administrative', 'submitted'], ['Medical report', 'Health', 'submitted'], ['Advisor approval', 'Academic', 'pending']] },
  { key: 'yerlan', name: 'Yerlan Abenov', country: 'Uzbekistan', edu: 'national', stage: 'unfreeze', degree: 'masters', status: 'verified', note: 'Returning for spring. Fees cleared.',
    items: [['Return petition', 'Administrative', 'verified'], ['Fee clearance', 'Financial', 'verified'], ['Updated passport copy', 'Identity', 'verified']] },
  { key: 'mariam', name: 'Mariam Hassan', country: 'Egypt', edu: 'national', stage: 'transfer_out', degree: 'bachelors', status: 'in_review', note: 'Transferring to a partner university; transcript requested.',
    items: [['Transfer request', 'Administrative', 'verified'], ['Official transcript', 'Academic', 'pending'], ['Library clearance', 'Administrative', 'submitted']] },
  { key: 'reza', name: 'Reza Karimi', country: 'Iran', edu: 'national', stage: 'new_admission', degree: 'phd', status: 'incomplete', note: 'Master diploma needs Ministry of Science stamp.',
    items: [['Master diploma', 'Academic', 'rejected'], ['Research proposal', 'Academic', 'submitted'], ['Two reference letters', 'Academic', 'verified'], ['English certificate (IELTS)', 'Language', 'verified']] },
];

async function seedStudentDocuments(): Promise<void> {
  const DAY = 86400000;
  const docs: Record<string, unknown>[] = [];
  const items: Record<string, unknown>[] = [];
  SAMPLE_DOC_STUDENTS.forEach((s, i) => {
    const id = `demo-sdoc-${s.key}`;
    const created = new Date(Date.now() - (4 + i * 6) * DAY).toISOString();
    docs.push({
      id,
      university_id: HOME_ID,
      student_name: s.name,
      student_email: `${s.key}@applicant.example.com`,
      student_id_number: s.stage === 'new_admission' ? null : `2024${String(2210 + i * 53).padStart(5, '0')}`,
      country_of_origin: s.country,
      education_system: s.edu,
      stage: s.stage,
      degree_level: s.degree,
      status: s.status,
      notes: s.note,
      created_at: created,
      updated_at: created,
    });
    s.items.forEach(([name, category, status], j) => {
      items.push({
        id: `${id}-i${j}`,
        student_document_id: id,
        document_name: name,
        document_category: category,
        status,
        document_url: null,
        stamps_verified: status === 'verified' && /apostill|attestation|YÖK|stamp/i.test(name) ? ['Apostille'] : null,
        verification_notes: status === 'rejected' ? 'Missing official stamp. Ask the student to resubmit.' : null,
        created_at: created,
        updated_at: created,
      });
    });
  });
  await db.student_documents.bulkPut(docs);
  await db.student_document_items.bulkPut(items);
}

async function seedUniversityBriefs(): Promise<void> {
  const unis = (await db.universities.toArray()) as Record<string, unknown>[];
  const assessments = (await db.img_ipi_assessments.toArray()) as Record<string, unknown>[];
  const mous = (await db.mous.toArray()) as Record<string, unknown>[];
  const latestFor = new Map<string, Record<string, unknown>>();
  for (const a of assessments) {
    const uid = String(a.university_id);
    const prev = latestFor.get(uid);
    if (!prev || String(a.created_at) > String(prev.created_at)) latestFor.set(uid, a);
  }
  const nameOf = new Map(unis.map((u) => [String(u.id), String(u.name)]));

  const rows: Record<string, unknown>[] = [];
  const chunkRows: Record<string, unknown>[] = [];
  const now = iso(2026, 6, 25);

  for (const u of unis) {
    const uid = String(u.id);
    const partners = mous
      .filter(
        (m) =>
          m.status === 'accepted' &&
          (m.initiator_university_id === uid || m.partner_university_id === uid)
      )
      .map((m) =>
        nameOf.get(
          String(m.initiator_university_id === uid ? m.partner_university_id : m.initiator_university_id)
        )
      )
      .filter(Boolean);
    const a = latestFor.get(uid) as { result?: { img: number; imgBand: string; ipi: number; ipiBand: string; profile: { title: string }; gaps: { dimension: string; irisModule: string }[] } } | undefined;
    const strengths = Array.isArray(u.research_strengths) ? (u.research_strengths as string[]) : [];

    const text = [
      `${u.name} — institutional knowledge brief.`,
      `${u.name} is a ${u.type} university located in ${u.country} (${u.region} region)${u.founded_year ? `, founded in ${u.founded_year}` : ''}. It is a ${u.size}-size institution with ${u.internationalization_maturity} internationalization maturity${u.website ? `. Official website: ${u.website}` : ''}.`,
      strengths.length
        ? `Research and academic strengths: ${strengths.join(', ')}. These fields are the institution's primary anchors for joint programmes, co-supervised research and academic exchange.`
        : `No research strengths are recorded for this institution yet.`,
      partners.length
        ? `Active partnership network: ${partners.length} signed agreement${partners.length === 1 ? '' : 's'}, including ${partners.slice(0, 6).join(', ')}${partners.length > 6 ? ' and others' : ''}. Cooperation typically covers student exchange, faculty mobility and joint research.`
        : `The institution currently has no signed partnership agreements recorded in the network.`,
      a?.result
        ? `Internationalization diagnostics: the latest IMG/IPI assessment measured IMG ${a.result.img.toFixed(3)} (${a.result.imgBand} gap) and IPI ${a.result.ipi.toFixed(3)} (${a.result.ipiBand} potential). Institutional profile: ${a.result.profile.title}. ${a.result.gaps.length ? `Priority gaps: ${a.result.gaps.map((g) => g.dimension).join(', ')} — addressable through ${a.result.gaps[0].irisModule}.` : 'No significant gaps diagnosed.'}`
        : `No IMG/IPI assessment is on file for this institution.`,
      u.educational_union === 'Erasmus+'
        ? `The institution participates in Erasmus+, which provides the standard framework for funded mobility and inter-institutional agreements.`
        : '',
    ]
      .filter(Boolean)
      .join(' ');

    const docId = `demo-brief-${uid}`;
    const chunks = chunkText(text);
    rows.push({
      id: docId,
      title: `${u.name} — Institutional Brief`,
      filename: `${uid}-brief.md`,
      filetype: 'MD',
      size: text.length,
      university_id: uid,
      chunk_count: chunks.length,
      created_at: now,
    });
    chunks.forEach((t, seq) => chunkRows.push({ id: `${docId}-${seq}`, document_id: docId, seq, text: t }));
  }

  await db.library_documents.bulkPut(rows as { id: string }[]);
  await db.library_chunks.bulkPut(chunkRows as { id: string }[]);
}

/** Curated open-access literature on internationalization of higher education
 *  and international office practice, ingested into the Data Library — so
 *  library search and Ask IRIS can answer questions from the scholarly and
 *  policy record, not just institutional data. */
async function seedLiterature(
  entries: LiteratureEntry[] = LITERATURE_LIBRARY,
  createdAt: string = iso(2026, 7, 1)
): Promise<void> {
  const rows: Record<string, unknown>[] = [];
  const chunkRows: Record<string, unknown>[] = [];
  const now = createdAt;

  for (const entry of entries) {
    const text = `${entry.title} (${entry.authors}, ${entry.year}). ${entry.source}. ${entry.access}. ${entry.summary}${entry.url ? ' Available at: ' + entry.url : ''}`;
    const docId = `lit-${entry.id}`;
    const chunks = chunkText(text);
    rows.push({
      id: docId,
      title: `${entry.title} (${entry.authors}, ${entry.year})`,
      filename: `${entry.id}.md`,
      filetype: 'MD',
      size: text.length,
      university_id: null,
      chunk_count: chunks.length,
      created_at: now,
    });
    chunks.forEach((t, seq) => chunkRows.push({ id: `${docId}-${seq}`, document_id: docId, seq, text: t }));
  }

  await db.library_documents.bulkPut(rows as { id: string }[]);
  await db.library_chunks.bulkPut(chunkRows as { id: string }[]);
}


// ---------------------------------------------------------------------------
// Freshness: demo records are re-dated when they grow stale, so the agenda,
// renewals and "this year" figures always read as current. Only rows created
// by this generator (ids prefixed "demo-") are touched — never user data.
// ---------------------------------------------------------------------------
const DEMO_TABLES = [
  'mous',
  'mobility_records',
  'partner_roi',
  'partner_projects',
  'partnership_interactions',
  'research_collaborations',
  'partner_requests',
  'partner_messages',
  'img_ipi_assessments',
  'student_applications',
  'mobility_tasks',
  'student_documents',
  'student_document_items',
] as const;
const LEGACY_HANDBOOK_FILES = new Set([
  'partnership-handbook.md',
  'erasmus-ka171-guide.md',
  'admission-requirements-2026.txt',
  'admission-requirements.txt',
]);
const REFRESH_AFTER_MS = 60 * 24 * 60 * 60 * 1000;
const FRESHNESS_MARKER = 'iris-demo-seed-v5';

async function clearDemoRecords(): Promise<void> {
  for (const name of DEMO_TABLES) {
    await db[name].filter((r) => String(r.id).startsWith('demo-')).delete();
  }
  const docs = await db.library_documents
    .filter(
      (d) =>
        String(d.id).startsWith('demo-') ||
        (d.university_id === HOME_ID && LEGACY_HANDBOOK_FILES.has(String(d.filename)))
    )
    .toArray();
  const ids = new Set(docs.map((d) => String(d.id)));
  await db.library_chunks.filter((c) => ids.has(String(c.document_id))).delete();
  await db.storage_files
    .filter((f) => f.bucket === 'library' && ids.has(f.path.split('/')[0]))
    .delete();
  await db.library_documents.bulkDelete([...ids]);
  await db.ai_evaluations.bulkDelete(['iris-demo-seed-v2', 'iris-demo-seed-v3', FRESHNESS_MARKER]);
}

/** Re-date the whole demo dataset to today (Settings → "Refresh demo data"). */
export async function resetDemoData(): Promise<void> {
  await clearDemoRecords();
  await ensureDemoData();
}

/** Idempotent entry point — fills only what is missing, never user data. */
export async function ensureDemoData(): Promise<void> {
  const freshness = await db.ai_evaluations.get(FRESHNESS_MARKER);
  const stale =
    !freshness || Date.now() - Date.parse(String(freshness.created_at)) > REFRESH_AFTER_MS;
  if (stale) await clearDemoRecords();

  if (!(await db.mous.get('demo-mou-int-warsaw'))) {
    await seedHomeNetwork();
    await seedCrossNetwork();
  }
  await seedAssessments(); // per-university check inside
  // v2 expansion: operational data for the whole network + library preload.
  // Marker row keeps this cheap on every startup; bulkPut with deterministic
  // ids makes a re-run harmless anyway.
  const marker = await db.ai_evaluations.get('iris-demo-seed-v2');
  if (!marker) {
    await seedCrossOperational();
    await seedLibrary();
    await db.ai_evaluations.put({
      id: 'iris-demo-seed-v2',
      university_id: 'system',
      evaluation_type: 'seed-marker',
      evaluation_data: { version: 2 },
      created_at: new Date().toISOString(),
      expires_at: '2099-01-01T00:00:00Z',
    });
  }
  // v3: per-university knowledge briefs in the Data Library.
  const marker3 = await db.ai_evaluations.get('iris-demo-seed-v3');
  if (!marker3) {
    await seedUniversityBriefs();
    await db.ai_evaluations.put({
      id: 'iris-demo-seed-v3',
      university_id: 'system',
      evaluation_type: 'seed-marker',
      evaluation_data: { version: 3 },
      created_at: new Date().toISOString(),
      expires_at: '2099-01-01T00:00:00Z',
    });
  }
  // v4: curated open-access literature knowledge base in the Data Library.
  const marker4 = await db.ai_evaluations.get('iris-demo-seed-v4');
  if (!marker4) {
    await seedLiterature();
    await db.ai_evaluations.put({
      id: 'iris-demo-seed-v4',
      university_id: 'system',
      evaluation_type: 'seed-marker',
      evaluation_data: { version: 4 },
      created_at: new Date().toISOString(),
      expires_at: '2099-01-01T00:00:00Z',
    });
  }
  // v6: verified 2025–2026 policy and data developments (visa rules, caps,
  // Erasmus+ futures, national strategies) in the same literature format.
  const marker6 = await db.ai_evaluations.get('iris-demo-seed-v6');
  if (!marker6) {
    await seedLiterature(LITERATURE_UPDATES_2026, iso(2026, 11, 18));
    await db.ai_evaluations.put({
      id: 'iris-demo-seed-v6',
      university_id: 'system',
      evaluation_type: 'seed-marker',
      evaluation_data: { version: 6 },
      created_at: new Date().toISOString(),
      expires_at: '2099-01-01T00:00:00Z',
    });
  }
  // v7: sample student mobility applications and document tracking.
  if (!(await db.student_applications.get('demo-app-elif'))) {
    await seedStudentMobility();
    await seedStudentDocuments();
  }
  if (stale) {
    await db.ai_evaluations.put({
      id: FRESHNESS_MARKER,
      university_id: 'system',
      evaluation_type: 'seed-marker',
      evaluation_data: { version: 5, reference: new Date().toISOString() },
      created_at: new Date().toISOString(),
      expires_at: '2099-01-01T00:00:00Z',
    });
  }
}
