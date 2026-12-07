import { useState, type DragEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useVisualCms } from '../../context/VisualCmsContext';
import {
  createCustomSection,
  replaceMediaUrlEverywhere,
  sanitizePlainOrRichText,
  sanitizeSafeUrl,
  type BannerSlideConfig,
  type CustomBlockKind,
  type EditablePageKey,
  type ManagedEventItem,
  type PageSectionConfig,
  type SectionVisibility,
} from './siteModel';
import { VisualImageEditor } from './VisualImageEditor';
import { CmsIcon, type CmsIconName } from './CmsIcons';
import styles from './VisualEditor.module.css';

export const EDITOR_PAGES: Array<{ key: EditablePageKey; label: string; route: string; icon: CmsIconName; desc: string }> = [
  { key: 'home', label: 'Home', route: '/admin/edit/home', icon: 'home', desc: 'Banners, intro, events, updates, FAQ' },
  { key: 'arena', label: 'Arena', route: '/admin/edit/arena', icon: 'arena', desc: 'Tournaments, bracket, spin, Frame Studio' },
  { key: 'events', label: 'All Events', route: '/admin/edit/events', icon: 'events', desc: 'Edit or add birthday & themed events' },
  { key: 'contests', label: 'Creative Contests', route: '/admin/edit/contests', icon: 'contests', desc: 'Contest rules, prize & submissions' },
  { key: 'zeno', label: 'Zeno', route: '/admin/edit/zeno', icon: 'zeno', desc: 'Bot banner, commands, games & stickers' },
  { key: 'about', label: 'About & Staff', route: '/admin/edit/about', icon: 'about', desc: 'Bio, staff cards, sponsors & forms' },
  { key: 'rules', label: 'Rules', route: '/admin/edit/rules', icon: 'rules', desc: 'Rule categories & penalties' },
  { key: 'winners', label: 'Winners', route: '/admin/edit/winners', icon: 'winners', desc: 'Winners hall header & claim guide' },
  { key: 'intro', label: 'Intro Sign-In', route: '/admin/edit/intro', icon: 'intro', desc: 'Welcome gate shown before sign-in' },
  { key: 'global', label: 'Header & Footer', route: '/admin/edit/home', icon: 'global', desc: 'Quick links, logo & announcement bar' },
];

export const PAGE_LINK_OPTIONS = [
  { label: 'Home', value: '/' },
  { label: 'Arena', value: '/tournaments' },
  { label: 'All Events', value: '/events' },
  { label: 'Creative Contests', value: '/contest' },
  { label: 'Zeno Bot', value: '/zeno' },
  { label: 'Leaderboard', value: '/leaderboard' },
  { label: 'About & Staff', value: '/about' },
  { label: 'Rules', value: '/rules' },
  { label: 'Winners', value: '/winners' },
  { label: 'Frame Studio', value: '/tournaments#frame-creation' },
  { label: 'Support & Forms', value: '/about#forms' },
];

export function PagesNavSheet({
  currentPageKey,
  onClose,
}: {
  currentPageKey: EditablePageKey;
  onClose: () => void;
}) {
  const navigate = useNavigate();
  const { openSheet } = useVisualCms();

  return (
    <>
      <div className={styles.sheetBody}>
        <p className={styles.fieldHelp}>Tap any page to jump straight into editing it. Your draft edits are kept automatically.</p>
        <div className={styles.chipGrid}>
          {EDITOR_PAGES.map((p) => (
            <button
              key={p.key}
              type="button"
              className={`${styles.tileChoice} ${currentPageKey === p.key ? styles.tileChoiceActive : ''}`}
              onClick={() => {
                if (p.key === 'global') {
                  openSheet({ kind: 'branding', pageKey: 'global', label: 'Header, Logo & Footer' });
                  return;
                }
                navigate(p.route);
                onClose();
              }}
            >
              <span className={styles.tileIconBadge}>
                <CmsIcon name={p.icon} size={17} />
              </span>
              <span className={styles.listRowTitle}>{p.label}</span>
              <span className={styles.listRowSub}>{p.desc}</span>
            </button>
          ))}
        </div>
      </div>
      <div className={styles.sheetFooter}>
        <button type="button" className={`${styles.btn} ${styles.btnSecondary} ${styles.btnGrow}`} onClick={onClose}>
          Close
        </button>
      </div>
    </>
  );
}

