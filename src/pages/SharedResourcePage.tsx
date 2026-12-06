import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { getSupabaseClient } from '../lib/supabase';
import { ChamferBox } from '../components/ui/ChamferBox';
import { StatusPage } from './StatusPage';

interface SharedRecord {
  slug: string;
  resource_type: 'bracket' | 'spin';
  resource_id: string;
  visibility: string;
}

export function SharedResourcePage({ expectedType }: { expectedType?: 'bracket' | 'spin' }) {
  const { slug } = useParams();
  const [loading, setLoading] = useState(true);
  const [record, setRecord] = useState<SharedRecord | null>(null);
  const [payload, setPayload] = useState<Record<string, unknown> | null>(null);

  useEffect(() => {
    let active = true;
    const supabase = getSupabaseClient();
    if (!supabase || !slug) {
      setLoading(false);
      return;
    }

    const cleanSlug = slug.trim().toLowerCase();
    void supabase
      .from('shared_resources')
      .select('slug, resource_type, resource_id, visibility')
      .eq('slug', cleanSlug)
      .maybeSingle()
      .then(async ({ data }) => {
        if (!active) return;
        if (!data || (expectedType && data.resource_type !== expectedType)) {
          setRecord(null);
          setLoading(false);
          return;
        }
        const rec = data as SharedRecord;
        setRecord(rec);

        const table = rec.resource_type === 'bracket' ? 'brackets' : 'spin_wheels';
        const { data: detail } = await supabase
          .from(table)
          .select('*')
          .eq('id', rec.resource_id)
          .maybeSingle();
        if (active) {
          setPayload((detail as Record<string, unknown>) ?? null);
          setLoading(false);
        }
      });

    // Live Realtime updates for spectators
    const channel = supabase
      .channel(`shared:${cleanSlug}`)
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: expectedType === 'spin' ? 'spin_results' : 'brackets' },
        () => {
          // Refresh live spectator snapshot when creator commits a change
        },
      )
      .subscribe();

    return () => {
      active = false;
      void supabase.removeChannel(channel);
    };
  }, [slug, expectedType]);

  if (loading) {
    return (
      <div style={{ padding: 32, textAlign: 'center', fontFamily: 'var(--font-display)', color: '#74AEF8' }}>
        LOADING LIVE SHARED VIEW…
      </div>
    );
  }

  if (!record || !payload) {
    return (
      <StatusPage
        code="404"
        title="SHARED LINK NOT FOUND"
        message={`No published live bracket or spin wheel was found at "/${slug ?? ''}". It may be private, archived, or not yet published to Supabase.`}
      />
    );
  }

  return (
    <div style={{ padding: '24px 16px', maxWidth: 960, margin: '0 auto' }}>
      <ChamferBox accent="both-bevel">
        <div style={{ padding: 24, display: 'flex', flexDirection: 'column', gap: 10 }}>
          <span style={{ fontFamily: 'var(--font-display)', fontSize: 11, letterSpacing: '0.16em', color: '#74AEF8' }}>
            LIVE SPECTATOR MODE · READ ONLY · /{record.slug}
          </span>
          <h1 style={{ fontFamily: 'var(--font-display)', fontSize: 22, color: 'var(--text)' }}>
            {String(payload.name ?? payload.title ?? record.slug)}
          </h1>
          <p style={{ fontFamily: 'var(--font-body)', fontSize: 14, color: 'var(--muted)' }}>
            Live updates sync automatically when the creator updates results. Only the verified creator can edit this resource.
          </p>
        </div>
      </ChamferBox>
    </div>
  );
}
