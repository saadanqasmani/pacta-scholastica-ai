/**
 * Otto's actions: turn a request in Ask Otto into a proposed change to
 * IRIS, shown to the user as a card to check, edit and confirm. Nothing is
 * written until the user presses Save.
 *
 * Actions:
 * - draft an MOU with a partner (saved as a draft MOU, editable later in
 *   MOU Management);
 * - add or update a mobility record (incoming or outgoing students);
 * - draft a learning agreement for a student going abroad (saved as a
 *   draft learning agreement, and downloadable as a Word document);
 * - add a university to the IRIS network;
 * - send a partnership request to a university (adding it first when it
 *   is not in IRIS yet).
 * Sending email is not built yet: Otto says so instead of pretending.
 *
 * The request is read with plain rules, so it works offline and does
 * the same thing every time. Anything it could not read is left for the
 * user to fill in on the card.
 */
import { db, ensureSeeded } from '@/lib/localdb';
import { supabase } from '@/integrations/supabase/client';
import { namedUniversities } from '@/lib/localEngine';
import { academicYearLabel, academicYearStart } from '@/lib/academicYear';
import { detectLang } from '@/lib/brain';
import { suggestTerms } from '@/lib/matchmaker';
import type { IMGIPIResult } from '@/lib/imgIpi';

async function latestResult(universityId: string): Promise<IMGIPIResult | null> {
  const rows = (await db.img_ipi_assessments.where('university_id').equals(universityId).toArray()) as { result?: IMGIPIResult; created_at: string }[];
  rows.sort((a, b) => String(b.created_at).localeCompare(String(a.created_at)));
  return rows.find((r) => r.result)?.result ?? null;
}

type Row = Record<string, unknown>;
type Lang = 'en' | 'tr';

export const MOU_SCOPES: { id: string; en: string; tr: string; words: RegExp }[] = [
  { id: 'student_exchange', en: 'Student exchange', tr: 'Öğrenci değişimi', words: /student|öğrenci|erasmus|exchange|değişim/i },
  { id: 'faculty_exchange', en: 'Staff and faculty exchange', tr: 'Personel ve akademisyen değişimi', words: /staff|faculty|lecturer|academic exchange|personel|akademisyen|öğretim/i },
  { id: 'joint_research', en: 'Joint research', tr: 'Ortak araştırma', words: /research|araştırma/i },
  { id: 'joint_degree', en: 'Joint or double degree', tr: 'Ortak veya çift diploma', words: /joint degree|double degree|dual degree|çift diploma|ortak diploma/i },
  { id: 'summer_school', en: 'Summer school', tr: 'Yaz okulu', words: /summer school|yaz okulu/i },
  { id: 'conferences', en: 'Conferences and events', tr: 'Konferans ve etkinlikler', words: /conference|symposium|event|konferans|sempozyum|etkinlik/i },
  { id: 'publications', en: 'Joint publications', tr: 'Ortak yayınlar', words: /publication|journal|paper|yayın/i },
  { id: 'resource_sharing', en: 'Resource sharing', tr: 'Kaynak paylaşımı', words: /resource|library|lab|facilit|kaynak|kütüphane|laboratuvar/i },
];

export interface MouProposal {
  kind: 'mou';
  lang: Lang;
  homeId: string;
  homeName: string;
  partnerId: string | null;
  partnerName: string;
  scopes: string[];
  years: number;
  studentsPerYear: number;
  /** Set when the terms were sized from both sides' IMG/IPI (a suggestion, not validated). */
  suggested?: { capacity: number; review: 'annual' | 'mid-term' };
}

export interface MobilityProposal {
  kind: 'mobility';
  lang: Lang;
  mode: 'add' | 'update';
  homeId: string;
  homeName: string;
  partnerId: string | null;
  partnerName: string;
  direction: 'incoming' | 'outgoing';
  count: number | null;
  program: 'erasmus' | 'bilateral' | 'exchange';
  year: string;
  /** For updates: the record being changed and its current count. */
  existingId?: string;
  existingCount?: number;
  /** For adds: an existing record for the same partner, year and direction. */
  sameKeyCount?: number;
}

export interface CourseRow {
  home: string;
  homeEcts: number | null;
  host: string;
  hostEcts: number | null;
}

export interface LearningAgreementProposal {
  kind: 'learning_agreement';
  lang: Lang;
  homeId: string;
  homeName: string;
  student: string;
  hostId: string | null;
  hostName: string;
  period: string;
  courses: CourseRow[];
}

export interface AddUniversityProposal {
  kind: 'add_university';
  lang: Lang;
  homeId: string;
  homeName: string;
  name: string;
  country: string;
  city: string;
  website: string;
  /** Also send this university a partnership request once it is added. */
  alsoRequest: boolean;
  scopes: string[];
}

export interface PartnerRequestProposal {
  kind: 'partner_request';
  lang: Lang;
  homeId: string;
  homeName: string;
  partnerId: string | null;
  partnerName: string;
  scopes: string[];
  /** The formal letter that goes with the request (editable). */
  note: string;
  /** True while the letter is Otto's own draft, so it follows partner and scope changes. */
  letterAuto?: boolean;
}

export type OttoProposal = MouProposal | MobilityProposal | LearningAgreementProposal | AddUniversityProposal | PartnerRequestProposal;

// ---------------------------------------------------------------------------
// Detecting a request
// ---------------------------------------------------------------------------

const DO = /\b(draft|create|write|prepare|make|generate|set up|start|new|build|design|compose)\b|hazırla|oluştur|yaz\b|taslak/i;
const LOG = /\b(log|add|record|register|enter|put in|update|change|correct|fix|set|edit|adjust)\b|ekle|kaydet|güncelle|düzelt|gir\b/i;

