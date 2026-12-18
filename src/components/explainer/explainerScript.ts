/**
 * Narrated explainer: the script, scene by scene, in English and Turkish.
 *
 * Each language has its own voiceover file, captions and timing. Scene start
 * times are worked out from the length of each line, spread over the
 * recording's length (`total`), and the player re-spreads them over the real
 * audio length once it loads. For exact sync, give a scene an explicit
 * `start` (the second its line begins in the recording).
 *
 * The visuals are shared: each one is timed on its DESIGN length and is
 * stretched to however long the scene lasts in the chosen language.
 */

export type SceneId =
  | 'welcome'
  | 'problem'
  | 'measure'
  | 'img'
  | 'ipi'
  | 'library'
  | 'early-warning'
  | 'matchmaker'
  | 'close';

export type ExplainerLang = 'en' | 'tr';

export interface ExplainerScene {
  id: SceneId;
  title: string;
  line: string;
  /** Second the line starts in the recording; worked out from line length when left out. */
  start?: number;
}

export interface ExplainerTrack {
  lang: ExplainerLang;
  label: string;
  /** Voiceover file (placeholder path until the recording is added). */
  audio: string;
  /** Length of the recording in seconds (an estimate until it is added). */
  total: number;
  scenes: ExplainerScene[];
}

/** Length each visual was designed for, in seconds. */
export const DESIGN: Record<SceneId, number> = {
  'welcome': 11,
  'problem': 15,
  'measure': 10,
  'img': 22,
  'ipi': 18,
  'library': 14,
  'early-warning': 24,
  'matchmaker': 19,
  'close': 9,
};

const media = (file: string) => `${import.meta.env.BASE_URL}media/${file}`;

