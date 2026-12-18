import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useLocation, useNavigate } from 'react-router-dom';
import { ArrowLeft, ArrowRight, Eye, PlayCircle, X } from 'lucide-react';
import { openExplainer } from '@/components/explainer/explainerScript';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/contexts/AuthContext';
import { cn } from '@/lib/utils';
import { TOUR_STEPS, hasSeenTour, markTourSeen, onStartTour } from './tourSteps';

const PAD = 8; // space between the highlight ring and the element
const GAP = 16; // space between the highlight and the card
const EDGE = 12; // minimum distance from the viewport edge
const OUTSIDE_APP = ['/auth', '/register-university'];

interface Box {
  top: number;
  left: number;
  width: number;
  height: number;
}

function visibleMatch(selectors: string[]): HTMLElement | null {
  for (const sel of selectors) {
    for (const el of Array.from(document.querySelectorAll<HTMLElement>(sel))) {
      const r = el.getBoundingClientRect();
      if (r.width > 0 && r.height > 0 && getComputedStyle(el).visibility !== 'hidden') return el;
    }
  }
  return null;
}

const sameBox = (a: Box | null, b: Box | null) =>
  !!a && !!b && a.top === b.top && a.left === b.left && a.width === b.width && a.height === b.height;

/**
 * Step-by-step guided tour. Starts once on its own for a first-time user
 * (remembered in localStorage) and whenever startTour() is called.
 * A spotlight highlights each part of the app and a card with an arrow
 * explains it. Works with mouse, touch and keyboard (←, →, Esc).
 */
