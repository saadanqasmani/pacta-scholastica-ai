import { BarChart3, ExternalLink, Info } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { factRows, factsFor, formatFact } from '@/data/universityFacts';
import { cn } from '@/lib/utils';

/** A pill that marks invented demo figures, so nobody mistakes them for real. */
export function SampleBadge({ className }: { className?: string }) {
  return (
    <span
      className={cn(
        'inline-flex items-center rounded-full border border-dashed border-amber-500/70 bg-amber-50 px-1.5 py-px text-[10px] font-semibold uppercase tracking-wide text-amber-800 dark:bg-amber-500/10 dark:text-amber-300',
        className
      )}
    >
      Sample
    </span>
  );
}

/**
 * Key figures for a university, each with its source. Real figures link to
 * where they came from; sample (dummy) figures carry a "Sample" badge.
 */
export function UniversityFactsCard({
  universityId,
  className,
  compact = false,
}: {
  universityId: string | null | undefined;
  className?: string;
  compact?: boolean;
}) {
  const facts = factsFor(universityId);
  if (!facts) return null;
  const rows = factRows(facts).filter(
    (r) => !compact || ['students', 'internationalPct', 'studentsPerStaff', 'worldRank'].includes(r.key)
  );
  const anySample = rows.some((r) => r.fact.sample);

  return (
    <Card className={className}>
      <CardHeader className="pb-2">
        <CardTitle className="text-sm flex items-center gap-2">
          <BarChart3 className="h-4 w-4 text-primary" />
          Key figures
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        <dl className={cn('grid gap-3', compact ? 'grid-cols-2 lg:grid-cols-4' : 'grid-cols-2 md:grid-cols-3')}>
          {rows.map(({ key, label, fact }) => (
              <div
                key={key}
                className={cn(
                  'rounded-xl border p-3',
                  fact.sample ? 'border-dashed border-amber-400/70 bg-amber-50/50' : 'bg-card'
                )}
              >
                <dt className="flex items-center gap-1.5 text-xs text-muted-foreground">
                  {label}
                  {fact.sample && <SampleBadge />}
                </dt>
                <dd className={cn('mt-1 text-lg font-semibold tabular-nums', fact.sample && 'text-muted-foreground')}>
                  {formatFact(key, fact)}
                </dd>
                <Tooltip>
                  <TooltipTrigger asChild>
                    {fact.url ? (
                      <a
                        href={fact.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="mt-1 inline-flex max-w-full items-center gap-1 truncate text-[11px] text-primary hover:underline"
                      >
                        <ExternalLink className="h-3 w-3 shrink-0" />
                        <span className="truncate">Source</span>
                      </a>
                    ) : (
                      <span className="mt-1 inline-flex items-center gap-1 text-[11px] text-muted-foreground">
                        <Info className="h-3 w-3" />
                        {fact.sample ? 'Not a real figure' : 'Source'}
                      </span>
                    )}
                  </TooltipTrigger>
                  <TooltipContent className="max-w-xs text-xs">{fact.source}</TooltipContent>
                </Tooltip>
              </div>
            ))}
        </dl>
        {anySample && (
          <p className="flex items-start gap-1.5 text-xs text-muted-foreground">
            <SampleBadge className="mt-px shrink-0" />
            marks dummy demo data: no public figure was found, so it is not real.
          </p>
        )}
      </CardContent>
    </Card>
  );
}
