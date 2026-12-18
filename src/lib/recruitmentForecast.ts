/**
 * Recruitment forecast: which source countries are likely to send students
 * next year, how many, and why.
 *
 * For each country IRIS combines two views and keeps both visible:
 *  - the trend: a straight line through the last four years of registrations;
 *  - the pipeline: applications so far for the next intake against the same
 *    point last cycle (a leading indicator).
 * The forecast blends them (60% trend, 40% pipeline) and gives a range from
 * how well the trend fits the history. Fair attendance is listed as a reason
 * when it applies. In the demo network every input is SAMPLE data.
 */
import { years, generateCountryDataForYear, pipelineIndex, countryGrowth } from '@/data/recruitmentSample';
import { FAIR_COUNTRIES } from '@/data/fairsSample';
import { academicYearLabel, academicYearStart } from '@/lib/academicYear';

export type Outlook = 'rising' | 'steady' | 'falling';

export interface CountryForecast {
  country: string;
  /** Registrations per academic year, oldest first. */
  history: { year: string; students: number }[];
  last: number;
  forecast: number;
  low: number;
  high: number;
  /** Forecast change against last year, as a fraction. */
  change: number;
  outlook: Outlook;
  /** 0 to 100: how consistently this country has sent students. */
  confidence: number;
  pipeline: number;
  reasons: string[];
}

export const NEXT_YEAR = academicYearLabel(academicYearStart(new Date()) + 1);

const pct = (x: number) => `${x >= 0 ? '+' : ''}${Math.round(x * 100)}%`;

export function forecastRecruitment(opts?: { targetRegisteredTotal?: number; maxCountries?: number; limit?: number }): CountryForecast[] {
  const ordered = [...years].reverse(); // oldest first
  const perYear = ordered.map((y, i) => {
    const yearIndex = ordered.length - 1 - i;
    const target = opts?.targetRegisteredTotal ? Math.round(opts.targetRegisteredTotal * (1 - yearIndex * 0.08)) : undefined;
    return { year: y, rows: generateCountryDataForYear(y, { targetRegisteredTotal: target, maxCountries: opts?.maxCountries }) };
  });
  const names = perYear[perYear.length - 1].rows.map((r) => r.name);
  const fairs = new Map(FAIR_COUNTRIES.map((f) => [f.name, f]));

  const out: CountryForecast[] = names.map((country) => {
    const history = perYear.map(({ year, rows }) => ({ year, students: rows.find((r) => r.name === country)?.registered ?? 0 }));
    const ys = history.slice(-4).map((h) => h.students);
    const n = ys.length;
    const mx = (n - 1) / 2;
    const my = ys.reduce((a, b) => a + b, 0) / n;
    let num = 0;
    let den = 0;
    ys.forEach((y, x) => {
      num += (x - mx) * (y - my);
      den += (x - mx) ** 2;
    });
    const s = den ? num / den : 0;
    const resid = Math.sqrt(ys.reduce((a, y, x) => a + (y - (my + s * (x - mx))) ** 2, 0) / Math.max(1, n - 2));
    const last = ys[n - 1];
    const trendNext = Math.max(0, last + s);
    const pipe = pipelineIndex(country);
    const pipeNext = last * pipe;
    const forecast = Math.max(0, Math.round(0.6 * trendNext + 0.4 * pipeNext));
    const spread = Math.max(1, Math.round(resid + forecast * 0.08));
    const change = last > 0 ? forecast / last - 1 : forecast > 0 ? 1 : 0;
    const outlook: Outlook = change > 0.05 ? 'rising' : change < -0.05 ? 'falling' : 'steady';
    const zeros = history.filter((h) => h.students === 0).length;
    const fit = my > 0 ? 1 - Math.min(1, resid / my) : 0;
    const confidence = Math.round(Math.max(0, Math.min(1, fit * (1 - zeros / history.length))) * 100);

    const reasons: string[] = [];
    const g = countryGrowth(country);
    const trendPerYear = my > 0 ? s / my : 0;
    if (Math.abs(trendPerYear) >= 0.03)
      reasons.push(`Registrations ${trendPerYear > 0 ? 'up' : 'down'} about ${Math.abs(Math.round(trendPerYear * 100))}% a year over ${n} years.`);
    else reasons.push(`Registrations flat over ${n} years.`);
    reasons.push(`Applications for ${NEXT_YEAR} are running ${pct(pipe - 1)} against last cycle.`);
    const fair = fairs.get(country);
    if (fair?.status === 'attended') reasons.push(`Fair attended: ${fair.fairName}${fair.date ? ` (${fair.date})` : ''}.`);
    else if (fair?.status === 'planned') reasons.push(`Fair planned: ${fair.fairName}${fair.date ? ` (${fair.date})` : ''}.`);
    else if (fair?.status === 'not_attending' && g < 0) reasons.push(`A fair runs here (${fair.fairName}) but you are not attending.`);

    return {
      country,
      history,
      last,
      forecast,
      low: Math.max(0, forecast - spread),
      high: forecast + spread,
      change,
      outlook,
      confidence,
      pipeline: pipe,
      reasons,
    };
  });

  return out.sort((a, b) => b.forecast - a.forecast).slice(0, opts?.limit ?? out.length);
}

/** Forecast with the same sample options the Recruitment screen uses for this university. */
export function forecastFor(universityName?: string | null): CountryForecast[] {
  const koc = !!universityName && universityName.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().includes('koc');
  return forecastRecruitment(koc ? { targetRegisteredTotal: 5000, maxCountries: 96 } : undefined);
}
