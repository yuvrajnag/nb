import { useCallback, useEffect, useRef, useState, type ChangeEvent, type DragEvent, type FormEvent } from 'react';
import { getSupabaseClient } from '../../lib/supabase';
import { formatFileSize, uploadAdminWebPImage } from '../../utils/webpUpload';
import { ChamferBox } from '../../components/ui/ChamferBox';
import styles from '../../pages/AdminPage.module.css';
import { logAdminAudit, type AdminModuleProps } from './adminTypes';
import { AdminImageUploader } from './AdminImageUploader';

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
  const fileRef = useRef<HTMLInputElement | null>(null);
  const [assets, setAssets] = useState<MediaRow[]>([]);
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<'banners' | 'events' | 'frames' | 'sponsors' | 'general'>('banners');
  const [altText, setAltText] = useState('');
  const [uploading, setUploading] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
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

  const uploadFile = async (file: File | undefined) => {
    if (!file || uploading) return;
    setUploading(true);
    setMsg(null);
    try {
      const res = await uploadAdminWebPImage(file, {
        adminUserId,
        category,
        title: title.trim() || file.name.replace(/\.[^.]+$/, ''),
        altText: altText.trim(),
      });
      setTitle('');
      setAltText('');
      const savedText =
        res.savingsPct > 0
          ? ` · ${formatFileSize(res.originalBytes)} → ${formatFileSize(res.webpBytes)} (-${res.savingsPct}%)`
          : ` · ${formatFileSize(res.webpBytes)}`;
      setMsg({
        kind: 'ok',
        text: `Converted & uploaded "${res.fileName}" (${res.width}×${res.height}${savedText}). Ready to use in Events, Pages & Frames!`,
      });
      await load();
    } catch (err) {
      setMsg({
        kind: 'err',
        text: err instanceof Error ? err.message : 'Upload failed.',
      });
    } finally {
      setUploading(false);
      if (fileRef.current) fileRef.current.value = '';
    }
  };

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    void uploadFile(e.target.files?.[0]);
  };

  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDragging(false);
    void uploadFile(e.dataTransfer.files?.[0]);
  };

  const toggleArchive = async (row: MediaRow) => {
    const supabase = getSupabaseClient();
    if (!supabase) return;
    await supabase.from('media_assets').update({ is_archived: !row.is_archived }).eq('id', row.id);
    await load();
  };

  const copyUrl = async (row: MediaRow) => {
    try {
      await navigator.clipboard.writeText(row.public_url);
      setCopiedId(row.id);
      window.setTimeout(() => setCopiedId((prev) => (prev === row.id ? null : prev)), 1800);
    } catch {
      setMsg({ kind: 'ok', text: row.public_url });
    }
  };

  return (
    <ChamferBox accent="both-bevel">
      <div className={styles.panel}>
        {msg && <div className={msg.kind === 'ok' ? styles.bannerOk : styles.bannerErr}>{msg.text}</div>}

        <div className={styles.sectionCard}>
          <div className={styles.uploaderHeader}>
            <span className={styles.label}>UPLOAD NEW IMAGE (AUTO-CONVERTS TO WEBP)</span>
            <span className={styles.webpPill}>PNG / JPG → WEBP</span>
          </div>

          <div className={styles.formGrid}>
            <div className={styles.field}>
              <label className={styles.label} htmlFor="ml-title">Image Name (Optional)</label>
              <input
                id="ml-title"
                className={styles.input}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Summer Cup Banner"
              />
            </div>
            <div className={styles.field}>
              <label className={styles.label} htmlFor="ml-cat">Folder / Category</label>
              <select
                id="ml-cat"
                className={styles.select}
                value={category}
                onChange={(e) =>
                  setCategory(e.target.value as 'banners' | 'events' | 'frames' | 'sponsors' | 'general')
                }
              >
                <option value="banners">Page Banners</option>
                <option value="events">Event Posters</option>
                <option value="frames">Frame Studio</option>
                <option value="sponsors">Sponsors &amp; Staff</option>
                <option value="general">General</option>
              </select>
            </div>
          </div>

          <input
            ref={fileRef}
            id="ml-file"
            type="file"
            accept="image/png,image/jpeg,image/webp,image/gif,image/avif"
            disabled={uploading}
            onChange={handleFileChange}
            className={styles.hiddenFileInput}
          />

          <div
            className={`${styles.dropzone} ${dragging ? styles.dropzoneActive : ''}`}
            onDragOver={(e) => {
              e.preventDefault();
              if (!uploading) setDragging(true);
            }}
            onDragLeave={() => setDragging(false)}
            onDrop={handleDrop}
          >
            <div className={styles.dropzoneText}>
              <strong>{uploading ? 'Converting to WebP & uploading...' : 'Tap to Choose Photo or Drag & Drop Here'}</strong>
              <span>Any PNG, JPG, GIF, or AVIF is automatically compressed to ultra-fast WebP</span>
            </div>
            <button
              type="button"
              className={styles.btnPrimary}
              disabled={uploading}
              onClick={() => fileRef.current?.click()}
            >
              {uploading ? 'CONVERTING TO WEBP...' : 'CHOOSE IMAGE TO UPLOAD'}
            </button>
          </div>
        </div>

        <div className={styles.sectionCard}>
          <span className={styles.label}>UPLOADED IMAGES ({assets.length})</span>
          {assets.length === 0 ? (
            <p className={styles.fieldHint}>No uploaded images yet. Upload your first image above.</p>
          ) : (
            <div className={styles.mediaGalleryGrid}>
              {assets.map((a) => (
                <div key={a.id} className={styles.mediaCard} style={{ opacity: a.is_archived ? 0.55 : 1 }}>
                  <div className={styles.mediaCardImgWrap}>
                    <img src={a.public_url} alt={a.alt_text || a.title} className={styles.mediaCardImg} loading="lazy" />
                  </div>
                  <div className={styles.mediaCardBody}>
                    <strong style={{ fontSize: 13.5, wordBreak: 'break-word' }}>{a.title}</strong>
                    <div className={styles.btnRow} style={{ gap: 6 }}>
                      <span className={styles.badge}>{a.category}</span>
                      <span className={styles.fieldHint}>{formatFileSize(a.size_bytes)}</span>
                    </div>
                    <div className={styles.btnRow}>
                      <button type="button" className={styles.btnSecondary} onClick={() => void copyUrl(a)}>
                        {copiedId === a.id ? '✓ COPIED' : 'COPY LINK'}
                      </button>
                      <button type="button" className={styles.btnGhost} onClick={() => void toggleArchive(a)}>
                        {a.is_archived ? 'RESTORE' : 'ARCHIVE'}
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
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
    if (!supabase) return;
    if (!name.trim() || !assetPath.trim()) {
      setMsg({ kind: 'err', text: 'Enter a Frame Name and upload a transparent frame image.' });
      return;
    }
    const cleanId = (id.trim() || name.trim()).toLowerCase().replace(/[^a-z0-9-]+/g, '-').replace(/^-+|-+$/g, '');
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
      setMsg({ kind: 'ok', text: `Saved Frame Studio template "${name.trim().toUpperCase()}".` });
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

        <div className={styles.sectionCard}>
          <span className={styles.label}>ADD NEW AVATAR FRAME</span>
          <form className={styles.formGrid} onSubmit={handleAdd}>
            <div className={styles.field}>
              <label className={styles.label} htmlFor="fr-name">Frame Name *</label>
              <input
                id="fr-name"
                className={styles.input}
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="NOVA GOLD"
              />
            </div>
            <div className={styles.field}>
              <label className={styles.label} htmlFor="fr-order">Display Order</label>
              <input
                id="fr-order"
                type="number"
                className={styles.input}
                value={sortOrder}
                onChange={(e) => setSortOrder(e.target.value)}
              />
            </div>
            <div className={`${styles.field} ${styles.fieldFull}`}>
              <AdminImageUploader
                label="Transparent Frame Image *"
                hint="Upload a square transparent PNG or WebP (1254×1254 recommended) — transparency is preserved in WebP!"
                value={assetPath}
                onChange={setAssetPath}
                adminUserId={adminUserId}
                category="frames"
                titleHint={name || 'avatar-frame'}
                maxDimension={1254}
                aspect="square"
                required
              />
            </div>
            <div className={`${styles.btnRow} ${styles.fieldFull}`}>
              <button type="submit" className={styles.btnPrimary}>SAVE FRAME TEMPLATE</button>
            </div>
          </form>
        </div>

        <div className={styles.sectionCard}>
          <span className={styles.label}>EXISTING FRAMES ({frames.length})</span>
          <div className={styles.mediaGalleryGrid}>
            {frames.map((f) => (
              <div key={f.id} className={styles.mediaCard} style={{ opacity: f.is_active ? 1 : 0.55 }}>
                <div className={styles.mediaCardImgWrap}>
                  <img src={f.asset_path} alt={f.name} className={styles.mediaCardImgContain} loading="lazy" />
                </div>
                <div className={styles.mediaCardBody}>
                  <strong>{f.name}</strong>
                  <div className={styles.btnRow} style={{ gap: 6 }}>
                    <span className={styles.badge}>{f.is_active ? 'ACTIVE' : 'DISABLED'}</span>
                    <span className={styles.fieldHint}>Order #{f.sort_order}</span>
                  </div>
                  <button type="button" className={styles.btnSecondary} onClick={() => void toggleActive(f)}>
                    {f.is_active ? 'DISABLE' : 'ENABLE'}
                  </button>
                </div>
              </div>
            ))}
          </div>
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
        <div className={styles.sectionCard}>
          <span className={styles.label}>CREATE LEADERBOARD SEASON</span>
          <form className={styles.formGrid} onSubmit={handleCreateSeason}>
            <div className={styles.field}>
              <label className={styles.label} htmlFor="zn-key">Season Key</label>
              <input id="zn-key" className={styles.input} required value={seasonKey} onChange={(e) => setSeasonKey(e.target.value)} placeholder="season-5-2026" />
            </div>
            <div className={styles.field}>
              <label className={styles.label} htmlFor="zn-label">Display Name</label>
              <input id="zn-label" className={styles.input} required value={label} onChange={(e) => setLabel(e.target.value)} placeholder="SEASON 5 · SUMMER 2026" />
            </div>
            <div className={`${styles.btnRow} ${styles.fieldFull}`}>
              <button type="submit" className={styles.btnPrimary}>CREATE SEASON</button>
            </div>
          </form>
        </div>

        <div className={styles.itemCardList}>
          {seasons.map((s) => (
            <div key={s.id} className={styles.itemCard}>
              <div className={styles.itemCardMeta}>
                <div className={styles.btnRow} style={{ gap: 6 }}>
                  <strong>{s.label}</strong>
                  <span className={styles.badge}>{s.is_active ? 'ACTIVE' : 'INACTIVE'}</span>
                </div>
                <span className={styles.fieldHint}>
                  Key: {s.season_key} · Last Sync: {s.last_synced_at ? new Date(s.last_synced_at).toLocaleString() : 'Never'}
                </span>
              </div>
              {!s.is_active && (
                <button type="button" className={styles.btnPrimary} onClick={() => void handleActivate(s)}>
                  SET ACTIVE
                </button>
              )}
            </div>
          ))}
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
  avatar_url: string | null;
  is_visible: boolean;
}

interface SponsorRow {
  id: string;
  name: string;
  subtitle: string;
  tier: 'title' | 'partner';
  logo_url: string | null;
  is_visible: boolean;
}

export function StaffSponsorsModule({ adminUserId }: AdminModuleProps) {
  const [staff, setStaff] = useState<StaffRow[]>([]);
  const [sponsors, setSponsors] = useState<SponsorRow[]>([]);
  const [staffName, setStaffName] = useState('');
  const [staffTitle, setStaffTitle] = useState('');
  const [staffTier, setStaffTier] = useState('STAFF');
  const [staffAvatar, setStaffAvatar] = useState('');
  const [spName, setSpName] = useState('');
  const [spSub, setSpSub] = useState('');
  const [spTier, setSpTier] = useState<'title' | 'partner'>('partner');
  const [spLogo, setSpLogo] = useState('');
  const [msg, setMsg] = useState<string | null>(null);

  const load = useCallback(async () => {
    const supabase = getSupabaseClient();
    if (!supabase) return;
    const [stRes, spRes] = await Promise.all([
      supabase.from('staff_directory').select('id, display_name, public_title, tier, avatar_url, is_visible').order('sort_order'),
      supabase.from('sponsor_directory').select('id, name, subtitle, tier, logo_url, is_visible').order('sort_order'),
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
      avatar_url: staffAvatar || null,
    });
    await logAdminAudit(adminUserId, 'staff_directory_add', 'staff_directory', staffName.trim(), { tier: staffTier });
    setStaffName('');
    setStaffTitle('');
    setStaffAvatar('');
    setMsg('Added public staff card (cosmetic display only — does NOT grant CMS access).');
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
      logo_url: spLogo || null,
    });
    await logAdminAudit(adminUserId, 'sponsor_directory_add', 'sponsor_directory', spName.trim(), { tier: spTier });
    setSpName('');
    setSpSub('');
    setSpLogo('');
    setMsg('Added sponsor entry.');
    await load();
  };

  return (
    <ChamferBox accent="both-bevel">
      <div className={styles.panel}>
        <div className={styles.bannerInfo}>
          Public Staff cards shown on the About page are display-only and never grant Admin Studio permissions.
        </div>
        {msg && <div className={styles.bannerOk}>{msg}</div>}

        <div className={styles.splitTwo}>
          <div className={styles.sectionCard}>
            <span className={styles.label}>PUBLIC STAFF DIRECTORY ({staff.length})</span>
            <form onSubmit={addStaff} style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              <input className={styles.input} required value={staffName} onChange={(e) => setStaffName(e.target.value)} placeholder="Staff Name" />
              <input className={styles.input} required value={staffTitle} onChange={(e) => setStaffTitle(e.target.value)} placeholder="Public Title (e.g. Tournament Host)" />
              <select className={styles.select} value={staffTier} onChange={(e) => setStaffTier(e.target.value)}>
                <option value="FOUNDER">FOUNDER</option>
                <option value="OWNER">OWNER</option>
                <option value="ADMIN">ADMIN</option>
                <option value="MODERATOR">MODERATOR</option>
                <option value="STAFF">STAFF</option>
              </select>
              <AdminImageUploader
                label="Staff Avatar (Optional)"
                value={staffAvatar}
                onChange={setStaffAvatar}
                adminUserId={adminUserId}
                category="sponsors"
                titleHint={staffName || 'staff-avatar'}
                maxDimension={512}
                aspect="square"
              />
              <button type="submit" className={styles.btnPrimary}>ADD STAFF CARD</button>
            </form>
            <div className={styles.itemCardList}>
              {staff.map((s) => (
                <div key={s.id} className={styles.itemCard}>
                  <div className={styles.itemCardMain}>
                    {s.avatar_url && (
                      <img src={s.avatar_url} alt={s.display_name} className={styles.itemCardThumb} style={{ width: 42, height: 42 }} />
                    )}
                    <div className={styles.itemCardMeta}>
                      <strong>{s.display_name}</strong>
                      <span className={styles.fieldHint}>{s.public_title} · {s.tier}</span>
                    </div>
                  </div>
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
          </div>

          <div className={styles.sectionCard}>
            <span className={styles.label}>SPONSORS DIRECTORY ({sponsors.length})</span>
            <form onSubmit={addSponsor} style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              <input className={styles.input} required value={spName} onChange={(e) => setSpName(e.target.value)} placeholder="Sponsor Name" />
              <input className={styles.input} value={spSub} onChange={(e) => setSpSub(e.target.value)} placeholder="Subtitle / Tagline" />
              <select className={styles.select} value={spTier} onChange={(e) => setSpTier(e.target.value as 'title' | 'partner')}>
                <option value="title">Title Sponsor</option>
                <option value="partner">Partner</option>
              </select>
              <AdminImageUploader
                label="Sponsor Logo (Optional)"
                value={spLogo}
                onChange={setSpLogo}
                adminUserId={adminUserId}
                category="sponsors"
                titleHint={spName || 'sponsor-logo'}
                maxDimension={512}
                aspect="square"
              />
              <button type="submit" className={styles.btnPrimary}>ADD SPONSOR</button>
            </form>
            <div className={styles.itemCardList}>
              {sponsors.map((sp) => (
                <div key={sp.id} className={styles.itemCard}>
                  <div className={styles.itemCardMain}>
                    {sp.logo_url && (
                      <img src={sp.logo_url} alt={sp.name} className={styles.itemCardThumb} style={{ width: 42, height: 42 }} />
                    )}
                    <div className={styles.itemCardMeta}>
                      <strong>{sp.name}</strong>
                      <span className={styles.fieldHint}>{sp.tier.toUpperCase()}</span>
                    </div>
                  </div>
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
      </div>
    </ChamferBox>
  );
}
