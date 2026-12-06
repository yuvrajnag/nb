import { useCallback, useEffect, useState, type ChangeEvent, type FormEvent } from 'react';
import { getSupabaseClient } from '../../lib/supabase';
import { validateImageUpload } from '../../utils/platoValidation';
import { ChamferBox } from '../../components/ui/ChamferBox';
import styles from '../../pages/AdminPage.module.css';
import { logAdminAudit, type AdminModuleProps } from './adminTypes';

interface MediaRow {
  id: string;
  title: string;
  category: string;
  public_url: string;
  alt_text: string;
  mime_type: string;
  size_bytes: number;
  is_archived: boolean;
}

export function MediaLibraryModule({ adminUserId }: AdminModuleProps) {
  const [assets, setAssets] = useState<MediaRow[]>([]);
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('banners');
  const [altText, setAltText] = useState('');
  const [uploading, setUploading] = useState(false);
  const [msg, setMsg] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);

  const load = useCallback(async () => {
    const supabase = getSupabaseClient();
    if (!supabase) return;
    const { data } = await supabase
      .from('media_assets')
      .select('id, title, category, public_url, alt_text, mime_type, size_bytes, is_archived')
      .order('created_at', { ascending: false })
      .limit(60);
    setAssets((data as MediaRow[]) ?? []);
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const handleFileChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const check = validateImageUpload(file, 10 * 1024 * 1024);
    if (!check.valid) {
      setMsg({ kind: 'err', text: check.reason ?? 'Invalid image file.' });
      return;
    }
    const supabase = getSupabaseClient();
    if (!supabase) {
      setMsg({ kind: 'err', text: 'Supabase not configured.' });
      return;
    }
    setUploading(true);
    setMsg(null);
    try {
      const ext = file.name.split('.').pop()?.toLowerCase() || 'png';
      const storagePath = `media/${category}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
      const up = await supabase.storage.from('media').upload(storagePath, file, {
        contentType: file.type,
        upsert: false,
      });
      if (up.error) throw up.error;
      const { data: pub } = supabase.storage.from('media').getPublicUrl(storagePath);

      const { data: inserted, error } = await supabase
        .from('media_assets')
        .insert({
          title: title.trim() || file.name,
          category,
          storage_path: storagePath,
          public_url: pub.publicUrl,
          alt_text: altText.trim(),
          mime_type: file.type,
          size_bytes: file.size,
          uploaded_by: adminUserId,
        })
        .select('id')
        .single();
      if (error) throw error;

      await logAdminAudit(adminUserId, 'media_upload', 'media_assets', String(inserted.id), { storagePath });
      setTitle('');
      setAltText('');
      setMsg({ kind: 'ok', text: `Uploaded "${file.name}" to Media Library.` });
      await load();
    } catch (err) {
      setMsg({
        kind: 'err',
        text: err instanceof Error ? err.message : 'Upload failed. Ensure the "media" Storage bucket exists in Supabase.',
      });
    } finally {
      setUploading(false);
    }
  };

  const toggleArchive = async (row: MediaRow) => {
    const supabase = getSupabaseClient();
    if (!supabase) return;
    await supabase.from('media_assets').update({ is_archived: !row.is_archived }).eq('id', row.id);
    await load();
  };

  return (
    <ChamferBox accent="both-bevel">
      <div className={styles.panel}>
        {msg && <div className={msg.kind === 'ok' ? styles.bannerOk : styles.bannerErr}>{msg.text}</div>}

        <div className={styles.formGrid}>
          <div className={styles.field}>
            <label className={styles.label} htmlFor="ml-title">Asset Title</label>
            <input id="ml-title" className={styles.input} value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Summer Banner" />
          </div>
          <div className={styles.field}>
            <label className={styles.label} htmlFor="ml-cat">Category</label>
            <select id="ml-cat" className={styles.select} value={category} onChange={(e) => setCategory(e.target.value)}>
              <option value="banners">Banners</option>
              <option value="events">Events</option>
              <option value="frames">Frame Studio</option>
              <option value="sponsors">Sponsors</option>
              <option value="general">General</option>
            </select>
          </div>
          <div className={styles.field}>
            <label className={styles.label} htmlFor="ml-alt">Alt Text (Accessibility)</label>
            <input id="ml-alt" className={styles.input} value={altText} onChange={(e) => setAltText(e.target.value)} placeholder="Describe the image" />
          </div>
          <div className={styles.field}>
            <label className={styles.label} htmlFor="ml-file">Upload PNG / JPG / WEBP (max 10 MB)</label>
            <input id="ml-file" type="file" accept="image/png,image/jpeg,image/webp" disabled={uploading} onChange={(e) => void handleFileChange(e)} />
          </div>
        </div>

        <div className={styles.tableWrap}>
          <table className={styles.table}>
            <thead>
              <tr>
                <th>Title</th>
                <th>Category</th>
                <th>URL</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {assets.map((a) => (
                <tr key={a.id}>
                  <td><strong>{a.title}</strong></td>
                  <td><span className={styles.badge}>{a.category}</span></td>
                  <td><code style={{ fontSize: 11 }}>{a.public_url.slice(0, 48)}</code></td>
                  <td>
                    <button type="button" className={styles.btnSecondary} onClick={() => void toggleArchive(a)}>
                      {a.is_archived ? 'RESTORE' : 'ARCHIVE'}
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

interface FrameRow {
  id: string;
  name: string;
  asset_path: string;
  is_active: boolean;
  sort_order: number;
}

export function FramesAdminModule({ adminUserId }: AdminModuleProps) {
  const [frames, setFrames] = useState<FrameRow[]>([]);
  const [id, setId] = useState('');
  const [name, setName] = useState('');
  const [assetPath, setAssetPath] = useState('');
  const [sortOrder, setSortOrder] = useState('5');
  const [msg, setMsg] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);

  const load = useCallback(async () => {
    const supabase = getSupabaseClient();
    if (!supabase) return;
    const { data } = await supabase
      .from('avatar_frames')
      .select('id, name, asset_path, is_active, sort_order')
      .order('sort_order', { ascending: true });
    setFrames((data as FrameRow[]) ?? []);
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const handleAdd = async (e: FormEvent) => {
    e.preventDefault();
    const supabase = getSupabaseClient();
    if (!supabase || !id.trim() || !name.trim() || !assetPath.trim()) return;
    const cleanId = id.trim().toLowerCase().replace(/[^a-z0-9-]+/g, '-');
    const { error } = await supabase.from('avatar_frames').upsert({
      id: cleanId,
      name: name.trim().toUpperCase(),
      asset_path: assetPath.trim(),
      is_active: true,
      sort_order: Number(sortOrder) || 10,
    });
    if (error) setMsg({ kind: 'err', text: error.message });
    else {
      await logAdminAudit(adminUserId, 'frame_upsert', 'avatar_frames', cleanId, { name });
      setId('');
      setName('');
      setAssetPath('');
      setMsg({ kind: 'ok', text: `Saved Frame Studio template "${cleanId}".` });
      await load();
    }
  };

  const toggleActive = async (f: FrameRow) => {
    const supabase = getSupabaseClient();
    if (!supabase) return;
    await supabase.from('avatar_frames').update({ is_active: !f.is_active }).eq('id', f.id);
    await logAdminAudit(adminUserId, 'frame_toggle', 'avatar_frames', f.id, { is_active: !f.is_active });
    await load();
  };

  return (
    <ChamferBox accent="both-bevel">
      <div className={styles.panel}>
        {msg && <div className={msg.kind === 'ok' ? styles.bannerOk : styles.bannerErr}>{msg.text}</div>}
        <form className={styles.formGrid} onSubmit={handleAdd}>
          <div className={styles.field}>
            <label className={styles.label} htmlFor="fr-id">Frame ID</label>
            <input id="fr-id" className={styles.input} required value={id} onChange={(e) => setId(e.target.value)} placeholder="nova-gold" />
          </div>
          <div className={styles.field}>
            <label className={styles.label} htmlFor="fr-name">Display Name</label>
            <input id="fr-name" className={styles.input} required value={name} onChange={(e) => setName(e.target.value)} placeholder="NOVA GOLD" />
          </div>
          <div className={styles.field}>
            <label className={styles.label} htmlFor="fr-path">Asset URL / Path (1254×1254 PNG/WEBP)</label>
            <input id="fr-path" className={styles.input} required value={assetPath} onChange={(e) => setAssetPath(e.target.value)} placeholder="/frames/nova-gold.webp" />
          </div>
          <div className={styles.field}>
            <label className={styles.label} htmlFor="fr-order">Sort Order</label>
            <input id="fr-order" type="number" className={styles.input} value={sortOrder} onChange={(e) => setSortOrder(e.target.value)} />
          </div>
          <div className={`${styles.btnRow} ${styles.fieldFull}`}>
            <button type="submit" className={styles.btnPrimary}>SAVE FRAME TEMPLATE</button>
          </div>
        </form>

        <div className={styles.tableWrap}>
          <table className={styles.table}>
            <thead>
              <tr>
                <th>Order</th>
                <th>Name</th>
                <th>Asset</th>
                <th>Status</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {frames.map((f) => (
                <tr key={f.id}>
                  <td>#{f.sort_order}</td>
                  <td><strong>{f.name}</strong> ({f.id})</td>
                  <td><code>{f.asset_path}</code></td>
                  <td><span className={styles.badge}>{f.is_active ? 'ACTIVE' : 'DISABLED'}</span></td>
                  <td>
                    <button type="button" className={styles.btnSecondary} onClick={() => void toggleActive(f)}>
                      {f.is_active ? 'DISABLE' : 'ENABLE'}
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

interface SeasonRow {
  id: string;
  season_key: string;
  label: string;
  is_active: boolean;
  last_synced_at: string | null;
}

export function ZenoAdminModule({ adminUserId }: AdminModuleProps) {
  const [seasons, setSeasons] = useState<SeasonRow[]>([]);
  const [seasonKey, setSeasonKey] = useState('');
  const [label, setLabel] = useState('');
  const [msg, setMsg] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);

  const load = useCallback(async () => {
    const supabase = getSupabaseClient();
    if (!supabase) return;
    const { data } = await supabase
      .from('leaderboard_seasons')
      .select('id, season_key, label, is_active, last_synced_at')
      .order('starts_at', { ascending: false });
    setSeasons((data as SeasonRow[]) ?? []);
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const handleCreateSeason = async (e: FormEvent) => {
    e.preventDefault();
    const supabase = getSupabaseClient();
    if (!supabase || !seasonKey.trim() || !label.trim()) return;
    const { data, error } = await supabase
      .from('leaderboard_seasons')
      .insert({
        season_key: seasonKey.trim().toLowerCase(),
        label: label.trim(),
        starts_at: new Date().toISOString(),
        is_active: false,
      })
      .select('id')
      .single();
    if (error) setMsg({ kind: 'err', text: error.message });
    else {
      await logAdminAudit(adminUserId, 'zeno_season_create', 'leaderboard_seasons', String(data.id), { seasonKey });
      setSeasonKey('');
      setLabel('');
      setMsg({ kind: 'ok', text: `Created Zeno leaderboard season "${label.trim()}".` });
      await load();
    }
  };

  const handleActivate = async (s: SeasonRow) => {
    const supabase = getSupabaseClient();
    if (!supabase) return;
    await supabase.from('leaderboard_seasons').update({ is_active: false }).neq('id', s.id);
    await supabase.from('leaderboard_seasons').update({ is_active: true }).eq('id', s.id);
    await logAdminAudit(adminUserId, 'zeno_season_activate', 'leaderboard_seasons', s.id, { season_key: s.season_key });
    await load();
  };

  return (
    <ChamferBox accent="both-bevel">
      <div className={styles.panel}>
        {msg && <div className={msg.kind === 'ok' ? styles.bannerOk : styles.bannerErr}>{msg.text}</div>}
        <form className={styles.formGrid} onSubmit={handleCreateSeason}>
          <div className={styles.field}>
            <label className={styles.label} htmlFor="zn-key">Season Key</label>
            <input id="zn-key" className={styles.input} required value={seasonKey} onChange={(e) => setSeasonKey(e.target.value)} placeholder="season-5-2026" />
          </div>
          <div className={styles.field}>
            <label className={styles.label} htmlFor="zn-label">Display Label</label>
            <input id="zn-label" className={styles.input} required value={label} onChange={(e) => setLabel(e.target.value)} placeholder="SEASON 5 · SUMMER 2026" />
          </div>
          <div className={styles.field} style={{ justifyContent: 'flex-end' }}>
            <button type="submit" className={styles.btnPrimary}>CREATE SEASON</button>
          </div>
        </form>

        <div className={styles.tableWrap}>
          <table className={styles.table}>
            <thead>
              <tr>
                <th>Key</th>
                <th>Label</th>
                <th>Status</th>
                <th>Last Sync</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {seasons.map((s) => (
                <tr key={s.id}>
                  <td><code>{s.season_key}</code></td>
                  <td><strong>{s.label}</strong></td>
                  <td><span className={styles.badge}>{s.is_active ? 'ACTIVE' : 'INACTIVE'}</span></td>
                  <td>{s.last_synced_at ? new Date(s.last_synced_at).toLocaleString() : 'Never'}</td>
                  <td>
                    {!s.is_active && (
                      <button type="button" className={styles.btnPrimary} onClick={() => void handleActivate(s)}>
                        SET ACTIVE
                      </button>
                    )}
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

interface StaffRow {
  id: string;
  display_name: string;
  public_title: string;
  tier: string;
  is_visible: boolean;
}

interface SponsorRow {
  id: string;
  name: string;
  subtitle: string;
  tier: 'title' | 'partner';
  is_visible: boolean;
}

export function StaffSponsorsModule({ adminUserId }: AdminModuleProps) {
  const [staff, setStaff] = useState<StaffRow[]>([]);
  const [sponsors, setSponsors] = useState<SponsorRow[]>([]);
  const [staffName, setStaffName] = useState('');
  const [staffTitle, setStaffTitle] = useState('');
  const [staffTier, setStaffTier] = useState('STAFF');
  const [spName, setSpName] = useState('');
  const [spSub, setSpSub] = useState('');
  const [spTier, setSpTier] = useState<'title' | 'partner'>('partner');
  const [msg, setMsg] = useState<string | null>(null);

  const load = useCallback(async () => {
    const supabase = getSupabaseClient();
    if (!supabase) return;
    const [stRes, spRes] = await Promise.all([
      supabase.from('staff_directory').select('id, display_name, public_title, tier, is_visible').order('sort_order'),
      supabase.from('sponsor_directory').select('id, name, subtitle, tier, is_visible').order('sort_order'),
    ]);
    setStaff((stRes.data as StaffRow[]) ?? []);
    setSponsors((spRes.data as SponsorRow[]) ?? []);
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const addStaff = async (e: FormEvent) => {
    e.preventDefault();
    const supabase = getSupabaseClient();
    if (!supabase || !staffName.trim() || !staffTitle.trim()) return;
    await supabase.from('staff_directory').insert({
      display_name: staffName.trim(),
      public_title: staffTitle.trim(),
      tier: staffTier,
    });
    await logAdminAudit(adminUserId, 'staff_directory_add', 'staff_directory', staffName.trim(), { tier: staffTier });
    setStaffName('');
    setStaffTitle('');
    setMsg('Added public staff directory entry (cosmetic badge only — does NOT grant Admin Studio permissions).');
    await load();
  };

  const addSponsor = async (e: FormEvent) => {
    e.preventDefault();
    const supabase = getSupabaseClient();
    if (!supabase || !spName.trim()) return;
    await supabase.from('sponsor_directory').insert({
      name: spName.trim(),
      subtitle: spSub.trim(),
      tier: spTier,
    });
    await logAdminAudit(adminUserId, 'sponsor_directory_add', 'sponsor_directory', spName.trim(), { tier: spTier });
    setSpName('');
    setSpSub('');
    setMsg('Added sponsor entry.');
    await load();
  };

  return (
    <ChamferBox accent="both-bevel">
      <div className={styles.panel}>
        <div className={styles.bannerInfo}>
          <strong>Security Separation:</strong> Public Staff Directory cards shown on the About page are purely display
          entries and NEVER grant Admin Studio permissions. Admin Studio access is controlled solely by{' '}
          <code>admin_registry</code> (maximum 5 Super Admins).
        </div>
        {msg && <div className={styles.bannerOk}>{msg}</div>}

        <div className={styles.splitTwo}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <span className={styles.label}>PUBLIC STAFF DIRECTORY ({staff.length})</span>
            <form onSubmit={addStaff} style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              <input className={styles.input} required value={staffName} onChange={(e) => setStaffName(e.target.value)} placeholder="Display Name" />
              <input className={styles.input} required value={staffTitle} onChange={(e) => setStaffTitle(e.target.value)} placeholder="Public Title (e.g. Tournament Host)" />
              <select className={styles.select} value={staffTier} onChange={(e) => setStaffTier(e.target.value)}>
                <option value="FOUNDER">FOUNDER</option>
                <option value="OWNER">OWNER</option>
                <option value="ADMIN">ADMIN</option>
                <option value="MODERATOR">MODERATOR</option>
                <option value="STAFF">STAFF</option>
              </select>
              <button type="submit" className={styles.btnPrimary}>ADD STAFF CARD</button>
            </form>
            {staff.map((s) => (
              <div key={s.id} className={styles.bannerInfo} style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span><strong>{s.display_name}</strong> · {s.public_title} ({s.tier})</span>
                <button
                  type="button"
                  className={styles.btnSecondary}
                  onClick={async () => {
                    const supabase = getSupabaseClient();
                    if (!supabase) return;
                    await supabase.from('staff_directory').update({ is_visible: !s.is_visible }).eq('id', s.id);
                    await load();
                  }}
                >
                  {s.is_visible ? 'HIDE' : 'SHOW'}
                </button>
              </div>
            ))}
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <span className={styles.label}>SPONSORS DIRECTORY ({sponsors.length})</span>
            <form onSubmit={addSponsor} style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              <input className={styles.input} required value={spName} onChange={(e) => setSpName(e.target.value)} placeholder="Sponsor Name" />
              <input className={styles.input} value={spSub} onChange={(e) => setSpSub(e.target.value)} placeholder="Subtitle / Tagline" />
              <select className={styles.select} value={spTier} onChange={(e) => setSpTier(e.target.value as 'title' | 'partner')}>
                <option value="title">Title Sponsor</option>
                <option value="partner">Partner</option>
              </select>
              <button type="submit" className={styles.btnPrimary}>ADD SPONSOR</button>
            </form>
            {sponsors.map((sp) => (
              <div key={sp.id} className={styles.bannerInfo} style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span><strong>{sp.name}</strong> · {sp.tier.toUpperCase()}</span>
                <button
                  type="button"
                  className={styles.btnSecondary}
                  onClick={async () => {
                    const supabase = getSupabaseClient();
                    if (!supabase) return;
                    await supabase.from('sponsor_directory').update({ is_visible: !sp.is_visible }).eq('id', sp.id);
                    await load();
                  }}
                >
                  {sp.is_visible ? 'HIDE' : 'SHOW'}
                </button>
              </div>
            ))}
          </div>
        </div>
      </div>
    </ChamferBox>
  );
}
