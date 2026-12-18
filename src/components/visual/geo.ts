/**
 * Country shapes for IRIS maps: Natural Earth 1:110m admin-0 countries (public domain),
 * via the world-atlas package, pre-projected to the maps' equirectangular frame.
 * Loaded only with the map chunk.
 */
import world from '@/data/worldCountries.json';
import { COUNTRY_CENTROIDS } from './countryCentroids';

interface Shape { n: string; c: [number, number]; d: string }
export const COUNTRY_SHAPES = (world as unknown as { countries: Shape[] }).countries;

// Common names in IRIS data -> Natural Earth names.
const ALIAS: Record<string, string> = {
  usa: 'United States of America', 'united states': 'United States of America', us: 'United States of America',
  uk: 'United Kingdom', 'great britain': 'United Kingdom', england: 'United Kingdom', scotland: 'United Kingdom', wales: 'United Kingdom',
  uae: 'United Arab Emirates', türkiye: 'Turkey', turkiye: 'Turkey',
  'bosnia and herzegovina': 'Bosnia and Herz.', 'czech republic': 'Czechia', 'north macedonia': 'Macedonia',
  'dr congo': 'Dem. Rep. Congo', 'democratic republic of the congo': 'Dem. Rep. Congo', 'congo (drc)': 'Dem. Rep. Congo',
  'republic of the congo': 'Congo', 'central african republic': 'Central African Rep.', 'south sudan': 'S. Sudan',
  'ivory coast': "Côte d'Ivoire", "cote d'ivoire": "Côte d'Ivoire", 'dominican republic': 'Dominican Rep.',
  eswatini: 'eSwatini', swaziland: 'eSwatini', 'equatorial guinea': 'Eq. Guinea', 'western sahara': 'W. Sahara',
  'solomon islands': 'Solomon Is.', 'palestinian territories': 'Palestine', 'state of palestine': 'Palestine',
  'russian federation': 'Russia', korea: 'South Korea', 'republic of korea': 'South Korea', 'viet nam': 'Vietnam',
  'lao pdr': 'Laos', burma: 'Myanmar', 'syrian arab republic': 'Syria', 'kyrgyz republic': 'Kyrgyzstan',
  'the gambia': 'Gambia', 'east timor': 'Timor-Leste', 'northern cyprus': 'N. Cyprus', 'trnc': 'N. Cyprus',
};

// Small states not in the 1:110m set, placed by capital.
const SMALL: Record<string, [number, number]> = {
  bahrain: [50.55, 26.07], singapore: [103.82, 1.35], malta: [14.45, 35.9], maldives: [73.5, 4.2],
  mauritius: [57.55, -20.25], comoros: [43.3, -11.7], 'hong kong': [114.17, 22.3], macau: [113.55, 22.2],
  'cape verde': [-23.6, 15.1], 'cabo verde': [-23.6, 15.1], seychelles: [55.45, -4.6], 'sao tome and principe': [6.6, 0.3],
  barbados: [-59.55, 13.15], andorra: [1.55, 42.5], monaco: [7.42, 43.74], liechtenstein: [9.55, 47.15],
  'san marino': [12.45, 43.94], tonga: [-175.2, -21.2], samoa: [-172.1, -13.8], micronesia: [158.2, 6.9],
};

const byName = new Map(COUNTRY_SHAPES.map((s) => [s.n.toLowerCase(), s]));

/** The Natural Earth shape name for an IRIS country name, if any. */
export function shapeNameFor(country?: string | null): string | null {
  if (!country) return null;
  const k = country.trim().toLowerCase();
  const s = byName.get(ALIAS[k]?.toLowerCase() ?? k);
  return s ? s.n : null;
}

/** [lon, lat] for a country: hand-placed centre first, then the shape's centroid, then small states. */
export function locate(country?: string | null): [number, number] | null {
  if (!country) return null;
  const hand = COUNTRY_CENTROIDS[country] ?? COUNTRY_CENTROIDS[country.trim()];
  if (hand) return hand;
  const name = shapeNameFor(country);
  if (name) return byName.get(name.toLowerCase())!.c;
  return SMALL[country.trim().toLowerCase()] ?? null;
}