export function SectionsOrganizerSheet({
  pageKey,
  onClose,
}: {
  pageKey: EditablePageKey;
  onClose: () => void;
}) {
  const { draftSite, updateDraft, openSheet } = useVisualCms();
  const [dragIdx, setDragIdx] = useState<number | null>(null);
  const sections = draftSite.pageSections[pageKey] ?? [];

  const move = (from: number, to: number) => {
    if (to < 0 || to >= sections.length || from === to) return;
    updateDraft((d) => {
      const list = d.pageSections[pageKey];
      const [item] = list.splice(from, 1);
      list.splice(to, 0, item);
      return d;
    }, 'Updated section order');
  };

  const setVisibility = (id: string, vis: SectionVisibility) => {
    updateDraft((d) => {
      const target = d.pageSections[pageKey].find((s) => s.id === id);
      if (target) target.visibility = vis;
      return d;
    }, 'Updated section visibility');
  };

  const removeSection = (sec: PageSectionConfig) => {
    if (!window.confirm(`Remove "${sec.label}" from this page? You can press Undo to bring it back.`)) return;
    updateDraft((d) => {
      d.pageSections[pageKey] = d.pageSections[pageKey].filter((s) => s.id !== sec.id);
      return d;
    }, `Removed "${sec.label}"`);
  };

  const onDropRow = (e: DragEvent<HTMLDivElement>, targetIdx: number) => {
    e.preventDefault();
    if (dragIdx !== null && dragIdx !== targetIdx) {
      move(dragIdx, targetIdx);
    }
    setDragIdx(null);
  };

  return (
    <>
      <div className={styles.sheetBody}>
        <p className={styles.fieldHelp}>
          Drag sections or use ↑ / ↓ buttons to rearrange the page. Hide any section without deleting its content.
        </p>

        {sections.map((sec, idx) => (
          <div
            key={sec.id}
            className={styles.cardBox}
            draggable
            onDragStart={() => setDragIdx(idx)}
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => onDropRow(e, idx)}
          >
            <div className={styles.listRow} style={{ padding: 0, border: 'none', background: 'transparent' }}>
              <div className={styles.listRowMain}>
                <span className={styles.listRowTitle}>
                  {idx + 1}. {sec.label}
                </span>
                <span className={styles.listRowSub}>
                  {sec.visibility === 'hidden'
                    ? 'Hidden from visitors'
                    : sec.visibility === 'desktop'
                      ? 'Desktop only'
                      : sec.visibility === 'mobile'
                        ? 'Phone only'
                        : 'Visible everywhere'}
                </span>
              </div>
              <div className={styles.btnRow} style={{ gap: 4 }}>
                <button type="button" className={styles.miniBtn} aria-label="Move up" disabled={idx === 0} onClick={() => move(idx, idx - 1)}>
                  <CmsIcon name="arrowUp" size={13} />
                </button>
                <button
                  type="button"
                  className={styles.miniBtn}
                  aria-label="Move down"
                  disabled={idx === sections.length - 1}
                  onClick={() => move(idx, idx + 1)}
                >
                  <CmsIcon name="arrowDown" size={13} />
                </button>
              </div>
            </div>

            <div className={styles.btnRow}>
              <select
                className={styles.select}
                style={{ flex: 1, minHeight: 36, padding: '6px 8px', fontSize: 13 }}
                value={sec.visibility}
                onChange={(e) => setVisibility(sec.id, e.target.value as SectionVisibility)}
              >
                <option value="all">Show Everywhere</option>
                <option value="desktop">PC Only</option>
                <option value="mobile">Phone Only</option>
                <option value="hidden">Hidden</option>
              </select>
              {sec.type.startsWith('custom-') && (
                <>
                  <button
                    type="button"
                    className={`${styles.miniBtn} ${styles.miniBtnPrimary}`}
                    onClick={() => openSheet({ kind: 'custom-section', pageKey, id: sec.id, label: sec.label })}
                  >
                    <CmsIcon name="pencil" size={12} /> Edit
                  </button>
                  <button
                    type="button"
                    className={`${styles.miniBtn} ${styles.miniBtnDanger}`}
                    aria-label="Remove section"
                    onClick={() => removeSection(sec)}
                  >
                    <CmsIcon name="trash" size={12} />
                  </button>
                </>
              )}
            </div>
          </div>
        ))}

        <button
          type="button"
          className={`${styles.btn} ${styles.btnPrimary}`}
          onClick={() => openSheet({ kind: 'add-section', pageKey, id: String(sections.length), label: 'Add Section' })}
        >
          + Add New Section to This Page
        </button>
      </div>

      <div className={styles.sheetFooter}>
        <button type="button" className={`${styles.btn} ${styles.btnPrimary} ${styles.btnGrow}`} onClick={onClose}>
          Done
        </button>
      </div>
    </>
  );
}

