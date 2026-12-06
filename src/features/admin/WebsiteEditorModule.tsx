import { useCallback, useEffect, useState } from 'react';
import { getSupabaseClient } from '../../lib/supabase';
import { ChamferBox } from '../../components/ui/ChamferBox';
import styles from '../../pages/AdminPage.module.css';
import { logAdminAudit, type AdminModuleProps } from './adminTypes';

const PAGE_KEYS = [
  { key: 'intro', label: 'Intro Gate' },
  { key: 'home', label: 'Home' },
  { key: 'tournaments', label: 'Tournaments & Arena' },
  { key: 'zeno', label: 'Zeno Bot & Rankings' },
  { key: 'about', label: 'About & Staff' },
  { key: 'rules', label: 'Rules & Fair Play' },
  { key: 'global', label: 'Global Navigation & Footer' },
] as const;

interface CmsDraft {
  eyebrow: string;
  headline: string;
  subheadline: string;
  bodyCopy: string;
  primaryCtaLabel: string;
  primaryCtaUrl: string;
  heroImageUrl: string;
  sectionVisible: boolean;
}

const DEFAULT_DRAFTS: Record<string, CmsDraft> = {
  intro: {
    eyebrow: 'REDEFINING THE ART OF GAMING',
    headline: 'NOVA BLAZE',
    subheadline: 'Your arena. Your community. Your legacy.',
    bodyCopy: 'Discover tournaments, explore rankings and connect with the community.',
    primaryCtaLabel: 'SIGN IN WITH GOOGLE',
    primaryCtaUrl: '/',
    heroImageUrl: '',
    sectionVisible: true,
  },
  home: {
    eyebrow: 'COMPETITIVE PLATO COMMUNITY',
    headline: 'WELCOME TO NOVA BLAZE',
    subheadline: 'Tournaments, rankings, brackets, and creative arena events.',
    bodyCopy: 'Compete cleanly, track verified rewards, and rise through NOVA BLAZE seasons.',
    primaryCtaLabel: 'ENTER ARENA',
    primaryCtaUrl: '/tournaments',
    heroImageUrl: '',
    sectionVisible: true,
  },
};

interface RevisionRow {
  id: string;
  revision: number;
  created_at: string;
  content_json: CmsDraft;
}

