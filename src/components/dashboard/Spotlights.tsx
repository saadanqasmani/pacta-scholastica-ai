import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Radar, Sparkles, Target, TrendingDown, TrendingUp } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useUniversity } from '@/contexts/UniversityContext';
import { assessPartnerships, type PartnerRisk } from '@/lib/earlyWarning';
import { forecastFor, NEXT_YEAR } from '@/lib/recruitmentForecast';
import { useMatches } from '@/hooks/useMatches';
import { ProgressRing, RiskMeter, TrendLine } from '@/components/visual';
import { TONE } from '@/components/visual/tones';
import { SampleBadge } from '@/components/universities/UniversityFactsCard';

/**
 * The two headline tools on the dashboard: predictive early warning and the
 * IMG/IPI partner matchmaker. Each shows its top three findings and opens
 * its own screen.
 */
export function Spotlights() {
  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
      <EarlyWarningSpotlight />
      <MatchSpotlight />
    </div>
  );
}

function Frame({
  tone,
  icon: Icon,
  kicker,
  title,
  to,
  cta,
  tour,
  children,
}: {
  tone: 'rose' | 'violet';
  icon: typeof Radar;
  kicker: string;
  title: string;
  to: string;
  cta: string;
  tour: string;
  children: React.ReactNode;
}) {
  const t = TONE[tone];
  return (
    <section data-tour={tour} className="glass relative min-w-0 overflow-hidden rounded-3xl p-5">
      <div className="pointer-events-none absolute -right-10 -top-10 h-40 w-40 rounded-full opacity-60" style={{ background: `radial-gradient(circle, ${t.soft}, transparent 70%)` }} />
      <div className="relative flex items-start gap-3">
        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl text-white shadow-sm" style={{ background: `linear-gradient(135deg, ${t.fill}, ${t.stroke})` }}>
          <Icon className="h-5 w-5" />
        </span>
        <div className="min-w-0 flex-1">
          <p className={`text-xs font-semibold uppercase tracking-wide ${t.text}`}>{kicker}</p>
          <h2 className="text-lg font-bold leading-tight">{title}</h2>
        </div>
      </div>
      <div className="relative mt-4">{children}</div>
      <Button asChild className="relative mt-4 w-full sm:w-auto" variant="outline">
        <Link to={to}>{cta}<ArrowRight className="ml-1.5 h-4 w-4" /></Link>
      </Button>
    </section>
  );
}

function EarlyWarningSpotlight() {
  const { selectedUniversity, universities } = useUniversity();
  const [risks, setRisks] = useState<PartnerRisk[] | null>(null);
  useEffect(() => {
    if (!selectedUniversity?.id || !universities.length) return;
    let live = true;
    assessPartnerships(selectedUniversity.id, universities).then((r) => live && setRisks(r));
    return () => {
      live = false;
    };
  }, [selectedUniversity?.id, universities]);
  const forecast = useMemo(() => forecastFor(selectedUniversity?.name), [selectedUniversity?.name]);
  const rising = forecast.filter((f) => f.outlook === 'rising').sort((a, b) => b.forecast - b.last - (a.forecast - a.last))[0];
  const falling = forecast.filter((f) => f.outlook === 'falling').sort((a, b) => a.forecast - a.last - (b.forecast - b.last))[0];
  const flagged = (risks ?? []).filter((r) => r.band !== 'healthy');

  return (
    <Frame tone="rose" icon={Radar} kicker="Early warning" title={risks ? `${flagged.length} partnership${flagged.length === 1 ? '' : 's'} slipping` : 'Reading your partnerships…'} to="/early-warning" cta="Open Early Warning" tour="early-warning">
      <ul className="space-y-2">
        {(risks ?? []).slice(0, 3).map((r) => (
          <li key={r.partnerId} className="flex items-center gap-3 rounded-xl bg-white/70 p-2">
            <RiskMeter score={r.score} size={60} />
            <div className="min-w-0 flex-1">
              <p className="flex items-center gap-1.5 truncate text-sm font-semibold">{r.name} {r.sample && <SampleBadge />}</p>
              <p className="line-clamp-2 text-xs text-muted-foreground">{r.signals[0]?.reason}</p>
            </div>
            {r.history.length >= 2 && (
              <div className="hidden sm:block"><TrendLine values={r.history.map((h) => h.students)} projected={r.projectedNext} tone={r.band === 'at-risk' ? 'rose' : 'amber'} width={70} height={30} /></div>
            )}
          </li>
        ))}
      </ul>
      {(rising || falling) && (
        <div className="mt-3 grid grid-cols-1 gap-2 text-xs sm:grid-cols-2">
          {rising && (
            <p className="flex items-center gap-1.5 rounded-lg bg-emerald-50 px-2 py-1.5 text-emerald-800">
              <TrendingUp className="h-3.5 w-3.5 shrink-0" /><span className="truncate"><b>{rising.country}</b> likely up {Math.round(rising.change * 100)}% in {NEXT_YEAR}</span>
            </p>
          )}
          {falling && (
            <p className="flex items-center gap-1.5 rounded-lg bg-rose-50 px-2 py-1.5 text-rose-800">
              <TrendingDown className="h-3.5 w-3.5 shrink-0" /><span className="truncate"><b>{falling.country}</b> likely down {Math.abs(Math.round(falling.change * 100))}%</span>
            </p>
          )}
        </div>
      )}
      <p className="mt-2 flex items-center gap-1.5 text-[11px] text-muted-foreground"><SampleBadge /> Recruitment outlook uses sample figures.</p>
    </Frame>
  );
}

function MatchSpotlight() {
  const { selectedUniversity, universities } = useUniversity();
  const { matches, sampleIds, assessments } = useMatches(selectedUniversity, universities);
  const top = matches.filter((m) => !m.existing).slice(0, 3);
  return (
    <Frame tone="violet" icon={Target} kicker="Partner matchmaker" title={assessments ? `${matches.filter((m) => !m.existing && m.score >= 60).length} strong matches found` : 'Comparing IMG/IPI profiles…'} to="/matchmaker" cta="Open Matchmaker" tour="matchmaker">
      <ul className="space-y-2">
        {top.map((m) => (
          <li key={m.partner.id} className="flex items-center gap-3 rounded-xl bg-white/70 p-2">
            <ProgressRing value={m.score} max={100} size={52} stroke={6} tone={m.score >= 60 ? 'emerald' : 'blue'} label={String(m.score)} title="Match score" />
            <div className="min-w-0 flex-1">
              <p className="flex items-center gap-1.5 truncate text-sm font-semibold">{m.partner.name} {sampleIds.has(m.partner.id) && <SampleBadge />}</p>
              <p className="line-clamp-2 text-xs text-muted-foreground"><Sparkles className="mr-1 inline h-3 w-3 text-violet-600" />{m.reasons[0]}</p>
            </div>
          </li>
        ))}
      </ul>
      <p className="mt-3 text-xs text-muted-foreground">Scored from both sides&apos; IMG and IPI, so every suggestion is good for the partner too.</p>
    </Frame>
  );
}