export type ActionKind = OttoProposal['kind'];

/** Which action, if any, the message asks Otto to carry out. */
export function detectAction(text: string): ActionKind | null {
  const q = text.toLocaleLowerCase('en-US');
  if (/learning agreement|öğrenim anlaşması|öğrenme anlaşması|ders eşleştirme/.test(q) && (DO.test(q) || /\bfor\b|için/.test(q))) {
    return 'learning_agreement';
  }
  if (/\b(mou|memorandum|cooperation agreement|partnership agreement|exchange agreement)\b|mutabakat|işbirliği anlaşması/.test(q) && DO.test(q)) {
    return 'mou';
  }
  const studentsWord = /\bstudents?\b|öğrenci/.test(q);
  const directionWord = /\b(incoming|outgoing|coming in|going out|arriving|leaving|sent|sending|received|receiving)\b|gelen|giden/.test(q);
  if (studentsWord && directionWord && (LOG.test(q) || /^\s*\d+\s/.test(q))) return 'mobility';
  if (/\bmobility (record|entry|log)\b|hareketlilik kaydı/.test(q) && LOG.test(q)) return 'mobility';
  if (PARTNER_ASK.test(q)) return 'partner_request';
  if (/\b(add|register|create|put|include|onboard)\b|ekle|kaydet/.test(q) && UNI_WORD.test(q)) return 'add_university';
  return null;
}

const PARTNER_ASK =
  /\b(partner (up )?with|partnership (with|request|proposal)|start a partnership|become partners|propose a partnership|send (a |an |them an? )?(partner(ship)?|mou|cooperation|collaboration) (request|proposal)|(mou|cooperation) (request|proposal) to|request an? (mou|partnership)|reach out to)\b|ortaklık (kur|teklif|talebi|isteği)|ortak ol|mou (talebi|isteği)/;
const UNI_WORD = /\b(universit(y|ies|é|ät|à|ad)|college|institute|polytechnic|school of|academy|hochschule)\b|üniversite|enstitü/;

/** Whether the message asks Otto to send an email (not built yet). */
export function wantsEmail(text: string): boolean {
  return /\b(e-?mail|mail (them|him|her|it)|send (them |him |her )?an? (e-?mail|mail))\b|e-?posta|mail at/i.test(text);
}

export function emailNote(lang: string): string {
  return lang === 'tr'
    ? 'e-posta gönderme özelliği şu an geliştirme aşamasında, o yüzden onu henüz yapamıyorum. hazır olunca buradan göndereceğim.'
    : "sending email from IRIS is still in development, so I can't do that part yet. once it's ready I'll send it from right here.";
}

/** A university name the text mentions that IRIS does not know yet, e.g. "add Fetcher University in Germany". */
function newUniversityFrom(text: string): { name: string; country: string } {
  const after = text.match(
    /(?:add|register|create|include|onboard|partner(?: up)? with|partnership with|reach out to|propose a partnership to|request to)\s+(?:the\s+)?(.+?)(?=\s*(?:,|;|\.|$|\band\b|\bthen\b|\bto (?:the |our )?(?:network|iris|partners|list)\b|\bin\s+[A-Z]|\bfrom\s+[A-Z]|\bas\b))/i
  );
  let name = (after?.[1] ?? '').trim();
  if (!UNI_WORD.test(name.toLocaleLowerCase('en-US'))) {
    const named = text.match(/((?:[A-ZÇĞİÖŞÜ][\p{L}.'’&-]*\s+){0,5}(?:University|College|Institute|Polytechnic|Academy|Hochschule|Üniversitesi)(?:\s+of(?:\s+[A-ZÇĞİÖŞÜ][\p{L}.'’-]*){1,4})?)/u);
    name = named?.[1]?.trim() ?? '';
  }
  name = name.replace(/^(a|an|new)\s+/i, '').replace(/\s+(university|universities)\s*$/i, (m) => m).slice(0, 160);
  // "a university", "any university", "one there": no actual name given.
  if (/^(?:(?:a|an|any|some|one|the|new)\s+)*(?:universit(?:y|ies)|college|institution|school|one)$/i.test(name.trim())) name = '';
  const country = text.match(/\b(?:in|from|based in)\s+([A-ZÇĞİÖŞÜ][\p{L}-]+(?:\s+[A-ZÇĞİÖŞÜ][\p{L}-]+){0,2})/u)?.[1] ?? '';
  return { name, country };
}

// ---------------------------------------------------------------------------
// Reading the details
// ---------------------------------------------------------------------------

const NUMBER_WORDS: Record<string, number> = {
  one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10,
  eleven: 11, twelve: 12, fifteen: 15, twenty: 20, bir: 1, iki: 2, üç: 3, dört: 4, beş: 5,
  altı: 6, yedi: 7, sekiz: 8, dokuz: 9, on: 10,
};

function toNumber(word: string): number | null {
  if (/^\d+$/.test(word)) return Number(word);
  return NUMBER_WORDS[word.toLocaleLowerCase('tr-TR')] ?? null;
}

async function home(universityId: string | null): Promise<{ id: string; name: string } | null> {
  if (!universityId) return null;
  const u = (await db.universities.get(universityId)) as Row | undefined;
  return u ? { id: String(u.id), name: String(u.name) } : null;
}

async function partnerFrom(text: string, homeId: string): Promise<{ id: string; name: string } | null> {
  const unis = ((await db.universities.toArray()) as Row[]).filter((u) => u.id !== homeId);
  const found = namedUniversities(text, unis);
  if (!found.length) return null;
  // Prefer the longest name (so "Technical University of Munich" beats "Munich").
  found.sort((a, b) => String(b.name).length - String(a.name).length);
  return { id: String(found[0].id), name: String(found[0].name) };
}

