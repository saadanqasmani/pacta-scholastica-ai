import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { ArrowRight, Globe2, Handshake, Loader2, Sparkles, Target, Users } from 'lucide-react';
import { useUniversity } from '@/contexts/UniversityContext';
import { useMatches } from '@/hooks/useMatches';
import type { IMGIPIResult } from '@/lib/imgIpi';
import { DIM_LABEL, portfolioCoverage, type Match } from '@/lib/matchmaker';
import { PageHero, HeroStat, NetworkMap, ProgressRing, MoreDetails } from '@/components/visual';
import { TONE, type Tone } from '@/components/visual/tones';
import { SampleBadge } from '@/components/universities/UniversityFactsCard';

const scoreTone = (s: number): Tone => (s >= 60 ? 'emerald' : s >= 50 ? 'blue' : 'slate');

export default function Matchmaker() {
  const { selectedUniversity, universities } = useUniversity();
  const { assessments, sampleIds, partnerIds, matches } = useMatches(selectedUniversity, universities);
  const [region, setRegion] = useState('all');
  const [showExisting, setShowExisting] = useState(false);
  const [limit, setLimit] = useState(9);

  const regions = useMemo(() => [...new Set(universities.map((u) => u.region).filter(Boolean))].sort() as string[], [universities]);
  const shown = matches.filter((m) => (showExisting || !m.existing) && (region === 'all' || m.partner.region === region));
  const self = selectedUniversity && assessments?.get(selectedUniversity.id);
  const selfSample = !!selectedUniversity && sampleIds.has(selectedUniversity.id);
  const coverage = useMemo(
    () => (self && assessments ? portfolioCoverage(self, [...partnerIds].map((id) => assessments.get(id)).filter((r): r is IMGIPIResult => !!r)) : null),
    [self, assessments, partnerIds]
  );

  if (!selectedUniversity) return null;

  const strong = shown.filter((m) => m.score >= 60).length;

  return (
    <div className="space-y-6 animate-fade-in">
      <PageHero
        icon={Target}
        title="Partner Matchmaker"
        subtitle={<>Who <b className="text-foreground">{selectedUniversity.name}</b> should partner with, scored from both sides&apos; IMG and IPI.</>}
        tone="violet"
      >
        <HeroStat icon={Users} value={assessments ? matches.filter((m) => !m.existing).length : '…'} label="institutions compared" tone="violet" />
        <HeroStat icon={Sparkles} value={assessments ? strong : '…'} label="strong matches" tone="emerald" />
      </PageHero>

      {!assessments ? (
        <div className="flex h-40 items-center justify-center"><Loader2 className="h-6 w-6 animate-spin text-primary" /></div>
      ) : !self ? (
        <Card><CardContent className="py-10 text-center text-muted-foreground">
          Run an IMG/IPI assessment first: matches are built from it. <Link className="text-primary underline" to="/diagnostics">Open Diagnostics</Link>
        </CardContent></Card>
      ) : (
        <>
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
            <Card className="min-w-0"><CardContent className="space-y-4 p-4">
              <div className="flex items-center gap-2 text-sm font-semibold">Your profile {selfSample && <SampleBadge />}</div>
              <div className="flex items-center justify-around">
                <ProgressRing value={self.img} max={1} size={72} stroke={7} tone="rose" label={self.img.toFixed(2)} sublabel="IMG" title="Internationalization gap, lower is better" />
                <ProgressRing value={self.ipi} max={1} size={72} stroke={7} tone="emerald" label={self.ipi.toFixed(2)} sublabel="IPI" title="Capacity to respond, higher is better" />
              </div>
              <DimBars r={self} />
              <p className="text-xs text-muted-foreground">Matches favour partners that are strong where your bars are short, and that gain from where yours are long.</p>
              {coverage && (
                <div className="space-y-1.5 border-t pt-3" data-testid="network-coverage">
                  <p className="text-sm font-semibold">Your network covers {Math.round(coverage.value * 100)}% of your gaps</p>
                  <ul className="space-y-1 text-xs">
                    {(Object.keys(coverage.per) as (keyof typeof coverage.per)[]).map((d) => (
                      <li key={d} className="flex justify-between">
                        <span>{DIM_LABEL[d]}</span>
                        <span className={coverage.per[d] < 0.3 ? 'font-medium text-rose-700' : 'tabular-nums text-muted-foreground'}>{Math.round(coverage.per[d] * 100)}%</span>
                      </li>
                    ))}
                  </ul>
                  <p className="text-[11px] text-muted-foreground">For each area, the share of your gap covered by your strongest partner in it. The top matches are picked to fill the lowest ones.</p>
                </div>
              )}
            </CardContent></Card>
            <Card className="min-w-0 lg:col-span-2"><CardContent className="p-4">
              <p className="mb-2 flex items-center gap-2 text-sm font-semibold"><Globe2 className="h-4 w-4 text-violet-600" />Your top matches</p>
              <NetworkMap
                points={shown.slice(0, limit).map((m) => ({ id: m.partner.id, name: m.partner.name, country: m.partner.country, weight: m.score, tone: scoreTone(m.score), detail: `Match ${m.score}` }))}
                homeCountry={selectedUniversity.country}
                homeLabel={selectedUniversity.name}
                height={300}
                tone="violet"
                unit="match"
                emptyText="No matches for this filter."
              />
            </CardContent></Card>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Select value={region} onValueChange={setRegion}>
              <SelectTrigger className="w-44"><SelectValue placeholder="Region" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All regions</SelectItem>
                {regions.map((r) => <SelectItem key={r} value={r}>{r}</SelectItem>)}
              </SelectContent>
            </Select>
            <Button size="sm" variant={showExisting ? 'default' : 'outline'} className="rounded-full" onClick={() => setShowExisting((v) => !v)}>
              <Handshake className="mr-1.5 h-4 w-4" />{showExisting ? 'Including current partners' : 'New partners only'}
            </Button>
            <MoreDetails label="How the match score works" className="basis-full">
              The first matches are chosen so that together they cover different gaps: each one is the match (among the 20 best)
              that adds the most to your network&apos;s coverage. Complementarity (40): they are strong where you are weak, and you are strong where they are weak; a one-sided
              match scores low. Capacity (25): both IPIs, so both sides can act on an agreement. Stage fit (15): IMG levels
              close enough to work together. Strategic fit (20): a country or region your network does not reach yet (partners in your own country
              count for less), similar maturity, and no existing agreement. Scores of 60 and over are strong matches.
            </MoreDetails>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
            {shown.slice(0, limit).map((m, i) => <MatchCard key={m.partner.id} m={m} rank={i + 1} sample={sampleIds.has(m.partner.id)} />)}
          </div>
          {shown.length > limit && (
            <div className="text-center"><Button variant="outline" onClick={() => setLimit((l) => l + 9)}>Show more matches</Button></div>
          )}
        </>
      )}
    </div>
  );
}

