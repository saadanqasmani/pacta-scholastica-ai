/**
 * Otto's offline brain (step one).
 *
 * When no cloud AI can answer, Otto still has to understand the question
 * before he answers it. This module does the understanding:
 *   1. classify(): what kind of question it is (an intent), with a score;
 *   2. entities: universities, countries and figures it mentions;
 *   3. knowledge answers that need no data: who Otto is, what a term means,
 *      how to do something in IRIS, and advice drawn from Osman's research.
 * Answers that need the institution's data are written by the local engine
 * (localEngine.ts), which asks classify() which ones to give.
 *
 * It is built to grow: each intent is a scored pattern list, so new intents,
 * languages or a small in-browser model can be added on top without changing
 * the callers.
 */

export type Intent =
  | 'greeting'
  | 'thanks'
  | 'bye'
  | 'how_are_you'
  | 'identity'
  | 'joke'
  | 'capabilities'
  | 'define'
  | 'how_to'
  | 'advice'
  | 'mou_status'
  | 'partners'
  | 'strongest_partner'
  | 'mobility'
  | 'assessment'
  | 'risk'
  | 'recommend'
  | 'projects'
  | 'inbox'
  | 'compare'
  | 'university'
  | 'country'
  | 'library'
  | 'general';

export interface Understanding {
  intent: Intent;
  /** Other intents that also matched, strongest first (for two-part questions). */
  also: Intent[];
  lang: 'en' | 'tr';
  /** The glossary term asked about, for 'define'. */
  term?: GlossaryKey;
  /** The IRIS task asked about, for 'how_to'. */
  task?: TaskKey;
}

type Rule = [RegExp, number];