export function GuidedTour() {
  const { user } = useAuth();
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const [active, setActive] = useState(false);
  const [index, setIndex] = useState(0);
  const [target, setTarget] = useState<HTMLElement | null>(null);
  const [box, setBox] = useState<Box | null>(null);
  const [resolving, setResolving] = useState(false);
  const [card, setCard] = useState<{ top: number; left: number; arrow: 'up' | 'down' | null; arrowX: number }>({
    top: 0,
    left: 0,
    arrow: null,
    arrowX: 0,
  });
  const cardRef = useRef<HTMLDivElement>(null);
  const direction = useRef<1 | -1>(1);
  const inApp = !!user && !OUTSIDE_APP.includes(pathname);

  const start = useCallback(() => {
    markTourSeen();
    direction.current = 1;
    setIndex(0);
    setActive(true);
  }, []);

  const stop = useCallback(() => {
    setActive(false);
    setTarget(null);
    setBox(null);
  }, []);

  // Replay on request ("Take the tour" buttons).
  useEffect(() => onStartTour(start), [start]);

  // First visit: start once, shortly after the app has rendered.
  useEffect(() => {
    if (!inApp || active || hasSeenTour()) return;
    const t = window.setTimeout(start, 900);
    return () => window.clearTimeout(t);
  }, [inApp, active, start]);

  // Leaving the app (sign-out) ends the tour.
  useEffect(() => {
    if (active && !inApp) stop();
  }, [active, inApp, stop]);

  const step = TOUR_STEPS[index];

  // Open the step's screen and find the element to highlight.
  useEffect(() => {
    if (!active || !step) return;
    if (step.route && pathname !== step.route) {
      navigate(step.route);
      return; // runs again once the route has changed
    }
    if (!step.targets?.length) {
      setTarget(null);
      setResolving(false);
      return;
    }
    setResolving(true);
    let tries = 0;
    let timer = 0;
    const look = () => {
      const el = visibleMatch(step.targets!);
      if (el) {
        el.scrollIntoView({ block: 'center', inline: 'nearest', behavior: 'smooth' });
        setTarget(el);
        setResolving(false);
      } else if (++tries < 25) {
        timer = window.setTimeout(look, 100);
      } else if (step.optional) {
        // Not on this screen or for this account: move on in the same direction.
        setIndex((i) => Math.min(Math.max(i + direction.current, 0), TOUR_STEPS.length - 1));
      } else {
        setTarget(null);
        setResolving(false);
      }
    };
    setTarget(null);
    look();
    return () => window.clearTimeout(timer);
  }, [active, step, pathname, navigate]);

  // Follow the highlighted element while it scrolls or the window resizes.
  useEffect(() => {
    if (!active) return;
    let raf = 0;
    const tick = () => {
      if (target && target.isConnected) {
        const r = target.getBoundingClientRect();
        const next = { top: r.top - PAD, left: r.left - PAD, width: r.width + PAD * 2, height: r.height + PAD * 2 };
        setBox((prev) => (sameBox(prev, next) ? prev : next));
      } else {
        setBox((prev) => (prev === null ? prev : null));
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [active, target]);

  // Place the card next to the highlight, with its arrow pointing at it.
  useLayoutEffect(() => {
    if (!active) return;
    const el = cardRef.current;
    if (!el) return;
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const cw = el.offsetWidth;
    const ch = el.offsetHeight;
    if (!box) {
      setCard({ top: Math.max(EDGE, (vh - ch) / 2), left: Math.max(EDGE, (vw - cw) / 2), arrow: null, arrowX: 0 });
      return;
    }
    const cx = box.left + box.width / 2;
    const left = Math.min(Math.max(cx - cw / 2, EDGE), vw - cw - EDGE);
    const arrowX = Math.min(Math.max(cx - left, 22), cw - 22);
    const below = box.top + box.height + GAP;
    const above = box.top - GAP - ch;
    if (below + ch <= vh - EDGE) setCard({ top: below, left, arrow: 'up', arrowX });
    else if (above >= EDGE) setCard({ top: above, left, arrow: 'down', arrowX });
    else {
      // Tall element: dock the card at the opposite end of the screen.
      const topHalf = box.top + box.height / 2 < vh / 2;
      setCard({ top: topHalf ? vh - ch - EDGE : EDGE, left, arrow: null, arrowX });
    }
  }, [active, box, index, resolving]);

  const go = useCallback(
    (delta: 1 | -1) => {
      direction.current = delta;
      const next = index + delta;
      if (next >= TOUR_STEPS.length) stop();
      else if (next >= 0) setIndex(next);
    },
    [index, stop]
  );

  // Keyboard: ← → to move, Esc to close.
  useEffect(() => {
    if (!active) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') stop();
      else if (e.key === 'ArrowRight') go(1);
      else if (e.key === 'ArrowLeft') go(-1);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [active, go, stop]);

  if (!active || !step) return null;
  const last = index === TOUR_STEPS.length - 1;
  const total = TOUR_STEPS.length;

  return createPortal(
    <div className="fixed inset-0 z-[100]" role="dialog" aria-modal="true" aria-labelledby="iris-tour-title">
      {/* Catches clicks so the app underneath stays still during the tour. */}
      <div className={cn('absolute inset-0', !box && 'bg-slate-900/45 backdrop-blur-[2px]')} />

      {box && (
        <div
          aria-hidden
          className="pointer-events-none absolute rounded-2xl ring-2 ring-primary transition-all duration-300 ease-out"
          style={{
            top: box.top,
            left: box.left,
            width: box.width,
            height: box.height,
            boxShadow: '0 0 0 9999px rgba(15, 23, 42, 0.45)',
          }}
        >
          <span className="absolute -inset-1 animate-pulse rounded-[20px] ring-4 ring-primary/25" />
        </div>
      )}

      <div
        ref={cardRef}
        className={cn(
          'absolute w-[min(380px,calc(100vw-24px))] rounded-2xl border bg-white p-5 text-slate-900 shadow-2xl transition-[top,left] duration-300 ease-out',
          resolving && 'opacity-0'
        )}
        style={{ top: card.top, left: card.left }}
      >
        {card.arrow && (
          <span
            aria-hidden
            className={cn(
              'absolute h-3.5 w-3.5 rotate-45 border bg-white',
              card.arrow === 'up' ? '-top-[8px] border-b-0 border-r-0' : '-bottom-[8px] border-l-0 border-t-0'
            )}
            style={{ left: card.arrowX - 7 }}
          />
        )}

        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-primary via-blue-500 to-violet-500">
              <Eye className="h-4 w-4 text-white" />
            </span>
            <span className="text-xs font-medium text-slate-500">
              Step {index + 1} of {total}
            </span>
          </div>
          <button
            type="button"
            onClick={stop}
            className="-mr-1 -mt-1 flex h-8 items-center gap-1 rounded-full px-2 text-xs font-medium text-slate-500 hover:bg-slate-100 hover:text-slate-900"
          >
            Skip tour <X className="h-3.5 w-3.5" />
          </button>
        </div>

        <h2 id="iris-tour-title" className="mt-3 text-lg font-semibold tracking-tight">
          {step.title}
        </h2>
        <p className="mt-1.5 text-sm leading-relaxed text-slate-600">{step.body}</p>
        {index === 0 && (
          <button
            type="button"
            onClick={() => {
              stop();
              openExplainer();
            }}
            className="mt-3 flex w-full items-center gap-2 rounded-2xl bg-gradient-to-r from-primary/10 to-violet-500/10 px-3 py-2.5 text-left text-sm font-medium text-primary transition hover:from-primary/15 hover:to-violet-500/15"
          >
            <PlayCircle className="h-5 w-5 shrink-0" />
            <span>
              Prefer to watch? <span className="font-normal text-slate-600">Play the narrated explainer (about 3 minutes, English or Turkish).</span>
            </span>
          </button>
        )}

        <div className="mt-4 h-1 overflow-hidden rounded-full bg-slate-100">
          <div
            className="h-full rounded-full bg-primary transition-all duration-300"
            style={{ width: `${((index + 1) / total) * 100}%` }}
          />
        </div>

        <div className="mt-4 flex items-center justify-between gap-2">
          <Button variant="ghost" size="sm" onClick={() => go(-1)} disabled={index === 0}>
            <ArrowLeft className="mr-1 h-4 w-4" /> Back
          </Button>
          <Button size="sm" onClick={() => go(1)} className="rounded-full px-4">
            {index === 0 ? 'Start the tour' : last ? 'Finish' : 'Next'}
            {!last && <ArrowRight className="ml-1 h-4 w-4" />}
          </Button>
        </div>
      </div>
    </div>,
    document.body
  );
}
