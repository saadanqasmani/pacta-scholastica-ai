import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Building2, Check, Download, FileText, GraduationCap, Handshake, Mail, Plane, Plus, Trash2 } from 'lucide-react';
import { emailUnderDevelopment } from '@/components/email/ConnectEmail';
import { db } from '@/lib/localdb';
import { cn } from '@/lib/utils';
import {
  MOU_SCOPES,
  downloadDoc,
  formalRequestLetter,
  laDocHtml,
  laTotals,
  mouClauses,
  mouDocHtml,
  saveProposal,
  validate,
  type OttoProposal,
  type SaveResult,
} from '@/lib/ottoActions';

type Uni = { id: string; name: string };

const T = {
  en: {
    mou: 'Draft MOU',
    mobility: 'Mobility record',
    la: 'Learning agreement',
    partner: 'Partner',
    host: 'Receiving institution',
    choose: 'Choose…',
    scopes: 'Cooperation areas',
    years: 'Years',
    perYear: 'Students a year',
    clauses: 'clauses',
    direction: 'Direction',
    incoming: 'Incoming',
    outgoing: 'Outgoing',
    students: 'Students',
    program: 'Programme',
    year: 'Academic year',
    student: 'Student',
    period: 'Period',
    home: 'Home course',
    hostCourse: 'Host course',
    total: 'Total ECTS',
    addRow: 'Add course',
    noCourses: 'No courses yet. Add them here, or tell Otto, e.g. "Data Structures (6 ECTS) -> Algorithms (6 ECTS)".',
    saveMou: 'Save draft MOU',
    saveRecord: 'Save record',
    update: 'Update record',
    saveLa: 'Save draft',
    word: 'Word',
    discard: 'Discard',
    discarded: 'Discarded. Nothing was saved.',
    open: 'Open',
    already: (n: number) => `There is already a record of ${n} for this partner, year and direction. Saving adds a separate one.`,
    changeFrom: (n: number) => `Currently ${n}.`,
    confirmNote: 'Nothing is saved until you press save.',
    addUni: 'Add a university',
    request: 'Partnership request',
    uniName: 'University name',
    country: 'Country',
    city: 'City or region',
    website: 'Website',
    alsoRequest: 'Then send a partnership request',
    note: 'Note to include',
    saveUni: 'Add university',
    saveUniReq: 'Add and send request',
    send: 'Send in IRIS',
    sendEmail: 'Send by email',
    emailNotConnected: 'Your email is not connected to IRIS yet, so this cannot go out by email.',
    connectEmail: 'Connect email',
    sendInsteadInIris: 'Send it inside IRIS instead',
    confirmSend: 'Nothing is added or sent until you press the button.',
    suggestedTerms: (c: number, r: string) => `Suggested starting terms, sized to both sides' capacity (joint IPI ${c.toFixed(2)}; ${r === 'annual' ? 'review yearly' : 'review at mid-term'}). A suggestion: not yet checked against real outcomes.`,
  },
  tr: {
    mou: 'MOU taslağı',
    mobility: 'Hareketlilik kaydı',
    la: 'Öğrenim anlaşması',
    partner: 'Ortak kurum',
    host: 'Kabul eden kurum',
    choose: 'Seçin…',
    scopes: 'İşbirliği alanları',
    years: 'Yıl',
    perYear: 'Yıllık öğrenci',
    clauses: 'madde',
    direction: 'Yön',
    incoming: 'Gelen',
    outgoing: 'Giden',
    students: 'Öğrenci',
    program: 'Program',
    year: 'Akademik yıl',
    student: 'Öğrenci',
    period: 'Dönem',
    home: 'Kendi dersi',
    hostCourse: 'Karşılık gelen ders',
    total: 'Toplam AKTS',
    addRow: 'Ders ekle',
    noCourses: 'Henüz ders yok. Buradan ekleyin ya da Otto’ya yazın, ör. "Veri Yapıları (6 AKTS) -> Algorithms (6 AKTS)".',
    saveMou: 'MOU taslağını kaydet',
    saveRecord: 'Kaydet',
    update: 'Güncelle',
    saveLa: 'Taslağı kaydet',
    word: 'Word',
    discard: 'Vazgeç',
    discarded: 'Vazgeçildi. Hiçbir şey kaydedilmedi.',
    open: 'Aç',
    already: (n: number) => `Bu ortak, yıl ve yön için zaten ${n} öğrencilik bir kayıt var. Kaydetmek ayrı bir kayıt ekler.`,
    changeFrom: (n: number) => `Şu an ${n}.`,
    confirmNote: 'Kaydet’e basana kadar hiçbir şey kaydedilmez.',
    addUni: 'Üniversite ekle',
    request: 'Ortaklık talebi',
    uniName: 'Üniversite adı',
    country: 'Ülke',
    city: 'Şehir veya bölge',
    website: 'Web sitesi',
    alsoRequest: 'Ardından ortaklık talebi gönder',
    note: 'Eklenecek not',
    saveUni: 'Üniversiteyi ekle',
    saveUniReq: 'Ekle ve talebi gönder',
    send: 'IRIS içinden gönder',
    sendEmail: 'E-postayla gönder',
    emailNotConnected: 'E-postanız henüz IRIS’e bağlı değil, bu yüzden e-postayla gönderilemiyor.',
    connectEmail: 'E-postayı bağla',
    sendInsteadInIris: 'Bunun yerine IRIS içinden gönder',
    confirmSend: 'Düğmeye basana kadar hiçbir şey eklenmez veya gönderilmez.',
    suggestedTerms: (c: number, r: string) => `Önerilen başlangıç koşulları, iki tarafın kapasitesine göre (ortak IPI ${c.toFixed(2)}; ${r === 'annual' ? 'yıllık gözden geçirme' : 'dönem ortası gözden geçirme'}). Bir öneridir: gerçek sonuçlarla henüz doğrulanmadı.`,
  },
};