const SECTION_LIBRARY: Array<{ kind: CustomBlockKind; icon: CmsIconName; title: string; desc: string }> = [
  { kind: 'custom-banner', icon: 'media', title: 'Banner Block', desc: 'Headline, image & call-to-action button' },
  { kind: 'custom-text', icon: 'sections', title: 'Text Block', desc: 'Title & formatted announcement text' },
  { kind: 'custom-image-text', icon: 'brand', title: 'Image + Text', desc: 'Artwork beside story & button' },
  { kind: 'custom-cards', icon: 'events', title: 'Feature Cards', desc: 'Multi-card grid for highlights' },
  { kind: 'custom-cta', icon: 'link', title: 'Button Group', desc: 'Centered buttons linking to pages' },
  { kind: 'custom-gallery', icon: 'media', title: 'Image Gallery', desc: 'Showcase artwork or screenshots' },
  { kind: 'custom-announcement', icon: 'rules', title: 'Notice Strip', desc: 'Highlight an alert or giveaway' },
  { kind: 'custom-divider', icon: 'expand', title: 'Divider Line', desc: 'Glowing accent separator' },
  { kind: 'custom-spacer', icon: 'arrowDown', title: 'Spacer', desc: 'Clean breathing room' },
];

export function AddSectionSheet({
  pageKey,
  insertIndex,
  onClose,
}: {
  pageKey: EditablePageKey;
  insertIndex?: number;
  onClose: () => void;
}) {
  const { draftSite, updateDraft, openSheet } = useVisualCms();

  const handleAdd = (kind: CustomBlockKind) => {
    const list = draftSite.pageSections[pageKey] ?? [];
    const sec = createCustomSection(kind, list.length + 1);
    const idx =
      insertIndex !== undefined && insertIndex >= 0 && insertIndex <= list.length ? insertIndex : list.length;

    updateDraft((d) => {
      d.pageSections[pageKey].splice(idx, 0, sec);
      return d;
    }, `Added "${sec.label}"`);

    openSheet({ kind: 'custom-section', pageKey, id: sec.id, label: `Edit ${sec.label}` });
  };

  return (
    <>
      <div className={styles.sheetBody}>
        <p className={styles.fieldHelp}>Choose a section block to add right onto this page. You can customize it right away.</p>
        <div className={styles.chipGrid}>
          {SECTION_LIBRARY.map((item) => (
            <button key={item.kind} type="button" className={styles.tileChoice} onClick={() => handleAdd(item.kind)}>
              <span className={styles.tileIconBadge}>
                <CmsIcon name={item.icon} size={17} />
              </span>
              <span className={styles.listRowTitle}>{item.title}</span>
              <span className={styles.listRowSub}>{item.desc}</span>
            </button>
          ))}
        </div>
      </div>
      <div className={styles.sheetFooter}>
        <button type="button" className={`${styles.btn} ${styles.btnSecondary} ${styles.btnGrow}`} onClick={onClose}>
          Cancel
        </button>
      </div>
    </>
  );
}