function academicYearFrom(text: string): string {
  const m = text.match(/\b(20\d\d)\s*[-/–]\s*(20\d\d|\d\d)\b/);
  if (m) return academicYearLabel(Number(m[1]));
  if (/\bnext (academic )?year\b|gelecek yıl|önümüzdeki yıl/i.test(text)) return academicYearLabel(academicYearStart() + 1);
  if (/\blast (academic )?year\b|geçen yıl/i.test(text)) return academicYearLabel(academicYearStart() - 1);
  return academicYearLabel(academicYearStart());
}

/** A formal partnership request letter: proper capitals and a professional tone, unlike chat. */
export function formalRequestLetter(homeName: string, partnerName: string, scopes: string[], lang: Lang): string {
  const list = (key: 'en' | 'tr') =>
    scopes.map((id) => MOU_SCOPES.find((s) => s.id === id)?.[key] ?? id).join(', ');
  if (lang === 'tr') {
    return [
      `Sayın ${partnerName || 'Uluslararası İlişkiler Ofisi'} yetkilileri,`,
      '',
      `${homeName} olarak kurumlarımız arasında akademik bir işbirliği başlatmayı önermek isteriz. Önerdiğimiz işbirliği alanları şunlardır: ${list('tr')}.`,
      '',
      'Bu çerçevede bir Mutabakat Zaptı (MOU) hazırlamaktan ve ayrıntıları sizinle görüşmekten memnuniyet duyarız. Uygun gördüğünüz bir tarihte çevrim içi bir toplantı planlayabiliriz.',
      '',
      'Değerlendirmeniz için şimdiden teşekkür ederiz.',
      '',
      'Saygılarımızla,',
      `Uluslararası İlişkiler Ofisi, ${homeName}`,
    ].join('\n');
  }
  return [
    `Dear Colleagues at ${partnerName || 'the International Relations Office'},`,
    '',
    `On behalf of ${homeName}, we would like to propose an academic partnership between our institutions. The areas of cooperation we have in mind are: ${list('en')}.`,
    '',
    'We would be pleased to prepare a Memorandum of Understanding (MOU) on this basis and to discuss the details with you. We would welcome an online meeting at a time convenient for you.',
    '',
    'Thank you for considering this proposal. We look forward to hearing from you.',
    '',
    'Kind regards,',
    `International Relations Office, ${homeName}`,
  ].join('\n');
}

/** "a university in Palestine": pick one there that is not a partner yet. */
async function universityInCountry(text: string, homeId: string): Promise<{ id: string; name: string } | null> {
  const unis = ((await db.universities.toArray()) as Row[]).filter((u) => u.id !== homeId);
  const q = text.toLocaleLowerCase('en-US');
  const countries = [...new Set(unis.map((u) => String(u.country ?? '')))].filter(Boolean);
  const country = countries
    .sort((a, b) => b.length - a.length)
    .find((c) => new RegExp(`\\b${c.toLocaleLowerCase('en-US').replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`).test(q));
  if (!country) return null;
  const mous = (await db.mous.toArray()) as Row[];
  const partnered = new Set(
    mous
      .filter((m) => m.initiator_university_id === homeId || m.partner_university_id === homeId)
      .map((m) => String(m.initiator_university_id === homeId ? m.partner_university_id : m.initiator_university_id))
  );
  const pool = unis.filter((u) => u.country === country);
  const pickU = pool.find((u) => !partnered.has(String(u.id))) ?? pool[0];
  return pickU ? { id: String(pickU.id), name: String(pickU.name) } : null;
}