const RULES: Record<Exclude<Intent, 'general' | 'compare' | 'university' | 'define' | 'country'>, Rule[]> = {
  greeting: [
    [/^(yo+|hey+|hi+|hello+|hola|sup|what'?s up|wassup|good (morning|afternoon|evening)|merhaba|selam(lar)?|günaydın|iyi akşamlar|naber)\b[\s\w!?.,:)]{0,12}$/i, 5],
  ],
  thanks: [[/^(thanks?|thank (you|u)|thx|ty|cheers|teşekkür(ler| ederim)?|sağ ?ol(un)?|eyvallah)\b/i, 5]],
  bye: [[/^(bye|goodbye|see (you|ya)|later|good ?night|görüşürüz|hoşça kal|iyi geceler)\b/i, 5]],
  how_are_you: [[/\b(how are (you|u)|how'?s it going|how do you do|nasılsın|naber|ne haber)\b/i, 4]],
  identity: [
    [/\b(who are you|what are you|who('?s| is) otto|what is otto|are you (osman|human|real|an? ai|a bot)|sen kimsin|kimsin|osman mısın)\b/i, 5],
  ],
  joke: [[/\b(jokes?|dad joke|pun|make me laugh|something funny|cheer me up)\b|şaka|fıkra|espri|güldür/i, 4]],
  capabilities: [
    [/\b(what can you do|what do you do|what can i ask|how can you help|help me|^help$|your (skills|features)|ne yapabilirsin|neler yapabilirsin|yardım)\b/i, 4],
  ],
  how_to: [
    [/\b(how (do|can|should) (i|we)|how to|where (do|can) (i|we)|where is|where'?s|walk me through|steps? to|nasıl|nereden|nerede)\b/i, 3],
  ],
  advice: [
    [/\b(how (can|could|should|do) (we|i) (improve|increase|grow|boost|raise|fix|reduce|close|attract|get more|strengthen)|tips?|advice|recommendations? for improving|best practices?|what should we (do|focus)|strategy|ways to)\b/i, 4],
    [/\b(improve|increase|boost|grow)\b.*\b(international|mobility|exchange|partnership|recruit|students?|ranking|img|ipi)\b/i, 3],
    [/\b(öneri|tavsiye|nasıl artır|nasıl geliştir|iyileştir)\b/i, 4],
  ],
  mou_status: [[/\b(mous?|memorand|agreements?|protokol|anlaşma|contracts?|signed|imzal)\b/i, 3]],
  partners: [[/\b(partners?|partnerships?|ortak(lar|lık)?|who do we work with|our network)\b/i, 2]],
  strongest_partner: [
    [/\b(strongest|best|top|most active|biggest|most important|weakest|worst|least active)\b.*\b(partners?|partnerships?)\b/i, 5],
    [/\b(partners?|partnerships?)\b.*\b(strongest|best|most active|weakest|worst)\b/i, 5],
    [/\ben (güçlü|iyi|aktif|zayıf)\b.*\bortak/i, 5],
  ],
  mobility: [
    [/\b(mobility|exchanges?|erasmus|incoming|outgoing|student flow|how many students|hareketlilik|değişim)\b/i, 3],
  ],
  assessment: [[/\b(img|ipi|gap|assessment|diagnos\w*|tanı|score|maturity|internationali[sz]ation (level|index))\b/i, 3]],
  risk: [
    [/\b(at risk|risk\w*|declin\w*|dying|falling|drop(ping)?|early warning|warning|in danger|about to (end|expire|lapse)|expir\w*|lapse|risk altında|düşüş|uyarı)\b/i, 4],
  ],
  recommend: [
    [/\b(recommend|suggest|which universit(y|ies)|new partners?|candidates?|who should we partner|match(maker|es)?|öner|eşleş)\b/i, 4],
  ],
  projects: [[/\b(projects?|research collaborations?|joint research|proje)\b/i, 3]],
  inbox: [[/\b(requests?|messages?|inbox|waiting|pending items|to ?do|mesaj|talep)\b/i, 3]],
  library: [
    [/\b(paper|papers|research says|literature|according to|stud(y|ies)|article|makale|araştırma|data library|documents?|sources?)\b/i, 3],
  ],
};

// ---------------------------------------------------------------------------
// Glossary: "what is X", "what does X mean", "X nedir"
// ---------------------------------------------------------------------------

export type GlossaryKey =
  | 'mou'
  | 'img'
  | 'ipi'
  | 'ia'
  | 'wf'
  | 'did'
  | 'lc'
  | 'rf'
  | 'erasmus'
  | 'ka171'
  | 'learning_agreement'
  | 'ects'
  | 'mobility'
  | 'internationalization'
  | 'iris'
  | 'early_warning'
  | 'matchmaker'
  | 'data_library'
  | 'soft_power'
  | 'paper_internationalization';

const TERMS: [GlossaryKey, RegExp][] = [
  ['ka171', /\bka ?171\b/i],
  ['learning_agreement', /\blearning agreements?\b|öğrenim anlaşması/i],
  ['early_warning', /\bearly warning\b|erken uyarı/i],
  ['matchmaker', /\bmatch ?maker\b|eşleştirici/i],
  ['data_library', /\bdata library\b|veri kütüphanesi/i],
  ['paper_internationalization', /\bpaper internationali[sz]ation\b/i],
  ['soft_power', /\bsoft power\b|yumuşak güç/i],
  ['img', /\bimg\b|internationali[sz]ation management gap/i],
  ['ipi', /\bipi\b|internationali[sz]ation potential/i],
  ['ia', /\b(ia|information asymmetry)\b/i],
  ['wf', /\b(wf|workflow fragmentation)\b/i],
  ['did', /\b(did|digital infrastructure deficit)\b/i],
  ['lc', /\b(lc|leadership commitment)\b/i],
  ['rf', /\b(rf|faculty readiness)\b/i],
  ['mou', /\b(mou|memorandum of understanding)\b|mutabakat/i],
  ['erasmus', /\berasmus\+?\b/i],
  ['ects', /\bects\b/i],
  ['internationalization', /\binternationali[sz]ation\b|uluslararasılaşma/i],
  ['iris', /\biris\b/i],
  ['mobility', /\b(student )?mobility\b|hareketlilik/i],
];

const DEFINE = /\b(what('?s| is| are| does)|meaning of|define|explain|tell me about)\b|\bnedir\b|\bne demek\b|\bne anlama/i;

const GLOSSARY: Record<GlossaryKey, string> = {
  mou: 'an MOU is a memorandum of understanding\nthe signed "we intend to work together" between two universities\nit opens the door, but on its own it moves nobody. exchanges, projects and follow-up do that',
  img: 'IMG is the Internationalization Management Gap, from the research behind IRIS\nIMG = (IA + WF + DID) / 3\n0 means no gap, 1 the widest\nit measures how far an office is from managing internationalization well: information asymmetry, workflow fragmentation and digital infrastructure deficit',
  ipi: 'IPI is the Internationalization Potential Index\nIPI = ((LC + RF) / 2) x (1 - IMG)\nit asks: given the gap, how much capacity do you have to close it? leadership commitment and faculty readiness drive it',
  ia: 'IA is information asymmetry: the office cannot see what it needs to see\nscattered partner data, no shared record of who talks to whom. one of the three parts of IMG',
  wf: 'WF is workflow fragmentation: the same process done five ways in five inboxes\nspreadsheets, email chains, paper forms. one of the three parts of IMG',
  did: 'DID is digital infrastructure deficit: the tools are missing or do not talk to each other\none of the three parts of IMG',
  lc: 'LC is leadership commitment: does the rectorate actually back internationalization, with budget and attention?\nhalf of what drives IPI',
  rf: 'RF is faculty readiness: are academics able and willing to teach, supervise and collaborate internationally?\nthe other half of what drives IPI',
  erasmus: 'Erasmus+ is the EU programme that funds student and staff exchanges between universities\nmost European partnerships run on it, through inter-institutional agreements',
  ka171: 'KA171 is the Erasmus+ action for mobility with partner countries outside the EU programme area\nit funds exchanges with universities beyond Europe',
  learning_agreement: 'a learning agreement is the contract between a student, the home and the host university\nit fixes which courses the student takes abroad and how they are recognised back home',
  ects: 'ECTS is the European credit system\n60 ECTS is a full year of study. it is what makes courses abroad count at home',
  mobility: 'mobility means students and staff moving between universities: incoming, outgoing, exchange, degree\nthe balance between in and out tells you a lot about a partnership',
  internationalization: 'internationalization is how a university brings an international dimension into teaching, research and service\nthe real kind builds capability. the paper kind just signs agreements and counts flags',
  iris: 'IRIS is the International Relations Intelligent System\nit measures an international office (IMG/IPI), diagnoses the gaps, and helps manage partners, MOUs, mobility and recruitment, with AI on top',
  early_warning: 'Early Warning scores every partnership for risk: falling exchanges, silence, an MOU near its end, low satisfaction\nit tells you which partner is about to go quiet before it does',
  matchmaker: 'the Partner Matchmaker ranks universities that would fit you as partners\nit matches on what each side has and needs, and explains every score',
  data_library: 'the Data Library is where your documents live\nreports, papers, agreements. I read them to answer your questions',
  soft_power: 'soft power is getting what you want through attraction rather than force (Nye)\nin international education: scholarships and student experience build it, or quietly destroy it',
  paper_internationalization:
    'paper internationalization is performing a capability without building it\nsigned MOUs with no exchanges, strategies nobody reads. a working idea from the research behind IRIS',
};

const GLOSSARY_TR: Partial<Record<GlossaryKey, string>> = {
  mou: 'MOU, iki üniversite arasındaki mutabakat zaptı\n"birlikte çalışalım" belgesi\nkapıyı açar ama tek başına kimseyi hareket ettirmez',
  img: 'IMG, Uluslararasılaşma Yönetim Açığı\nIMG = (IA + WF + DID) / 3\n0 açık yok, 1 en geniş açık',
  ipi: 'IPI, Uluslararasılaşma Potansiyel Endeksi\nIPI = ((LC + RF) / 2) x (1 - IMG)\naçığı kapatma kapasitenizi ölçer',
  erasmus: 'Erasmus+, AB\'nin öğrenci ve personel değişimini fonlayan programı',
  iris: 'IRIS, Uluslararası İlişkiler Akıllı Sistemi\nuluslararası ofisi ölçer, açıkları teşhis eder ve ortaklıkları yönetmeye yardım eder',
};

// ---------------------------------------------------------------------------
// How to do things in IRIS
// ---------------------------------------------------------------------------

export type TaskKey =
  | 'add_mou'
  | 'add_partner'
  | 'find_partner'
  | 'assessment'
  | 'upload'
  | 'mobility'
  | 'recruitment'
  | 'documents'
  | 'risk'
  | 'settings'
  | 'switch'
  | 'tour'
  | 'search';

const TASKS: [TaskKey, RegExp][] = [
  ['add_mou', /\b(mou|agreement|protokol|anlaşma)\b/i],
  ['find_partner', /\b(find|discover|new|recommend|match)\w*\b.*\bpartners?\b|\bpartners?\b.*\b(find|discover|match)/i],
  ['add_partner', /\b(add|register|create)\b.*\b(partner|universit)/i],
  ['assessment', /\b(img|ipi|assessment|diagnos|checklist|measure)\w*/i],
  ['upload', /\b(upload|import|document|pdf|file|library|yükle)\w*/i],
  ['mobility', /\b(mobility|exchange|erasmus|student flow)\b/i],
  ['recruitment', /\b(recruit|fair|fuar|agent)\w*/i],
  ['documents', /\b(visa|transcript|student documents?|requirements)\b/i],
  ['risk', /\b(risk|early warning|warning)\b/i],
  ['settings', /\b(settings|api key|ai provider|language|dil|ayarlar)\b/i],
  ['switch', /\b(switch|change|select)\b.*\b(institution|university)\b/i],
  ['tour', /\b(tour|tutorial|guide|onboarding|tanıtım)\b/i],
  ['search', /\b(search|find anything|look up)\b/i],
];

const TASK_ANSWERS: Record<TaskKey, string> = {
  add_mou: 'open Academic Relations, then MOU Management\nhit New MOU, pick the partner, fill the terms, send\nthe AI can draft the clauses for you if you want a head start',
  add_partner: 'Academic Relations, then Partner Discovery\nfind the university and send a partnership request\nif it is not in the list, Add University in the sidebar',
  find_partner: 'two places\nthe Partner Matchmaker ranks who fits you and says why\nPartner Discovery, AI Recommended tab, gives the same idea from your own profile',
  assessment: 'open IMG/IPI Diagnostics\nanswer the 17-item checklist honestly (yes, honestly)\nyou get IMG, IPI, your quadrant and the gaps, plus a report you can download',
  upload: 'Data Library in the sidebar\ndrop in PDFs, Word files or notes\nonce they are in, I read them when you ask me things',
  mobility: 'the Mobility screen\nincoming and outgoing students, per partner, per year\nEarly Warning uses the same numbers to spot partners going quiet',
  recruitment: 'the Recruitment window\nfairs, agents, applications and the pipeline\nMarket Intelligence next to it shows where students come from',
  documents: 'Student Documentation\nit lists what each country asks for, visas, transcripts and the rest, and checks a student\'s file against it',
  risk: 'Early Warning, at the top of the sidebar\nevery partnership scored for risk, with the reasons and a forecast',
  settings: 'Settings, from your account menu top right\nlanguage, AI provider, email connection and the rest live there',
  switch: 'the institution switcher at the top of the sidebar\npick another university and everything follows it',
  tour: 'the guided tour is in your account menu: Take the tour\nor watch the 3-minute explainer from the sign-in page',
  search: 'press Ctrl+K (Cmd+K on a Mac) anywhere\nit searches universities, screens and your library',
};

// ---------------------------------------------------------------------------
// Advice, from Osman's research
// ---------------------------------------------------------------------------

const ADVICE: [RegExp, string][] = [
  [
    /\b(mobility|exchange|erasmus|outgoing|incoming|students?)\b/i,
    'ok, mobility\n1. look at the balance per partner. one-way partnerships die quietly\n2. revive the quiet ones before signing new ones. Early Warning shows which\n3. fix the student experience. the research is blunt: students go home and tell everyone how it really was\n4. make credit recognition boring and automatic. learning agreements, signed early\nwhich of those is hurting most for you?',
  ],
  [
    /\b(partner|partnership|mou|agreement)\b/i,
    'partnerships\n1. fewer MOUs, more activity. a signed paper with no exchanges is paper internationalization\n2. give every partner an owner in the office and a yearly check-in\n3. use the Matchmaker for new ones: complementary beats prestigious\n4. renew on evidence, not habit\nare you trying to grow the list or deepen it?',
  ],
  [
    /\b(recruit|international students?|attract|applications?)\b/i,
    'recruitment\n1. know your real markets. Market Intelligence shows where students actually come from\n2. watch the agents. scholarship capture is a real problem, the working paper calls it selling merit\n3. promise only what students will live. the gap between brochure and reality has a name in the research: hope trafficking\nwhat is the target, numbers or quality?',
  ],
  [
    /\b(img|ipi|gap|digital|workflow|process|office)\b/i,
    'closing the gap (IMG)\n1. information asymmetry first: one shared record of partners, MOUs and mobility\n2. then workflow: one way to do each process, not five inboxes\n3. then the digital layer. skipping steps is the leapfrog illusion\nand get leadership on record. IPI does not move without it\nhave you run the IMG/IPI checklist yet?',
  ],
];

const ADVICE_GENERAL =
  'the honest short version\n1. measure first. run the IMG/IPI checklist, so you fix the real gap and not the loudest one\n2. activity over agreements\n3. look after the students you already have. they are your best recruiters, or your worst\nwhat part of internationalization are we talking about?';

// ---------------------------------------------------------------------------
// Understanding
// ---------------------------------------------------------------------------

export function detectLang(text: string, fallback?: unknown): 'en' | 'tr' {
  if (/[çğışöüÇĞİŞÖÜ]/.test(text) || /\b(nedir|nasıl|merhaba|selam|ortak|öğrenci|kaç|neden|hangi|teşekkür)\b/i.test(text)) return 'tr';
  if (/\b(the|what|how|why|which|who|is|are|do|our)\b/i.test(text)) return 'en';
  return fallback === 'tr' ? 'tr' : 'en';
}

export function classify(text: string, language?: unknown): Understanding {
  const m = text.trim().replace(/\s+/g, ' ');
  const lang = detectLang(m, language);
  const scores = new Map<Intent, number>();
  for (const [intent, rules] of Object.entries(RULES) as [Intent, Rule[]][]) {
    let s = 0;
    for (const [re, w] of rules) if (re.test(m)) s += w;
    if (s) scores.set(intent, s);
  }

  // "what is an MOU" is a definition, not a request for MOU data, unless it
  // asks about our own ("what is our MOU status").
  let term: GlossaryKey | undefined;
  if (DEFINE.test(m) && !/\b(our|my|we|us|bizim|kaç)\b/i.test(m)) {
    term = TERMS.find(([, re]) => re.test(m))?.[0];
    if (term) scores.set('define', 6);
  }

  let task: TaskKey | undefined;
  if (scores.has('how_to')) {
    task = TASKS.find(([, re]) => re.test(m))?.[0];
    if (!task) scores.delete('how_to');
    else scores.set('how_to', (scores.get('how_to') ?? 0) + 3);
  }
  // Advice beats a plain how-to ("how can we improve mobility").
  if (scores.has('advice') && scores.has('how_to') && /\b(improve|increase|grow|boost|raise|strengthen|attract)\b/i.test(m)) {
    scores.delete('how_to');
  }
  // "who is our strongest partner" is one question, not three.
  if (scores.has('strongest_partner')) scores.delete('partners');
  // A joke about MOUs is still a joke.
  if (scores.has('joke')) scores.set('joke', (scores.get('joke') ?? 0) + 2);

  const ranked = [...scores.entries()].sort((a, b) => b[1] - a[1]).map(([i]) => i);
  const intent: Intent = ranked[0] ?? 'general';
  // A second part is answered only when it was asked for clearly, and never
  // the plain partner list after a partner-shaped answer.
  const partnerShaped = ['risk', 'recommend', 'strongest_partner', 'mou_status', 'mobility', 'projects'];
  const also = ranked
    .slice(1, 3)
    .filter((i) => (scores.get(i) ?? 0) >= 3)
    .filter((i) => !(i === 'partners' && partnerShaped.includes(intent)));
  return { intent, also, lang, term, task };
}

// ---------------------------------------------------------------------------
// Knowledge answers
// ---------------------------------------------------------------------------

const pick = <T,>(xs: T[]): T => xs[Math.floor(Math.random() * xs.length)];

export function defineAnswer(term: GlossaryKey, lang: 'en' | 'tr'): string {
  return (lang === 'tr' && GLOSSARY_TR[term]) || GLOSSARY[term];
}

export function howToAnswer(task: TaskKey, lang: 'en' | 'tr'): string {
  const a = TASK_ANSWERS[task];
  return lang === 'tr' ? `${a}\n\n(Türkçe arayüz için sağ üstten dili değiştirebilirsin)` : a;
}

export function adviceAnswer(text: string): string {
  return ADVICE.find(([re]) => re.test(text))?.[1] ?? ADVICE_GENERAL;
}

export function identityAnswer(lang: 'en' | 'tr'): string {
  return lang === 'tr'
    ? 'Ben Otto, IRIS\'in yapay zekâ asistanıyım\nDr. Osman Gültekin\'in tarzında konuşuyorum, onun izniyle. ama Osman değilim, haha'
    : "I'm Otto, the AI assistant inside IRIS\nI talk in Dr. Osman Gültekin's style, with his blessing\nbut I'm not Osman. he has better jokes. allegedly";
}

export function capabilitiesAnswer(lang: 'en' | 'tr'): string {
  return lang === 'tr'
    ? 'şunları yapabilirim\n- mutabakatlar, ortaklar, öğrenci hareketliliği\n- IMG/IPI sonuçların ve açıklar\n- risk altındaki ortaklıklar\n- yeni ortak önerileri\n- üniversiteleri karşılaştırma\n- terimleri açıklama ve IRIS\'te bir şeyin nasıl yapılacağı\nne soruyoruz?'
    : "here's what I can do\n- your MOUs, partners and student mobility\n- your IMG/IPI results and the gaps\n- which partnerships are at risk\n- new partner suggestions\n- comparing universities\n- explaining terms, and how to do things in IRIS\n- advice from the research behind IRIS\nwhat are we looking at?";
}

/** An honest reply for a question outside what Otto knows offline. */
export function unknownAnswer(text: string, lang: 'en' | 'tr'): string {
  const topic = text.replace(/[?!.]+$/, '').split(/\s+/).slice(0, 8).join(' ');
  if (lang === 'tr') {
    return `hmm, "${topic}" konusunda şu an sağlam bir cevabım yok\nbağlantı gelince daha iyisini yaparım\nbu arada ortaklıklar, mutabakatlar, öğrenciler ya da IMG/IPI hakkında sorabilirsin`;
  }
  return pick([
    `hmm, "${topic}" is outside what I can answer properly right now\nonce the connection is back I'll do better\nmeanwhile, ask me about partners, MOUs, students or your IMG/IPI`,
    `honest answer: I don't have a good one on "${topic}" at the moment\ntry me on your partnerships, mobility or the IMG/IPI and I'm all yours`,
  ]);
}

/** A short opener now and then, so data answers sound like Otto. */
export function opener(): string {
  return pick(['', '', '', '', '', 'tamam, ', 'ok so ', 'right, ', 'yani, ', 'well, well. ', 'okay okay, ']);
}
