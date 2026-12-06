import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { getSupabaseClient } from '../../lib/supabase';
import { ChamferBox } from '../../components/ui/ChamferBox';
import styles from '../../pages/AdminPage.module.css';
import { logAdminAudit, type AdminModuleProps } from './adminTypes';

interface AnnouncementRow {
  id: string;
  title: string;
  body: string;
  placement: string;
  is_pinned: boolean;
  is_published: boolean;
  expires_at: string | null;
}

export function AnnouncementsModule({ adminUserId }: AdminModuleProps) {
  const [rows, setRows] = useState<AnnouncementRow[]>([]);
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [placement, setPlacement] = useState<'banner' | 'news' | 'tournament' | 'maintenance'>('banner');
  const [isPinned, setIsPinned] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  const load = useCallback(async () => {
    const supabase = getSupabaseClient();
    if (!supabase) return;
    const { data } = await supabase
      .from('announcements')
      .select('id, title, body, placement, is_pinned, is_published, expires_at')
      .order('created_at', { ascending: false });
    setRows((data as AnnouncementRow[]) ?? []);
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const handleCreate = async (e: FormEvent) => {
    e.preventDefault();
    const supabase = getSupabaseClient();
    if (!supabase || !title.trim() || !body.trim()) return;
    const { data, error } = await supabase
      .from('announcements')
      .insert({
        title: title.trim(),
        body: body.trim(),
        placement,
        is_pinned: isPinned,
        is_published: true,
        created_by: adminUserId,
      })
      .select('id')
      .single();
    if (!error && data) {
      await logAdminAudit(adminUserId, 'announcement_publish', 'announcements', String(data.id), { placement });
      setTitle('');
      setBody('');
      setMsg('Announcement published.');
      await load();
    }
  };

  return (
    <ChamferBox accent="both-bevel">
      <div className={styles.panel}>
        {msg && <div className={styles.bannerOk}>{msg}</div>}
        <form className={styles.formGrid} onSubmit={handleCreate}>
          <div className={styles.field}>
            <label className={styles.label} htmlFor="an-title">Announcement Title</label>
            <input id="an-title" className={styles.input} required value={title} onChange={(e) => setTitle(e.target.value)} />
          </div>
          <div className={styles.field}>
            <label className={styles.label} htmlFor="an-place">Placement</label>
            <select id="an-place" className={styles.select} value={placement} onChange={(e) => setPlacement(e.target.value as 'banner' | 'news' | 'tournament' | 'maintenance')}>
              <option value="banner">Global Banner</option>
              <option value="news">Home News</option>
              <option value="tournament">Tournaments Hub</option>
              <option value="maintenance">Maintenance Notice</option>
            </select>
          </div>
          <div className={`${styles.field} ${styles.fieldFull}`}>
            <label className={styles.label} htmlFor="an-body">Message Body</label>
            <textarea id="an-body" className={styles.textarea} required value={body} onChange={(e) => setBody(e.target.value)} />
          </div>
          <div className={`${styles.btnRow} ${styles.fieldFull}`}>
            <label style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 13 }}>
              <input type="checkbox" checked={isPinned} onChange={(e) => setIsPinned(e.target.checked)} />
              Pin to top
            </label>
            <button type="submit" className={styles.btnPrimary}>PUBLISH ANNOUNCEMENT</button>
          </div>
        </form>

        <div className={styles.tableWrap}>
          <table className={styles.table}>
            <thead>
              <tr>
                <th>Title</th>
                <th>Placement</th>
                <th>Status</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.id}>
                  <td><strong>{r.title}</strong></td>
                  <td>{r.placement}</td>
                  <td><span className={styles.badge}>{r.is_published ? 'PUBLISHED' : 'HIDDEN'}</span></td>
                  <td>
                    <button
                      type="button"
                      className={styles.btnSecondary}
                      onClick={async () => {
                        const supabase = getSupabaseClient();
                        if (!supabase) return;
                        await supabase.from('announcements').update({ is_published: !r.is_published }).eq('id', r.id);
                        await load();
                      }}
                    >
                      {r.is_published ? 'UNPUBLISH' : 'PUBLISH'}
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

const DEFAULT_TOKENS = {
  '--green': '#3474F7',
  '--accent-glow': '#74AEF8',
  '--bg': '#010615',
  '--card-upcoming': '#050B2F',
};

export function AppearanceModule({ adminUserId }: AdminModuleProps) {
  const [tokens, setTokens] = useState<Record<string, string>>(DEFAULT_TOKENS);
  const [msg, setMsg] = useState<string | null>(null);

  useEffect(() => {
    const supabase = getSupabaseClient();
    if (!supabase) return;
    void supabase
      .from('site_themes')
      .select('published_tokens')
      .eq('id', 'default')
      .maybeSingle()
      .then(({ data }) => {
        if (data?.published_tokens && Object.keys(data.published_tokens as Record<string, string>).length > 0) {
          setTokens({ ...DEFAULT_TOKENS, ...(data.published_tokens as Record<string, string>) });
        }
      });
  }, []);

  const applyTheme = async (nextTokens: Record<string, string>, label: string) => {
    const supabase = getSupabaseClient();
    setTokens(nextTokens);
    Object.entries(nextTokens).forEach(([k, v]) => {
      document.documentElement.style.setProperty(k, v);
    });
    if (!supabase) {
      setMsg(`${label} applied locally (configure Supabase to persist globally).`);
      return;
    }
    await supabase.from('site_themes').upsert({
      id: 'default',
      name: label,
      draft_tokens: nextTokens,
      published_tokens: nextTokens,
      updated_by: adminUserId,
      updated_at: new Date().toISOString(),
    });
    await logAdminAudit(adminUserId, 'theme_publish', 'site_themes', 'default', { tokens: nextTokens });
    setMsg(`Published theme "${label}" globally.`);
  };

  return (
    <ChamferBox accent="both-bevel">
      <div className={styles.panel}>
        {msg && <div className={styles.bannerOk}>{msg}</div>}
        <div className={styles.formGrid}>
          {Object.entries(tokens).map(([key, val]) => (
            <div key={key} className={styles.field}>
              <label className={styles.label} htmlFor={`tok-${key}`}>{key}</label>
              <div className={styles.btnRow}>
                <input
                  id={`tok-${key}`}
                  type="color"
                  value={val}
                  onChange={(e) => setTokens({ ...tokens, [key]: e.target.value })}
                />
                <input
                  className={styles.input}
                  value={val}
                  onChange={(e) => setTokens({ ...tokens, [key]: e.target.value })}
                />
              </div>
            </div>
          ))}
        </div>
        <div className={styles.btnRow}>
          <button type="button" className={styles.btnPrimary} onClick={() => void applyTheme(tokens, 'Custom Theme')}>
            PUBLISH THEME
          </button>
          <button type="button" className={styles.btnSecondary} onClick={() => void applyTheme(DEFAULT_TOKENS, 'Nova Blaze Official')}>
            RESET TO ORIGINAL NOVA BLAZE THEME
          </button>
        </div>
      </div>
    </ChamferBox>
  );
}

interface FeatureFlagRow {
  key: string;
  label: string;
  enabled: boolean;
  maintenance_message: string;
}

interface ExternalLinkRow {
  key: string;
  label: string;
  url: string;
}

export function SiteSettingsModule({ adminUserId }: AdminModuleProps) {
  const [flags, setFlags] = useState<FeatureFlagRow[]>([]);
  const [links, setLinks] = useState<ExternalLinkRow[]>([]);
  const [linkKey, setLinkKey] = useState('');
  const [linkLabel, setLinkLabel] = useState('');
  const [linkUrl, setLinkUrl] = useState('');
  const [msg, setMsg] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);

  const load = useCallback(async () => {
    const supabase = getSupabaseClient();
    if (!supabase) return;
    const [fRes, lRes] = await Promise.all([
      supabase.from('feature_flags').select('*').order('key'),
      supabase.from('external_links').select('key, label, url').order('key'),
    ]);
    setFlags((fRes.data as FeatureFlagRow[]) ?? []);
    setLinks((lRes.data as ExternalLinkRow[]) ?? []);
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const toggleFlag = async (f: FeatureFlagRow) => {
    const supabase = getSupabaseClient();
    if (!supabase) return;
    await supabase
      .from('feature_flags')
      .update({ enabled: !f.enabled, updated_by: adminUserId, updated_at: new Date().toISOString() })
      .eq('key', f.key);
    await logAdminAudit(adminUserId, 'feature_flag_toggle', 'feature_flags', f.key, { enabled: !f.enabled });
    setMsg({ kind: 'ok', text: `${f.label} is now ${!f.enabled ? 'ENABLED' : 'DISABLED'}.` });
    await load();
  };

  const saveLink = async (e: FormEvent) => {
    e.preventDefault();
    const supabase = getSupabaseClient();
    if (!supabase || !linkKey.trim() || !linkUrl.trim().startsWith('https://')) {
      setMsg({ kind: 'err', text: 'External URLs must start with https://.' });
      return;
    }
    const { error } = await supabase.from('external_links').upsert({
      key: linkKey.trim().toLowerCase(),
      label: linkLabel.trim() || linkKey.trim(),
      url: linkUrl.trim(),
      updated_by: adminUserId,
      updated_at: new Date().toISOString(),
    });
    if (error) setMsg({ kind: 'err', text: error.message });
    else {
      await logAdminAudit(adminUserId, 'external_link_upsert', 'external_links', linkKey.trim(), { url: linkUrl.trim() });
      setLinkKey('');
      setLinkLabel('');
      setLinkUrl('');
      setMsg({ kind: 'ok', text: 'External link saved.' });
      await load();
    }
  };

  return (
    <ChamferBox accent="both-bevel">
      <div className={styles.panel}>
        {msg && <div className={msg.kind === 'ok' ? styles.bannerOk : styles.bannerErr}>{msg.text}</div>}

        <div>
          <span className={styles.label}>BACKEND FEATURE FLAGS</span>
          <div className={styles.tableWrap}>
            <table className={styles.table}>
              <thead>
                <tr>
                  <th>Feature</th>
                  <th>Status</th>
                  <th>Toggle</th>
                </tr>
              </thead>
              <tbody>
                {flags.map((f) => (
                  <tr key={f.key}>
                    <td><strong>{f.label}</strong> (<code>{f.key}</code>)</td>
                    <td><span className={styles.badge}>{f.enabled ? 'ENABLED' : 'PAUSED'}</span></td>
                    <td>
                      <button type="button" className={styles.btnSecondary} onClick={() => void toggleFlag(f)}>
                        {f.enabled ? 'PAUSE' : 'ENABLE'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div>
          <span className={styles.label}>GLOBAL EXTERNAL LINKS (HTTPS ONLY)</span>
          <form className={styles.formGrid} onSubmit={saveLink} style={{ marginTop: 8 }}>
            <input className={styles.input} required value={linkKey} onChange={(e) => setLinkKey(e.target.value)} placeholder="key (e.g. discord)" />
            <input className={styles.input} required value={linkLabel} onChange={(e) => setLinkLabel(e.target.value)} placeholder="Label (e.g. Join Discord)" />
            <input className={styles.input} required value={linkUrl} onChange={(e) => setLinkUrl(e.target.value)} placeholder="https://discord.gg/..." />
            <button type="submit" className={styles.btnPrimary}>SAVE LINK</button>
          </form>
          {links.map((l) => (
            <div key={l.key} className={styles.bannerInfo} style={{ marginTop: 6 }}>
              <strong>{l.label}</strong> (<code>{l.key}</code>): {l.url}
            </div>
          ))}
        </div>
      </div>
    </ChamferBox>
  );
}

export function AnalyticsModule() {
  const [events, setEvents] = useState<Array<{ id: string; event_name: string; route_path: string; created_at: string }>>([]);
  const [totals, setTotals] = useState({ analyticsCount: 0, registrations: 0, contestVotes: 0 });

  useEffect(() => {
    const supabase = getSupabaseClient();
    if (!supabase) return;
    void Promise.all([
      supabase.from('analytics_events').select('id, event_name, route_path, created_at').order('created_at', { ascending: false }).limit(40),
      supabase.from('analytics_events').select('id', { count: 'exact', head: true }),
      supabase.from('event_registrations').select('id', { count: 'exact', head: true }),
      supabase.from('contest_votes').select('id', { count: 'exact', head: true }),
    ]).then(([evRes, aCount, rCount, vCount]) => {
      setEvents((evRes.data as Array<{ id: string; event_name: string; route_path: string; created_at: string }>) ?? []);
      setTotals({
        analyticsCount: aCount.count ?? 0,
        registrations: rCount.count ?? 0,
        contestVotes: vCount.count ?? 0,
      });
    });
  }, []);

  return (
    <ChamferBox accent="both-bevel">
      <div className={styles.panel}>
        <div className={styles.bannerInfo}>
          Real database metrics only — zero simulated traffic or fake online player counters.
        </div>
        <div className={styles.statGrid}>
          <div className={styles.statCard}>
            <span className={styles.statLabel}>Recorded Events</span>
            <span className={styles.statValue}>{totals.analyticsCount}</span>
          </div>
          <div className={styles.statCard}>
            <span className={styles.statLabel}>Event Registrations</span>
            <span className={styles.statValue}>{totals.registrations}</span>
          </div>
          <div className={styles.statCard}>
            <span className={styles.statLabel}>Contest Votes</span>
            <span className={styles.statValue}>{totals.contestVotes}</span>
          </div>
        </div>
        <div className={styles.tableWrap}>
          <table className={styles.table}>
            <thead>
              <tr>
                <th>Event</th>
                <th>Route</th>
                <th>Timestamp</th>
              </tr>
            </thead>
            <tbody>
              {events.map((e) => (
                <tr key={e.id}>
                  <td><span className={styles.badge}>{e.event_name}</span></td>
                  <td><code>{e.route_path}</code></td>
                  <td>{new Date(e.created_at).toLocaleString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </ChamferBox>
  );
}

export function AuditLogsModule() {
  const [logs, setLogs] = useState<Array<{ id: string; action: string; target_type: string; target_id: string; details: Record<string, unknown>; created_at: string }>>([]);
  const [filter, setFilter] = useState('');

  useEffect(() => {
    const supabase = getSupabaseClient();
    if (!supabase) return;
    void supabase
      .from('audit_logs')
      .select('id, action, target_type, target_id, details, created_at')
      .order('created_at', { ascending: false })
      .limit(100)
      .then(({ data }) => {
        setLogs((data as Array<{ id: string; action: string; target_type: string; target_id: string; details: Record<string, unknown>; created_at: string }>) ?? []);
      });
  }, []);

  const filtered = logs.filter((l) =>
    `${l.action} ${l.target_type} ${l.target_id}`.toLowerCase().includes(filter.trim().toLowerCase()),
  );

  return (
    <ChamferBox accent="both-bevel">
      <div className={styles.panel}>
        <input
          className={styles.input}
          placeholder="Filter audit logs by action or target..."
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
        />
        <div className={styles.tableWrap}>
          <table className={styles.table}>
            <thead>
              <tr>
                <th>Action</th>
                <th>Target</th>
                <th>Details</th>
                <th>Timestamp</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((l) => (
                <tr key={l.id}>
                  <td><span className={styles.badge}>{l.action}</span></td>
                  <td>{l.target_type} · <code>{l.target_id.slice(0, 14)}</code></td>
                  <td><code style={{ fontSize: 11 }}>{JSON.stringify(l.details).slice(0, 80)}</code></td>
                  <td>{new Date(l.created_at).toLocaleString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </ChamferBox>
  );
}

export function SecurityModule() {
  return (
    <ChamferBox accent="both-bevel">
      <div className={styles.panel}>
        <div className={styles.bannerInfo}>
          <strong>5-Super-Admin Authorization Model:</strong> Administrative Studio access is verified server-side via{' '}
          <code>public.is_super_admin()</code> backed by <code>public.admin_registry</code> (hard-capped at 5 active
          Super Admins via trigger; deleting/revoking the last admin is blocked). Admin access works independently of
          whether the admin has linked a Plato account.
        </div>

        <div>
          <span className={styles.label}>BOOTSTRAP / ROTATE SUPER ADMINS (RUN IN SUPABASE SQL EDITOR)</span>
          <pre className={styles.codeBlock}>{`insert into public.admin_registry (authorized_email_lower, label) values
  ('admin1@yourdomain.com', 'Founder'),
  ('admin2@yourdomain.com', 'Co-Owner'),
  ('admin3@yourdomain.com', 'Lead Admin'),
  ('admin4@yourdomain.com', 'Tournament Director'),
  ('admin5@yourdomain.com', 'Operations Admin')
on conflict (authorized_email_lower) do update
  set is_active = true, revoked_at = null;`}</pre>
        </div>

        <div className={styles.bannerOk}>
          Active Security Controls: Default-deny RLS across all tables · Column-level UPDATE lockdown on{' '}
          <code>profiles</code> · SSRF-hardened <code>resolve-plato-link</code> Edge Function · HMAC-SHA256 + 120s replay
          guard on <code>zeno-verify-webhook</code> · Strict CSP headers in <code>vercel.json</code> · Zero service-role
          or secret keys in client bundle.
        </div>
      </div>
    </ChamferBox>
  );
}
