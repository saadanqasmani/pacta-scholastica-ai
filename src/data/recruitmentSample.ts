/**
 * SAMPLE recruitment data for the demo network: registered international
 * students by source country and academic year. Not real figures.
 * Each country has its own deterministic growth path, so trends (and the
 * forecast built on them) differ by country.
 */
import { recentAcademicYears } from '@/lib/academicYear';

// Years available
export const years = recentAcademicYears(5);

// Helpers

export const normalizeToTotal = (values: number[], targetTotal: number) => {
  const safeTarget = Math.max(0, Math.floor(targetTotal));
  const safeValues = values.map((v) => Math.max(0, Number.isFinite(v) ? v : 0));
  const sum = safeValues.reduce((a, b) => a + b, 0);

  if (sum === 0) return safeValues.map(() => 0);
  if (safeTarget === sum) return safeValues;

  const scaled = safeValues.map((v) => (v / sum) * safeTarget);
  const floors = scaled.map((v) => Math.floor(v));
  let remainder = safeTarget - floors.reduce((a, b) => a + b, 0);

  const order = scaled
    .map((v, idx) => ({ idx, frac: v - Math.floor(v) }))
    .sort((a, b) => b.frac - a.frac);

  const result = [...floors];
  for (let i = 0; i < order.length && remainder > 0; i += 1) {
    result[order[i].idx] += 1;
    remainder -= 1;
  }
  return result;
};