export function WebsiteEditorModule({ adminUserId, initialPageKey }: AdminModuleProps) {
  const [pageKey, setPageKey] = useState<string>(initialPageKey || 'home');
  const [draft, setDraft] = useState<CmsDraft>(DEFAULT_DRAFTS[initialPageKey || 'home'] ?? DEFAULT_DRAFTS.home);
  const [revision, setRevision] = useState<number>(1);
  const [status, setStatus] = useState<string>('draft');
  const [revisions, setRevisions] = useState<RevisionRow[]>([]);
  const [previewMode, setPreviewMode] = useState<'desktop' | 'mobile'>('desktop');
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);

  const loadPage = useCallback(async (key: string) => {
    const fallback = DEFAULT_DRAFTS[key] ?? {
      eyebrow: 'NOVA BLAZE',
      headline: key.toUpperCase(),
      subheadline: 'Managed community content section.',
      bodyCopy: '',
      primaryCtaLabel: 'EXPLORE',
      primaryCtaUrl: '/',
      heroImageUrl: '',
      sectionVisible: true,
    };
    const supabase = getSupabaseClient();
    if (!supabase) {
      setDraft(fallback);
      setRevision(1);
      setStatus('offline');
      setRevisions([]);
      return;
    }
    setLoading(true);
    setFeedback(null);
    const { data, error } = await supabase
      .from('cms_pages')
      .select('page_key, status, revision, draft_json, published_json')
      .eq('page_key', key)
      .maybeSingle();

    if (error) {
      setFeedback({ kind: 'err', text: error.message });
      setDraft(fallback);
    } else if (data) {
      const source = (data.draft_json ?? data.published_json ?? fallback) as Partial<CmsDraft>;
      setDraft({ ...fallback, ...source });
      setRevision(Number(data.revision ?? 1));
      setStatus(String(data.status ?? 'draft'));
    } else {
      setDraft(fallback);
      setRevision(0);
      setStatus('new');
    }

    const revRes = await supabase
      .from('cms_revisions')
      .select('id, revision, created_at, content_json')
      .eq('page_key', key)
      .order('revision', { ascending: false })
      .limit(10);
    setRevisions((revRes.data as RevisionRow[]) ?? []);
    setLoading(false);
  }, []);

  useEffect(() => {
    void loadPage(pageKey);
  }, [pageKey, loadPage]);

  const handleSave = async (publish: boolean) => {
    const supabase = getSupabaseClient();
    if (!supabase) {
      setFeedback({ kind: 'err', text: 'Supabase connection is required to save CMS pages.' });
      return;
    }
    setSaving(true);
    setFeedback(null);
    const nextRevision = revision + 1;
    const now = new Date().toISOString();

    try {
      if (revision === 0) {
        const { error } = await supabase.from('cms_pages').insert({
          page_key: pageKey,
          title: PAGE_KEYS.find((p) => p.key === pageKey)?.label ?? pageKey,
          status: publish ? 'published' : 'draft',
          revision: 1,
          draft_json: draft,
          published_json: publish ? draft : null,
          published_at: publish ? now : null,
          updated_by: adminUserId,
        });
        if (error) throw error;
      } else {
        // Optimistic concurrency guard on revision
        const { data: updated, error } = await supabase
          .from('cms_pages')
          .update({
            status: publish ? 'published' : 'draft',
            revision: nextRevision,
            draft_json: draft,
            ...(publish ? { published_json: draft, published_at: now } : {}),
            updated_by: adminUserId,
            updated_at: now,
          })
          .eq('page_key', pageKey)
          .eq('revision', revision)
          .select('revision')
          .maybeSingle();

        if (error) throw error;
        if (!updated) {
          throw new Error(
            'Another administrator saved a newer revision of this page. Reload to avoid overwriting their changes.',
          );
        }
      }

      await supabase.from('cms_revisions').insert({
        page_key: pageKey,
        revision: revision === 0 ? 1 : nextRevision,
        content_json: draft,
        editor_id: adminUserId,
        action: publish ? 'publish' : 'draft',
      });

      await logAdminAudit(adminUserId, publish ? 'cms_publish' : 'cms_save_draft', 'cms_pages', pageKey, {
        revision: revision === 0 ? 1 : nextRevision,
      });

      setRevision(revision === 0 ? 1 : nextRevision);
      setStatus(publish ? 'published' : 'draft');
      setFeedback({
        kind: 'ok',
        text: publish
          ? `Published "${pageKey}" live (revision #${revision === 0 ? 1 : nextRevision}).`
          : `Saved draft for "${pageKey}" (revision #${revision === 0 ? 1 : nextRevision}).`,
      });
      await loadPage(pageKey);
    } catch (err) {
      setFeedback({
        kind: 'err',
        text: err instanceof Error ? err.message : 'Unable to save page changes.',
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <ChamferBox accent="both-bevel">
      <div className={styles.panel}>
        <div className={styles.btnRow}>
          {PAGE_KEYS.map((p) => (
            <button
              key={p.key}
              type="button"
              className={pageKey === p.key ? styles.btnPrimary : styles.btnSecondary}
              onClick={() => setPageKey(p.key)}
            >
              {p.label}
            </button>
          ))}
        </div>

        <div className={styles.bannerInfo}>
          Editing <strong>{pageKey.toUpperCase()}</strong> · Status:{' '}
          <span className={styles.badge}>{status}</span> · Revision #{revision}
        </div>

        {feedback && (
          <div className={feedback.kind === 'ok' ? styles.bannerOk : styles.bannerErr}>
            {feedback.text}
          </div>
        )}

        <div className={styles.splitTwo}>
          <div className={styles.formGrid}>
            <div className={`${styles.field} ${styles.fieldFull}`}>
              <label className={styles.label} htmlFor="cms-eyebrow">Eyebrow / Tagline</label>
              <input
                id="cms-eyebrow"
                className={styles.input}
                value={draft.eyebrow}
                disabled={loading || saving}
                onChange={(e) => setDraft({ ...draft, eyebrow: e.target.value })}
              />
            </div>

            <div className={`${styles.field} ${styles.fieldFull}`}>
              <label className={styles.label} htmlFor="cms-headline">Main Heading</label>
              <input
                id="cms-headline"
                className={styles.input}
                value={draft.headline}
                disabled={loading || saving}
                onChange={(e) => setDraft({ ...draft, headline: e.target.value })}
              />
            </div>

            <div className={`${styles.field} ${styles.fieldFull}`}>
              <label className={styles.label} htmlFor="cms-sub">Subheadline</label>
              <input
                id="cms-sub"
                className={styles.input}
                value={draft.subheadline}
                disabled={loading || saving}
                onChange={(e) => setDraft({ ...draft, subheadline: e.target.value })}
              />
            </div>

            <div className={`${styles.field} ${styles.fieldFull}`}>
              <label className={styles.label} htmlFor="cms-body">Body Copy</label>
              <textarea
                id="cms-body"
                className={styles.textarea}
                value={draft.bodyCopy}
                disabled={loading || saving}
                onChange={(e) => setDraft({ ...draft, bodyCopy: e.target.value })}
              />
            </div>

            <div className={styles.field}>
              <label className={styles.label} htmlFor="cms-cta-label">Primary Button Label</label>
              <input
                id="cms-cta-label"
                className={styles.input}
                value={draft.primaryCtaLabel}
                disabled={loading || saving}
                onChange={(e) => setDraft({ ...draft, primaryCtaLabel: e.target.value })}
              />
            </div>

            <div className={styles.field}>
              <label className={styles.label} htmlFor="cms-cta-url">Primary Button Destination</label>
              <input
                id="cms-cta-url"
                className={styles.input}
                value={draft.primaryCtaUrl}
                disabled={loading || saving}
                onChange={(e) => setDraft({ ...draft, primaryCtaUrl: e.target.value })}
              />
            </div>

            <div className={`${styles.field} ${styles.fieldFull}`}>
              <label className={styles.label} htmlFor="cms-img">Hero Image / Banner URL (optional)</label>
              <input
                id="cms-img"
                className={styles.input}
                placeholder="https://..."
                value={draft.heroImageUrl}
                disabled={loading || saving}
                onChange={(e) => setDraft({ ...draft, heroImageUrl: e.target.value })}
              />
            </div>

            <label className={styles.btnRow} style={{ gridColumn: '1 / -1', cursor: 'pointer' }}>
              <input
                type="checkbox"
                checked={draft.sectionVisible}
                onChange={(e) => setDraft({ ...draft, sectionVisible: e.target.checked })}
              />
              <span className={styles.label}>Show hero section on live site</span>
            </label>

            <div className={`${styles.btnRow} ${styles.fieldFull}`}>
              <button
                type="button"
                className={styles.btnSecondary}
                disabled={saving}
                onClick={() => void handleSave(false)}
              >
                SAVE DRAFT
              </button>
              <button
                type="button"
                className={styles.btnPrimary}
                disabled={saving}
                onClick={() => void handleSave(true)}
              >
                {saving ? 'SAVING...' : 'PUBLISH LIVE'}
              </button>
            </div>
          </div>

          {/* Live Desktop/Mobile Preview */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div className={styles.btnRow}>
              <span className={styles.label}>LIVE PREVIEW</span>
              <button
                type="button"
                className={previewMode === 'desktop' ? styles.btnPrimary : styles.btnSecondary}
                onClick={() => setPreviewMode('desktop')}
              >
                DESKTOP
              </button>
              <button
                type="button"
                className={previewMode === 'mobile' ? styles.btnPrimary : styles.btnSecondary}
                onClick={() => setPreviewMode('mobile')}
              >
                MOBILE
              </button>
            </div>

            <div
              className={`${styles.previewFrame} ${previewMode === 'mobile' ? styles.previewMobile : ''}`}
            >
              {!draft.sectionVisible && (
                <span className={styles.badge}>HIDDEN ON LIVE SITE</span>
              )}
              <span style={{ fontFamily: 'var(--font-display)', fontSize: 10, letterSpacing: '0.16em', color: '#74aef8' }}>
                {draft.eyebrow}
              </span>
              <h3 style={{ margin: 0, fontFamily: 'var(--font-display)', fontSize: 22, color: '#f4f6ff' }}>
                {draft.headline}
              </h3>
              <p style={{ margin: 0, fontSize: 14, color: '#c4c9fb', fontWeight: 600 }}>
                {draft.subheadline}
              </p>
              <p style={{ margin: 0, fontSize: 13, color: 'rgba(196,201,251,0.75)', lineHeight: 1.5 }}>
                {draft.bodyCopy}
              </p>
              {draft.primaryCtaLabel && (
                <div>
                  <span className={styles.btnPrimary} style={{ display: 'inline-block' }}>
                    {draft.primaryCtaLabel}
                  </span>
                </div>
              )}
            </div>

            <div>
              <span className={styles.label}>REVISION HISTORY ({revisions.length})</span>
              {revisions.length === 0 ? (
                <p className={styles.moduleDesc}>No saved revisions for this page yet.</p>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 6, marginTop: 6 }}>
                  {revisions.map((r) => (
                    <div
                      key={r.id}
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        padding: '6px 10px',
                        border: '1px solid rgba(52,116,247,0.28)',
                        background: 'rgba(1,6,21,0.7)',
                      }}
                    >
                      <span style={{ fontSize: 12 }}>
                        Rev #{r.revision} · {new Date(r.created_at).toLocaleString()}
                      </span>
                      <button
                        type="button"
                        className={styles.btnSecondary}
                        onClick={() => {
                          setDraft({ ...draft, ...r.content_json });
                          setFeedback({
                            kind: 'ok',
                            text: `Loaded revision #${r.revision} into editor. Click PUBLISH LIVE to restore.`,
                          });
                        }}
                      >
                        LOAD
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </ChamferBox>
  );
}