export async function buildProposal(
  kind: ActionKind,
  text: string,
  universityId: string | null,
  uiLanguage?: string
): Promise<OttoProposal | { error: string }> {
  await ensureSeeded();
  // The card follows the app's language; names like "Ayşe" must not flip it.
  const lang: Lang = uiLanguage === 'tr' || uiLanguage === 'en' ? uiLanguage : detectLang(text);
  const h = await home(universityId);
  if (!h) {
    return { error: lang === 'tr' ? 'önce sağ üstten bir kurum seçin, sonra hallederim.' : 'pick an institution at the top right first, then I can do that.' };
  }
  let partner = await partnerFrom(text, h.id);
  if (kind === 'partner_request' && !partner) {
    partner = await universityInCountry(text, h.id);
    const place = text.match(/\b(?:in|from)\s+([A-ZÇĞİÖŞÜ][\p{L}'’-]+(?:\s+[A-ZÇĞİÖŞÜ][\p{L}'’-]+)?)/u)?.[1];
    if (!partner && place && !newUniversityFrom(text).name) {
      return {
        error:
          lang === 'tr'
            ? `IRIS’te henüz ${place} üniversitesi yok. adını yazın, ekleyip talebi göndereyim.`
            : `there's no university from ${place} in IRIS yet. tell me its name and I'll add it and send the request.`,
      };
    }
  }

  if (kind === 'partner_request' && !partner) {
    const fresh = newUniversityFrom(text);
    // A university IRIS does not know yet: add it, then send the request.
    if (fresh.name) kind = 'add_university';
  }

  if (kind === 'add_university' && partner) {
    const fresh = newUniversityFrom(text);
    const sameName = !fresh.name || fresh.name.toLocaleLowerCase('en-US') === partner.name.toLocaleLowerCase('en-US');
    if (sameName) {
      // Already in IRIS: nothing to add. Asked to partner too? Go straight to the request.
      if (PARTNER_ASK.test(text.toLocaleLowerCase('en-US')) || /\bpartner\b|ortak/i.test(text)) kind = 'partner_request';
      else
        return {
          error:
            lang === 'tr'
              ? `${partner.name} zaten IRIS’te, eklemeye gerek yok. isterseniz ortaklık talebi göndereyim.`
              : `${partner.name} is already in IRIS, nothing to add. want me to send them a partnership request?`,
        };
    }
  }

  if (kind === 'partner_request') {
    let scopes = MOU_SCOPES.filter((s) => s.words.test(text)).map((s) => s.id);
    if (!scopes.length) scopes = ['student_exchange', 'faculty_exchange'];
    const partnerName = partner?.name ?? '';
    return {
      kind, lang, homeId: h.id, homeName: h.name, partnerId: partner?.id ?? null, partnerName, scopes,
      note: formalRequestLetter(h.name, partnerName, scopes, lang), letterAuto: true,
    };
  }

  if (kind === 'add_university') {
    const fresh = newUniversityFrom(text);
    const alsoRequest = PARTNER_ASK.test(text.toLocaleLowerCase('en-US')) || /\bpartner\b|ortak/i.test(text);
    let scopes = MOU_SCOPES.filter((s) => s.words.test(text)).map((s) => s.id);
    if (!scopes.length) scopes = ['student_exchange', 'faculty_exchange'];
    return {
      kind,
      lang,
      homeId: h.id,
      homeName: h.name,
      name: partner && !fresh.name ? partner.name : fresh.name,
      country: fresh.country,
      city: '',
      website: '',
      alsoRequest,
      scopes,
    };
  }

  if (kind === 'mou') {
    const namedScopes = MOU_SCOPES.filter((s) => s.words.test(text)).map((s) => s.id);
    const namedYears = text.match(/\b(\d{1,2})[\s-]*(?:years?|yıl)/i)?.[1];
    const namedPerYear = text.match(/\b(\d{1,3})\s*(?:\w+\s){0,2}(?:students?|öğrenci)/i)?.[1];
    // Terms the user did not give are sized to both sides' capacity (IMG/IPI), when both are measured.
    const [hr, pr] = partner ? await Promise.all([latestResult(h.id), latestResult(partner.id)]) : [null, null];
    const sug = hr && pr ? suggestTerms(hr, pr) : null;
    const scopes = namedScopes.length ? namedScopes : sug?.scopes ?? ['student_exchange', 'faculty_exchange'];
    const years = Number(namedYears ?? sug?.years ?? 5);
    const perYear = Number(namedPerYear ?? sug?.studentsPerYear ?? 10);
    const usedSuggestion = !!sug && (!namedScopes.length || !namedYears || !namedPerYear);
    return {
      suggested: usedSuggestion && sug ? { capacity: sug.capacity, review: sug.review } : undefined,
      kind,
      lang,
      homeId: h.id,
      homeName: h.name,
      partnerId: partner?.id ?? null,
      partnerName: partner?.name ?? '',
      scopes,
      years: Math.min(Math.max(years, 1), 10),
      studentsPerYear: Math.min(Math.max(perYear, 1), 200),
    };
  }

  if (kind === 'mobility') {
    const q = text.toLocaleLowerCase('en-US');
    const incoming = /\b(incoming|coming in|arriving|received|receiving)\b|gelen/.test(q);
    const outgoing = /\b(outgoing|going out|leaving|sent|sending)\b|giden/.test(q);
    const direction: 'incoming' | 'outgoing' = incoming && !outgoing ? 'incoming' : outgoing && !incoming ? 'outgoing' : /\bfrom\b|'dan|'den/.test(q) ? 'incoming' : 'outgoing';
    const countMatch =
      q.match(/\b(\d{1,3}|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|fifteen|twenty)\s+(?:[\p{L}-]+\s+){0,3}students?\b/u) ??
      q.match(/\b(?:to|=|be)\s*(\d{1,3})\b(?![-/])/) ??
      q.match(/\b(\d{1,3})\s*(?:\p{L}+\s+){0,2}öğrenci/u);
    const count = countMatch ? toNumber(countMatch[1]) : null;
    const program: MobilityProposal['program'] = /erasmus/.test(q) ? 'erasmus' : /bilateral|ikili/.test(q) ? 'bilateral' : 'exchange';
    const year = academicYearFrom(text);
    const wantsUpdate = /\b(update|change|correct|fix|set|edit|adjust|should be|instead)\b|güncelle|düzelt/.test(q);

    let existing: Row | undefined;
    if (partner) {
      const rows = (await db.mobility_records
        .where('university_id')
        .equals(h.id)
        .filter((r) => r.partner_university_id === partner.id && r.direction === direction && r.academic_year === year)
        .toArray()) as Row[];
      // Several can match (e.g. one just added by hand): take the most recent.
      rows.sort((a, b) => String(b.created_at ?? '').localeCompare(String(a.created_at ?? '')));
      existing = (/erasmus|bilateral|exchange|ikili/.test(q) ? rows.find((r) => r.program_type === program) : undefined) ?? rows[0];
    }
    const base = {
      kind,
      lang,
      homeId: h.id,
      homeName: h.name,
      partnerId: partner?.id ?? null,
      partnerName: partner?.name ?? '',
      direction,
      count,
      program: (existing?.program_type as MobilityProposal['program']) ?? program,
      year,
    } as const;
    if (wantsUpdate && existing) {
      return { ...base, mode: 'update', existingId: String(existing.id), existingCount: Number(existing.student_count ?? 0) };
    }
    return { ...base, program, mode: 'add', sameKeyCount: existing ? Number(existing.student_count ?? 0) : undefined };
  }

  // Learning agreement.
  const student =
    text.match(/\bfor\s+([A-ZÇĞİÖŞÜ][\p{L}'’-]+(?:\s+[A-ZÇĞİÖŞÜ][\p{L}'’-]+){0,3})/u)?.[1] ??
    text.match(/([A-ZÇĞİÖŞÜ][\p{L}'’-]+(?:\s+[A-ZÇĞİÖŞÜ][\p{L}'’-]+){0,3})\s+için/u)?.[1] ??
    '';
  const season = text.match(/\b(fall|autumn|spring|summer|winter)\b|güz|bahar|yaz dönemi/i)?.[0] ?? '';
  const yearNum = text.match(/\b(20\d\d)\b/)?.[1] ?? '';
  const seasonLabel: Record<string, string> = { autumn: 'Fall', fall: 'Fall', spring: 'Spring', summer: 'Summer', winter: 'Winter', güz: 'Güz', bahar: 'Bahar', 'yaz dönemi': 'Yaz' };
  const period = [seasonLabel[season.toLocaleLowerCase('tr-TR')] ?? '', yearNum].filter(Boolean).join(' ') || academicYearFrom(text);
  return {
    kind,
    lang,
    homeId: h.id,
    homeName: h.name,
    student: partner && partner.name.toLocaleLowerCase('en-US').includes(student.toLocaleLowerCase('en-US')) ? '' : student,
    hostId: partner?.id ?? null,
    hostName: partner?.name ?? '',
    period,
    courses: parseCourses(text),
  };
}