function DimBars({ r }: { r: IMGIPIResult }) {
  const rows: [string, number][] = [
    [DIM_LABEL.ia, 1 - r.ia.score],
    [DIM_LABEL.wf, 1 - r.wf.score],
    [DIM_LABEL.did, 1 - r.did.score],
    [DIM_LABEL.lc, r.lc],
    [DIM_LABEL.rf, r.rf],
  ];
  return (
    <ul className="space-y-1.5">
      {rows.map(([label, v]) => (
        <li key={label} className="text-xs">
          <div className="flex justify-between"><span>{label}</span><span className="tabular-nums text-muted-foreground">{v.toFixed(2)}</span></div>
          <div className="mt-0.5 h-1.5 overflow-hidden rounded-full bg-violet-100">
            <div className="h-full rounded-full bg-violet-600" style={{ width: `${Math.max(3, v * 100)}%` }} />
          </div>
        </li>
      ))}
    </ul>
  );
}

function MatchCard({ m, rank, sample }: { m: Match; rank: number; sample: boolean }) {
  const tone = scoreTone(m.score);
  return (
    <Card className="min-w-0 overflow-hidden">
      <CardContent className="space-y-3 p-4">
        <div className="flex items-start gap-3">
          <ProgressRing value={m.score} max={100} size={64} stroke={7} tone={tone} label={String(m.score)} title="Match score out of 100" />
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-1.5">
              <Badge variant="outline">#{rank}</Badge>
              {m.score >= 60 && <Badge className={`${TONE.emerald.chip} border-0`}>Strong match</Badge>}
              {m.existing && <Badge variant="secondary">Current partner</Badge>}
              {!!m.coverageAdds && m.coverageAdds >= 1 && <Badge className={`${TONE.violet.chip} border-0`} title="How much more of your gaps your network would cover">+{m.coverageAdds}% coverage</Badge>}
              {sample && <SampleBadge />}
            </div>
            <p className="mt-1 truncate font-semibold" title={m.partner.name}>{m.partner.name}</p>
            <p className="truncate text-xs text-muted-foreground">{m.partner.country}{m.partner.region ? ` · ${m.partner.region}` : ''}</p>
          </div>
        </div>

        <div className="grid grid-cols-4 gap-1.5">
          {m.parts.map((p) => (
            <div key={p.key} title={`${p.label}: ${p.points} of ${p.max}`}>
              <div className="h-1.5 overflow-hidden rounded-full bg-muted">
                <div className="h-full rounded-full" style={{ width: `${(p.points / p.max) * 100}%`, background: TONE[tone].stroke }} />
              </div>
              <p className="mt-0.5 truncate text-[10px] text-muted-foreground">{p.label}</p>
            </div>
          ))}
        </div>

        <div className="flex flex-wrap gap-1.5 text-[11px]">
          {m.youGain.slice(0, 2).map((g) => <span key={'y' + g.dim} className="rounded-full bg-emerald-50 px-2 py-0.5 text-emerald-800">You gain: {g.label.toLowerCase()}</span>)}
          {m.theyGain.slice(0, 2).map((g) => <span key={'t' + g.dim} className="rounded-full bg-sky-50 px-2 py-0.5 text-sky-800">They gain: {g.label.toLowerCase()}</span>)}
        </div>

        <ul className="space-y-1 text-sm">
          {m.reasons.slice(0, 2).map((r) => <li key={r} className="flex gap-2"><Sparkles className="mt-0.5 h-3.5 w-3.5 shrink-0 text-violet-600" />{r}</li>)}
        </ul>
        {m.reasons.length > 2 && (
          <MoreDetails label="More reasons">
            <ul className="space-y-1">{m.reasons.slice(2).map((r) => <li key={r}>{r}</li>)}</ul>
            <p className="mt-2 text-xs">Their IMG {m.img.toFixed(2)}, IPI {m.ipi.toFixed(2)}.</p>
          </MoreDetails>
        )}

        <div className="flex gap-2">
          <Button asChild size="sm" className="flex-1"><Link to={`/mou?partner=${m.partner.id}`}>Start an MOU <ArrowRight className="ml-1 h-3.5 w-3.5" /></Link></Button>
        </div>
      </CardContent>
    </Card>
  );
}
