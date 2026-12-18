import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { AlertTriangle, ArrowDownRight, ArrowRight, ArrowUpRight, Eye, Globe2, Handshake, Loader2, Radar, ShieldCheck, TrendingUp } from 'lucide-react';
import { useUniversity } from '@/contexts/UniversityContext';
import { assessPartnerships, type PartnerRisk, type RiskBand } from '@/lib/earlyWarning';
import { forecastFor, NEXT_YEAR, type CountryForecast } from '@/lib/recruitmentForecast';
import { PageHero, HeroStat, StatTile, NetworkMap, RiskMeter, TrendLine, MoreDetails, riskTone, type Tone } from '@/components/visual';
import { TONE } from '@/components/visual/tones';
import { SampleBadge } from '@/components/universities/UniversityFactsCard';

const BAND: Record<RiskBand, { label: string; tone: Tone }> = {
  'at-risk': { label: 'At risk', tone: 'rose' },
  watch: { label: 'Watch', tone: 'amber' },
  healthy: { label: 'Healthy', tone: 'emerald' },
};

export default function EarlyWarning() {
  const { selectedUniversity, universities } = useUniversity();
  const [risks, setRisks] = useState<PartnerRisk[] | null>(null);
  const [filter, setFilter] = useState<RiskBand | 'all'>('all');

  useEffect(() => {
    if (!selectedUniversity?.id || universities.length === 0) return;
    let live = true;
    setRisks(null);
    assessPartnerships(selectedUniversity.id, universities).then((r) => live && setRisks(r));
    return () => {
      live = false;
    };
  }, [selectedUniversity?.id, universities]);

  const forecasts = useMemo(() => forecastFor(selectedUniversity?.name), [selectedUniversity?.name]);

  if (!selectedUniversity) return null;

  const counts = { 'at-risk': 0, watch: 0, healthy: 0 } as Record<RiskBand, number>;
  (risks ?? []).forEach((r) => counts[r.band]++);
  const sample = (risks ?? []).some((r) => r.sample);
  const shown = (risks ?? []).filter((r) => filter === 'all' || r.band === filter);
  const points = (risks ?? []).map((r) => ({
    id: r.partnerId,
    name: r.name,
    country: r.country,
    weight: 1 + r.score / 25,
    tone: BAND[r.band].tone,
    detail: `${BAND[r.band].label} · risk ${r.score}`,
  }));

  const lastTotal = forecasts.reduce((a, f) => a + f.last, 0);
  const nextTotal = forecasts.reduce((a, f) => a + f.forecast, 0);
  const rising = forecasts.filter((f) => f.outlook === 'rising');
  const falling = forecasts.filter((f) => f.outlook === 'falling');

  return (
    <div className="space-y-6 animate-fade-in">
      <PageHero
        icon={Radar}
        title="Early Warning"
        subtitle={<>What is about to happen across <b className="text-foreground">{selectedUniversity.name}</b>&apos;s partnerships and recruitment, and why.</>}
        tone="rose"
      >
        <HeroStat icon={AlertTriangle} value={risks ? counts['at-risk'] : '…'} label="at risk" tone="rose" />
        <HeroStat icon={Eye} value={risks ? counts.watch : '…'} label="to watch" tone="amber" />
        <HeroStat icon={TrendingUp} value={rising.length} label={`markets rising in ${NEXT_YEAR}`} tone="emerald" />
      </PageHero>

      <Tabs defaultValue="partnerships" className="space-y-4">
        <TabsList className="h-auto flex-wrap justify-start">
          <TabsTrigger value="partnerships" className="gap-1.5"><Handshake className="h-4 w-4" />Partnerships</TabsTrigger>
          <TabsTrigger value="recruitment" className="gap-1.5"><Globe2 className="h-4 w-4" />Recruitment forecast</TabsTrigger>
        </TabsList>

        {/* ------------------------------ PARTNERSHIPS ------------------------------ */}
        <TabsContent value="partnerships" className="space-y-4">
          {!risks ? (
            <div className="flex h-40 items-center justify-center"><Loader2 className="h-6 w-6 animate-spin text-primary" /></div>
          ) : risks.length === 0 ? (
            <Card><CardContent className="py-10 text-center text-muted-foreground">No partnerships to watch yet. Add an MOU or mobility records and IRIS starts watching.</CardContent></Card>
          ) : (
            <>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 md:gap-4 xl:grid-cols-4">
                {(['at-risk', 'watch', 'healthy'] as RiskBand[]).map((b) => (
                  <button key={b} type="button" onClick={() => setFilter(filter === b ? 'all' : b)} className="text-left">
                    <StatTile
                      icon={b === 'at-risk' ? AlertTriangle : b === 'watch' ? Eye : ShieldCheck}
                      label={BAND[b].label}
                      value={counts[b]}
                      tone={BAND[b].tone}
                      ring={{ value: counts[b], max: risks.length, title: `Share of ${risks.length} partnerships` }}
                      hint={filter === b ? 'showing only these' : `of ${risks.length} partnerships`}
                      className={filter === b ? 'ring-2 ring-primary/40' : ''}
                    />
                  </button>
                ))}
                <StatTile icon={Radar} label="Average risk" value={Math.round(risks.reduce((a, r) => a + r.score, 0) / risks.length)} tone={riskTone(risks.reduce((a, r) => a + r.score, 0) / risks.length)} hint="0 healthy, 100 failing" />
              </div>

              <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
                <Card className="min-w-0 lg:col-span-2"><CardContent className="p-4">
                  <p className="mb-2 flex items-center gap-2 text-sm font-semibold">
                    <Radar className="h-4 w-4 text-rose-600" />Risk map
                    {sample && <SampleBadge />}
                  </p>
                  <NetworkMap points={points} homeCountry={selectedUniversity.country} homeLabel={selectedUniversity.name} height={300} tone="rose" />
                </CardContent></Card>
                <Card className="min-w-0"><CardContent className="space-y-3 p-4 text-sm">
                  <p className="font-semibold">How IRIS reads risk</p>
                  <ul className="space-y-1.5 text-muted-foreground">
                    <li className="flex gap-2"><span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-rose-500" />Exchange numbers falling, projected forward</li>
                    <li className="flex gap-2"><span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-amber-500" />Months since the last contact</li>
                    <li className="flex gap-2"><span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-violet-500" />MOU renewal due, or a draft that stalled</li>
                    <li className="flex gap-2"><span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-sky-500" />Satisfaction, response time, one-way flow</li>
                  </ul>
                  <MoreDetails label="Weights and bands">
                    Exchange trend 30%, contact 20%, MOU milestones 20%, satisfaction 15%, response time 10%, balance 5%.
                    The score blends the weighted average (60%) with the strongest single signal (40%), so one severe warning is enough to flag a partnership. Signals without data are left out, not guessed. Score 55 and over is at risk, 30 to 54 is watch.
                    A signed MOU without an end date is assumed to run five years.
                  </MoreDetails>
                </CardContent></Card>
              </div>

              <div className="flex flex-wrap items-center gap-2 text-sm">
                <span className="text-muted-foreground">Showing:</span>
                {(['all', 'at-risk', 'watch', 'healthy'] as const).map((f) => (
                  <Button key={f} size="sm" variant={filter === f ? 'default' : 'outline'} className="h-7 rounded-full" onClick={() => setFilter(f)}>
                    {f === 'all' ? `All ${risks.length}` : `${BAND[f].label} ${counts[f]}`}
                  </Button>
                ))}
              </div>

              <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
                {shown.map((r) => <RiskCard key={r.partnerId} r={r} />)}
              </div>
            </>
          )}
        </TabsContent>

        {/* --------------------------- RECRUITMENT FORECAST --------------------------- */}
        <TabsContent value="recruitment" className="space-y-4">
          <div className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
            <SampleBadge /> Built from the sample recruitment figures. Your own registrations replace them once entered.
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 md:gap-4 xl:grid-cols-4">
            <StatTile icon={Globe2} label={`Forecast ${NEXT_YEAR}`} value={nextTotal.toLocaleString()} tone="blue"
              hint={`${nextTotal >= lastTotal ? '+' : ''}${(((nextTotal / Math.max(1, lastTotal)) - 1) * 100).toFixed(1)}% on this year`} />
            <StatTile icon={ArrowUpRight} label="Rising markets" value={rising.length} tone="emerald" hint="likely to send more" />
            <StatTile icon={ArrowDownRight} label="Falling markets" value={falling.length} tone="rose" hint="likely to send fewer" />
            <StatTile icon={TrendingUp} label="Markets tracked" value={forecasts.length} tone="violet" hint="source countries" />
          </div>

          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            <ForecastList title="Likely to grow" items={rising.sort((a, b) => b.forecast - b.last - (a.forecast - a.last)).slice(0, 6)} tone="emerald" />
            <ForecastList title="Likely to slip" items={falling.sort((a, b) => a.forecast - a.last - (b.forecast - b.last)).slice(0, 6)} tone="rose" />
          </div>

          <Card><CardContent className="p-4">
            <p className="mb-3 text-sm font-semibold">Top source countries for {NEXT_YEAR}</p>
            <div className="space-y-2">
              {forecasts.slice(0, 10).map((f) => <ForecastRow key={f.country} f={f} />)}
            </div>
            <MoreDetails className="mt-3" label="How the forecast works">
              For each country IRIS fits a trend line through the last four years of registrations and reads the
              pipeline: applications so far for the next intake against the same point last cycle. The forecast blends
              them (60% trend, 40% pipeline). The range comes from how well the trend fits the history; confidence drops
              when a country's numbers jump around.
            </MoreDetails>
          </CardContent></Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}

function RiskCard({ r }: { r: PartnerRisk }) {
  const b = BAND[r.band];
  const t = TONE[b.tone];
  return (
    <Card className="min-w-0 overflow-hidden border-l-4" style={{ borderLeftColor: t.stroke }}>
      <CardContent className="space-y-3 p-4">
        <div className="flex items-start gap-3">
          <RiskMeter score={r.score} size={84} />
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-1.5">
              <Badge className={`${t.chip} border-0`}>{b.label}</Badge>
              {r.mouStatus && <Badge variant="outline" className="capitalize">{r.mouStatus === 'accepted' ? 'signed' : r.mouStatus.replace('_', ' ')}</Badge>}
              {r.sample && <SampleBadge />}
            </div>
            <p className="mt-1 truncate font-semibold" title={r.name}>{r.name}</p>
            <p className="text-xs text-muted-foreground">{r.country}</p>
          </div>
        </div>

        {r.history.length >= 2 && (
          <div className="flex items-end justify-between gap-2 rounded-lg bg-slate-50 p-2">
            <TrendLine values={r.history.map((h) => h.students)} projected={r.projectedNext} tone={b.tone} width={150}
              labels={[r.history[0].year.slice(0, 4), 'next']} />
            <div className="text-right text-xs">
              <p className="text-muted-foreground">exchanges</p>
              <p className="font-semibold tabular-nums">{r.history[r.history.length - 1].students} → {r.projectedNext}</p>
              {r.monthsToZero != null && r.monthsToZero <= 36 && <p className="font-medium text-rose-700">zero in ~{r.monthsToZero} mo</p>}
            </div>
          </div>
        )}

        <ul className="space-y-1 text-sm">
          {r.signals.filter((s) => s.risk >= 0.25).slice(0, 2).map((s) => (
            <li key={s.key} className="flex gap-2"><AlertTriangle className={`mt-0.5 h-3.5 w-3.5 shrink-0 ${TONE[riskTone(s.risk * 100)].text}`} />{s.reason}</li>
          ))}
          {r.signals.every((s) => s.risk < 0.25) && <li className="flex gap-2 text-muted-foreground"><ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600" />No warning signs.</li>}
        </ul>

        <MoreDetails label="All signals">
          <ul className="space-y-2">
            {r.signals.map((s) => (
              <li key={s.key}>
                <div className="flex justify-between text-xs"><span className="font-medium text-foreground">{s.label}</span><span>{Math.round(s.risk * 100)}</span></div>
                <div className="my-1 h-1.5 overflow-hidden rounded-full bg-muted">
                  <div className="h-full rounded-full" style={{ width: `${Math.max(3, s.risk * 100)}%`, background: TONE[riskTone(s.risk * 100)].stroke }} />
                </div>
                <p className="text-xs">{s.reason}</p>
              </li>
            ))}
          </ul>
        </MoreDetails>

        <div className="flex gap-2">
          <Button asChild size="sm" variant="outline" className="flex-1"><Link to="/partnerships">Act on it</Link></Button>
          <Button asChild size="sm" variant="ghost" className="flex-1"><Link to={`/mou?partner=${r.partnerId}`}>MOU <ArrowRight className="ml-1 h-3.5 w-3.5" /></Link></Button>
        </div>
      </CardContent>
    </Card>
  );
}

function ForecastList({ title, items, tone }: { title: string; items: CountryForecast[]; tone: Tone }) {
  return (
    <Card className="min-w-0"><CardContent className="p-4">
      <p className={`mb-3 flex items-center gap-2 text-sm font-semibold ${TONE[tone].text}`}>
        {tone === 'emerald' ? <ArrowUpRight className="h-4 w-4" /> : <ArrowDownRight className="h-4 w-4" />}{title}
      </p>
      {items.length === 0 ? <p className="text-sm text-muted-foreground">None this cycle.</p> : (
        <ul className="space-y-3">
          {items.map((f) => (
            <li key={f.country} className="flex items-start gap-3">
              <TrendLine values={f.history.map((h) => h.students)} projected={f.forecast} tone={tone} width={96} height={36} />
              <div className="min-w-0 flex-1">
                <p className="flex items-baseline justify-between gap-2">
                  <span className="truncate font-medium">{f.country}</span>
                  <span className={`shrink-0 text-sm font-semibold tabular-nums ${TONE[tone].text}`}>{f.change >= 0 ? '+' : ''}{Math.round(f.change * 100)}%</span>
                </p>
                <p className="text-xs text-muted-foreground">{f.reasons[1] ?? f.reasons[0]}</p>
              </div>
            </li>
          ))}
        </ul>
      )}
    </CardContent></Card>
  );
}

function ForecastRow({ f }: { f: CountryForecast }) {
  const tone: Tone = f.outlook === 'rising' ? 'emerald' : f.outlook === 'falling' ? 'rose' : 'slate';
  return (
    <details className="group rounded-lg border bg-white/60 px-3 py-2">
      <summary className="flex cursor-pointer list-none items-center gap-3">
        <span className="w-28 shrink-0 truncate text-sm font-medium sm:w-36">{f.country}</span>
        <TrendLine values={f.history.map((h) => h.students)} projected={f.forecast} tone={tone} width={90} height={30} />
        <span className="ml-auto text-right text-sm tabular-nums">
          <b>{f.forecast.toLocaleString()}</b>
          <span className="hidden text-xs text-muted-foreground sm:inline"> ({f.low.toLocaleString()} to {f.high.toLocaleString()})</span>
        </span>
        <Badge variant="outline" className={`hidden shrink-0 sm:inline-flex ${TONE[tone].text}`}>{f.outlook}</Badge>
      </summary>
      <ul className="mt-2 space-y-1 border-t pt-2 text-xs text-muted-foreground">
        {f.reasons.map((x) => <li key={x}>{x}</li>)}
        <li>Confidence {f.confidence}%. Range {f.low.toLocaleString()} to {f.high.toLocaleString()}.</li>
      </ul>
    </details>
  );
}
