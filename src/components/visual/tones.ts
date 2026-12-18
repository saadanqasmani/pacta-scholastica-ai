/** Shared colour tones for IRIS visuals. Light theme, AA contrast on white. */
export type Tone = 'blue' | 'emerald' | 'amber' | 'violet' | 'rose' | 'sky' | 'slate';

export const TONE: Record<Tone, { chip: string; text: string; stroke: string; fill: string; soft: string }> = {
  blue: { chip: 'bg-blue-100 text-blue-700', text: 'text-blue-700', stroke: '#2563eb', fill: '#3b82f6', soft: '#dbeafe' },
  emerald: { chip: 'bg-emerald-100 text-emerald-700', text: 'text-emerald-700', stroke: '#059669', fill: '#10b981', soft: '#d1fae5' },
  amber: { chip: 'bg-amber-100 text-amber-700', text: 'text-amber-700', stroke: '#d97706', fill: '#f59e0b', soft: '#fef3c7' },
  violet: { chip: 'bg-violet-100 text-violet-700', text: 'text-violet-700', stroke: '#7c3aed', fill: '#8b5cf6', soft: '#ede9fe' },
  rose: { chip: 'bg-rose-100 text-rose-700', text: 'text-rose-700', stroke: '#e11d48', fill: '#f43f5e', soft: '#ffe4e6' },
  sky: { chip: 'bg-sky-100 text-sky-700', text: 'text-sky-700', stroke: '#0284c7', fill: '#0ea5e9', soft: '#e0f2fe' },
  slate: { chip: 'bg-slate-100 text-slate-700', text: 'text-slate-700', stroke: '#475569', fill: '#64748b', soft: '#f1f5f9' },
};

/** Cycle used for categorical series (donuts, bar lists). */
export const SERIES: Tone[] = ['blue', 'emerald', 'amber', 'violet', 'sky', 'rose', 'slate'];
