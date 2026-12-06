import { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { ChamferBox } from '../components/ui/ChamferBox';
import { SectionHeader } from '../components/ui/SectionHeader';
import { useIsDesktop } from '../hooks/useIsDesktop';
import { StatusPage } from './StatusPage';

const ADMIN_ROLES = new Set(['ADMIN', 'DEV', 'OWNER', 'FOUNDER']);

type AdminTab =
  | 'verifications'
  | 'claims'
  | 'events'
  | 'winners'
  | 'forms'
  | 'links'
  | 'audit';

const TABS: Array<{ id: AdminTab; label: string }> = [
  { id: 'verifications', label: 'VERIFICATIONS' },
  { id: 'claims', label: 'CLAIMS' },
  { id: 'events', label: 'EVENTS' },
  { id: 'winners', label: 'WINNERS IMPORT' },
  { id: 'forms', label: 'FORMS' },
  { id: 'links', label: 'EXTERNAL LINKS' },
  { id: 'audit', label: 'AUDIT LOGS' },
];

export function AdminPage() {
  const isDesktop = useIsDesktop();
  const { user, isSupabaseReady } = useAuth();
  const [tab, setTab] = useState<AdminTab>('verifications');

  if (!user || !ADMIN_ROLES.has(user.role)) {
    return (
      <StatusPage
        code="403"
        title="ACCESS DENIED"
        message="This administrative console is restricted to authorized NOVA BLAZE staff roles assigned on the server."
      />
    );
  }

  return (
    <div style={{ paddingBottom: 48 }} data-page="admin">
      <SectionHeader title="ADMINISTRATION CONSOLE" isDesktop={isDesktop} />

      <div
        role="tablist"
        aria-label="Admin sections"
        style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginBottom: 18 }}
      >
        {TABS.map((t) => (
          <button
            key={t.id}
            type="button"
            role="tab"
            aria-selected={tab === t.id}
            onClick={() => setTab(t.id)}
            style={{
              padding: '8px 14px',
              border: '1px solid rgba(52, 116, 247, 0.45)',
              background: tab === t.id ? '#3474F7' : 'rgba(5, 11, 47, 0.85)',
              color: tab === t.id ? '#010615' : '#C4C9FB',
              fontFamily: 'var(--font-display)',
              fontWeight: 700,
              fontSize: 11,
              letterSpacing: '0.1em',
              cursor: 'pointer',
            }}
          >
            {t.label}
          </button>
        ))}
      </div>

      <ChamferBox accent="both-bevel">
        <div style={{ padding: 24, display: 'flex', flexDirection: 'column', gap: 12 }}>
          <strong style={{ fontFamily: 'var(--font-display)', color: '#74AEF8', fontSize: 13 }}>
            ACTIVE MODULE: {TABS.find((t) => t.id === tab)?.label}
          </strong>
          {!isSupabaseReady ? (
            <p style={{ fontFamily: 'var(--font-body)', color: 'var(--muted)', lineHeight: 1.55 }}>
              Live database operations require <code>VITE_SUPABASE_URL</code> and the SQL migrations in{' '}
              <code>supabase/migrations/20261206000001_initial_schema.sql</code> to be applied. No mock admin mutations are simulated.
            </p>
          ) : (
            <p style={{ fontFamily: 'var(--font-body)', color: 'var(--muted)', lineHeight: 1.55 }}>
              Connected to Supabase. All role changes, claim approvals, reward deliveries, and external link updates are validated by RLS and logged to <code>audit_logs</code>.
            </p>
          )}
        </div>
      </ChamferBox>
    </div>
  );
}