/** Course pairs written like "Data Structures (6 ECTS) -> Algorithms (6 ECTS); Calculus = Analysis I". */
export function parseCourses(text: string): CourseRow[] {
  const ARROW = /\s*(?:->|→|=>|=|\breplaced by\b|\bmaps to\b|\bkarşılığı\b)\s*/i;
  // Lines or ";" first; a line holding several pairs is split on commas.
  const parts = text.split(/\n|;/).flatMap((line) => {
    const arrows = line.match(new RegExp(ARROW.source, 'gi'))?.length ?? 0;
    return arrows > 1 ? line.split(/,\s*(?:and\s+|ve\s+)?|\s+and\s+(?=[^,]*(?:->|→|=>|=))/i) : [line];
  });
  const side = (s: string) => {
    const unit = /\(?\s*(\d+(?:[.,]\d+)?)\s*(?:ects|akts|credits?|cr)\s*\)?/i;
    const ects = s.match(unit);
    const name = s
      .replace(unit, '')
      .replace(/^.*?:\s*/, '')
      .replace(/^(and|ve)\s+/i, '')
      .replace(/[.\s]+$/, '')
      .trim();
    return { name, ects: ects ? Number(ects[1].replace(',', '.')) : null };
  };
  const rows: CourseRow[] = [];
  for (const part of parts) {
    const pair = part.split(ARROW);
    if (pair.length !== 2) continue;
    const a = side(pair[0]);
    const b = side(pair[1]);
    if (a.name && b.name && a.name.length < 90 && b.name.length < 90) rows.push({ home: a.name, homeEcts: a.ects, host: b.name, hostEcts: b.ects });
  }
  return rows.slice(0, 20);
}

// ---------------------------------------------------------------------------
// The documents
// ---------------------------------------------------------------------------

