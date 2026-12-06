import { useEffect, useState } from 'react';
import { getSupabaseClient } from '../../lib/supabase';
import { ChamferBox } from '../../components/ui/ChamferBox';
import styles from '../../pages/AdminPage.module.css';
import type { AdminModuleId, AdminModuleProps } from './adminTypes';

interface OverviewCounts {
  profiles: number;
  linkedProfiles: number;
  events: number;
  contests: number;
  openTickets: number;
  brackets: number;
  spinWheels: number;
  auditLogs: number;
}

export function OverviewModule({ onNavigate }: AdminModuleProps) {
  const [counts, setCounts] = useState<OverviewCounts | null>(null);
  const [recentAudits, setRecentAudits] = useState<
    Array<{ id: string; action: string; target_type: string; target_id: string; created_at: string }>
  >([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    const load = async () => {
      const supabase = getSupabaseClient();
      if (!supabase) {
        setError('Supabase is not configured. Connect VITE_SUPABASE_URL to load live metrics.');
        setLoading(false);
        return;
      }
      setLoading(true);
      setError(null);
      try {
        const [
          profilesRes,
          linkedRes,
          eventsRes,
          contestsRes,
          ticketsRes,
          bracketsRes,
          spinsRes,
          auditsCountRes,
          recentRes,
        ] = await Promise.all([
          supabase.from('profiles').select('id', { count: 'exact', head: true }),
          supabase
            .from('profiles')
            .select('id', { count: 'exact', head: true })
            .in('link_status', ['LINKED', 'VERIFIED']),
          supabase.from('events').select('id', { count: 'exact', head: true }),
          supabase.from('contests').select('id', { count: 'exact', head: true }),
          supabase
            .from('tickets')
            .select('id', { count: 'exact', head: true })
            .in('status', ['OPEN', 'IN_REVIEW', 'AWAITING_STAFF']),
          supabase.from('brackets').select('id', { count: 'exact', head: true }),
          supabase.from('spin_wheels').select('id', { count: 'exact', head: true }),
          supabase.from('audit_logs').select('id', { count: 'exact', head: true }),
          supabase
            .from('audit_logs')
            .select('id, action, target_type, target_id, created_at')
            .order('created_at', { ascending: false })
            .limit(8),
        ]);
        if (!active) return;
        setCounts({
          profiles: profilesRes.count ?? 0,
          linkedProfiles: linkedRes.count ?? 0,
          events: eventsRes.count ?? 0,
          contests: contestsRes.count ?? 0,
          openTickets: ticketsRes.count ?? 0,
          brackets: bracketsRes.count ?? 0,
          spinWheels: spinsRes.count ?? 0,
          auditLogs: auditsCountRes.count ?? 0,
        });
        setRecentAudits(recentRes.data ?? []);
      } catch (err) {
        if (active) setError(err instanceof Error ? err.message : 'Unable to fetch overview metrics.');
      } finally {
        if (active) setLoading(false);
      }
    };
    void load();
    return () => {
      active = false;
    };
  }, []);

  const cards: Array<{ label: string; value: number; target: AdminModuleId }> = counts
    ? [
        { label: 'Total Accounts', value: counts.profiles, target: 'members' },
        { label: 'Linked Members', value: counts.linkedProfiles, target: 'members' },
        { label: 'Events', value: counts.events, target: 'events' },
        { label: 'Creative Contests', value: counts.contests, target: 'contests' },
        { label: 'Open Tickets', value: counts.openTickets, target: 'tickets' },
        { label: 'Live Brackets', value: counts.brackets, target: 'brackets' },
        { label: 'Spin Wheels', value: counts.spinWheels, target: 'spins' },
        { label: 'Audit Entries', value: counts.auditLogs, target: 'audit' },
      ]
    : [];

  return (
    <ChamferBox accent="both-bevel">
      <div className={styles.panel}>
        {error && <div className={styles.bannerErr}>{error}</div>}
        {loading && <div className={styles.bannerInfo}>Querying live database telemetry...</div>}

        {!loading && counts && (
          <div className={styles.statGrid}>
            {cards.map((c) => (
              <button
                key={c.label}
                type="button"
                className={styles.statCard}
                onClick={() => onNavigate?.(c.target)}
              >
                <span className={styles.statLabel}>{c.label}</span>
                <span className={styles.statValue}>{c.value.toLocaleString('en-US')}</span>
              </button>
            ))}
          </div>
        )}

        <div className={styles.btnRow}>
          <button type="button" className={styles.btnPrimary} onClick={() => onNavigate?.('editor')}>
            OPEN VISUAL WEBSITE EDITOR
          </button>
          <button type="button" className={styles.btnSecondary} onClick={() => onNavigate?.('events')}>
            CREATE EVENT
          </button>
          <button type="button" className={styles.btnSecondary} onClick={() => onNavigate?.('tickets')}>
            REVIEW TICKETS
          </button>
          <button type="button" className={styles.btnSecondary} onClick={() => onNavigate?.('announcements')}>
            POST ANNOUNCEMENT
          </button>
        </div>

        <div>
          <span className={styles.label}>RECENT AUDIT ACTIVITY</span>
          {recentAudits.length === 0 ? (
            <p className={styles.moduleDesc}>No audit entries recorded yet.</p>
          ) : (
            <div className={styles.tableWrap}>
              <table className={styles.table}>
                <thead>
                  <tr>
                    <th>Action</th>
                    <th>Table</th>
                    <th>Timestamp</th>
                  </tr>
                </thead>
                <tbody>
                  {recentAudits.map((row) => (
                    <tr key={row.id}>
                      <td><span className={styles.badge}>{row.action}</span></td>
                      <td>{row.target_type} ({row.target_id.slice(0, 14)})</td>
                      <td>{new Date(row.created_at).toLocaleString()}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </ChamferBox>
  );
}
