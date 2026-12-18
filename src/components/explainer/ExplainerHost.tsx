import { lazy, Suspense, useEffect, useState } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { startTour } from '@/components/tour/tourSteps';
import { onOpenExplainer } from './explainerScript';

const ExplainerPlayer = lazy(() => import('./ExplainerPlayer'));

/** Mounts the narrated explainer when openExplainer() is called. Loaded only on first use. */
export function ExplainerHost() {
  const { user } = useAuth();
  const [open, setOpen] = useState(false);
  useEffect(() => onOpenExplainer(() => setOpen(true)), []);
  if (!open) return null;
  return (
    <Suspense fallback={null}>
      <ExplainerPlayer
        onClose={() => setOpen(false)}
        onTour={
          user
            ? () => {
                setOpen(false);
                startTour();
              }
            : undefined
        }
      />
    </Suspense>
  );
}
