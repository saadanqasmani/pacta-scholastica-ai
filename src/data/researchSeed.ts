/**
 * Seeds the IRIS research collection into the Data Library.
 *
 * Each paper becomes an ordinary library document with passages, so search
 * and Ask IRIS treat it exactly like a file a university uploads. Runs once
 * per browser; a paper the user deletes is not put back.
 */
import { db } from '@/lib/localdb';
import { chunkText, invalidateIndex } from '@/lib/libraryIndex';
import { RESEARCH_PAPERS, researchPaperText } from '@/data/researchLibrary';

const SEED_KEY = 'iris-research-seed-v1';
const SEEDED_AT = '2026-12-17T00:00:00.000Z';

/** 'Shih', 'Machin & Murphy', 'Nikula et al.', in the style of the literature collection. */
function shortAuthors(authors: string[]): string {
  const surname = (a: string) => a.trim().split(/\s+/).pop() ?? a;
  const real = authors.filter((a) => a !== 'et al.');
  if (real.length === 0) return 'Unknown';
  if (real.length === 1) return authors.includes('et al.') ? `${surname(real[0])} et al.` : surname(real[0]);
  if (real.length === 2 && !authors.includes('et al.')) return `${surname(real[0])} & ${surname(real[1])}`;
  return `${surname(real[0])} et al.`;
}

export async function ensureResearchLibrary(): Promise<void> {
  try {
    if (localStorage.getItem(SEED_KEY)) return;
  } catch {
    // storage unavailable: fall through, the per-paper check keeps it idempotent
  }

  let added = 0;
  for (const p of RESEARCH_PAPERS) {
    if (await db.library_documents.get(p.id)) continue;
    const text = researchPaperText(p);
    const chunks = chunkText(text);
    await db.library_documents.add({
      id: p.id,
      title: `${p.title} (${shortAuthors(p.authors)}, ${p.group === 'own' && !p.venue.startsWith('Published') ? 'working paper' : p.year})`,
      filename: 'IRIS research collection',
      filetype: p.group === 'own' ? 'OWN RESEARCH' : 'RESEARCH',
      size: text.length,
      university_id: null,
      chunk_count: chunks.length,
      created_at: SEEDED_AT,
      source: 'iris-research',
      access: p.access,
      link: p.link,
      link_label: p.linkLabel,
    });
    await db.library_chunks.bulkPut(
      chunks.map((t, seq) => ({ id: `${p.id}-${seq}`, document_id: p.id, seq, text: t }))
    );
    added++;
  }
  if (added) invalidateIndex();

  try {
    localStorage.setItem(SEED_KEY, new Date().toISOString());
  } catch {
    // ignore
  }
}
