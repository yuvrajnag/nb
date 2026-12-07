import { useEffect, useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useVisualCms } from '../../context/VisualCmsContext';
import { getSupabaseClient } from '../../lib/supabase';
import { formatFileSize, uploadAdminWebPImage } from '../../utils/webpUpload';
import type { EditablePageKey } from './siteModel';
import { CmsIcon } from './CmsIcons';
import styles from './VisualEditor.module.css';

export function PublishSheet({
  currentPageKey,
  onClose,
}: {
  currentPageKey: EditablePageKey;
  onClose: () => void;
}) {
  const { pendingChanges, publishChanges, discardUnsavedChanges, saveError } = useVisualCms();
  const [note, setNote] = useState('');
  const [publishing, setPublishing] = useState(false);

  const hasCurrentPageChange = pendingChanges.some((c) => c.area === currentPageKey);

  const runPublish = async (scope: 'all' | EditablePageKey) => {
    setPublishing(true);
    const ok = await publishChanges({ scope, summary: note.trim() || undefined });
    setPublishing(false);
    if (ok) onClose();
  };

  return (
    <>
      <div className={styles.sheetBody}>
        <div className={styles.bannerInfo}>
          Before going live, an automatic safety backup of the current live website is saved so you can always restore it later.
        </div>

        {saveError && <div className={styles.bannerErr}>{saveError}</div>}

        <div className={styles.cardBox}>
          <span className={styles.fieldLabel}>SUMMARY OF PENDING CHANGES ({pendingChanges.length})</span>
          {pendingChanges.length === 0 ? (
            <p className={styles.fieldHelp}>Your live website already matches your draft. You can still republish if needed.</p>
          ) : (
            pendingChanges.map((item) => (
              <div key={item.area} className={styles.listRow}>
                <div className={styles.listRowMain}>
                  <span className={styles.listRowTitle}>{item.label}</span>
                  <span className={styles.listRowSub}>{item.detail}</span>
                </div>
                <button
                  type="button"
                  className={styles.miniBtn}
                  disabled={publishing}
                  onClick={() => void runPublish(item.area as EditablePageKey)}
                >
                  Publish Only
                </button>
              </div>
            ))
          )}
        </div>

        <div className={styles.field}>
          <label className={styles.fieldLabel}>Short Note for Version History (Optional)</label>
          <input
            className={styles.input}
            placeholder="e.g. Updated event posters & Christmas theme"
            value={note}
            onChange={(e) => setNote(e.target.value)}
          />
        </div>

        {pendingChanges.length > 0 && (
          <button
            type="button"
            className={`${styles.btn} ${styles.btnDanger}`}
            onClick={() => {
              if (window.confirm('Discard all unpublished draft changes and return to what is live right now?')) {
                discardUnsavedChanges();
                onClose();
              }
            }}
          >
            Discard Unpublished Changes
          </button>
        )}
      </div>

      <div className={styles.sheetFooter}>
        <button type="button" className={`${styles.btn} ${styles.btnSecondary}`} onClick={onClose}>
          Cancel
        </button>
        {hasCurrentPageChange && pendingChanges.length > 1 && (
          <button
            type="button"
            className={`${styles.btn} ${styles.btnSecondary}`}
            disabled={publishing}
            onClick={() => void runPublish(currentPageKey)}
          >
            This Page Only
          </button>
        )}
        <button
          type="button"
          className={`${styles.btn} ${styles.btnPrimary} ${styles.btnGrow}`}
          disabled={publishing}
          onClick={() => void runPublish('all')}
        >
          {publishing ? 'Publishing...' : 'Publish All Live'}
        </button>
      </div>
    </>
  );
}

