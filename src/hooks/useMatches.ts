import { useEffect, useMemo, useState } from 'react';
import { db } from '@/lib/localdb';
import type { IMGIPIResult } from '@/lib/imgIpi';
import { findMatches, type Institution } from '@/lib/matchmaker';

/** Latest IMG/IPI per university, the current partners, and the ranked matches for `self`. */
export function useMatches(self: Institution | null | undefined, universities: Institution[]) {
  const [assessments, setAssessments] = useState<Map<string, IMGIPIResult> | null>(null);
  const [sampleIds, setSampleIds] = useState<Set<string>>(new Set());
  const [partnerIds, setPartnerIds] = useState<Set<string>>(new Set());

  useEffect(() => {
    if (!self?.id) return;
    let live = true;
    (async () => {
      const rows = (await db.img_ipi_assessments.toArray()) as { id: string; university_id: string; result: IMGIPIResult; created_at: string }[];
      const latest = new Map<string, { r: IMGIPIResult; at: string; id: string }>();
      for (const row of rows) {
        if (!row.result || row.university_id === 'system') continue;
        const prev = latest.get(row.university_id);
        if (!prev || row.created_at > prev.at) latest.set(row.university_id, { r: row.result, at: row.created_at, id: row.id });
      }
      const mous = (await db.mous
        .filter((m) => m.initiator_university_id === self.id || m.partner_university_id === self.id)
        .toArray()) as { initiator_university_id: string; partner_university_id: string; status: string }[];
      if (!live) return;
      setAssessments(new Map([...latest].map(([k, v]) => [k, v.r])));
      setSampleIds(new Set([...latest].filter(([, v]) => v.id.startsWith('demo')).map(([k]) => k)));
      setPartnerIds(
        new Set(
          mous
            .filter((m) => m.status !== 'rejected')
            .map((m) => (m.initiator_university_id === self.id ? m.partner_university_id : m.initiator_university_id))
        )
      );
    })();
    return () => {
      live = false;
    };
  }, [self?.id]);

  const matches = useMemo(
    () => (self && assessments ? findMatches(self, assessments, universities, partnerIds) : []),
    [self, assessments, universities, partnerIds]
  );
  return { assessments, sampleIds, partnerIds, matches };
}
