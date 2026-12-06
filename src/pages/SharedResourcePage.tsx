import { useCallback, useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { BracketCanvas } from '../features/bracket/components/BracketCanvas';
import type { TournamentState } from '../features/bracket/engine/types';
import { getSupabaseClient } from '../lib/supabase';
import { ChamferBox } from '../components/ui/ChamferBox';
import { IntroGatePage } from './IntroGatePage';
import { StatusPage } from './StatusPage';

interface ResolvedBracket {
  slug: string;
  resourceType: 'bracket';
  resourceId: string;
  visibility: string;
  isArchived: boolean;
  name: string;
  description: string;
  format: string;
  version: number;
  stateJson: TournamentState;
  updatedAt: string;
}

interface ResolvedSpin {
  slug: string;
  resourceType: 'spin';
  resourceId: string;
  visibility: string;
  isArchived: boolean;
  title: string;
  prizeLabel: string;
  isSpinning: boolean;
  lastSpinStartedAt: string | null;
  entries: Array<{ id: string; label: string; position: number; isActive: boolean }>;
  results: Array<{
    id: string;
    winnerLabel: string;
    prizeLabel: string;
    isRedraw: boolean;
    spunAt: string;
  }>;
  updatedAt: string;
}

type ResolvedPayload = ResolvedBracket | ResolvedSpin;

export function SharedResourcePage({
  expectedType,
  fallbackToIntro = false,
}: {
  expectedType?: 'bracket' | 'spin';
  fallbackToIntro?: boolean;
}) {
  const { slug } = useParams();
  const [loading, setLoading] = useState(true);
  const [resource, setResource] = useState<ResolvedPayload | null>(null);
  const [realtimeStatus, setRealtimeStatus] = useState<'connecting' | 'live' | 'reconnecting'>('connecting');

  const fetchLatest = useCallback(async () => {
    const supabase = getSupabaseClient();
    if (!supabase || !slug) {
      setResource(null);
      setLoading(false);
      return;
    }

    const cleanSlug = slug.trim().toLowerCase();
    const { data, error } = await supabase.rpc('resolve_shared_resource', {
      p_slug: cleanSlug,
    });

    if (error || !data) {
      setResource(null);
      setLoading(false);
      return;
    }

    const resolved = data as ResolvedPayload;
    if (expectedType && resolved.resourceType !== expectedType) {
      setResource(null);
      setLoading(false);
      return;
    }
    setResource(resolved);
    setLoading(false);
  }, [slug, expectedType]);

  useEffect(() => {
    setLoading(true);
    void fetchLatest();
  }, [fetchLatest]);

  // Real Supabase Realtime subscription: updates spectator UI immediately from authoritative server state
  useEffect(() => {
    const supabase = getSupabaseClient();
    if (!supabase || !resource) return;

    const table = resource.resourceType === 'bracket' ? 'brackets' : 'spin_results';
    const filterCol = resource.resourceType === 'bracket' ? 'id' : 'wheel_id';

    const channel = supabase
      .channel(`spectator:${resource.resourceType}:${resource.resourceId}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table,
          filter: `${filterCol}=eq.${resource.resourceId}`,
        },
        () => {
          void fetchLatest();
        },
      )
      .subscribe((status) => {
        if (status === 'SUBSCRIBED') setRealtimeStatus('live');
        else if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT' || status === 'CLOSED') {
          setRealtimeStatus('reconnecting');
        }
      });

    return () => {
      void supabase.removeChannel(channel);
    };
  }, [resource?.resourceId, resource?.resourceType, fetchLatest]);

  if (loading) {
    return (
      <div style={{ padding: 48, textAlign: 'center', fontFamily: 'var(--font-display)', color: '#74AEF8' }}>
        LOADING LIVE SPECTATOR VIEW…
      </div>
    );
  }

  if (!resource) {
    if (fallbackToIntro) {
      return <IntroGatePage />;
    }
    return (
      <StatusPage
        code="404"
        title="SHARED LINK NOT FOUND"
        message={`No published live bracket or spin wheel was found at "/${slug ?? ''}". It may be private, archived, or deleted.`}
      />
    );
  }

  return (
    <div style={{ minHeight: '100vh', background: '#010615', padding: '20px 16px 48px', color: 'var(--text)' }}>
      <div style={{ maxWidth: 1200, margin: '0 auto', display: 'flex', flexDirection: 'column', gap: 16 }}>
        <ChamferBox accent="both-bevel">
          <div style={{ padding: '16px 20px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
            <div>
              <span style={{ fontFamily: 'var(--font-display)', fontSize: 10.5, letterSpacing: '0.16em', color: '#74AEF8' }}>
                SPECTATOR MODE · READ ONLY · /{resource.slug}
              </span>
              <h1 style={{ fontFamily: 'var(--font-display)', fontSize: 22, marginTop: 4 }}>
                {resource.resourceType === 'bracket' ? resource.name : resource.title}
              </h1>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <span
                style={{
                  padding: '5px 10px',
                  border: '1px solid rgba(52,116,247,0.45)',
                  fontFamily: 'var(--font-display)',
                  fontSize: 10,
                  letterSpacing: '0.14em',
                  color: realtimeStatus === 'live' ? '#74AEF8' : '#C4C9FB',
                }}
              >
                {realtimeStatus === 'live'
                  ? '● LIVE SYNC'
                  : realtimeStatus === 'reconnecting'
                    ? 'RECONNECTING…'
                    : 'CONNECTING…'}
              </span>
              <button
                type="button"
                onClick={() => void fetchLatest()}
                style={{
                  padding: '6px 12px',
                  border: '1px solid rgba(52,116,247,0.45)',
                  background: 'rgba(9,18,77,0.75)',
                  color: '#F4F6FF',
                  fontFamily: 'var(--font-display)',
                  fontSize: 10,
                  cursor: 'pointer',
                }}
              >
                REFRESH
              </button>
            </div>
          </div>
        </ChamferBox>

        {resource.resourceType === 'bracket' && resource.stateJson ? (
          <div style={{ minHeight: 540, border: '1px solid rgba(52,116,247,0.3)', background: '#02071d' }}>
            <BracketCanvas
              state={resource.stateJson}
              isViewerMode
              canUndo={false}
              canRedo={false}
              onSelectMatch={() => undefined}
              onToggleDensity={() => undefined}
              onUndo={() => undefined}
              onRedo={() => undefined}
              onOpenCopy={() => undefined}
            />
          </div>
        ) : resource.resourceType === 'spin' ? (
          <ChamferBox accent="top-left">
            <div style={{ padding: 24, display: 'grid', gap: 20, gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))' }}>
              <div>
                <h2 style={{ fontFamily: 'var(--font-display)', fontSize: 14, color: '#74AEF8', marginBottom: 12 }}>
                  ACTIVE ENTRIES ({resource.entries.length})
                </h2>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                  {resource.entries.map((e) => (
                    <span
                      key={e.id}
                      style={{
                        padding: '6px 12px',
                        background: 'rgba(9,18,77,0.75)',
                        border: '1px solid rgba(52,116,247,0.35)',
                        fontFamily: 'var(--font-body)',
                        fontWeight: 600,
                      }}
                    >
                      {e.label}
                    </span>
                  ))}
                </div>
              </div>
              <div>
                <h2 style={{ fontFamily: 'var(--font-display)', fontSize: 14, color: '#74AEF8', marginBottom: 12 }}>
                  COMMITTED SERVER WINNERS ({resource.results.length})
                </h2>
                {resource.results.length === 0 ? (
                  <p style={{ color: 'var(--muted)', fontFamily: 'var(--font-body)' }}>
                    Waiting for creator to start the spin…
                  </p>
                ) : (
                  <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'flex', flexDirection: 'column', gap: 8 }}>
                    {resource.results.map((r) => (
                      <li
                        key={r.id}
                        style={{
                          padding: '10px 12px',
                          background: 'rgba(52,116,247,0.12)',
                          border: '1px solid rgba(52,116,247,0.45)',
                          display: 'flex',
                          justifyContent: 'space-between',
                        }}
                      >
                        <strong style={{ fontFamily: 'var(--font-display)' }}>{r.winnerLabel}</strong>
                        <span style={{ color: '#74AEF8', fontSize: 13 }}>{r.prizeLabel || 'WINNER'}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          </ChamferBox>
        ) : null}
      </div>
    </div>
  );
}