export function HistorySavepointsSheet({
  currentPageKey,
  onClose,
}: {
  currentPageKey: EditablePageKey;
  onClose: () => void;
}) {
  const {
    revisions,
    savepoints,
    createSavepoint,
    previewHistoricalState,
    restoreHistoricalState,
    restoreOriginalDesign,
    discardUnsavedChanges,
    refreshHistory,
  } = useVisualCms();

  const [tab, setTab] = useState<'savepoints' | 'history' | 'reset'>('savepoints');
  const [spName, setSpName] = useState('');
  const [spDesc, setSpDesc] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    void refreshHistory();
  }, [refreshHistory]);

  const handleSavepoint = async () => {
    setBusy(true);
    const ok = await createSavepoint(spName || `Savepoint ${new Date().toLocaleDateString()}`, spDesc);
    setBusy(false);
    if (ok) {
      setSpName('');
      setSpDesc('');
    }
  };

  return (
    <>
      <div className={styles.sheetBody}>
        <div className={styles.btnRow}>
          <button
            type="button"
            className={`${styles.btn} ${tab === 'savepoints' ? styles.btnPrimary : styles.btnSecondary} ${styles.btnGrow}`}
            onClick={() => setTab('savepoints')}
          >
            Savepoints
          </button>
          <button
            type="button"
            className={`${styles.btn} ${tab === 'history' ? styles.btnPrimary : styles.btnSecondary} ${styles.btnGrow}`}
            onClick={() => setTab('history')}
          >
            History
          </button>
          <button
            type="button"
            className={`${styles.btn} ${tab === 'reset' ? styles.btnPrimary : styles.btnSecondary} ${styles.btnGrow}`}
            onClick={() => setTab('reset')}
          >
            Restore
          </button>
        </div>

        <div className={styles.bannerInfo}>
          Restoring website design NEVER deletes user accounts, Plato links, tickets, votes, registrations, or rewards.
        </div>

        {tab === 'savepoints' && (
          <>
            <div className={styles.cardBox}>
              <span className={styles.fieldLabel}>CREATE NEW SAVEPOINT</span>
              <input
                className={styles.input}
                placeholder="Savepoint name (e.g. Before Halloween Redesign)"
                value={spName}
                onChange={(e) => setSpName(e.target.value)}
              />
              <input
                className={styles.input}
                placeholder="Short note (optional)"
                value={spDesc}
                onChange={(e) => setSpDesc(e.target.value)}
              />
              <button
                type="button"
                className={`${styles.btn} ${styles.btnPrimary}`}
                disabled={busy}
                onClick={() => void handleSavepoint()}
              >
                {busy ? 'Saving...' : 'Create Savepoint'}
              </button>
            </div>

            {savepoints.length === 0 ? (
              <p className={styles.fieldHelp}>Automatic savepoints appear here whenever you publish or save one above.</p>
            ) : (
              savepoints.map((sp) => (
                <div key={sp.id} className={styles.cardBox}>
                  <div className={styles.listRowMain}>
                    <span className={styles.listRowTitle} style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                      <CmsIcon name={sp.is_baseline ? 'shield' : sp.is_auto ? 'history' : 'star'} size={14} />
                      <span>{sp.name}</span>
                    </span>
                    <span className={styles.listRowSub}>
                      {new Date(sp.created_at).toLocaleString()} · by {sp.created_by_name}
                    </span>
                    {sp.description && <span className={styles.fieldHelp}>{sp.description}</span>}
                  </div>
                  <div className={styles.btnRow}>
                    <button
                      type="button"
                      className={`${styles.miniBtn}`}
                      onClick={() => previewHistoricalState(sp.state_json, sp.name)}
                    >
                      Preview
                    </button>
                    <button
                      type="button"
                      className={`${styles.miniBtn} ${styles.miniBtnPrimary}`}
                      onClick={() => {
                        if (window.confirm(`Load "${sp.name}" into your draft? You can review and publish after.`)) {
                          void restoreHistoricalState(sp.state_json, sp.name, false);
                          onClose();
                        }
                      }}
                    >
                      Load to Draft
                    </button>
                  </div>
                </div>
              ))
            )}
          </>
        )}

        {tab === 'history' && (
          <>
            {revisions.length === 0 ? (
              <p className={styles.fieldHelp}>Published version history will appear here once you publish your first change.</p>
            ) : (
              revisions.map((rev) => (
                <div key={rev.id} className={styles.cardBox}>
                  <div className={styles.listRowMain}>
                    <span className={styles.listRowTitle}>
                      Version #{rev.revision} — {rev.summary}
                    </span>
                    <span className={styles.listRowSub}>
                      {new Date(rev.created_at).toLocaleString()} · {rev.actor_name} · {rev.kind.toUpperCase()}
                    </span>
                  </div>
                  <div className={styles.btnRow}>
                    <button
                      type="button"
                      className={styles.miniBtn}
                      onClick={() => previewHistoricalState(rev.state_json, `Version #${rev.revision}`)}
                    >
                      Preview
                    </button>
                    <button
                      type="button"
                      className={`${styles.miniBtn} ${styles.miniBtnPrimary}`}
                      onClick={() => {
                        if (window.confirm(`Restore Version #${rev.revision} into your draft?`)) {
                          void restoreHistoricalState(rev.state_json, `Version #${rev.revision}`, false);
                          onClose();
                        }
                      }}
                    >
                      Restore to Draft
                    </button>
                  </div>
                </div>
              ))
            )}
          </>
        )}

        {tab === 'reset' && (
          <>
            <div className={styles.cardBox}>
              <span className={styles.fieldLabel}>1. DISCARD UNPUBLISHED CHANGES</span>
              <p className={styles.fieldHelp}>Undo all draft edits and match what visitors see right now.</p>
              <button
                type="button"
                className={`${styles.btn} ${styles.btnSecondary}`}
                onClick={() => {
                  discardUnsavedChanges();
                  onClose();
                }}
              >
                Discard Draft Changes
              </button>
            </div>

            <div className={styles.cardBox}>
              <span className={styles.fieldLabel}>2. RESTORE ORIGINAL NOVA BLAZE DESIGN</span>
              <p className={styles.fieldHelp}>Choose exactly what to reset back to the protected original design (loads into draft so you can preview first):</p>
              <div className={styles.btnRow}>
                <button
                  type="button"
                  className={`${styles.btn} ${styles.btnSecondary} ${styles.btnGrow}`}
                  onClick={() => {
                    restoreOriginalDesign('page', currentPageKey);
                    onClose();
                  }}
                >
                  This Page Only
                </button>
                <button
                  type="button"
                  className={`${styles.btn} ${styles.btnSecondary} ${styles.btnGrow}`}
                  onClick={() => {
                    restoreOriginalDesign('theme');
                    onClose();
                  }}
                >
                  Colors &amp; Theme Only
                </button>
                <button
                  type="button"
                  className={`${styles.btn} ${styles.btnSecondary} ${styles.btnGrow}`}
                  onClick={() => {
                    restoreOriginalDesign('branding');
                    onClose();
                  }}
                >
                  Branding &amp; Logo Only
                </button>
                <button
                  type="button"
                  className={`${styles.btn} ${styles.btnDanger} ${styles.btnGrow}`}
                  onClick={() => {
                    if (window.confirm('Reset the ENTIRE website presentation back to Original NOVA BLAZE? (User accounts, events data, tickets & rewards stay untouched.)')) {
                      restoreOriginalDesign('all');
                      onClose();
                    }
                  }}
                >
                  Entire Website Design
                </button>
              </div>
            </div>
          </>
        )}
      </div>

      <div className={styles.sheetFooter}>
        <button type="button" className={`${styles.btn} ${styles.btnPrimary} ${styles.btnGrow}`} onClick={onClose}>
          Done
        </button>
      </div>
    </>
  );
}