export function BannerCarouselEditorSheet({
  initialSlideId,
  onClose,
}: {
  initialSlideId?: string;
  onClose: () => void;
}) {
  const { user } = useAuth();
  const { draftSite, updateDraft } = useVisualCms();
  const [slides, setSlides] = useState<BannerSlideConfig[]>(() => structuredClone(draftSite.home.banners));
  const [autoplay, setAutoplay] = useState(draftSite.home.carouselAutoplay);
  const [intervalSec, setIntervalSec] = useState(Math.round((draftSite.home.carouselIntervalMs || 5000) / 1000));
  const [selectedId, setSelectedId] = useState<string>(initialSlideId || slides[0]?.id || '');
  const [separateMobile, setSeparateMobile] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  const selected = slides.find((s) => s.id === selectedId) ?? slides[0] ?? null;

  const updateSlide = (id: string, patch: Partial<BannerSlideConfig>) => {
    setSlides((prev) => prev.map((s) => (s.id === id ? { ...s, ...patch } : s)));
  };

  const addSlide = () => {
    const newSlide: BannerSlideConfig = {
      id: `banner-${Date.now().toString(36)}`,
      label: 'New Community Banner',
      desktopSrc: '/banners/banner-novablaze.webp',
      mobileSrc: '/banners/banner-novablaze-sm.webp',
      fit: 'cover',
    };
    setSlides((prev) => [...prev, newSlide]);
    setSelectedId(newSlide.id);
  };

  const duplicateSlide = (slide: BannerSlideConfig) => {
    const copy: BannerSlideConfig = {
      ...structuredClone(slide),
      id: `banner-${Date.now().toString(36)}`,
      label: `${slide.label} (Copy)`,
    };
    setSlides((prev) => [...prev, copy]);
    setSelectedId(copy.id);
  };

  const moveSlide = (id: string, delta: -1 | 1) => {
    setSlides((prev) => {
      const idx = prev.findIndex((s) => s.id === id);
      const nextIdx = idx + delta;
      if (idx < 0 || nextIdx < 0 || nextIdx >= prev.length) return prev;
      const copy = [...prev];
      const [moved] = copy.splice(idx, 1);
      copy.splice(nextIdx, 0, moved);
      return copy;
    });
  };

  const removeSlide = (id: string) => {
    const next = slides.filter((s) => s.id !== id);
    setSlides(next);
    if (selectedId === id) setSelectedId(next[0]?.id || '');
  };

  const handleApply = () => {
    for (const s of slides) {
      if (s.clickUrl) {
        const chk = sanitizeSafeUrl(s.clickUrl);
        if (!chk.valid) {
          setErr(`Invalid link on "${s.label}": ${chk.reason}`);
          return;
        }
      }
    }
    updateDraft((d) => {
      d.home.banners = slides;
      d.home.carouselAutoplay = autoplay;
      d.home.carouselIntervalMs = Math.max(2000, Math.min(20000, intervalSec * 1000));
      return d;
    }, 'Updated Home banner slides');
    onClose();
  };

  return (
    <>
      <div className={styles.sheetBody}>
        {err && <div className={styles.bannerErr}>{err}</div>}

        <div className={styles.listRow} style={{ padding: 0, border: 'none', background: 'transparent' }}>
          <span className={styles.fieldLabel}>BANNER SLIDES ({slides.length})</span>
          <button type="button" className={`${styles.miniBtn} ${styles.miniBtnPrimary}`} onClick={addSlide}>
            + Add Slide
          </button>
        </div>

        {slides.length === 0 ? (
          <div className={styles.bannerInfo}>All banners removed. Tap + Add Slide anytime to add a new banner.</div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {slides.map((s, idx) => (
              <div
                key={s.id}
                className={`${styles.listRow} ${selected?.id === s.id ? styles.tileChoiceActive : ''}`}
              >
                <button
                  type="button"
                  style={{ display: 'flex', alignItems: 'center', gap: 10, flex: 1, minWidth: 0, textAlign: 'left' }}
                  onClick={() => setSelectedId(s.id)}
                >
                  {s.desktopSrc && (
                    <img
                      src={s.desktopSrc}
                      alt={s.label}
                      style={{ width: 56, height: 32, objectFit: 'cover', borderRadius: 6, flexShrink: 0 }}
                    />
                  )}
                  <div className={styles.listRowMain}>
                    <span className={styles.listRowTitle}>
                      {idx + 1}. {s.label}
                    </span>
                    <span className={styles.listRowSub}>{s.hidden ? 'Hidden' : 'Visible'}</span>
                  </div>
                </button>
                <div className={styles.btnRow} style={{ gap: 4 }}>
                  <button type="button" className={styles.miniBtn} aria-label="Move slide up" disabled={idx === 0} onClick={() => moveSlide(s.id, -1)}>
                    <CmsIcon name="arrowUp" size={13} />
                  </button>
                  <button
                    type="button"
                    className={styles.miniBtn}
                    aria-label="Move slide down"
                    disabled={idx === slides.length - 1}
                    onClick={() => moveSlide(s.id, 1)}
                  >
                    <CmsIcon name="arrowDown" size={13} />
                  </button>
                  <button type="button" className={`${styles.miniBtn} ${styles.miniBtnDanger}`} aria-label="Delete slide" onClick={() => removeSlide(s.id)}>
                    <CmsIcon name="trash" size={13} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        {selected && (
          <div className={styles.cardBox} style={{ borderColor: 'var(--gold)' }}>
            <div className={styles.listRow} style={{ padding: 0, border: 'none', background: 'transparent' }}>
              <span className={styles.fieldLabel}>EDITING SLIDE</span>
              <button type="button" className={styles.miniBtn} onClick={() => duplicateSlide(selected)}>
                Duplicate Slide
              </button>
            </div>

            <div className={styles.field}>
              <label className={styles.fieldLabel}>Banner Label / Description</label>
              <input
                className={styles.input}
                value={selected.label}
                onChange={(e) => updateSlide(selected.id, { label: e.target.value })}
              />
            </div>

            <VisualImageEditor
              label={separateMobile ? 'Desktop Banner Image' : 'Banner Image (All Devices)'}
              recommendedText="Wide banner (recommended 16:6 or 1200×420). Auto-converted to WebP."
              value={selected.desktopSrc}
              altText={selected.label}
              focalX={selected.focalX ?? 50}
              focalY={selected.focalY ?? 50}
              fit={selected.fit ?? 'cover'}
              aspect="banner"
              adminUserId={user?.id || 'admin'}
              category="banners"
              onChange={(url, opts) => {
                updateSlide(selected.id, {
                  desktopSrc: url,
                  ...(separateMobile ? {} : { mobileSrc: url }),
                });
                if (opts?.replaceEverywhere && opts.oldUrl) {
                  updateDraft((d) => replaceMediaUrlEverywhere(d, opts.oldUrl!, url));
                }
              }}
              onMetaChange={(meta) =>
                updateSlide(selected.id, {
                  ...(meta.altText !== undefined ? { label: meta.altText } : {}),
                  ...(meta.focalX !== undefined ? { focalX: meta.focalX } : {}),
                  ...(meta.focalY !== undefined ? { focalY: meta.focalY } : {}),
                  ...(meta.fit !== undefined ? { fit: meta.fit } : {}),
                })
              }
            />

            <label className={styles.toggleRow}>
              <span>Use a separate phone banner image</span>
              <input
                type="checkbox"
                checked={separateMobile}
                onChange={(e) => setSeparateMobile(e.target.checked)}
              />
            </label>

            {separateMobile && (
              <VisualImageEditor
                label="Phone Banner Image"
                recommendedText="Optimized for narrow phone screens."
                value={selected.mobileSrc}
                aspect="banner"
                adminUserId={user?.id || 'admin'}
                category="banners"
                maxDimension={1080}
                allowReplaceEverywhere={false}
                onChange={(url) => updateSlide(selected.id, { mobileSrc: url })}
              />
            )}

            <div className={styles.field}>
              <label className={styles.fieldLabel}>Optional Click Destination</label>
              <select
                className={styles.select}
                value={PAGE_LINK_OPTIONS.some((o) => o.value === selected.clickUrl) ? selected.clickUrl : ''}
                onChange={(e) => updateSlide(selected.id, { clickUrl: e.target.value })}
              >
                <option value="">No click link (display only)</option>
                {PAGE_LINK_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>
          </div>
        )}

        <details>
          <summary className={styles.advancedSummary}>▸ Autoplay &amp; Slide Timing</summary>
          <div className={styles.cardBox} style={{ marginTop: 8 }}>
            <label className={styles.toggleRow}>
              <span>Auto-advance banners</span>
              <input type="checkbox" checked={autoplay} onChange={(e) => setAutoplay(e.target.checked)} />
            </label>
            <div className={styles.field}>
              <label className={styles.fieldLabel}>Seconds Per Slide ({intervalSec}s)</label>
              <input
                type="range"
                min={2}
                max={15}
                value={intervalSec}
                onChange={(e) => setIntervalSec(Number(e.target.value))}
              />
            </div>
          </div>
        </details>
      </div>

      <div className={styles.sheetFooter}>
        <button type="button" className={`${styles.btn} ${styles.btnSecondary} ${styles.btnGrow}`} onClick={onClose}>
          Cancel
        </button>
        <button type="button" className={`${styles.btn} ${styles.btnPrimary} ${styles.btnGrow}`} onClick={handleApply}>
          Apply Changes
        </button>
      </div>
    </>
  );
}

export function EventEditorSheet({
  eventId,
  onClose,
}: {
  eventId?: string;
  onClose: () => void;
}) {
  const { user } = useAuth();
  const navigate = useNavigate();
  const { draftSite, updateDraft } = useVisualCms();

  const existing = eventId ? draftSite.events.find((e) => e.id === eventId) : undefined;
  const isNew = !existing;

  const [form, setForm] = useState<ManagedEventItem>(() =>
    existing
      ? structuredClone(existing)
      : {
          id: `event-${Date.now().toString(36)}`,
          slug: '',
          previousSlugs: [],
          title: '',
          schedule: 'UPCOMING',
          date: 'To Be Announced',
          timings: 'TBA',
          duration: 'TBA',
          prizePool: '',
          prizeBreakdown: [],
          theme: '',
          organizer: 'NOVA BLAZE Staff',
          sponsor: '',
          requirements: 'Open to Nova Blaze Plato Members',
          about: '',
          highlights: [],
          category: 'themed',
          status: 'UPCOMING',
          image: '',
          slotsLeft: null,
          slotsTotal: 64,
          slotsFilledRatio: 0,
          statusNote: 'UPCOMING',
          ctaLabel: 'DETAILS',
          emblem: 'bolt',
          registered: false,
          featured: false,
          hidden: false,
          archived: false,
          displayOrder: 0,
          imageFocalX: 50,
          imageFocalY: 50,
          imageFit: 'cover',
        },
  );
  const [highlightsText, setHighlightsText] = useState((form.highlights ?? []).join('\n'));
  const [breakdownText, setBreakdownText] = useState((form.prizeBreakdown ?? []).join('\n'));
  const [err, setErr] = useState<string | null>(null);

  const handleApply = () => {
    if (!form.title.trim()) {
      setErr('Please enter an event name.');
      return;
    }
    const cleanSlug = (form.slug.trim() || form.title.trim())
      .toLowerCase()
      .replace(/[^a-z0-9-]+/g, '-')
      .replace(/^-+|-+$/g, '') || form.id;

    const prevSlugs = new Set(form.previousSlugs ?? []);
    if (existing && existing.slug && existing.slug !== cleanSlug) {
      prevSlugs.add(existing.slug);
    }

    const updated: ManagedEventItem = {
      ...form,
      title: sanitizePlainOrRichText(form.title.trim()),
      slug: cleanSlug,
      previousSlugs: Array.from(prevSlugs),
      about: sanitizePlainOrRichText(form.about),
      requirements: sanitizePlainOrRichText(form.requirements),
      highlights: highlightsText
        .split('\n')
        .map((l) => l.trim())
        .filter(Boolean),
      prizeBreakdown: breakdownText
        .split('\n')
        .map((l) => l.trim())
        .filter(Boolean),
    };

    updateDraft((d) => {
      if (isNew) {
        d.events.unshift(updated);
      } else {
        d.events = d.events.map((ev) => (ev.id === updated.id ? updated : ev));
      }
      if (updated.featured) {
        d.home.featuredEventId = updated.id;
      }
      return d;
    }, isNew ? `Added event "${updated.title}"` : `Updated "${updated.title}"`);
    onClose();
  };

  const handleDuplicate = () => {
    const copy: ManagedEventItem = {
      ...structuredClone(form),
      id: `event-${Date.now().toString(36)}`,
      slug: `${form.slug || form.id}-copy`,
      title: `${form.title} (Copy)`,
      status: 'COMING SOON',
      featured: false,
    };
    updateDraft((d) => {
      d.events.unshift(copy);
      return d;
    }, `Duplicated "${form.title}"`);
    onClose();
  };

  const handleArchiveOrRemove = (mode: 'hide' | 'archive') => {
    const msg =
      mode === 'archive'
        ? `Archive "${form.title}"? Visitors will no longer see it, while past registrations & winner records remain safely preserved.`
        : `Hide "${form.title}" from visitors? You can show it again anytime.`;
    if (!window.confirm(msg)) return;
    updateDraft((d) => {
      d.events = d.events.map((ev) =>
        ev.id === form.id ? { ...ev, ...(mode === 'archive' ? { archived: true } : { hidden: !ev.hidden }) } : ev,
      );
      return d;
    }, mode === 'archive' ? `Archived "${form.title}"` : `Updated visibility for "${form.title}"`);
    onClose();
  };

  return (
    <>
      <div className={styles.sheetBody}>
        {err && <div className={styles.bannerErr}>{err}</div>}

        <VisualImageEditor
          label="Event Banner / Poster"
          recommendedText="Landscape 16:9 poster recommended. Auto-converted to WebP."
          value={form.image ?? ''}
          previousValue={existing?.image}
          altText={form.title}
          focalX={form.imageFocalX ?? 50}
          focalY={form.imageFocalY ?? 50}
          fit={form.imageFit ?? 'cover'}
          aspect="card"
          adminUserId={user?.id || 'admin'}
          category="events"
          onChange={(url, opts) => {
            setForm((p) => ({ ...p, image: url }));
            if (opts?.replaceEverywhere && opts.oldUrl) {
              updateDraft((d) => replaceMediaUrlEverywhere(d, opts.oldUrl!, url));
            }
          }}
          onMetaChange={(meta) =>
            setForm((p) => ({
              ...p,
              ...(meta.focalX !== undefined ? { imageFocalX: meta.focalX } : {}),
              ...(meta.focalY !== undefined ? { imageFocalY: meta.focalY } : {}),
              ...(meta.fit !== undefined ? { imageFit: meta.fit } : {}),
            }))
          }
        />

        <div className={styles.field}>
          <label className={styles.fieldLabel} htmlFor="visual-ev-name">Event Name *</label>
          <input
            id="visual-ev-name"
            className={styles.input}
            value={form.title}
            placeholder="e.g. NOVA BLAZE SUMMER CUP"
            onChange={(e) => setForm({ ...form, title: e.target.value })}
          />
        </div>

        <div className={styles.row2}>
          <div className={styles.field}>
            <label className={styles.fieldLabel}>Category</label>
            <select
              className={styles.select}
              value={form.category}
              onChange={(e) => setForm({ ...form, category: e.target.value as 'bday' | 'themed' })}
            >
              <option value="bday">Birthday Event</option>
              <option value="themed">Themed Event</option>
            </select>
          </div>
          <div className={styles.field}>
            <label className={styles.fieldLabel}>Status</label>
            <select
              className={styles.select}
              value={form.status}
              onChange={(e) => setForm({ ...form, status: e.target.value as ManagedEventItem['status'] })}
            >
              <option value="LIVE">LIVE</option>
              <option value="UPCOMING">UPCOMING</option>
              <option value="COMING SOON">COMING SOON</option>
              <option value="OVER">OVER</option>
            </select>
          </div>
        </div>

        <div className={styles.row2}>
          <div className={styles.field}>
            <label className={styles.fieldLabel}>Card Date Label</label>
            <input
              className={styles.input}
              value={form.schedule}
              placeholder="NOV 29, 2026"
              onChange={(e) => setForm({ ...form, schedule: e.target.value })}
            />
          </div>
          <div className={styles.field}>
            <label className={styles.fieldLabel}>Prize Pool</label>
            <input
              className={styles.input}
              value={form.prizePool}
              placeholder="500 PIPS"
              onChange={(e) => setForm({ ...form, prizePool: e.target.value })}
            />
          </div>
        </div>

        <div className={styles.field}>
          <label className={styles.fieldLabel}>Description</label>
          <textarea
            className={styles.textarea}
            value={form.about}
            placeholder="Describe what makes this event fun..."
            onChange={(e) => setForm({ ...form, about: e.target.value })}
          />
        </div>

        <details>
          <summary className={styles.advancedSummary}>▸ Schedule, Rules, Highlights, Organizer &amp; Visibility</summary>
          <div className={styles.cardBox} style={{ marginTop: 8 }}>
            <div className={styles.row2}>
              <div className={styles.field}>
                <label className={styles.fieldLabel}>Full Date</label>
                <input className={styles.input} value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} />
              </div>
              <div className={styles.field}>
                <label className={styles.fieldLabel}>Start Time</label>
                <input className={styles.input} value={form.timings} onChange={(e) => setForm({ ...form, timings: e.target.value })} />
              </div>
            </div>
            <div className={styles.row2}>
              <div className={styles.field}>
                <label className={styles.fieldLabel}>Duration</label>
                <input className={styles.input} value={form.duration} onChange={(e) => setForm({ ...form, duration: e.target.value })} />
              </div>
              <div className={styles.field}>
                <label className={styles.fieldLabel}>Game / Theme</label>
                <input className={styles.input} value={form.theme ?? ''} onChange={(e) => setForm({ ...form, theme: e.target.value })} />
              </div>
            </div>
            <div className={styles.row2}>
              <div className={styles.field}>
                <label className={styles.fieldLabel}>Organizer</label>
                <input className={styles.input} value={form.organizer ?? ''} onChange={(e) => setForm({ ...form, organizer: e.target.value })} />
              </div>
              <div className={styles.field}>
                <label className={styles.fieldLabel}>Sponsor (Optional)</label>
                <input className={styles.input} value={form.sponsor ?? ''} onChange={(e) => setForm({ ...form, sponsor: e.target.value })} />
              </div>
            </div>
            <div className={styles.field}>
              <label className={styles.fieldLabel}>Eligibility &amp; Requirements</label>
              <input className={styles.input} value={form.requirements} onChange={(e) => setForm({ ...form, requirements: e.target.value })} />
            </div>
            <div className={styles.field}>
              <label className={styles.fieldLabel}>Prize Breakdown (one item per line)</label>
              <textarea className={styles.textarea} value={breakdownText} onChange={(e) => setBreakdownText(e.target.value)} />
            </div>
            <div className={styles.field}>
              <label className={styles.fieldLabel}>Highlights (one item per line)</label>
              <textarea className={styles.textarea} value={highlightsText} onChange={(e) => setHighlightsText(e.target.value)} />
            </div>
            <label className={styles.toggleRow}>
              <span>Feature this event in the wide Home banner</span>
              <input
                type="checkbox"
                checked={Boolean(form.featured)}
                onChange={(e) => setForm({ ...form, featured: e.target.checked })}
              />
            </label>
            <label className={styles.toggleRow}>
              <span>Hide from visitors (keep saved in draft)</span>
              <input
                type="checkbox"
                checked={Boolean(form.hidden)}
                onChange={(e) => setForm({ ...form, hidden: e.target.checked })}
              />
            </label>
          </div>
        </details>

        {!isNew && (
          <div className={styles.cardBox}>
            <span className={styles.fieldLabel}>QUICK ACTIONS</span>
            <div className={styles.btnRow}>
              <button
                type="button"
                className={`${styles.miniBtn}`}
                onClick={() => {
                  onClose();
                  navigate('/admin/manage?section=events');
                }}
              >
                Manage Registrations
              </button>
              <button
                type="button"
                className={`${styles.miniBtn}`}
                onClick={() => {
                  onClose();
                  navigate('/admin/manage?section=rewards');
                }}
              >
                Publish Winners
              </button>
              <button type="button" className={styles.miniBtn} onClick={handleDuplicate}>
                Duplicate
              </button>
              <button
                type="button"
                className={`${styles.miniBtn} ${styles.miniBtnDanger}`}
                onClick={() => handleArchiveOrRemove('archive')}
              >
                Archive Event
              </button>
            </div>
          </div>
        )}
      </div>

      <div className={styles.sheetFooter}>
        <button type="button" className={`${styles.btn} ${styles.btnSecondary} ${styles.btnGrow}`} onClick={onClose}>
          Cancel
        </button>
        <button type="button" className={`${styles.btn} ${styles.btnPrimary} ${styles.btnGrow}`} onClick={handleApply}>
          {isNew ? 'Add Event' : 'Apply Changes'}
        </button>
      </div>
    </>
  );
}

export function CustomSectionEditorSheet({
  pageKey,
  sectionId,
  onClose,
}: {
  pageKey: EditablePageKey;
  sectionId: string;
  onClose: () => void;
}) {
  const { user } = useAuth();
  const { draftSite, updateDraft } = useVisualCms();
  const section = draftSite.pageSections[pageKey]?.find((s) => s.id === sectionId);
  const [label, setLabel] = useState(section?.label ?? 'Custom Section');
  const [custom, setCustom] = useState(() => structuredClone(section?.custom ?? {}));

  if (!section) return null;

  const handleApply = () => {
    updateDraft((d) => {
      const target = d.pageSections[pageKey].find((s) => s.id === sectionId);
      if (target) {
        target.label = label.trim() || target.label;
        target.custom = custom;
      }
      return d;
    }, `Updated "${label}"`);
    onClose();
  };

  return (
    <>
      <div className={styles.sheetBody}>
        <div className={styles.field}>
          <label className={styles.fieldLabel}>Section Name (For Organizer)</label>
          <input className={styles.input} value={label} onChange={(e) => setLabel(e.target.value)} />
        </div>

        {section.type === 'custom-spacer' ? (
          <div className={styles.field}>
            <label className={styles.fieldLabel}>Spacer Height ({custom.heightPx ?? 32}px)</label>
            <input
              type="range"
              min={16}
              max={140}
              value={custom.heightPx ?? 32}
              onChange={(e) => setCustom({ ...custom, heightPx: Number(e.target.value) })}
            />
          </div>
        ) : section.type === 'custom-divider' ? (
          <p className={styles.fieldHelp}>Glowing NOVA BLAZE divider line between sections.</p>
        ) : (
          <>
            <div className={styles.field}>
              <label className={styles.fieldLabel}>Small Top Label</label>
              <input
                className={styles.input}
                value={custom.eyebrow ?? ''}
                onChange={(e) => setCustom({ ...custom, eyebrow: e.target.value })}
              />
            </div>
            <div className={styles.field}>
              <label className={styles.fieldLabel}>Heading</label>
              <input
                className={styles.input}
                value={custom.title ?? ''}
                onChange={(e) => setCustom({ ...custom, title: e.target.value })}
              />
            </div>
            <div className={styles.field}>
              <label className={styles.fieldLabel}>Text (supports **bold** and *italic*)</label>
              <textarea
                className={styles.textarea}
                value={custom.body ?? ''}
                onChange={(e) => setCustom({ ...custom, body: sanitizePlainOrRichText(e.target.value) })}
              />
            </div>

            {(section.type === 'custom-banner' || section.type === 'custom-image-text') && (
              <VisualImageEditor
                label="Section Image"
                value={custom.imageUrl ?? ''}
                aspect="banner"
                adminUserId={user?.id || 'admin'}
                category="general"
                onChange={(url) => setCustom({ ...custom, imageUrl: url })}
              />
            )}

            <div className={styles.row2}>
              <div className={styles.field}>
                <label className={styles.fieldLabel}>Button Label</label>
                <input
                  className={styles.input}
                  value={custom.buttonLabel ?? ''}
                  onChange={(e) => setCustom({ ...custom, buttonLabel: e.target.value })}
                />
              </div>
              <div className={styles.field}>
                <label className={styles.fieldLabel}>Button Page Link</label>
                <select
                  className={styles.select}
                  value={custom.buttonUrl ?? ''}
                  onChange={(e) => setCustom({ ...custom, buttonUrl: e.target.value })}
                >
                  <option value="">None</option>
                  {PAGE_LINK_OPTIONS.map((o) => (
                    <option key={o.value} value={o.value}>
                      {o.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </>
        )}
      </div>

      <div className={styles.sheetFooter}>
        <button type="button" className={`${styles.btn} ${styles.btnSecondary} ${styles.btnGrow}`} onClick={onClose}>
          Cancel
        </button>
        <button type="button" className={`${styles.btn} ${styles.btnPrimary} ${styles.btnGrow}`} onClick={handleApply}>
          Apply Changes
        </button>
      </div>
    </>
  );
}