export function mouClauses(p: MouProposal): { title: string; content: string }[] {
  const tr = p.lang === 'tr';
  const partner = p.partnerName || (tr ? 'Ortak Kurum' : 'the Partner Institution');
  const scopeNames = p.scopes.map((id) => MOU_SCOPES.find((s) => s.id === id)?.[tr ? 'tr' : 'en'] ?? id);
  const clauses: { title: string; content: string }[] = [];
  if (tr) {
    clauses.push({ title: 'Amaç', content: `${p.homeName} ile ${partner}, akademik işbirliğini geliştirmek amacıyla bu mutabakat zaptını imzalar. İşbirliği alanları: ${scopeNames.join(', ')}.` });
    if (p.scopes.includes('student_exchange')) {
      clauses.push({ title: 'Öğrenci Değişimi', content: `Her taraf her akademik yılda en fazla ${p.studentsPerYear} öğrenciyi bir veya iki dönemlik değişim için aday gösterebilir. Öğrenim ücreti yalnızca öğrencinin kendi kurumuna ödenir.` });
      clauses.push({ title: 'Kredi Tanınması (AKTS)', content: 'Ev sahibi kurumda alınan krediler, her değişim döneminden önce imzalanan Öğrenim Anlaşması temelinde AKTS’ye göre tanınır.' });
    }
    if (p.scopes.includes('faculty_exchange')) clauses.push({ title: 'Personel Değişimi', content: 'Taraflar ders verme ve eğitim amaçlı akademik ve idari personel hareketliliğini destekler; ayrıntılar her hareketlilik için yazılı olarak kararlaştırılır.' });
    if (p.scopes.includes('joint_research')) clauses.push({ title: 'Ortak Araştırma', content: 'Taraflar ortak araştırma projeleri, ortak fon başvuruları ve araştırmacı ziyaretleri için fırsatları birlikte değerlendirir. Fikri mülkiyet, her proje için ayrıca yapılacak bir sözleşmeyle düzenlenir.' });
    if (p.scopes.includes('joint_degree')) clauses.push({ title: 'Ortak veya Çift Diploma', content: 'Ortak veya çift diploma programları, her iki kurumun mevzuatına uygun ayrı bir program protokolüyle kurulur.' });
    if (p.scopes.includes('summer_school')) clauses.push({ title: 'Yaz Okulu', content: 'Taraflar yaz okulu programlarına karşılıklı öğrenci katılımını teşvik eder ve uygun olduğunda ücret indirimi sağlar.' });
    clauses.push({ title: 'Masraflar', content: 'Bu mutabakat taraflara mali yükümlülük getirmez. Her faaliyetin masrafları önceden yazılı olarak kararlaştırılır.' });
    clauses.push({ title: 'Süre ve Yenileme', content: `Bu mutabakat imza tarihinden itibaren ${p.years} yıl geçerlidir ve tarafların yazılı onayıyla yenilenebilir.` });
    clauses.push({ title: 'Fesih', content: 'Taraflardan her biri altı ay önceden yazılı bildirimde bulunarak bu mutabakatı feshedebilir. Devam eden değişimler tamamlanır.' });
  } else {
    clauses.push({ title: 'Purpose', content: `${p.homeName} and ${partner} sign this Memorandum of Understanding to develop academic cooperation in: ${scopeNames.join(', ').toLowerCase()}.` });
    if (p.scopes.includes('student_exchange')) {
      clauses.push({ title: 'Student Exchange', content: `Each party may nominate up to ${p.studentsPerYear} students per academic year for exchange periods of one or two semesters. Tuition is paid only to the student's home institution.` });
      clauses.push({ title: 'Credit Recognition (ECTS)', content: 'Credits earned at the host institution are recognised in line with ECTS, on the basis of a Learning Agreement signed before each exchange period.' });
    }
    if (p.scopes.includes('faculty_exchange')) clauses.push({ title: 'Staff Exchange', content: 'The parties support teaching and training mobility of academic and administrative staff. Details are agreed in writing for each visit.' });
    if (p.scopes.includes('joint_research')) clauses.push({ title: 'Joint Research', content: 'The parties will explore joint research projects, joint funding applications and researcher visits. Intellectual property is governed by a separate agreement for each project.' });
    if (p.scopes.includes('joint_degree')) clauses.push({ title: 'Joint or Double Degree', content: 'Any joint or double degree programme is set up through a separate programme agreement that meets both institutions\u2019 regulations.' });
    if (p.scopes.includes('summer_school')) clauses.push({ title: 'Summer School', content: 'The parties encourage participation in each other\u2019s summer schools and offer fee reductions where possible.' });
    if (p.scopes.includes('conferences')) clauses.push({ title: 'Conferences and Events', content: 'The parties invite each other to conferences, seminars and events, and may co-organise them.' });
    if (p.scopes.includes('publications')) clauses.push({ title: 'Joint Publications', content: 'The parties encourage co-authored publications arising from the cooperation, with both institutions credited.' });
    if (p.scopes.includes('resource_sharing')) clauses.push({ title: 'Resource Sharing', content: 'Where their rules allow, the parties give visiting students and staff access to libraries, laboratories and other facilities.' });
    clauses.push({ title: 'Costs', content: 'This Memorandum creates no financial obligation. The costs of each activity are agreed in writing beforehand.' });
    clauses.push({ title: 'Duration and Renewal', content: `This Memorandum is valid for ${p.years} years from the date of the last signature and may be renewed by written agreement of both parties.` });
    clauses.push({ title: 'Termination', content: 'Either party may end this Memorandum with six months\u2019 written notice. Exchanges already under way will be completed.' });
  }
  return clauses;
}

const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c] ?? c);

