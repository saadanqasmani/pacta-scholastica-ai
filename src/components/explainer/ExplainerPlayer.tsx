import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import {
  CalendarX2,
  Captions,
  Check,
  Compass,
  Database,
  Eye,
  FileSpreadsheet,
  FileText,
  Gauge,
  Loader2,
  Lock,
  Mail,
  Pause,
  Play,
  Radar,
  RotateCcw,
  SkipBack,
  SkipForward,
  Sparkles,
  Target,
  TrendingDown,
  TrendingUp,
  X,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { ProgressRing, RiskMeter, TrendLine } from '@/components/visual';
import { useLanguage } from '@/contexts/LanguageContext';
import { DESIGN, EXPLAINER_TRACKS, sceneStarts, type ExplainerLang, type SceneId } from './explainerScript';

type AudioState = 'loading' | 'ok' | 'missing';

/** Picks the English or Turkish label for the visuals. */
const LangCtx = createContext<ExplainerLang>('en');
function useL() {
  const lang = useContext(LangCtx);
  return (en: string, tr: string) => (lang === 'tr' ? tr : en);
}

const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
const fmt = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

/** Index of the scene playing at time `t`, given each scene's start. */
function sceneAt(starts: number[], t: number): number {
  let i = 0;
  for (let k = 0; k < starts.length; k++) if (t >= starts[k]) i = k;
  return i;
}

/* ---------- animation helpers: everything is a function of scene time ---------- */

/** Fade-and-rise in once the scene clock passes `at` seconds. */
function In({ t, at, children, className, from = 'up' }: { t: number; at: number; children: ReactNode; className?: string; from?: 'up' | 'left' | 'right' | 'pop' }) {
  const shown = t >= at;
  const hidden = { up: 'translate-y-4', left: '-translate-x-8', right: 'translate-x-8', pop: 'scale-75' }[from];
  return (
    <div className={cn('transition-all duration-700 ease-out', shown ? 'translate-x-0 translate-y-0 scale-100 opacity-100' : `opacity-0 ${hidden}`, className)}>
      {children}
    </div>
  );
}

/** 0 → 1 between `at` and `at + dur` seconds, eased. */
const ramp = (t: number, at: number, dur = 1.2) => {
  const p = clamp01((t - at) / dur);
  return 1 - Math.pow(1 - p, 3);
};

function Bar({ value, tone, className }: { value: number; tone: string; className?: string }) {
  return (
    <div className={cn('h-3 w-full overflow-hidden rounded-full bg-slate-100', className)}>
      <div className={cn('h-full rounded-full transition-[width] duration-300', tone)} style={{ width: `${value * 100}%` }} />
    </div>
  );
}

function SampleTag() {
  const l = useL();
  return <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-amber-800">{l('Illustrative sample', 'Örnek veri')}</span>;
}

function Logo({ size = 'lg' }: { size?: 'lg' | 'md' }) {
  return (
    <span className={cn('flex items-center justify-center bg-gradient-to-br from-primary via-blue-500 to-violet-500 shadow-[0_14px_34px_-10px_hsl(var(--primary)/0.75)]', size === 'lg' ? 'h-20 w-20 rounded-[26px]' : 'h-14 w-14 rounded-[20px]')}>
      <Eye className={cn('text-white', size === 'lg' ? 'h-10 w-10' : 'h-7 w-7')} />
    </span>
  );
}

/* ---------- scenes ---------- */

function Globe({ t }: { t: number }) {
  return (
    <svg viewBox="0 0 200 200" className="absolute inset-0 m-auto h-[110%] w-[110%] opacity-[0.12]" aria-hidden>
      <g fill="none" stroke="currentColor" strokeWidth="0.6" className="text-primary" transform={`rotate(${t * 4} 100 100)`}>
        <circle cx="100" cy="100" r="90" />
        {[20, 45, 70].map((r) => <ellipse key={r} cx="100" cy="100" rx={r} ry="90" />)}
        {[-60, -30, 0, 30, 60].map((y) => <ellipse key={y} cx="100" cy={100 + y} rx={Math.sqrt(8100 - y * y)} ry="6" />)}
      </g>
    </svg>
  );
}

function Welcome({ t }: { t: number }) {
  const l = useL();
  const name = l('International Relations Intelligent System', 'Uluslararası İlişkiler Akıllı Sistemi');
  const typed = name.slice(0, Math.floor(clamp01((t - 1.6) / 2.4) * name.length));
  return (
    <div className="relative flex h-full flex-col items-center justify-center gap-4 text-center">
      <Globe t={t} />
      <In t={t} at={0.2} from="pop"><Logo /></In>
      <In t={t} at={0.8}><h3 className="text-5xl font-semibold tracking-tight sm:text-6xl">IRIS</h3></In>
      <p className="min-h-[1.5em] text-base font-medium text-slate-600 sm:text-lg">{typed}<span className={cn('ml-0.5 inline-block h-5 w-0.5 translate-y-1 bg-primary', t > 4.4 && 'opacity-0')} /></p>
      <In t={t} at={5}><p className="max-w-md text-sm text-slate-500">{l('The intelligence layer for university international offices.', 'Üniversitelerin uluslararası ofisleri için zekâ katmanı.')}</p></In>
    </div>
  );
}

function Problem({ t }: { t: number }) {
  const l = useL();
  const cards = [
    { icon: FileSpreadsheet, label: 'partners_final_v7.xlsx', rot: -6, at: 2, tone: 'text-emerald-600' },
    { icon: Mail, label: 'Re: Re: Fwd: MOU draft', rot: 4, at: 3, tone: 'text-blue-600' },
    { icon: CalendarX2, label: l('Renewal? (ask Ayşe)', 'Yenileme? (Ayşe\'ye sor)'), rot: -3, at: 4, tone: 'text-violet-600' },
  ];
  const shrink = 1 - 0.85 * ramp(t, 8.5, 2.5);
  const fade = 1 - ramp(t, 11, 2.5);
  return (
    <div className="flex h-full flex-col items-center justify-center gap-6">
      <div className="flex flex-wrap items-center justify-center gap-3">
        {cards.map((c) => (
          <In key={c.label} t={t} at={c.at} from="pop">
            <div className="flex items-center gap-2 rounded-2xl border bg-white px-3 py-2.5 shadow-sm" style={{ transform: `rotate(${c.rot}deg)` }}>
              <c.icon className={cn('h-5 w-5', c.tone)} />
              <span className="text-sm text-slate-700">{c.label}</span>
            </div>
          </In>
        ))}
      </div>
      <div className="grid w-full max-w-xl gap-3 sm:grid-cols-2">
        <In t={t} at={6.5}>
          <div className="rounded-2xl border bg-white p-3 shadow-sm">
            <div className="flex items-center justify-between text-sm"><span className="font-medium">{l('MOU with partner', 'Ortakla mutabakat')}</span><span className="rounded-full bg-rose-100 px-2 py-0.5 text-xs font-semibold text-rose-700">{l('Expired', 'Süresi doldu')}</span></div>
            <p className="mt-1 text-xs text-slate-500">{l('Ended 7 months ago. Nobody noticed.', '7 ay önce bitti. Kimse fark etmedi.')}</p>
          </div>
        </In>
        <In t={t} at={8}>
          <div className="rounded-2xl border bg-white p-3 shadow-sm">
            <div className="flex items-center justify-between text-sm"><span className="font-medium">{l('Exchange students', 'Değişim öğrencileri')}</span><span className="text-xs text-rose-600">{Math.round(24 * shrink)} / {l('yr', 'yıl')}</span></div>
            <Bar value={shrink} tone="bg-rose-400" className="mt-2" />
          </div>
        </In>
      </div>
      <In t={t} at={10.5}>
        <div className="flex items-center gap-3 text-sm text-slate-600">
          <span className="h-3 w-3 rounded-full bg-primary" />
          <span className="h-0.5 w-32 bg-primary transition-opacity sm:w-48" style={{ opacity: fade }} />
          <span className="h-3 w-3 rounded-full bg-primary" style={{ opacity: 0.3 + 0.7 * fade }} />
          <span className={cn('font-medium text-rose-600 transition-opacity duration-700', t > 12.5 ? 'opacity-100' : 'opacity-0')}>{l('Partnership lost', 'Ortaklık kaybedildi')}</span>
        </div>
      </In>
    </div>
  );
}

function Measure({ t }: { t: number }) {
  const l = useL();
  const img = 0.5 * ramp(t, 3.5, 1.6);
  const ipi = 0.31 * ramp(t, 5, 1.6);
  return (
    <div className="flex h-full flex-col items-center justify-center gap-6">
      <In t={t} at={0.3}><p className="text-sm font-semibold uppercase tracking-[0.2em] text-primary">{l('Measure first', 'Önce ölç')}</p></In>
      <div className="flex flex-wrap items-center justify-center gap-10">
        <In t={t} at={3} from="pop" className="flex flex-col items-center gap-2">
          <ProgressRing value={img} max={1} size={150} stroke={14} tone="amber" label={img.toFixed(2)} sublabel="IMG" />
          <p className="text-sm font-medium">{l('The gap', 'Açık')}</p>
          <p className="text-xs text-slate-500">{l('lower is better', 'düşük olması iyi')}</p>
        </In>
        <In t={t} at={4.5} from="pop" className="flex flex-col items-center gap-2">
          <ProgressRing value={ipi} max={1} size={150} stroke={14} tone="emerald" label={ipi.toFixed(2)} sublabel="IPI" />
          <p className="text-sm font-medium">{l('The potential', 'Potansiyel')}</p>
          <p className="text-xs text-slate-500">{l('higher is better', 'yüksek olması iyi')}</p>
        </In>
      </div>
      <In t={t} at={7}><p className="text-sm text-slate-600">{l('Built on its developers\' own research. One clear, comparable picture for every institution.', 'Geliştiricilerinin kendi araştırmasına dayanır. Her kurum için net, karşılaştırılabilir bir tablo.')}</p></In>
    </div>
  );
}

function Img({ t }: { t: number }) {
  const l = useL();
  const rows = [
    { key: 'IA', name: l('Information asymmetry', 'Bilgi asimetrisi'), hint: l('finding and reaching partners', 'ortak bulmak ve ulaşmak'), v: 0.38, at: 3 },
    { key: 'WF', name: l('Workflow fragmentation', 'İş akışı parçalanması'), hint: l('departments, days, abandoned deals', 'birimler, günler, yarıda kalan anlaşmalar'), v: 0.52, at: 8 },
    { key: 'DID', name: l('Digital infrastructure deficit', 'Dijital altyapı eksikliği'), hint: l('systems still missing', 'hâlâ eksik sistemler'), v: 0.6, at: 14.5 },
  ];
  const marker = ramp(t, 19, 1.5) * 0.5;
  return (
    <div className="mx-auto flex h-full w-full max-w-xl flex-col justify-center gap-4">
      <In t={t} at={0.3}><p className="text-sm font-semibold uppercase tracking-[0.2em] text-amber-600">{l('IMG · Internationalization Maturity Gap', 'IMG · Uluslararasılaşma Olgunluk Açığı')}</p></In>
      {rows.map((r) => (
        <In key={r.key} t={t} at={r.at} from="left">
          <div className="rounded-2xl border bg-white p-3 shadow-sm">
            <div className="flex items-baseline justify-between gap-2">
              <span className="text-sm font-semibold"><span className="mr-2 rounded-md bg-amber-100 px-1.5 py-0.5 text-xs text-amber-800">{r.key}</span>{r.name}</span>
              <span className="text-sm tabular-nums text-slate-600">{(r.v * ramp(t, r.at + 0.3)).toFixed(2)}</span>
            </div>
            <p className="mt-0.5 text-xs text-slate-500">{r.hint}</p>
            <Bar value={r.v * ramp(t, r.at + 0.3)} tone="bg-gradient-to-r from-amber-300 to-amber-500" className="mt-2" />
          </div>
        </In>
      ))}
      <In t={t} at={17.5} from="pop">
        <div className="rounded-2xl bg-amber-50 p-3 text-center font-mono text-sm text-amber-900 sm:text-base">IMG = (IA + WF + DID) / 3 = <b>0.50</b></div>
      </In>
      <In t={t} at={19}>
        <div className="relative pt-1">
          <div className="h-2.5 rounded-full bg-gradient-to-r from-emerald-400 via-amber-400 to-rose-500" />
          <span className="absolute top-0 h-4.5 w-1.5 -translate-x-1/2 rounded-full bg-slate-900 transition-[left] duration-300" style={{ left: `${marker * 100}%`, height: 18 }} />
          <div className="mt-1 flex justify-between text-xs text-slate-500"><span>{l('0 · no gap', '0 · açık yok')}</span><span>{l('1 · widest gap', '1 · en geniş açık')}</span></div>
        </div>
      </In>
    </div>
  );
}

function Ipi({ t }: { t: number }) {
  const l = useL();
  const ticks = [
    { label: l('Strategy', 'Strateji'), at: 6 },
    { label: l('Office', 'Ofis'), at: 6.8 },
    { label: l('Budget', 'Bütçe'), at: 7.6 },
  ];
  return (
    <div className="mx-auto flex h-full w-full max-w-xl flex-col justify-center gap-4">
      <In t={t} at={0.3}><p className="text-sm font-semibold uppercase tracking-[0.2em] text-emerald-600">{l('IPI · Internationalization Potential Index', 'IPI · Uluslararasılaşma Potansiyel Endeksi')}</p></In>
      <In t={t} at={4.5} from="left">
        <div className="rounded-2xl border bg-white p-3 shadow-sm">
          <div className="flex items-baseline justify-between"><span className="text-sm font-semibold"><span className="mr-2 rounded-md bg-emerald-100 px-1.5 py-0.5 text-xs text-emerald-800">LC</span>{l('Leadership commitment', 'Liderlik bağlılığı')}</span><span className="text-sm tabular-nums text-slate-600">{(0.67 * ramp(t, 6, 2.2)).toFixed(2)}</span></div>
          <div className="mt-2 flex flex-wrap gap-2">
            {ticks.map((k, i) => (
              <span key={k.label} className={cn('flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-medium transition-all duration-500', t >= k.at ? (i < 2 ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-100 text-slate-500') : 'bg-slate-50 text-slate-300')}>
                {i < 2 ? <Check className="h-3 w-3" /> : <X className="h-3 w-3" />} {k.label}
              </span>
            ))}
          </div>
        </div>
      </In>
      <In t={t} at={9.5} from="left">
        <div className="rounded-2xl border bg-white p-3 shadow-sm">
          <div className="flex items-baseline justify-between"><span className="text-sm font-semibold"><span className="mr-2 rounded-md bg-emerald-100 px-1.5 py-0.5 text-xs text-emerald-800">RF</span>{l('Faculty readiness for digital tools', 'Akademik kadronun dijital hazırlığı')}</span><span className="text-sm tabular-nums text-slate-600">{(0.58 * ramp(t, 10)).toFixed(2)}</span></div>
          <Bar value={0.58 * ramp(t, 10)} tone="bg-gradient-to-r from-emerald-300 to-emerald-500" className="mt-2" />
        </div>
      </In>
      <In t={t} at={13} from="pop">
        <div className="rounded-2xl bg-emerald-50 p-3 text-center font-mono text-sm text-emerald-900 sm:text-base">
          IPI = ((LC + RF) / 2) × (1 − IMG)
          <span className={cn('block transition-opacity duration-700', t >= 15 ? 'opacity-100' : 'opacity-0')}>= ((0.67 + 0.58) / 2) × (1 − 0.50) = <b>0.31</b></span>
        </div>
      </In>
    </div>
  );
}

function Library({ t }: { t: number }) {
  const l = useL();
  const docs = [
    { label: l('MOU · Univ. of Tirana', 'Mutabakat · Tiran Üniv.'), at: 2.5 },
    { label: l('Annual report 2025', 'Faaliyet raporu 2025'), at: 3.5 },
    { label: l('Mobility records', 'Hareketlilik kayıtları'), at: 4.5 },
  ];
  return (
    <div className="grid h-full items-center gap-6 sm:grid-cols-2">
      <div className="flex flex-col items-center gap-3">
        <div className="space-y-2">
          {docs.map((d) => {
            const into = ramp(t, d.at + 1.4, 1);
            return (
              <In key={d.label} t={t} at={d.at} from="left">
                <div className="flex items-center gap-2 rounded-xl border bg-white px-3 py-2 text-sm shadow-sm transition-transform duration-300" style={{ transform: `translateY(${into * 10}px) scale(${1 - into * 0.08})` }}>
                  <FileText className="h-4 w-4 text-primary" /> {d.label}
                </div>
              </In>
            );
          })}
        </div>
        <In t={t} at={1} from="pop">
          <div className="relative flex h-24 w-40 flex-col items-center justify-center rounded-3xl bg-gradient-to-br from-primary to-violet-500 text-white shadow-lg">
            <Database className="h-7 w-7" />
            <span className="mt-1 text-sm font-semibold">{l('Data Library', 'Veri Kütüphanesi')}</span>
            <span className="absolute -right-2 -top-2 flex h-8 w-8 items-center justify-center rounded-full bg-white text-primary shadow"><Lock className="h-4 w-4" /></span>
          </div>
        </In>
        <In t={t} at={5.5}><p className="text-xs text-slate-500">{l('Private. Stays under your control.', 'Özel. Kontrol sizde kalır.')}</p></In>
      </div>
      <div className="space-y-3">
        <In t={t} at={8} from="right">
          <div className="ml-auto w-fit max-w-[16rem] rounded-2xl rounded-br-md bg-primary px-3 py-2 text-sm text-white">{l('Which partners are slipping?', 'Hangi ortaklıklar zayıflıyor?')}</div>
        </In>
        <In t={t} at={9.5} from="right">
          <div className="w-fit max-w-[18rem] rounded-2xl rounded-bl-md border bg-white px-3 py-2 text-sm shadow-sm">
            <span className="flex items-center gap-1 text-xs font-semibold text-primary"><Sparkles className="h-3 w-3" /> Otto</span>
            {l('Oof ya, Tirana and Bucharest. Exchanges fell two years running.', 'Oof ya, Tiran ve Bükreş. Değişimler iki yıldır düşüyor.')}
            <span className={cn('mt-1.5 flex w-fit items-center gap-1 rounded-full bg-blue-50 px-2 py-0.5 text-[11px] text-blue-700 transition-opacity duration-700', t >= 11 ? 'opacity-100' : 'opacity-0')}>
              <FileText className="h-3 w-3" /> {l('Source: Mobility records', 'Kaynak: Hareketlilik kayıtları')}
            </span>
          </div>
        </In>
      </div>
    </div>
  );
}

function EarlyWarning({ t }: { t: number }) {
  const l = useL();
  const score = Math.round(18 + 54 * ramp(t, 4, 3));
  const series = [24, 22, 19, 15, 11];
  const shown = Math.max(2, Math.min(series.length, 2 + Math.floor((t - 6) / 0.8)));
  const reasons = [
    { label: l('Exchanges down 54% in 4 years', 'Değişim 4 yılda %54 düştü'), at: 10.5 },
    { label: l('No contact in 5 months', '5 aydır temas yok'), at: 11.5 },
    { label: l('MOU ends in 4 months', 'Mutabakat 4 ay içinde bitiyor'), at: 12.5 },
  ];
  const markets = [
    { c: l('Germany', 'Almanya'), d: 12, at: 17 },
    { c: l('Nigeria', 'Nijerya'), d: 9, at: 17.6 },
    { c: l('Azerbaijan', 'Azerbaycan'), d: 6, at: 18.2 },
    { c: l('Iran', 'İran'), d: -7, at: 18.8 },
  ];
  return (
    <div className="grid h-full items-center gap-5 sm:grid-cols-[1.15fr_1fr]">
      <div className="space-y-3">
        <In t={t} at={0.3} className="flex flex-wrap items-center gap-2">
          <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-gradient-to-br from-rose-500 to-rose-600 text-white"><Radar className="h-4 w-4" /></span>
          <span className="text-lg font-semibold">{l('Early Warning', 'Erken Uyarı')}</span>
          <SampleTag />
        </In>
        <In t={t} at={2.5}>
          <div className="flex items-center gap-4 rounded-2xl border bg-white p-3 shadow-sm">
            <RiskMeter score={score} size={110} />
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold">{l('Partner university', 'Ortak üniversite')}</p>
              <p className={cn('text-xs font-semibold transition-colors', score >= 55 ? 'text-rose-600' : score >= 30 ? 'text-amber-600' : 'text-emerald-600')}>{score >= 55 ? l('At risk', 'Risk altında') : score >= 30 ? l('Watch', 'İzle') : l('Healthy', 'Sağlıklı')}</p>
              <div className="mt-1"><TrendLine values={series.slice(0, shown)} projected={t >= 9 ? 7 : null} tone="rose" width={150} height={44} /></div>
            </div>
          </div>
        </In>
        <div className="flex flex-wrap gap-2">
          {reasons.map((r) => (
            <In key={r.label} t={t} at={r.at} from="pop">
              <span className="block rounded-full bg-rose-50 px-2.5 py-1 text-xs font-medium text-rose-700">{r.label}</span>
            </In>
          ))}
        </div>
      </div>
      <In t={t} at={16} from="right">
        <div className="rounded-2xl border bg-white p-3 shadow-sm">
          <p className="text-sm font-semibold">{l('Next year\'s students, by country', 'Gelecek yılın öğrencileri, ülkeye göre')}</p>
          <ul className="mt-2 space-y-2">
            {markets.map((m) => (
              <li key={m.c} className={cn('flex items-center gap-2 text-sm transition-all duration-500', t >= m.at ? 'opacity-100' : 'translate-x-4 opacity-0')}>
                {m.d > 0 ? <TrendingUp className="h-4 w-4 text-emerald-600" /> : <TrendingDown className="h-4 w-4 text-rose-600" />}
                <span className="flex-1">{m.c}</span>
                <span className={cn('tabular-nums font-semibold', m.d > 0 ? 'text-emerald-700' : 'text-rose-700')}>{m.d > 0 ? '+' : ''}{m.d}%</span>
              </li>
            ))}
          </ul>
        </div>
      </In>
    </div>
  );
}

function Profile({ name, place, img, ipi }: { name: string; place: string; img: number; ipi: number }) {
  return (
    <div className="w-40 rounded-2xl border bg-white p-3 text-center shadow-sm sm:w-44">
      <p className="truncate text-sm font-semibold">{name}</p>
      <p className="text-xs text-slate-500">{place}</p>
      <div className="mt-2 flex justify-center gap-3 text-xs">
        <span className="rounded-md bg-amber-50 px-1.5 py-0.5 text-amber-800">IMG {img.toFixed(2)}</span>
        <span className="rounded-md bg-emerald-50 px-1.5 py-0.5 text-emerald-800">IPI {ipi.toFixed(2)}</span>
      </div>
    </div>
  );
}

function Matchmaker({ t }: { t: number }) {
  const l = useL();
  const together = ramp(t, 3, 1.4);
  const score = Math.round(82 * ramp(t, 5.5, 2));
  const chips = [
    { label: l('You gain: information flow', 'Siz kazanırsınız: bilgi akışı'), tone: 'bg-violet-50 text-violet-700', at: 9 },
    { label: l('They gain: faculty readiness', 'Onlar kazanır: akademik hazırlık'), tone: 'bg-blue-50 text-blue-700', at: 10.2 },
    { label: l('Opens a new region', 'Yeni bir bölge açar'), tone: 'bg-emerald-50 text-emerald-700', at: 11.4 },
  ];
  const nodes = [[20, 30], [60, 12], [100, 34], [140, 14], [180, 32], [40, 62], [120, 64], [160, 58]];
  const links = [[0, 1], [1, 2], [2, 3], [3, 4], [0, 5], [2, 6], [6, 7], [4, 7], [5, 6]];
  const grow = ramp(t, 14, 2.5);
  return (
    <div className="flex h-full flex-col items-center justify-center gap-4">
      <In t={t} at={0.3} className="flex flex-wrap items-center justify-center gap-2">
        <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-gradient-to-br from-violet-500 to-violet-600 text-white"><Target className="h-4 w-4" /></span>
        <span className="text-lg font-semibold">{l('Partner Matchmaker', 'Ortak Eşleştirici')}</span>
        <SampleTag />
      </In>
      <div className="flex items-center justify-center gap-2 sm:gap-4">
        <div style={{ transform: `translateX(${(1 - together) * -40}px)`, opacity: ramp(t, 1.5, 0.8) }}><Profile name={l('Your university', 'Üniversiteniz')} place="İstanbul" img={0.5} ipi={0.31} /></div>
        <div className={cn('transition-opacity duration-500', t >= 5 ? 'opacity-100' : 'opacity-0')}>
          <ProgressRing value={score} max={100} size={84} stroke={9} tone="violet" label={String(score)} sublabel={l('match', 'eşleşme')} />
        </div>
        <div style={{ transform: `translateX(${(1 - together) * 40}px)`, opacity: ramp(t, 1.5, 0.8) }}><Profile name={l('Partner candidate', 'Ortak adayı')} place={l('Europe', 'Avrupa')} img={0.34} ipi={0.44} /></div>
      </div>
      <div className="flex flex-wrap justify-center gap-2">
        {chips.map((c) => (
          <In key={c.label} t={t} at={c.at} from="pop"><span className={cn('block rounded-full px-2.5 py-1 text-xs font-medium', c.tone)}>{c.label}</span></In>
        ))}
      </div>
      <In t={t} at={13.5}>
        <svg viewBox="0 0 200 76" className="h-16 w-64 text-violet-500" aria-hidden>
          {links.map(([a, b], i) => {
            const [x1, y1] = nodes[a];
            const [x2, y2] = nodes[b];
            const p = clamp01(grow * links.length - i);
            return <line key={i} x1={x1} y1={y1} x2={x1 + (x2 - x1) * p} y2={y1 + (y2 - y1) * p} stroke="currentColor" strokeWidth="1.2" opacity="0.5" />;
          })}
          {nodes.map(([x, y], i) => <circle key={i} cx={x} cy={y} r={i === 2 ? 6 : 4} fill="currentColor" opacity={i === 2 ? 1 : 0.75} />)}
        </svg>
      </In>
    </div>
  );
}

function Close({ t }: { t: number }) {
  const l = useL();
  const pillars = [
    { icon: Gauge, label: l('Measure', 'Ölç'), sub: l('IMG and IPI', 'IMG ve IPI'), tone: 'from-amber-400 to-amber-500', at: 1.2 },
    { icon: Radar, label: l('Warn', 'Uyar'), sub: l('Early Warning', 'Erken Uyarı'), tone: 'from-rose-500 to-rose-600', at: 2 },
    { icon: Target, label: l('Match', 'Eşleştir'), sub: l('Partner Matchmaker', 'Ortak Eşleştirici'), tone: 'from-violet-500 to-violet-600', at: 2.8 },
  ];
  return (
    <div className="flex h-full flex-col items-center justify-center gap-5 text-center">
      <In t={t} at={0.2} from="pop"><Logo size="md" /></In>
      <div className="flex flex-wrap justify-center gap-3">
        {pillars.map((p) => (
          <In key={p.label} t={t} at={p.at} from="up">
            <div className="flex w-32 flex-col items-center gap-1.5 rounded-2xl border bg-white p-3 shadow-sm">
              <span className={cn('flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br text-white', p.tone)}><p.icon className="h-4 w-4" /></span>
              <span className="text-sm font-semibold">{p.label}</span>
              <span className="text-[11px] text-slate-500">{p.sub}</span>
            </div>
          </In>
        ))}
      </div>
      <In t={t} at={4}><p className="max-w-md text-base font-medium text-slate-700">{l('From reacting to what happened, to acting on what is about to happen.', 'Olana tepki vermekten, olmak üzere olana göre harekete geçmeye.')}</p></In>
      <In t={t} at={6.5} from="pop"><span className="block rounded-full bg-primary px-4 py-2 text-sm font-semibold text-white shadow">{l('Explore the sample network', 'Örnek ağı keşfedin')}</span></In>
    </div>
  );
}

const SCENE_VIEW: Record<SceneId, (p: { t: number }) => JSX.Element> = {
  welcome: Welcome,
  problem: Problem,
  measure: Measure,
  img: Img,
  ipi: Ipi,
  library: Library,
  'early-warning': EarlyWarning,
  matchmaker: Matchmaker,
  close: Close,
};

/** Splits a scene's line into caption chunks and picks the one for time `t` (proportional to length). */
function captionFor(line: string, t: number, dur: number): string {
  const parts = line.split(/(?<=[.!?:])\s+/);
  const total = parts.reduce((s, p) => s + p.length, 0);
  let acc = 0;
  for (const p of parts) {
    acc += p.length;
    if (t < (acc / total) * dur) return p;
  }
  return parts[parts.length - 1];
}

/* ---------- player ---------- */

export default function ExplainerPlayer({ onClose, onTour }: { onClose: () => void; onTour?: () => void }) {
  const { language } = useLanguage();
  const [lang, setLang] = useState<ExplainerLang>(language === 'tr' ? 'tr' : 'en');
  const track = EXPLAINER_TRACKS[lang];
  const audioRef = useRef<HTMLAudioElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const timeRef = useRef(0);
  const [time, setTime] = useState(0);
  const [playing, setPlaying] = useState(true);
  const [ended, setEnded] = useState(false);
  const [needsTap, setNeedsTap] = useState(false);
  const [captions, setCaptions] = useState(true);
  const [audio, setAudio] = useState<AudioState>('loading');
  const [duration, setDuration] = useState<number | null>(null);

  // The timeline is the recording's real length once it has loaded.
  const total = audio === 'ok' && duration ? duration : track.total;
  const starts = useMemo(() => sceneStarts(track, total), [track, total]);
  const startsRef = useRef(starts);
  startsRef.current = starts;
  const totalRef = useRef(total);
  totalRef.current = total;
  const sceneEnd = (i: number) => starts[i + 1] ?? total;

  // Give up on the voiceover if it has not loaded in time: captions-only mode.
  useEffect(() => {
    const id = window.setTimeout(() => setAudio((s) => (s === 'loading' ? 'missing' : s)), 3000);
    return () => window.clearTimeout(id);
  }, [lang]);

  // Start or stop the audio with the play state.
  useEffect(() => {
    const a = audioRef.current;
    if (!a || audio !== 'ok') return;
    if (playing && !ended) {
      if (Math.abs(a.currentTime - timeRef.current) > 0.3) a.currentTime = timeRef.current;
      a.play().catch(() => {
        setPlaying(false);
        setNeedsTap(true);
      });
    } else a.pause();
  }, [playing, ended, audio]);

  // The clock: follows the audio when there is one, otherwise runs on its own.
  useEffect(() => {
    if (!playing || ended || audio === 'loading') return;
    let raf = 0;
    let last = performance.now();
    const tick = (now: number) => {
      const a = audioRef.current;
      let next = timeRef.current;
      if (audio === 'ok' && a) next = a.currentTime;
      else next += (now - last) / 1000;
      last = now;
      if (next >= totalRef.current - 0.05) {
        timeRef.current = totalRef.current;
        setTime(totalRef.current);
        setEnded(true);
        setPlaying(false);
        return;
      }
      timeRef.current = next;
      setTime((prev) => (Math.abs(prev - next) >= 0.1 ? next : prev));
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [playing, ended, audio]);

  const seek = useCallback((to: number) => {
    const v = Math.max(0, Math.min(totalRef.current - 0.1, to));
    timeRef.current = v;
    setTime(v);
    setEnded(false);
    const a = audioRef.current;
    if (a && a.readyState > 0) a.currentTime = v;
  }, []);

  const index = sceneAt(starts, time);
  const scene = track.scenes[index];
  const sceneT = time - starts[index];
  const sceneDur = Math.max(0.1, sceneEnd(index) - starts[index]);
  const View = SCENE_VIEW[scene.id];
  const visualT = (sceneT / sceneDur) * DESIGN[scene.id];

  const toggle = useCallback(() => {
    setNeedsTap(false);
    if (ended) {
      seek(0);
      setPlaying(true);
    } else setPlaying((p) => !p);
  }, [ended, seek]);
  const goScene = useCallback(
    (i: number) => seek(startsRef.current[Math.max(0, Math.min(startsRef.current.length - 1, i))]),
    [seek]
  );
  const back = useCallback(() => {
    const st = startsRef.current;
    const i = sceneAt(st, timeRef.current);
    goScene(timeRef.current - st[i] < 1.5 ? i - 1 : i);
  }, [goScene]);

  // Switching language keeps your place: the same scene, in the other voice.
  const switchLang = (next: ExplainerLang) => {
    if (next === lang) return;
    const i = sceneAt(starts, timeRef.current);
    const nextTrack = EXPLAINER_TRACKS[next];
    const at = sceneStarts(nextTrack)[i];
    audioRef.current?.pause();
    timeRef.current = at;
    setTime(at);
    setDuration(null);
    setAudio('loading');
    setEnded(false);
    setLang(next);
  };

  // Keyboard: space play/pause, arrows scene, Esc close. Body scroll locked while open.
  useEffect(() => {
    panelRef.current?.focus();
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      else if (e.key === ' ' || e.key === 'k') { e.preventDefault(); toggle(); }
      else if (e.key === 'ArrowRight') goScene(sceneAt(startsRef.current, timeRef.current) + 1);
      else if (e.key === 'ArrowLeft') back();
    };
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = prev;
    };
  }, [onClose, toggle, goScene, back]);

  const caption = useMemo(() => captionFor(scene.line, sceneT, sceneDur), [scene.line, sceneT, sceneDur]);
  const tr = lang === 'tr';

  return createPortal(
    <LangCtx.Provider value={lang}>
    <div className="fixed inset-0 z-[200] flex items-stretch justify-center bg-slate-900/40 backdrop-blur-sm sm:items-center sm:p-6" role="dialog" aria-modal="true" aria-labelledby="iris-explainer-title">
      <audio
        key={lang}
        ref={audioRef}
        src={track.audio}
        preload="auto"
        onLoadedMetadata={(e) => {
          const d = e.currentTarget.duration;
          if (isFinite(d) && d > 0) {
            e.currentTarget.currentTime = timeRef.current * (d / track.total);
            timeRef.current = e.currentTarget.currentTime;
            setDuration(d);
            setAudio('ok');
          } else setAudio('missing');
        }}
        onError={() => setAudio('missing')}
      />
      <div ref={panelRef} tabIndex={-1} className="relative flex h-[100dvh] w-full max-w-4xl flex-col overflow-hidden bg-[#f7f9fc] outline-none sm:h-auto sm:max-h-[calc(100dvh-3rem)] sm:rounded-[28px] sm:border sm:shadow-2xl">
        {/* header */}
        <div className="flex items-center justify-between gap-3 border-b bg-white/80 px-4 py-3">
          <div className="flex min-w-0 items-center gap-2">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-primary via-blue-500 to-violet-500"><Eye className="h-4 w-4 text-white" /></span>
            <div className="min-w-0">
              <h2 id="iris-explainer-title" className="truncate text-sm font-semibold">{tr ? 'IRIS nasıl çalışır' : 'How IRIS works'}</h2>
              <p className="truncate text-xs text-slate-500">{index + 1} / {track.scenes.length} · {scene.title}</p>
            </div>
          </div>
          <div className="flex shrink-0 items-center gap-1">
            <div role="group" aria-label="Language" className="flex rounded-full bg-slate-100 p-0.5 text-xs font-semibold">
              {(['en', 'tr'] as ExplainerLang[]).map((l) => (
                <button
                  key={l}
                  type="button"
                  onClick={() => switchLang(l)}
                  aria-pressed={lang === l}
                  title={EXPLAINER_TRACKS[l].label}
                  className={cn('h-8 rounded-full px-3 transition', lang === l ? 'bg-white text-primary shadow-sm' : 'text-slate-500 hover:text-slate-800')}
                >
                  {l.toUpperCase()}
                </button>
              ))}
            </div>
            <button type="button" onClick={onClose} className="flex h-9 items-center gap-1 rounded-full px-3 text-xs font-medium text-slate-600 hover:bg-slate-100">
              {tr ? 'Geç' : 'Skip'} <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* stage */}
        <div className="relative min-h-0 flex-1 overflow-y-auto px-4 py-6 sm:aspect-[16/9] sm:flex-none sm:overflow-hidden sm:px-10">
          <div key={scene.id} className="h-full animate-in fade-in duration-500">
            <View t={visualT} />
          </div>

          {(needsTap || (audio === 'loading' && !ended)) && (
            <div className="absolute inset-0 flex items-center justify-center bg-white/60">
              {needsTap ? (
                <button type="button" onClick={toggle} className="flex items-center gap-2 rounded-full bg-primary px-5 py-3 text-sm font-semibold text-white shadow-lg">
                  <Play className="h-5 w-5" /> {tr ? 'Oynatmak için dokunun' : 'Tap to play'}
                </button>
              ) : (
                <span className="flex items-center gap-2 text-sm text-slate-600"><Loader2 className="h-4 w-4 animate-spin" /> {tr ? 'Seslendirme yükleniyor…' : 'Loading voiceover…'}</span>
              )}
            </div>
          )}

          {ended && (
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-white/85 p-6 text-center">
              <p className="text-lg font-semibold">{tr ? 'İşte birkaç dakikada IRIS.' : 'That is IRIS in a few minutes.'}</p>
              <div className="flex flex-wrap justify-center gap-2">
                <button type="button" onClick={toggle} className="flex items-center gap-1.5 rounded-full border bg-white px-4 py-2 text-sm font-medium"><RotateCcw className="h-4 w-4" /> {tr ? 'Yeniden izle' : 'Watch again'}</button>
                {onTour && <button type="button" onClick={onTour} className="flex items-center gap-1.5 rounded-full border bg-white px-4 py-2 text-sm font-medium"><Compass className="h-4 w-4" /> {tr ? 'Rehberli turu başlat' : 'Start the guided tour'}</button>}
                <button type="button" onClick={onClose} className="rounded-full bg-primary px-4 py-2 text-sm font-semibold text-white">{tr ? 'Devam' : 'Continue'}</button>
              </div>
            </div>
          )}
        </div>

        {/* captions */}
        {captions && (
          <div className="flex min-h-[4.5rem] items-center justify-center border-t bg-white px-4 py-3 sm:min-h-[4rem]" aria-live="polite">
            <p className="max-w-2xl text-center text-sm leading-snug text-slate-800 sm:text-base">{caption}</p>
          </div>
        )}

        {/* controls */}
        <div className="border-t bg-white px-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-2">
          <div className="relative flex h-5 items-center">
            <input
              type="range"
              min={0}
              max={total}
              step={0.1}
              value={time}
              onChange={(e) => seek(Number(e.target.value))}
              aria-label="Position"
              className="w-full accent-[hsl(var(--primary))]"
            />
          </div>
          <div className="mt-0.5 flex gap-0.5" aria-hidden>
            {track.scenes.map((s, i) => (
              <button
                key={s.id}
                type="button"
                tabIndex={-1}
                onClick={() => goScene(i)}
                title={s.title}
                className={cn('h-1.5 rounded-full transition-colors', i < index ? 'bg-primary/60' : i === index ? 'bg-primary' : 'bg-slate-200')}
                style={{ flex: sceneEnd(i) - starts[i] }}
              />
            ))}
          </div>
          <div className="mt-2 flex items-center gap-1">
            <button type="button" onClick={back} aria-label="Previous scene" className="flex h-10 w-10 items-center justify-center rounded-full hover:bg-slate-100"><SkipBack className="h-4 w-4" /></button>
            <button type="button" onClick={toggle} aria-label={playing ? 'Pause' : 'Play'} className="flex h-11 w-11 items-center justify-center rounded-full bg-primary text-white shadow">
              {playing ? <Pause className="h-5 w-5" /> : <Play className="ml-0.5 h-5 w-5" />}
            </button>
            <button type="button" onClick={() => goScene(index + 1)} aria-label="Next scene" disabled={index === track.scenes.length - 1} className="flex h-10 w-10 items-center justify-center rounded-full hover:bg-slate-100 disabled:opacity-40"><SkipForward className="h-4 w-4" /></button>
            <span className="ml-1 text-xs tabular-nums text-slate-500">{fmt(time)} / {fmt(total)}</span>
            {audio === 'missing' && <span className="ml-2 hidden truncate text-xs text-amber-700 sm:inline">{tr ? 'Seslendirme henüz eklenmedi: yalnızca altyazı' : 'Voiceover not added yet: captions only'}</span>}
            <button
              type="button"
              onClick={() => setCaptions((c) => !c)}
              aria-pressed={captions}
              aria-label="Captions"
              className={cn('ml-auto flex h-10 items-center gap-1 rounded-full px-3 text-xs font-medium', captions ? 'bg-primary/10 text-primary' : 'text-slate-500 hover:bg-slate-100')}
            >
              <Captions className="h-4 w-4" /> CC
            </button>
          </div>
        </div>
      </div>
    </div>
    </LangCtx.Provider>,
    document.body
  );
}
