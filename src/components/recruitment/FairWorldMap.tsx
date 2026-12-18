import { useMemo } from 'react';
import { Badge } from '@/components/ui/badge';
import { useUniversity } from '@/contexts/UniversityContext';
import { NetworkMap, type MapPoint, type Tone } from '@/components/visual';
import { TONE } from '@/components/visual/tones';
import { FAIR_COUNTRIES as countries, type FairStatus, type CountryMapData } from '@/data/fairsSample';

const statusColors: Record<FairStatus, { tone: Tone; label: string; weight: number }> = {
  attended: { tone: 'emerald', label: 'Attended', weight: 3 },
  planned: { tone: 'blue', label: 'Planned', weight: 2 },
  not_attending: { tone: 'amber', label: 'Fair exists, not attending', weight: 1.5 },
  no_fairs: { tone: 'slate', label: 'No major fairs', weight: 1 },
};

/**
 * Recruitment fair coverage on a real world map (Natural Earth country shapes).
 * Each pin sits in its country; hover, focus or tap shows the fair and date.
 */
export function FairWorldMap() {
  const { selectedUniversity } = useUniversity();

  const grouped = useMemo(() => {
    const g: Record<FairStatus, CountryMapData[]> = {
      attended: [], planned: [], not_attending: [], no_fairs: [],
    };
    countries.forEach((c) => g[c.status].push(c));
    return g;
  }, []);

  const points: MapPoint[] = useMemo(
    () =>
      countries.map((c) => {
        const cfg = statusColors[c.status];
        return {
          id: c.code,
          name: c.fairName ?? 'No major fairs',
          country: c.name,
          weight: cfg.weight,
          tone: cfg.tone,
          detail: [cfg.label, c.date].filter(Boolean).join(' · '),
        };
      }),
    []
  );

  return (
    <div className="space-y-4">
      {/* Legend */}
      <div className="flex flex-wrap justify-center gap-x-4 gap-y-2">
        {(Object.keys(statusColors) as FairStatus[]).map((status) => (
          <div key={status} className="flex items-center gap-2 text-sm">
            <span className="h-3 w-3 rounded-full" style={{ background: TONE[statusColors[status].tone].fill }} />
            <span className="text-muted-foreground">{statusColors[status].label}</span>
            <Badge variant="outline" className="text-xs">{grouped[status].length}</Badge>
          </div>
        ))}
      </div>

      <NetworkMap
        points={points}
        homeCountry={selectedUniversity?.country}
        homeLabel={selectedUniversity?.name ?? 'Home'}
        arcs={false}
        unit="fair"
        height={380}
        tone="emerald"
      />
      <p className="text-center text-xs text-muted-foreground">Hover or tap a pin for the fair and its date.</p>

      {/* Country lists by category */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 md:grid-cols-4">
        {(Object.keys(statusColors) as FairStatus[]).map((status) => (
          <div key={status} className="rounded-lg border p-3 space-y-2">
            <div className="flex items-center gap-2">
              <span className="h-2.5 w-2.5 rounded-full" style={{ background: TONE[statusColors[status].tone].fill }} />
              <h4 className="text-sm font-medium">{statusColors[status].label}</h4>
            </div>
            <div className="flex flex-wrap gap-1">
              {grouped[status].map((c) => (
                <Badge key={c.code} variant="outline" className="text-xs">
                  {c.name}
                </Badge>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