export const EXPLAINER_TRACKS: Record<ExplainerLang, ExplainerTrack> = {
  en: {
    lang: 'en',
    label: 'English',
    audio: media('iris-explainer.mp3'),
    total: 174.9,
    scenes: [
    { id: 'welcome', start: 0.0, title: "Welcome", line: "Welcome to IRIS, the International Relations Intelligent System. This is how it works, and why every international office needs it." },
    { id: 'problem', start: 9.0, title: "The problem", line: "Universities run dozens, often hundreds, of international partnerships. Yet most are still managed through spreadsheets, email threads and memory. Agreements expire unnoticed. Exchanges dwindle. By the time anyone reacts, the partnership has quietly died." },
    { id: 'measure', start: 28.9, title: "Built on research", line: "What sets IRIS apart from other AI software is that it rests on science. Two indices built from the research of its own developers, Dr. Osman Gültekin and Saadan Qasmani, IMG and IPI, give every institution a clear and comparable picture of where it stands." },
    { id: 'img', start: 48.2, title: "IMG: the gap", line: "The Internationalization Maturity Gap, or IMG, averages three gaps. Information asymmetry: how hard it is to find and reach the right partners. Workflow fragmentation: how many departments and days an agreement takes, and how many are abandoned. And digital infrastructure deficit: the systems still missing. Zero means no gap. One means the widest." },
    { id: 'ipi', start: 78.0, title: "IPI: the potential", line: "The Internationalization Potential Index, or IPI, measures the capacity to close that gap. It combines leadership commitment, meaning a strategy, an office and a budget, with faculty readiness to adopt digital tools, then scales the result by how much of the gap remains." },
    { id: 'library', start: 97.0, title: "Private Data Library", line: "Behind every number sits a private Data Library. Your agreements, reports and mobility records stay under your control, and they feed Otto, the IRIS AI assistant, so every answer is grounded in your own evidence." },
    { id: 'early-warning', start: 115.1, title: "Early Warning", line: "Now, the first of two flagship tools: Early Warning. IRIS watches the health of every partnership, from exchange numbers and response times to activity and MOU milestones. It flags the ones that are slipping, months before they fail, and explains why. It also forecasts which countries are likely to send you students next year." },
    { id: 'matchmaker', start: 142.4, title: "Partner Matchmaker", line: "The second is the Partner Matchmaker. Comparing IMG and IPI profiles from both sides, IRIS suggests who each university should partner with, with a match score and clear reasons. Think of it as a professional network for international offices, driven by data, not by chance." },
    { id: 'close', start: 162.3, title: "IRIS", line: "IRIS moves international relations from reacting to what happened, to acting on what is about to happen. Explore the sample network and see it for yourself." },
  ],
  },
  tr: {
    lang: 'tr',
    label: 'Türkçe',
    audio: media('iris-explainer-tr.mp3'),
    total: 164.3,
    scenes: [
    { id: 'welcome', start: 0.0, title: "Karşılama", line: "IRIS'e hoş geldiniz: Uluslararası İlişkiler Akıllı Sistemi. İşte nasıl çalıştığı ve neden her uluslararası ofisin ona ihtiyaç duyduğu." },
    { id: 'problem', start: 13.6, title: "Sorun", line: "Üniversiteler onlarca, hatta yüzlerce uluslararası ortaklık yürütüyor. Ama bunların çoğu hâlâ Excel tabloları, e-posta zincirleri ve hafızayla yönetiliyor. Anlaşmaların süresi fark edilmeden doluyor. Değişim sayıları sessizce eriyor. Biri fark ettiğinde ise ortaklık çoktan bitmiş oluyor." },
    { id: 'measure', start: 28.4, title: "Bilimle ölçmek", line: "IRIS'i diğer yapay zekâ yazılımlarından ayıran şey şu: bilimsel araştırmaya dayanıyor. Geliştiricileri Dr. Osman Gültekin ve Saadan Qasmani'nin kendi çalışmalarıyla ortaya koyduğu iki endeks, IMG ve IPI, her kurumun nerede durduğunu net ve karşılaştırılabilir biçimde ölçüyor." },
    { id: 'img', start: 49.7, title: "IMG: açık", line: "Uluslararasılaşma Olgunluk Açığı, yani IMG, üç açığın ortalamasıdır. Bilgi asimetrisi: doğru ortakları bulmanın ve onlara ulaşmanın ne kadar zor olduğu. İş akışı parçalanması: bir anlaşmanın kaç birimden geçtiği, kaç gün sürdüğü ve kaçının yarıda kaldığı. Ve dijital altyapı eksikliği: hâlâ var olmayan sistemler. Sıfır, hiç açık yok demek. Bir ise en geniş açık." },
    { id: 'ipi', start: 75.3, title: "IPI: potansiyel", line: "Uluslararasılaşma Potansiyel Endeksi, yani IPI, bu açığı kapatma kapasitesini ölçer. Liderlik bağlılığını, yani bir stratejiyi, bir ofisi ve bir bütçeyi, akademik kadronun dijital araçlara hazırlığıyla birleştirir ve sonucu kalan açığa göre ölçekler." },
    { id: 'library', start: 92.5, title: "Özel Veri Kütüphanesi", line: "Her rakamın arkasında özel bir Veri Kütüphanesi var. Anlaşmalarınız, raporlarınız ve hareketlilik kayıtlarınız sizin kontrolünüzde kalıyor ve IRIS'in yapay zekâ asistanı Otto'yu besliyor. Böylece her yanıt kendi kanıtlarınıza dayanıyor." },
    { id: 'early-warning', start: 109.4, title: "Erken Uyarı", line: "Şimdi iki amiral gemisi aracın ilki: Erken Uyarı. IRIS her ortaklığın sağlığını izler: değişim sayılarından yanıt sürelerine, etkinlikten mutabakat zaptı takvimine kadar. Zayıflayan ortaklıkları, bitmeden aylar önce işaretler ve nedenini açıklar. Gelecek yıl hangi ülkelerden öğrenci gelmesinin muhtemel olduğunu da öngörür." },
    { id: 'matchmaker', start: 134.6, title: "Ortak Eşleştirici", line: "İkincisi, Ortak Eşleştirici. IRIS, IMG ve IPI profillerini iki taraftan da karşılaştırır ve her üniversitenin kiminle ortaklık kurması gerektiğini, bir eşleşme puanı ve net gerekçelerle önerir. Uluslararası ofisler için bir profesyonel ağ düşünün; tesadüfe değil, veriye dayanan bir ağ." },
    { id: 'close', start: 154.2, title: "IRIS", line: "IRIS, uluslararası ilişkileri olanlara tepki vermekten, olmak üzere olana göre harekete geçmeye taşır. Örnek ağı keşfedin ve kendiniz görün." },
  ],
  },
};

/** Start of every scene in seconds, on a timeline `total` long. */
export function sceneStarts(track: ExplainerTrack, total = track.total): number[] {
  const GAP = 0.6; // pause between scenes, in seconds
  const chars = track.scenes.map((s) => s.line.length);
  const speech = Math.max(1, total - GAP * track.scenes.length);
  const perChar = speech / chars.reduce((a, b) => a + b, 0);
  const out: number[] = [];
  let at = 0;
  track.scenes.forEach((s, i) => {
    const explicit = s.start != null ? (s.start / track.total) * total : null;
    out.push(explicit ?? at);
    at = (explicit ?? at) + chars[i] * perChar + GAP;
  });
  return out;
}


const OPEN_EVENT = 'iris:open-explainer';

export function openExplainer(): void {
  window.dispatchEvent(new Event(OPEN_EVENT));
}

export function onOpenExplainer(fn: () => void): () => void {
  window.addEventListener(OPEN_EVENT, fn);
  return () => window.removeEventListener(OPEN_EVENT, fn);
}