interface AssetItem {
  id: string;
  title: string;
  category: string;
  public_url: string;
  alt_text: string;
  size_bytes: number;
  is_favorite?: boolean;
  is_archived?: boolean;
}

export function MediaLibrarySheet({ onClose }: { onClose: () => void }) {
  const { user } = useAuth();
  const [items, setItems] = useState<AssetItem[]>([]);
  const [search, setSearch] = useState('');
  const [cat, setCat] = useState('all');
  const [uploading, setUploading] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [editing, setEditing] = useState<AssetItem | null>(null);

  const load = async () => {
    const supabase = getSupabaseClient();
    if (!supabase) return;
    const { data } = await supabase
      .from('media_assets')
      .select('id, title, category, public_url, alt_text, size_bytes, is_favorite, is_archived')
      .eq('is_archived', false)
      .order('is_favorite', { ascending: false })
      .order('created_at', { ascending: false })
      .limit(80);
    setItems((data as AssetItem[]) ?? []);
  };

  useEffect(() => {
    void load();
  }, []);

  const handleUpload = async (file: File | undefined) => {
    if (!file || !user) return;
    setUploading(true);
    setMsg(null);
    try {
      const res = await uploadAdminWebPImage(file, {
        adminUserId: user.id,
        category: (cat === 'all' || cat === 'favorites' ? 'general' : cat) as 'banners' | 'events' | 'frames' | 'sponsors' | 'general',
      });
      setMsg(`Uploaded as WebP (${formatFileSize(res.webpBytes)}, -${res.savingsPct}%)`);
      await load();
    } catch (e) {
      setMsg(e instanceof Error ? e.message : 'Upload failed.');
    } finally {
      setUploading(false);
    }
  };

  const filtered = items.filter((it) => {
    if (cat === 'favorites' && !it.is_favorite) return false;
    if (cat !== 'all' && cat !== 'favorites' && it.category !== cat) return false;
    const q = search.trim().toLowerCase();
    return !q || `${it.title} ${it.alt_text} ${it.category}`.toLowerCase().includes(q);
  });

  return (
    <>
      <div className={styles.sheetBody}>
        <label className={`${styles.btn} ${styles.btnPrimary}`} style={{ cursor: 'pointer' }}>
          {uploading ? 'Converting to WebP...' : '+ Upload Photo (Auto-WebP)'}
          <input
            type="file"
            accept="image/png,image/jpeg,image/webp,image/gif,image/avif"
            style={{ display: 'none' }}
            disabled={uploading}
            onChange={(e) => void handleUpload(e.target.files?.[0])}
          />
        </label>

        {msg && <div className={styles.bannerOk}>{msg}</div>}

        <input
          type="search"
          className={styles.input}
          placeholder="Search images..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />

        <div className={styles.btnRow}>
          {['all', 'favorites', 'banners', 'events', 'frames', 'sponsors', 'general'].map((c) => (
            <button
              key={c}
              type="button"
              className={`${styles.miniBtn} ${cat === c ? styles.miniBtnPrimary : ''}`}
              onClick={() => setCat(c)}
            >
              {c === 'favorites' ? (
                <>
                  <CmsIcon name="star" size={12} fill="currentColor" />
                  <span>Saved</span>
                </>
              ) : (
                c.toUpperCase()
              )}
            </button>
          ))}
        </div>

        {editing && (
          <div className={styles.cardBox} style={{ borderColor: 'var(--gold)' }}>
            <span className={styles.fieldLabel}>EDIT IMAGE DETAILS</span>
            <input
              className={styles.input}
              value={editing.title}
              placeholder="Title"
              onChange={(e) => setEditing({ ...editing, title: e.target.value })}
            />
            <input
              className={styles.input}
              value={editing.alt_text}
              placeholder="Alt description"
              onChange={(e) => setEditing({ ...editing, alt_text: e.target.value })}
            />
            <div className={styles.btnRow}>
              <button
                type="button"
                className={`${styles.btn} ${styles.btnPrimary}`}
                onClick={async () => {
                  const supabase = getSupabaseClient();
                  if (!supabase) return;
                  await supabase
                    .from('media_assets')
                    .update({ title: editing.title.trim(), alt_text: editing.alt_text.trim() })
                    .eq('id', editing.id);
                  setEditing(null);
                  await load();
                }}
              >
                Save Info
              </button>
              <button type="button" className={`${styles.btn} ${styles.btnSecondary}`} onClick={() => setEditing(null)}>
                Cancel
              </button>
            </div>
          </div>
        )}

        <div className={styles.mediaGrid}>
          {filtered.map((it) => (
            <div key={it.id} className={styles.mediaItem}>
              <img src={it.public_url} alt={it.alt_text || it.title} className={styles.mediaThumb} loading="lazy" />
              <span className={styles.listRowTitle} style={{ fontSize: 12 }}>{it.title}</span>
              <span className={styles.listRowSub} style={{ fontSize: 10.5 }}>{formatFileSize(it.size_bytes)}</span>
              <div className={styles.btnRow} style={{ gap: 4 }}>
                <button
                  type="button"
                  className={styles.miniBtn}
                  style={{ minHeight: 26, fontSize: 10.5 }}
                  onClick={async () => {
                    const supabase = getSupabaseClient();
                    if (!supabase) return;
                    await supabase.from('media_assets').update({ is_favorite: !it.is_favorite }).eq('id', it.id);
                    await load();
                  }}
                >
                  <CmsIcon name="star" size={12} fill={it.is_favorite ? 'currentColor' : 'none'} />
                </button>
                <button
                  type="button"
                  className={styles.miniBtn}
                  style={{ minHeight: 26, fontSize: 10.5 }}
                  onClick={() => setEditing(it)}
                >
                  Edit
                </button>
                <button
                  type="button"
                  className={`${styles.miniBtn} ${styles.miniBtnDanger}`}
                  style={{ minHeight: 26, fontSize: 10.5 }}
                  onClick={async () => {
                    if (!window.confirm(`Archive "${it.title}" from the library? Existing published pages keep working.`)) return;
                    const supabase = getSupabaseClient();
                    if (!supabase) return;
                    await supabase.from('media_assets').update({ is_archived: true }).eq('id', it.id);
                    await load();
                  }}
                >
                  Archive
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className={styles.sheetFooter}>
        <button type="button" className={`${styles.btn} ${styles.btnPrimary} ${styles.btnGrow}`} onClick={onClose}>
          Done
        </button>
      </div>
    </>
  );
}