// Generate country data with year-specific variations
export const generateCountryDataForYear = (
  year: string,
  opts?: { targetRegisteredTotal?: number; maxCountries?: number }
) => {
  const baseCountries = [
    { name: 'Turkmenistan', base: 3000 },
    { name: 'Syria', base: 520 },
    { name: 'Yemen', base: 340 },
    { name: 'Iraq', base: 310 },
    { name: 'Iran', base: 245 },
    { name: 'Afghanistan', base: 210 },
    { name: 'Azerbaijan', base: 195 },
    { name: 'Palestine', base: 175 },
    { name: 'Somalia', base: 155 },
    { name: 'Libya', base: 140 },
    { name: 'Egypt', base: 125 },
    { name: 'Jordan', base: 110 },
    { name: 'Pakistan', base: 105 },
    { name: 'Kazakhstan', base: 95 },
    { name: 'Sudan', base: 85 },
    { name: 'Indonesia', base: 72 },
    { name: 'Uzbekistan', base: 68 },
    { name: 'Nigeria', base: 62 },
    { name: 'Morocco', base: 55 },
    { name: 'Bangladesh', base: 48 },
    { name: 'Chad', base: 42 },
    { name: 'Kyrgyzstan', base: 38 },
    { name: 'Tajikistan', base: 35 },
    { name: 'Ghana', base: 45 },
    { name: 'Cameroon', base: 42 },
    { name: 'Senegal', base: 38 },
    { name: "Côte d'Ivoire", base: 35 },
    { name: 'Mali', base: 32 },
    { name: 'Burkina Faso', base: 28 },
    { name: 'Niger', base: 25 },
    { name: 'Chad', base: 22 },
    { name: 'Mauritania', base: 18 },
    { name: 'Djibouti', base: 15 },
    { name: 'Comoros', base: 12 },
    { name: 'Indonesia', base: 89 },
    { name: 'Malaysia', base: 76 },
    { name: 'Bangladesh', base: 65 },
    { name: 'India', base: 58 },
    { name: 'Philippines', base: 45 },
    { name: 'Vietnam', base: 42 },
    { name: 'Thailand', base: 38 },
    { name: 'Nepal', base: 34 },
    { name: 'Sri Lanka', base: 28 },
    { name: 'Myanmar', base: 24 },
    { name: 'Cambodia', base: 18 },
    { name: 'Laos', base: 14 },
    { name: 'Mongolia', base: 32 },
    { name: 'Uzbekistan', base: 78 },
    { name: 'Kyrgyzstan', base: 65 },
    { name: 'Tajikistan', base: 54 },
    { name: 'Georgia', base: 48 },
    { name: 'Armenia', base: 42 },
    { name: 'Russia', base: 56 },
    { name: 'Ukraine', base: 45 },
    { name: 'Belarus', base: 32 },
    { name: 'Moldova', base: 24 },
    { name: 'Kosovo', base: 28 },
    { name: 'Albania', base: 35 },
    { name: 'North Macedonia', base: 22 },
    { name: 'Bosnia', base: 18 },
    { name: 'Serbia', base: 15 },
    { name: 'Montenegro', base: 12 },
    { name: 'Bulgaria', base: 25 },
    { name: 'Romania', base: 28 },
    { name: 'Greece', base: 22 },
    { name: 'Cyprus', base: 18 },
    { name: 'Germany', base: 45 },
    { name: 'France', base: 38 },
    { name: 'UK', base: 32 },
    { name: 'Netherlands', base: 28 },
    { name: 'Belgium', base: 22 },
    { name: 'Austria', base: 18 },
    { name: 'Switzerland', base: 15 },
    { name: 'Italy', base: 25 },
    { name: 'Spain', base: 22 },
    { name: 'Portugal', base: 15 },
    { name: 'Poland', base: 28 },
    { name: 'Czech Republic', base: 22 },
    { name: 'Hungary', base: 18 },
    { name: 'Slovakia', base: 12 },
    { name: 'Slovenia', base: 10 },
    { name: 'Croatia', base: 14 },
    { name: 'Sweden', base: 18 },
    { name: 'Norway', base: 14 },
    { name: 'Denmark', base: 12 },
    { name: 'Finland', base: 10 },
    { name: 'USA', base: 42 },
    { name: 'Canada', base: 28 },
    { name: 'Mexico', base: 18 },
    { name: 'Brazil', base: 22 },
    { name: 'Argentina', base: 15 },
    { name: 'Colombia', base: 12 },
    { name: 'Chile', base: 10 },
    { name: 'Peru', base: 8 },
    { name: 'Australia', base: 18 },
    { name: 'New Zealand', base: 10 },
  ];

  // yearIndex 0 is the latest year; older years step back along each country's own growth path.
  const yearIndex = Math.max(0, years.indexOf(year));

  const countries = typeof opts?.maxCountries === 'number' ? baseCountries.slice(0, opts.maxCountries) : baseCountries;

  const rawRegistered = countries.map((c) => Math.max(0, Math.floor(registeredAt(c.name, c.base, yearIndex))));
  const registeredValues =
    typeof opts?.targetRegisteredTotal === 'number'
      ? normalizeToTotal(rawRegistered, opts.targetRegisteredTotal)
      : rawRegistered;

  return countries.map((c, idx) => {
    const registered = registeredValues[idx];
    return {
      name: c.name,
      acceptanceLetters: Math.round(registered * 1.35),
      registered,
      frozen: Math.round(registered * 0.04),
      transfer: Math.round(registered * 0.07),
      deleted: Math.round(registered * 0.035),
      graduated: Math.round(registered * 0.18),
    };
  });
};


/** Deterministic 0..1 hash of a string. */
export function hash01(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return ((h >>> 0) % 10000) / 10000;
}

/** SAMPLE annual growth of a source country, between -15% and +20%. */
export function countryGrowth(name: string): number {
  return -0.15 + hash01('growth:' + name) * 0.35;
}

/** SAMPLE registered students from a country `yearIndex` years before the latest year. */
export function registeredAt(name: string, base: number, yearIndex: number): number {
  const g = countryGrowth(name);
  const noise = 1 + (hash01(`noise:${name}:${yearIndex}`) - 0.5) * 0.1;
  return (base / Math.pow(1 + g, yearIndex)) * (yearIndex === 0 ? 1 : noise);
}

/**
 * SAMPLE leading indicator: applications received so far for the next intake,
 * relative to the same point last cycle (1.0 = level). Tracks the country's
 * trend with its own deviation, as real pipelines do.
 */
export function pipelineIndex(name: string): number {
  return Math.max(0.4, 1 + countryGrowth(name) * 0.8 + (hash01('pipe:' + name) - 0.5) * 0.3);
}