const field = 'w-full rounded-lg border border-black/10 bg-white/80 px-2 py-1 text-xs outline-none focus:border-primary/50';
const label = 'mb-0.5 block text-[10.5px] font-medium uppercase tracking-wide text-muted-foreground';

export function ActionCard({
  proposal,
  done,
  onDone,
}: {
  proposal: OttoProposal;
  done?: SaveResult | 'discarded';
  onDone: (result: SaveResult | 'discarded', final: OttoProposal) => void;
}) {
  const [p, setP] = useState<OttoProposal>(proposal);
  const [unis, setUnis] = useState<Uni[]>([]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const t = T[p.lang];

  useEffect(() => {
    void db.universities.toArray().then((rows) =>
      setUnis(
        (rows as Record<string, unknown>[])
          .filter((u) => u.id !== p.homeId)
          .map((u) => ({ id: String(u.id), name: String(u.name) }))
          .sort((a, b) => a.name.localeCompare(b.name))
      )
    );
  }, [p.homeId]);

  const locked = Boolean(done);
  const update = (patch: Partial<OttoProposal>) =>
    setP((prev) => {
      const next = { ...prev, ...patch } as OttoProposal;
      // Otto's own letter follows the chosen university and areas; a letter the user edited is left alone.
      if (next.kind === 'partner_request' && next.letterAuto && !('note' in patch)) {
        next.note = formalRequestLetter(next.homeName, next.partnerName, next.scopes, next.lang);
      }
      if (next.kind === 'partner_request' && 'note' in patch) next.letterAuto = false;
      return next;
    });
  const [emailAsked, setEmailAsked] = useState(false);

  const pickPartner = (id: string, key: 'partner' | 'host') => {
    const name = unis.find((u) => u.id === id)?.name ?? '';
    update(key === 'host' ? ({ hostId: id || null, hostName: name } as Partial<OttoProposal>) : ({ partnerId: id || null, partnerName: name } as Partial<OttoProposal>));
  };

  const save = async () => {
    const problem = validate(p);
    if (problem) {
      setError(problem);
      return;
    }
    setSaving(true);
    setError(null);
    const result = await saveProposal(p);
    setSaving(false);
    if (!result.ok) setError(result.message);
    else onDone(result, p);
  };

  const Icon = { mou: FileText, mobility: Plane, learning_agreement: GraduationCap, add_university: Building2, partner_request: Handshake }[p.kind];
  const heading = { mou: t.mou, mobility: t.mobility, learning_agreement: t.la, add_university: t.addUni, partner_request: t.request }[p.kind];
  const saveLabel =
    p.kind === 'mou' ? t.saveMou
    : p.kind === 'mobility' ? (p.mode === 'update' ? t.update : t.saveRecord)
    : p.kind === 'add_university' ? (p.alsoRequest ? t.saveUniReq : t.saveUni)
    : p.kind === 'partner_request' ? t.send
    : t.saveLa;

  const scopePicker = (scopes: string[]) => (
    <div className="flex flex-wrap gap-1">
      {MOU_SCOPES.map((s) => {
        const on = scopes.includes(s.id);
        return (
          <button
            key={s.id}
            type="button"
            disabled={locked}
            onClick={() => update({ scopes: on ? scopes.filter((x) => x !== s.id) : [...scopes, s.id] } as Partial<OttoProposal>)}
            className={cn('rounded-full px-2 py-0.5', on ? 'bg-primary text-primary-foreground' : 'bg-black/5 text-muted-foreground')}
          >
            {s[p.lang]}
          </button>
        );
      })}
    </div>
  );

  const partnerSelect = (value: string | null, key: 'partner' | 'host') => (
    <select disabled={locked} className={field} value={value ?? ''} onChange={(e) => pickPartner(e.target.value, key)}>
      <option value="">{t.choose}</option>
      {unis.map((u) => (
        <option key={u.id} value={u.id}>
          {u.name}
        </option>
      ))}
    </select>
  );

  return (
    <div className={cn('glass mt-1 w-full max-w-[calc(92%-2.25rem)] rounded-2xl p-3 text-xs', locked && 'opacity-80')} data-otto-action={p.kind}>
      <div className="mb-2 flex items-center gap-1.5 text-sm font-semibold">
        <Icon className="h-4 w-4 text-primary" />
        {heading}
      </div>

      {p.kind === 'mou' && (
        <div className="space-y-2">
          <div>
            <span className={label}>{t.partner}</span>
            {partnerSelect(p.partnerId, 'partner')}
          </div>
          <div>
            <span className={label}>{t.scopes}</span>
            <div className="flex flex-wrap gap-1">
              {MOU_SCOPES.map((s) => {
                const on = p.scopes.includes(s.id);
                return (
                  <button
                    key={s.id}
                    type="button"
                    disabled={locked}
                    onClick={() => update({ scopes: on ? p.scopes.filter((x) => x !== s.id) : [...p.scopes, s.id] })}
                    className={cn('rounded-full px-2 py-0.5', on ? 'bg-primary text-primary-foreground' : 'bg-black/5 text-muted-foreground')}
                  >
                    {s[p.lang]}
                  </button>
                );
              })}
            </div>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <label>
              <span className={label}>{t.years}</span>
              <input disabled={locked} type="number" min={1} max={10} className={field} value={p.years} onChange={(e) => update({ years: Number(e.target.value) || 1 })} />
            </label>
            {p.scopes.includes('student_exchange') && (
              <label>
                <span className={label}>{t.perYear}</span>
                <input disabled={locked} type="number" min={1} className={field} value={p.studentsPerYear} onChange={(e) => update({ studentsPerYear: Number(e.target.value) || 1 })} />
              </label>
            )}
          </div>
          {p.suggested && <p className="rounded-lg bg-violet-50 px-2 py-1.5 text-violet-800" data-testid="suggested-terms">{t.suggestedTerms(p.suggested.capacity, p.suggested.review)}</p>}
          <details className="rounded-lg bg-black/[0.03] px-2 py-1.5">
            <summary className="cursor-pointer select-none font-medium">
              {mouClauses(p).length} {t.clauses}
            </summary>
            <ol className="mt-1.5 list-decimal space-y-1.5 pl-4">
              {mouClauses(p).map((c) => (
                <li key={c.title}>
                  <b>{c.title}.</b> {c.content}
                </li>
              ))}
            </ol>
          </details>
        </div>
      )}

      {p.kind === 'add_university' && (
        <div className="space-y-2">
          <label className="block">
            <span className={label}>{t.uniName}</span>
            <input disabled={locked} className={field} value={p.name} onChange={(e) => update({ name: e.target.value })} />
          </label>
          <div className="grid grid-cols-2 gap-2">
            <label>
              <span className={label}>{t.country}</span>
              <input disabled={locked} className={field} value={p.country} onChange={(e) => update({ country: e.target.value })} />
            </label>
            <label>
              <span className={label}>{t.city}</span>
              <input disabled={locked} className={field} value={p.city} onChange={(e) => update({ city: e.target.value })} />
            </label>
          </div>
          <label className="block">
            <span className={label}>{t.website}</span>
            <input disabled={locked} className={field} placeholder="https://" value={p.website} onChange={(e) => update({ website: e.target.value })} />
          </label>
          <label className="flex items-center gap-1.5">
            <input disabled={locked} type="checkbox" checked={p.alsoRequest} onChange={(e) => update({ alsoRequest: e.target.checked })} />
            {t.alsoRequest}
          </label>
          {p.alsoRequest && (
            <div>
              <span className={label}>{t.scopes}</span>
              {scopePicker(p.scopes)}
            </div>
          )}
        </div>
      )}

      {p.kind === 'partner_request' && (
        <div className="space-y-2">
          <div>
            <span className={label}>{t.partner}</span>
            {partnerSelect(p.partnerId, 'partner')}
          </div>
          <div>
            <span className={label}>{t.scopes}</span>
            {scopePicker(p.scopes)}
          </div>
          <label className="block">
            <span className={label}>{t.note}</span>
            <textarea disabled={locked} rows={9} className={cn(field, 'leading-relaxed')} value={p.note} onChange={(e) => update({ note: e.target.value })} data-testid="request-letter" />
          </label>
        </div>
      )}

      {p.kind === 'mobility' && (
        <div className="space-y-2">
          <div>
            <span className={label}>{t.partner}</span>
            {partnerSelect(p.partnerId, 'partner')}
          </div>
          <div className="grid grid-cols-2 gap-2">
            <label>
              <span className={label}>{t.direction}</span>
              <select disabled={locked || p.mode === 'update'} className={field} value={p.direction} onChange={(e) => update({ direction: e.target.value as 'incoming' | 'outgoing' })}>
                <option value="incoming">{t.incoming}</option>
                <option value="outgoing">{t.outgoing}</option>
              </select>
            </label>
            <label>
              <span className={label}>{t.students}</span>
              <input disabled={locked} type="number" min={1} className={field} value={p.count ?? ''} onChange={(e) => update({ count: Number(e.target.value) || null })} />
            </label>
            <label>
              <span className={label}>{t.program}</span>
              <select disabled={locked || p.mode === 'update'} className={field} value={p.program} onChange={(e) => update({ program: e.target.value as 'erasmus' | 'bilateral' | 'exchange' })}>
                <option value="erasmus">Erasmus+</option>
                <option value="bilateral">Bilateral</option>
                <option value="exchange">Exchange</option>
              </select>
            </label>
            <label>
              <span className={label}>{t.year}</span>
              <input disabled={locked || p.mode === 'update'} className={field} value={p.year} onChange={(e) => update({ year: e.target.value })} />
            </label>
          </div>
          {p.mode === 'update' && p.existingCount !== undefined && <p className="text-muted-foreground">{t.changeFrom(p.existingCount)}</p>}
          {p.mode === 'add' && p.sameKeyCount !== undefined && <p className="text-amber-800">{t.already(p.sameKeyCount)}</p>}
        </div>
      )}

      {p.kind === 'learning_agreement' && (
        <div className="space-y-2">
          <div className="grid grid-cols-2 gap-2">
            <label>
              <span className={label}>{t.student}</span>
              <input disabled={locked} className={field} value={p.student} onChange={(e) => update({ student: e.target.value })} />
            </label>
            <label>
              <span className={label}>{t.period}</span>
              <input disabled={locked} className={field} value={p.period} onChange={(e) => update({ period: e.target.value })} />
            </label>
          </div>
          <div>
            <span className={label}>{t.host}</span>
            {partnerSelect(p.hostId, 'host')}
          </div>
          {p.courses.length === 0 && <p className="text-muted-foreground">{t.noCourses}</p>}
          {p.courses.length > 0 && (
            <div className="space-y-1">
              <div className="grid grid-cols-[1fr_2.6rem_1fr_2.6rem_1.2rem] gap-1 text-[10px] uppercase tracking-wide text-muted-foreground">
                <span>{t.home}</span>
                <span>ECTS</span>
                <span>{t.hostCourse}</span>
                <span>ECTS</span>
                <span />
              </div>
              {p.courses.map((c, i) => {
                const set = (patch: Partial<typeof c>) => update({ courses: p.courses.map((x, j) => (j === i ? { ...x, ...patch } : x)) });
                return (
                  <div key={i} className="grid grid-cols-[1fr_2.6rem_1fr_2.6rem_1.2rem] items-center gap-1">
                    <input disabled={locked} className={field} value={c.home} onChange={(e) => set({ home: e.target.value })} />
                    <input disabled={locked} className={field} value={c.homeEcts ?? ''} onChange={(e) => set({ homeEcts: Number(e.target.value) || null })} />
                    <input disabled={locked} className={field} value={c.host} onChange={(e) => set({ host: e.target.value })} />
                    <input disabled={locked} className={field} value={c.hostEcts ?? ''} onChange={(e) => set({ hostEcts: Number(e.target.value) || null })} />
                    {!locked && (
                      <button type="button" aria-label="Remove" onClick={() => update({ courses: p.courses.filter((_, j) => j !== i) })} className="text-muted-foreground hover:text-destructive">
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                );
              })}
              <div className="flex justify-between pt-0.5 font-medium">
                <span>{t.total}</span>
                <span>
                  {laTotals(p).home} → {laTotals(p).host}
                </span>
              </div>
            </div>
          )}
          {!locked && (
            <button type="button" onClick={() => update({ courses: [...p.courses, { home: '', homeEcts: null, host: '', hostEcts: null }] })} className="flex items-center gap-1 font-medium text-primary">
              <Plus className="h-3.5 w-3.5" />
              {t.addRow}
            </button>
          )}
        </div>
      )}

      {error && <p className="mt-2 text-destructive">{error}</p>}

      {done === 'discarded' ? (
        <p className="mt-2 text-muted-foreground">{t.discarded}</p>
      ) : done ? (
        <div className="mt-2 flex items-center gap-2 font-medium text-emerald-700">
          <Check className="h-4 w-4" />
          {done.message}
          {done.link && (
            <Link to={done.link} className="text-primary underline">
              {t.open}
            </Link>
          )}
        </div>
      ) : (
        <>
          <div className="mt-3 flex flex-wrap gap-1.5">
            <button type="button" disabled={saving} onClick={save} className="btn-liquid rounded-full px-3 py-1.5 font-semibold text-primary-foreground disabled:opacity-50">
              {saveLabel}
            </button>
            {p.kind === 'partner_request' && (
              <button type="button" onClick={() => setEmailAsked(true)} className="glass-pill flex items-center gap-1 rounded-full px-3 py-1.5" data-testid="send-email">
                <Mail className="h-3.5 w-3.5" />
                {t.sendEmail}
              </button>
            )}
            {(p.kind === 'mou' || p.kind === 'learning_agreement') && (
              <button
                type="button"
                onClick={() =>
                  p.kind === 'mou'
                    ? downloadDoc(`MOU-draft-${(p.partnerName || 'partner').replace(/\W+/g, '-')}.doc`, 'MOU', mouDocHtml(p))
                    : downloadDoc(`Learning-agreement-${(p.student || 'student').replace(/\W+/g, '-')}.doc`, 'Learning agreement', laDocHtml(p))
                }
                className="glass-pill flex items-center gap-1 rounded-full px-3 py-1.5"
              >
                <Download className="h-3.5 w-3.5" />
                {t.word}
              </button>
            )}
            <button type="button" onClick={() => onDone('discarded', p)} className="rounded-full px-3 py-1.5 text-muted-foreground hover:text-foreground">
              {t.discard}
            </button>
          </div>
          {emailAsked && p.kind === 'partner_request' && (
            <div className="mt-2 rounded-xl border border-amber-300/60 bg-amber-50/70 p-2.5 dark:bg-amber-950/30" data-testid="email-not-connected">
              <p className="font-medium">{t.emailNotConnected}</p>
              <div className="mt-1.5 flex flex-wrap gap-1.5">
                <button type="button" onClick={emailUnderDevelopment} className="glass-pill rounded-full px-3 py-1">{t.connectEmail}</button>
                <button type="button" disabled={saving} onClick={save} className="rounded-full px-3 py-1 text-primary underline">{t.sendInsteadInIris}</button>
              </div>
            </div>
          )}
          <p className="mt-1.5 text-[10.5px] text-muted-foreground">{p.kind === 'add_university' || p.kind === 'partner_request' ? t.confirmSend : t.confirmNote}</p>
        </>
      )}
    </div>
  );
}
