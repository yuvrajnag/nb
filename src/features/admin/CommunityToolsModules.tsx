import { useCallback, useEffect, useState } from 'react';
import { getSupabaseClient } from '../../lib/supabase';
import { ChamferBox } from '../../components/ui/ChamferBox';
import styles from '../../pages/AdminPage.module.css';
import { logAdminAudit, type AdminModuleProps } from './adminTypes';

interface ProfileRow {
  id: string;
  public_display_name: string;
  link_status: string;
  level: number | null;
  xp: number;
  is_suspended: boolean;
  created_at: string;
}

export function MembersModule({ adminUserId }: AdminModuleProps) {
  const [members, setMembers] = useState<ProfileRow[]>([]);
  const [query, setQuery] = useState('');
  const [msg, setMsg] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);

  const load = useCallback(async () => {
    const supabase = getSupabaseClient();
    if (!supabase) return;
    const { data, error } = await supabase
      .from('profiles')
      .select('id, public_display_name, link_status, level, xp, is_suspended, created_at')
      .order('created_at', { ascending: false })
      .limit(100);
    if (error) setMsg({ kind: 'err', text: error.message });
    else setMembers((data as ProfileRow[]) ?? []);
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const filtered = members.filter((m) =>
    `${m.public_display_name} ${m.link_status} ${m.id}`.toLowerCase().includes(query.trim().toLowerCase()),
  );

  const handleToggleSuspend = async (m: ProfileRow) => {
    const supabase = getSupabaseClient();
    if (!supabase) return;
    const { error } = await supabase
      .from('profiles')
      .update({
        is_suspended: !m.is_suspended,
        link_status: !m.is_suspended ? 'SUSPENDED' : 'LINKED',
      })
      .eq('id', m.id);
    if (error) {
      setMsg({
        kind: 'err',
        text: `${error.message} (Note: column-level security requires server RPC or service role for suspension updates.)`,
      });
    } else {
      await logAdminAudit(adminUserId, m.is_suspended ? 'member_restore' : 'member_suspend', 'profiles', m.id, {
        public_display_name: m.public_display_name,
      });
      setMsg({ kind: 'ok', text: `Updated moderation status for ${m.public_display_name}.` });
      await load();
    }
  };

  return (
    <ChamferBox accent="both-bevel">
      <div className={styles.panel}>
        {msg && <div className={msg.kind === 'ok' ? styles.bannerOk : styles.bannerErr}>{msg.text}</div>}
        <input
          className={styles.input}
          placeholder="Search members by handle, status, or UUID..."
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
        <div className={styles.tableWrap}>
          <table className={styles.table}>
            <thead>
              <tr>
                <th>Display Name</th>
                <th>Link Status</th>
                <th>Level / XP</th>
                <th>State</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((m) => (
                <tr key={m.id}>
                  <td><strong>{m.public_display_name}</strong></td>
                  <td><span className={styles.badge}>{m.link_status}</span></td>
                  <td>{m.level === null ? 'LVL ∞' : `LVL ${m.level}`} · {m.xp} XP</td>
                  <td>{m.is_suspended ? 'SUSPENDED' : 'ACTIVE'}</td>
                  <td>
                    <button
                      type="button"
                      className={m.is_suspended ? styles.btnSecondary : styles.btnDanger}
                      onClick={() => void handleToggleSuspend(m)}
                    >
                      {m.is_suspended ? 'RESTORE' : 'SUSPEND'}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </ChamferBox>
  );
}

interface BracketRow {
  id: string;
  slug: string | null;
  name: string;
  format: string;
  visibility: string;
  is_archived: boolean;
  updated_at: string;
}

export function BracketsAdminModule({ adminUserId }: AdminModuleProps) {
  const [rows, setRows] = useState<BracketRow[]>([]);
  const [msg, setMsg] = useState<string | null>(null);

  const load = useCallback(async () => {
    const supabase = getSupabaseClient();
    if (!supabase) return;
    const { data } = await supabase
      .from('brackets')
      .select('id, slug, name, format, visibility, is_archived, updated_at')
      .order('updated_at', { ascending: false })
      .limit(60);
    setRows((data as BracketRow[]) ?? []);
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const toggleArchive = async (b: BracketRow) => {
    const supabase = getSupabaseClient();
    if (!supabase) return;
    await supabase.from('brackets').update({ is_archived: !b.is_archived }).eq('id', b.id);
    await logAdminAudit(adminUserId, 'bracket_archive_toggle', 'brackets', b.id, { is_archived: !b.is_archived });
    setMsg(`Bracket "${b.name}" ${!b.is_archived ? 'archived' : 'restored'}.`);
    await load();
  };

  return (
    <ChamferBox accent="both-bevel">
      <div className={styles.panel}>
        {msg && <div className={styles.bannerOk}>{msg}</div>}
        <div className={styles.tableWrap}>
          <table className={styles.table}>
            <thead>
              <tr>
                <th>Name</th>
                <th>Slug</th>
                <th>Format</th>
                <th>Visibility</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((b) => (
                <tr key={b.id}>
                  <td><strong>{b.name}</strong></td>
                  <td>{b.slug ? `/${b.slug}` : '—'}</td>
                  <td>{b.format}</td>
                  <td><span className={styles.badge}>{b.is_archived ? 'ARCHIVED' : b.visibility}</span></td>
                  <td>
                    <button type="button" className={styles.btnSecondary} onClick={() => void toggleArchive(b)}>
                      {b.is_archived ? 'RESTORE' : 'ARCHIVE'}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </ChamferBox>
  );
}

interface SpinRow {
  id: string;
  slug: string | null;
  title: string;
  prize_label: string;
  visibility: string;
  is_archived: boolean;
  updated_at: string;
}

export function SpinsAdminModule({ adminUserId }: AdminModuleProps) {
  const [rows, setRows] = useState<SpinRow[]>([]);
  const [msg, setMsg] = useState<string | null>(null);

  const load = useCallback(async () => {
    const supabase = getSupabaseClient();
    if (!supabase) return;
    const { data } = await supabase
      .from('spin_wheels')
      .select('id, slug, title, prize_label, visibility, is_archived, updated_at')
      .order('updated_at', { ascending: false })
      .limit(60);
    setRows((data as SpinRow[]) ?? []);
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const toggleArchive = async (w: SpinRow) => {
    const supabase = getSupabaseClient();
    if (!supabase) return;
    await supabase.from('spin_wheels').update({ is_archived: !w.is_archived }).eq('id', w.id);
    await logAdminAudit(adminUserId, 'spin_archive_toggle', 'spin_wheels', w.id, { is_archived: !w.is_archived });
    setMsg(`Spin wheel "${w.title}" ${!w.is_archived ? 'archived' : 'restored'}.`);
    await load();
  };

  return (
    <ChamferBox accent="both-bevel">
      <div className={styles.panel}>
        {msg && <div className={styles.bannerOk}>{msg}</div>}
        <div className={styles.tableWrap}>
          <table className={styles.table}>
            <thead>
              <tr>
                <th>Title</th>
                <th>Slug</th>
                <th>Prize</th>
                <th>Status</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((w) => (
                <tr key={w.id}>
                  <td><strong>{w.title}</strong></td>
                  <td>{w.slug ? `/${w.slug}` : '—'}</td>
                  <td>{w.prize_label || '—'}</td>
                  <td><span className={styles.badge}>{w.is_archived ? 'ARCHIVED' : w.visibility}</span></td>
                  <td>
                    <button type="button" className={styles.btnSecondary} onClick={() => void toggleArchive(w)}>
                      {w.is_archived ? 'RESTORE' : 'ARCHIVE'}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </ChamferBox>
  );
}