/** A Word-compatible document (HTML that Word opens), downloaded by the browser. */
export function downloadDoc(filename: string, title: string, bodyHtml: string): void {
  const html = `<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word"><head><meta charset="utf-8"><title>${esc(title)}</title><style>body{font-family:Calibri,Arial,sans-serif;font-size:11pt;line-height:1.45}h1{font-size:16pt}h2{font-size:12pt;margin-top:14pt}table{border-collapse:collapse;width:100%}td,th{border:1px solid #999;padding:4pt 6pt;text-align:left}.sig td{border:none;padding-top:30pt}</style></head><body>${bodyHtml}</body></html>`;
  const blob = new Blob(['\ufeff', html], { type: 'application/msword' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}

export function mouDocHtml(p: MouProposal): string {
  const tr = p.lang === 'tr';
  const title = tr ? 'Mutabakat Zaptı (Taslak)' : 'Memorandum of Understanding (Draft)';
  const between = tr ? `${esc(p.homeName)} ile ${esc(p.partnerName || 'Ortak Kurum')} arasında` : `between ${esc(p.homeName)} and ${esc(p.partnerName || 'the Partner Institution')}`;
  const clauses = mouClauses(p)
    .map((c, i) => `<h2>${i + 1}. ${esc(c.title)}</h2><p>${esc(c.content)}</p>`)
    .join('');
  const sig = tr ? ['Ad, unvan, imza, tarih', 'Ad, unvan, imza, tarih'] : ['Name, title, signature, date', 'Name, title, signature, date'];
  return `<h1>${title}</h1><p>${between}</p>${clauses}<table class="sig"><tr><td><b>${esc(p.homeName)}</b><br>${sig[0]}</td><td><b>${esc(p.partnerName || '')}</b><br>${sig[1]}</td></tr></table>`;
}

export function laTotals(p: LearningAgreementProposal) {
  return {
    home: p.courses.reduce((s, c) => s + (c.homeEcts ?? 0), 0),
    host: p.courses.reduce((s, c) => s + (c.hostEcts ?? 0), 0),
  };
}

export function laDocHtml(p: LearningAgreementProposal): string {
  const tr = p.lang === 'tr';
  const t = laTotals(p);
  const rows = p.courses
    .map((c) => `<tr><td>${esc(c.home)}</td><td>${c.homeEcts ?? ''}</td><td>${esc(c.host)}</td><td>${c.hostEcts ?? ''}</td></tr>`)
    .join('');
  const head = tr
    ? `<h1>Öğrenim Anlaşması (Taslak)</h1><p><b>Öğrenci:</b> ${esc(p.student)}<br><b>Gönderen kurum:</b> ${esc(p.homeName)}<br><b>Kabul eden kurum:</b> ${esc(p.hostName)}<br><b>Dönem:</b> ${esc(p.period)}</p><table><tr><th>Kendi kurumundaki ders</th><th>AKTS</th><th>Karşılık gelen ders</th><th>AKTS</th></tr>`
    : `<h1>Learning Agreement (Draft)</h1><p><b>Student:</b> ${esc(p.student)}<br><b>Sending institution:</b> ${esc(p.homeName)}<br><b>Receiving institution:</b> ${esc(p.hostName)}<br><b>Mobility period:</b> ${esc(p.period)}</p><table><tr><th>Home course</th><th>ECTS</th><th>Host course</th><th>ECTS</th></tr>`;
  const total = tr ? 'Toplam' : 'Total';
  const sig = tr
    ? ['Öğrenci', 'Gönderen kurum koordinatörü', 'Kabul eden kurum koordinatörü']
    : ['Student', 'Sending institution coordinator', 'Receiving institution coordinator'];
  return `${head}${rows}<tr><th>${total}</th><th>${t.home || ''}</th><th></th><th>${t.host || ''}</th></tr></table><table class="sig"><tr>${sig.map((s) => `<td>${s}<br>${tr ? 'İmza ve tarih' : 'Signature and date'}</td>`).join('')}</tr></table>`;
}

// ---------------------------------------------------------------------------
// Saving (only after the user confirms)
// ---------------------------------------------------------------------------

export interface SaveResult {
  ok: boolean;
  message: string;
  /** In-app link to see the result, e.g. "/mou?mou=…". */
  link?: string;
}

export function validate(p: OttoProposal): string | null {
  const tr = p.lang === 'tr';
  if (p.kind === 'mou' && !p.partnerId) return tr ? 'Ortak kurumu seçin.' : 'Choose the partner institution.';
  if (p.kind === 'mobility') {
    if (!p.partnerId) return tr ? 'Ortak kurumu seçin.' : 'Choose the partner institution.';
    if (!p.count || p.count < 1) return tr ? 'Öğrenci sayısını girin.' : 'Enter the number of students.';
  }
  if (p.kind === 'learning_agreement') {
    if (!p.student.trim()) return tr ? 'Öğrencinin adını girin.' : "Enter the student's name.";
    if (!p.hostId) return tr ? 'Kabul eden kurumu seçin.' : 'Choose the receiving institution.';
  }
  if (p.kind === 'add_university') {
    if (p.name.trim().length < 3) return tr ? 'Üniversitenin adını girin.' : "Enter the university's name.";
    if (!p.country.trim()) return tr ? 'Ülkeyi girin.' : 'Enter the country.';
  }
  if (p.kind === 'partner_request' && !p.partnerId) return tr ? 'Üniversiteyi seçin.' : 'Choose the university.';
  return null;
}

async function sendPartnerRequest(homeId: string, homeName: string, partnerId: string, partnerName: string, scopes: string[], note: string) {
  const areas = scopes.map((id) => MOU_SCOPES.find((s) => s.id === id)?.en ?? id).join(', ');
  const message = note.trim()
    ? note.trim()
    : `Partnership request from ${homeName}.\n\nProposed cooperation areas: ${areas}.`;
  const { error } = await supabase.from('partner_requests').insert({
    from_university_id: homeId,
    to_university_id: partnerId,
    request_type: 'partnership',
    subject: `Partnership proposal from ${homeName}`,
    message,
    priority: 'normal',
    status: 'pending',
  });
  if (error) return false;
  await supabase.from('partner_messages').insert({
    from_university_id: homeId,
    to_university_id: partnerId,
    subject: `Partnership proposal from ${homeName}`,
    message,
  });
  void partnerName;
  return true;
}

export async function saveProposal(p: OttoProposal): Promise<SaveResult> {
  const problem = validate(p);
  if (problem) return { ok: false, message: problem };
  const tr = p.lang === 'tr';

  if (p.kind === 'mou') {
    const clauses = mouClauses(p).map((c, i) => ({ id: `otto-${Date.now()}-${i}`, ...c, proposed_by: p.homeId }));
    const { data, error } = await supabase
      .from('mous')
      .insert({ initiator_university_id: p.homeId, partner_university_id: p.partnerId, status: 'draft', cooperation_scope: p.scopes, clauses })
      .select()
      .single();
    if (error || !data) return { ok: false, message: tr ? 'Kaydedilemedi.' : 'Could not save it.' };
    await supabase.from('mou_history').insert({ mou_id: (data as Row).id, actor_university_id: p.homeId, action: 'drafted_by_otto', changes: null });
    return { ok: true, message: tr ? 'Taslak MOU kaydedildi.' : 'Draft MOU saved.', link: `/mou?mou=${(data as Row).id}` };
  }

  if (p.kind === 'mobility') {
    if (p.mode === 'update' && p.existingId) {
      const { error } = await supabase.from('mobility_records').update({ student_count: p.count }).eq('id', p.existingId);
      if (error) return { ok: false, message: tr ? 'Güncellenemedi.' : 'Could not update it.' };
      return { ok: true, message: tr ? 'Hareketlilik kaydı güncellendi.' : 'Mobility record updated.', link: '/mobility' };
    }
    const past = Number(p.year.slice(0, 4)) < academicYearStart();
    const { error } = await supabase.from('mobility_records').insert({
      university_id: p.homeId,
      partner_university_id: p.partnerId,
      department_id: null,
      program_type: p.program,
      direction: p.direction,
      student_count: p.count,
      academic_year: p.year,
      completion_status: past ? 'completed' : 'ongoing',
    });
    if (error) return { ok: false, message: tr ? 'Kaydedilemedi.' : 'Could not save it.' };
    return { ok: true, message: tr ? 'Hareketlilik kaydı eklendi.' : 'Mobility record added.', link: '/mobility' };
  }

  if (p.kind === 'add_university') {
    const all = (await db.universities.toArray()) as Row[];
    const same = all.find((u) => String(u.name).trim().toLocaleLowerCase('en-US') === p.name.trim().toLocaleLowerCase('en-US'));
    let id = same ? String(same.id) : '';
    if (!same) {
      const { data, error } = await supabase
        .from('universities')
        .insert({ name: p.name.trim(), country: p.country.trim(), region: p.city.trim() || null, website: p.website.trim() || null })
        .select()
        .single();
      if (error || !data) return { ok: false, message: tr ? 'Eklenemedi.' : 'Could not add it.' };
      id = String((data as Row).id);
    }
    if (p.alsoRequest) {
      const sent = await sendPartnerRequest(p.homeId, p.homeName, id, p.name, p.scopes, '');
      if (!sent) return { ok: false, message: tr ? 'Eklendi ama ortaklık talebi gönderilemedi.' : 'Added, but the partnership request could not be sent.' };
      return {
        ok: true,
        message: same
          ? tr ? 'Zaten IRIS’teydi; ortaklık talebi gönderildi.' : 'It was already in IRIS; partnership request sent.'
          : tr ? 'Üniversite eklendi ve ortaklık talebi gönderildi.' : 'University added and partnership request sent.',
        link: '/partnerships',
      };
    }
    if (same) return { ok: true, message: tr ? 'Bu üniversite zaten IRIS’te.' : 'That university is already in IRIS.', link: '/partners' };
    return { ok: true, message: tr ? 'Üniversite IRIS’e eklendi.' : 'University added to IRIS.', link: '/partners' };
  }

  if (p.kind === 'partner_request') {
    const sent = await sendPartnerRequest(p.homeId, p.homeName, p.partnerId!, p.partnerName, p.scopes, p.note);
    if (!sent) return { ok: false, message: tr ? 'Gönderilemedi.' : 'Could not send it.' };
    return { ok: true, message: tr ? 'Ortaklık talebi gönderildi.' : 'Partnership request sent.', link: '/partnerships' };
  }

  const t = laTotals(p);
  const { error } = await supabase.from('learning_agreements').insert({
    application_id: null,
    status: 'draft',
    home_courses: p.courses.map((c) => ({ name: c.home, ects: c.homeEcts })),
    host_courses: p.courses.map((c) => ({ name: c.host, ects: c.hostEcts })),
    course_mappings: p.courses.map((c) => ({ home_course: c.home, host_course: c.host })),
    total_home_credits: t.home,
    total_host_credits: t.host,
    total_ects: t.host,
    notes: `Student: ${p.student} · Sending: ${p.homeName} · Receiving: ${p.hostName} · Period: ${p.period} · Drafted with Otto`,
  });
  if (error) return { ok: false, message: tr ? 'Kaydedilemedi.' : 'Could not save it.' };
  return { ok: true, message: tr ? 'Taslak öğrenim anlaşması kaydedildi.' : 'Draft learning agreement saved.' };
}

/** Otto's one-line intro above the card, in his voice. */
export function proposalIntro(p: OttoProposal): string {
  const tr = p.lang === 'tr';
  if (p.kind === 'mou') {
    const base = tr
      ? `tamam, ${p.partnerName || 'ortak kurum'} ile bir MOU taslağı hazırladım. kontrol edin, gerekirse değiştirin, sonra kaydedin. ben imzalamıyorum 😅`
      : `tamam, here's a draft MOU${p.partnerName ? ` with ${p.partnerName}` : ''}. check it, tweak it, then save. I don't sign things 😅`;
    const note = p.suggested
      ? tr
        ? `\n\nsüre, alanlar ve yıllık öğrenci sayısını iki tarafın kapasitesine (IMG/IPI) göre önerdim. bu bir öneri, gerçek verilerle henüz doğrulanmadı.`
        : `\n\nI sized the length, areas and students a year to what both sides can deliver (their IMG/IPI). it's a suggestion, not yet checked against real outcomes.`
      : '';
    return base + note;
  }
  if (p.kind === 'mobility') {
    const dir = tr ? (p.direction === 'incoming' ? 'gelen' : 'giden') : p.direction;
    if (p.mode === 'update') {
      return tr
        ? `${p.partnerName}, ${p.year}, ${dir}: kayıtta ${p.existingCount} öğrenci var. ${p.count ?? '?'} olarak güncelleyeyim mi?`
        : `${p.partnerName}, ${p.year}, ${dir}: the record says ${p.existingCount}. update it to ${p.count ?? '?'}?`;
    }
    return tr ? `şu kaydı ekliyorum, doğru mu bakın:` : `here's the record I'd add. look right?`;
  }
  if (p.kind === 'add_university') {
    if (p.alsoRequest) {
      return tr
        ? `${p.name || 'bu üniversite'} henüz IRIS’te yok. önce ekleyip sonra ortaklık talebini göndereyim mi? onay sizde.`
        : `${p.name || 'that university'} isn't in IRIS yet. shall I add it and then send the partnership request? your call.`;
    }
    return tr ? `şu üniversiteyi ekleyeyim mi? bilgileri kontrol edin:` : `shall I add this university? check the details first:`;
  }
  if (p.kind === 'partner_request') {
    return tr
      ? `${p.partnerName || 'seçtiğiniz kurum'} için bir ortaklık talebi hazırladım. göndermeden önce bakın.`
      : `partnership request${p.partnerName ? ` to ${p.partnerName}` : ''} is ready. have a look before I send it.`;
  }
  return tr
    ? `${p.student || 'öğrenci'} için öğrenim anlaşması taslağı hazır. dersleri kontrol edin, AKTS toplamı tutuyor mu bakın.`
    : `learning agreement draft${p.student ? ` for ${p.student}` : ''} is ready. check the courses and that the ECTS add up.`;
}
