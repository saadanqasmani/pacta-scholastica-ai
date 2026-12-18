import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { ListChecks, ArrowRight, CheckCircle2 } from 'lucide-react';
import { useUniversity } from '@/contexts/UniversityContext';
import { computeActionItems, type ActionItem } from '@/lib/automation';

const SEV_STYLE: Record<ActionItem['severity'], string> = {
  high: 'bg-red-100 text-red-800 border-red-300',
  medium: 'bg-yellow-100 text-yellow-800 border-yellow-300',
  low: 'bg-slate-100 text-slate-700 border-slate-300',
};
const SEV_BAR: Record<ActionItem['severity'], string> = {
  high: 'bg-red-500',
  medium: 'bg-amber-400',
  low: 'bg-slate-300',
};

/** IRIS Autopilot: the automatically generated agenda, recomputed from live
 *  data on every dashboard visit. */
export function AgendaCard() {
  const { selectedUniversity } = useUniversity();
  const [items, setItems] = useState<ActionItem[] | null>(null);

  useEffect(() => {
    let cancelled = false;
    if (!selectedUniversity) return;
    computeActionItems(selectedUniversity.id).then((res) => {
      if (!cancelled) setItems(res);
    });
    return () => {
      cancelled = true;
    };
  }, [selectedUniversity]);

  return (
    <Card className="lg:col-span-3">
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center gap-2 text-base">
          <ListChecks className="h-5 w-5 text-primary" /> Automated agenda
        </CardTitle>
        <CardDescription>Built by IRIS from your live data.</CardDescription>
        {items && items.length > 0 && (
          <div className="flex flex-wrap gap-1.5 pt-1">
            {(['high', 'medium', 'low'] as const).map((sev) => {
              const n = items.filter((i) => i.severity === sev).length;
              return n ? (
                <span key={sev} className={`rounded-full border px-2 py-0.5 text-[11px] font-medium ${SEV_STYLE[sev]}`}>
                  {n} {sev}
                </span>
              ) : null;
            })}
          </div>
        )}
      </CardHeader>
      <CardContent>
        {items === null ? (
          <p className="text-sm text-muted-foreground">Analyzing…</p>
        ) : items.length === 0 ? (
          <p className="flex items-center gap-2 text-sm text-muted-foreground">
            <CheckCircle2 className="h-4 w-4 text-green-600" /> Nothing needs attention: agreements are
            current, requests answered, assessment fresh.
          </p>
        ) : (
          <ul className="space-y-2">
            {items.map((it) => (
              <li key={it.id}>
                <Link
                  to={it.route}
                  title={it.detail}
                  className="flex items-center gap-3 rounded-xl border bg-white/60 p-2.5 text-sm transition-colors hover:bg-secondary"
                >
                  <span className={`h-9 w-1.5 shrink-0 rounded-full ${SEV_BAR[it.severity]}`} aria-hidden />
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-medium leading-snug">{it.title}</p>
                    <p className="truncate text-xs text-muted-foreground">
                      {it.dueLabel ? `${it.dueLabel} · ` : ''}
                      {it.detail}
                    </p>
                  </div>
                  <ArrowRight className="h-4 w-4 shrink-0 text-muted-foreground" />
                </Link>
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}
