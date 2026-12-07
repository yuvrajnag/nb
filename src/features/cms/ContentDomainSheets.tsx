import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useVisualCms } from '../../context/VisualCmsContext';
import {
  sanitizePlainOrRichText,
  sanitizeSafeUrl,
  type ManagedContestItem,
  type ManagedFrameItem,
  type ManagedSponsorItem,
} from './siteModel';
import { PAGE_LINK_OPTIONS } from './PageLayoutSheets';
import { VisualImageEditor } from './VisualImageEditor';
import { CmsIcon } from './CmsIcons';
import styles from './VisualEditor.module.css';

export function HomeAboutEditorSheet({ onClose }: { onClose: () => void }) {
  const { draftSite, updateDraft } = useVisualCms();
  const [form, setForm] = useState({
    aboutSectionTitle: draftSite.home.aboutSectionTitle,
    aboutHeadline: draftSite.home.aboutHeadline,
    aboutLineOne: draftSite.home.aboutLineOne,
    aboutLineTwo: draftSite.home.aboutLineTwo,
    aboutCtaLabel: draftSite.home.aboutCtaLabel,
    aboutCtaUrl: draftSite.home.aboutCtaUrl,
    aboutSecondaryLabel: draftSite.home.aboutSecondaryLabel,
    aboutSecondaryUrl: draftSite.home.aboutSecondaryUrl,
  });

  const handleApply = () => {
    updateDraft((d) => {
      Object.assign(d.home, form);
      return d;
    }, 'Updated Home About section');
    onClose();
  };

  return (
    <>
      <div className={styles.sheetBody}>
        <div className={styles.field}>
          <label className={styles.fieldLabel}>Section Title</label>
          <input className={styles.input} value={form.aboutSectionTitle} onChange={(e) => setForm({ ...form, aboutSectionTitle: e.target.value })} />
        </div>
        <div className={styles.field}>
          <label className={styles.fieldLabel}>Main Headline</label>
          <input className={styles.input} value={form.aboutHeadline} onChange={(e) => setForm({ ...form, aboutHeadline: e.target.value })} />
        </div>
        <div className={styles.field}>
          <label className={styles.fieldLabel}>Community Description (Line 1)</label>
          <textarea className={styles.textarea} value={form.aboutLineOne} onChange={(e) => setForm({ ...form, aboutLineOne: sanitizePlainOrRichText(e.target.value) })} />
        </div>
        <div className={styles.field}>
          <label className={styles.fieldLabel}>Community Description (Line 2)</label>
          <textarea className={styles.textarea} value={form.aboutLineTwo} onChange={(e) => setForm({ ...form, aboutLineTwo: sanitizePlainOrRichText(e.target.value) })} />
        </div>
        <div className={styles.row2}>
          <div className={styles.field}>
            <label className={styles.fieldLabel}>Primary Button Text</label>
            <input className={styles.input} value={form.aboutCtaLabel} onChange={(e) => setForm({ ...form, aboutCtaLabel: e.target.value })} />
          </div>
          <div className={styles.field}>
            <label className={styles.fieldLabel}>Primary Button Page</label>
            <select className={styles.select} value={form.aboutCtaUrl} onChange={(e) => setForm({ ...form, aboutCtaUrl: e.target.value })}>
              {PAGE_LINK_OPTIONS.map((o) => (
                <option key={o.value} value={o.value}>{o.label}</option>
              ))}
            </select>
          </div>
        </div>
        <div className={styles.row2}>
          <div className={styles.field}>
            <label className={styles.fieldLabel}>Second Button Text</label>
            <input className={styles.input} value={form.aboutSecondaryLabel} onChange={(e) => setForm({ ...form, aboutSecondaryLabel: e.target.value })} />
          </div>
          <div className={styles.field}>
            <label className={styles.fieldLabel}>Second Button Page</label>
            <select className={styles.select} value={form.aboutSecondaryUrl} onChange={(e) => setForm({ ...form, aboutSecondaryUrl: e.target.value })}>
              {PAGE_LINK_OPTIONS.map((o) => (
                <option key={o.value} value={o.value}>{o.label}</option>
              ))}
            </select>
          </div>
        </div>
      </div>
      <div className={styles.sheetFooter}>
        <button type="button" className={`${styles.btn} ${styles.btnSecondary} ${styles.btnGrow}`} onClick={onClose}>Cancel</button>
        <button type="button" className={`${styles.btn} ${styles.btnPrimary} ${styles.btnGrow}`} onClick={handleApply}>Apply</button>
      </div>
    </>
  );
}

export function HomeThemeKitEditorSheet({ onClose }: { onClose: () => void }) {
  const { draftSite, updateDraft } = useVisualCms();
  const [form, setForm] = useState({
    themeSectionTitle: draftSite.home.themeSectionTitle,
    themeEyebrow: draftSite.home.themeEyebrow,
    themeHeadline: draftSite.home.themeHeadline,
    themeDescription: draftSite.home.themeDescription,
    themeBioTag: draftSite.home.themeBioTag,
    themeCopyBtnLabel: draftSite.home.themeCopyBtnLabel,
    themeFrameBtnLabel: draftSite.home.themeFrameBtnLabel,
  });

  const handleApply = () => {
    updateDraft((d) => {
      Object.assign(d.home, form);
      return d;
    }, 'Updated Community Theme section');
    onClose();
  };

  return (
    <>
      <div className={styles.sheetBody}>
        <div className={styles.field}>
          <label className={styles.fieldLabel}>Section Title</label>
          <input className={styles.input} value={form.themeSectionTitle} onChange={(e) => setForm({ ...form, themeSectionTitle: e.target.value })} />
        </div>
        <div className={styles.field}>
          <label className={styles.fieldLabel}>Top Eyebrow</label>
          <input className={styles.input} value={form.themeEyebrow} onChange={(e) => setForm({ ...form, themeEyebrow: e.target.value })} />
        </div>
        <div className={styles.field}>
          <label className={styles.fieldLabel}>Heading</label>
          <input className={styles.input} value={form.themeHeadline} onChange={(e) => setForm({ ...form, themeHeadline: e.target.value })} />
        </div>
        <div className={styles.field}>
          <label className={styles.fieldLabel}>Description</label>
          <textarea className={styles.textarea} value={form.themeDescription} onChange={(e) => setForm({ ...form, themeDescription: e.target.value })} />
        </div>
        <div className={styles.field}>
          <label className={styles.fieldLabel}>Plato Bio Tag (Copied by Members)</label>
          <input className={styles.input} value={form.themeBioTag} onChange={(e) => setForm({ ...form, themeBioTag: e.target.value })} />
        </div>
        <div className={styles.row2}>
          <div className={styles.field}>
            <label className={styles.fieldLabel}>Copy Button Label</label>
            <input className={styles.input} value={form.themeCopyBtnLabel} onChange={(e) => setForm({ ...form, themeCopyBtnLabel: e.target.value })} />
          </div>
          <div className={styles.field}>
            <label className={styles.fieldLabel}>Frame Button Label</label>
            <input className={styles.input} value={form.themeFrameBtnLabel} onChange={(e) => setForm({ ...form, themeFrameBtnLabel: e.target.value })} />
          </div>
        </div>
      </div>
      <div className={styles.sheetFooter}>
        <button type="button" className={`${styles.btn} ${styles.btnSecondary} ${styles.btnGrow}`} onClick={onClose}>Cancel</button>
        <button type="button" className={`${styles.btn} ${styles.btnPrimary} ${styles.btnGrow}`} onClick={handleApply}>Apply</button>
      </div>
    </>
  );
}

export function HomeUpdatesEditorSheet({ onClose }: { onClose: () => void }) {
  const { draftSite, updateDraft } = useVisualCms();
  const [title, setTitle] = useState(draftSite.home.updatesSectionTitle);
  const [items, setItems] = useState(() => structuredClone(draftSite.home.updates));

  const addItem = () => {
    setItems((prev) => [
      { id: `upd-${Date.now().toString(36)}`, badge: 'NEW', title: 'New Update', subtitle: 'Tap to edit details', destinationRoute: '/events' },
      ...prev,
    ]);
  };

  return (
    <>
      <div className={styles.sheetBody}>
        <div className={styles.field}>
          <label className={styles.fieldLabel}>Section Title</label>
          <input className={styles.input} value={title} onChange={(e) => setTitle(e.target.value)} />
        </div>
        <button type="button" className={`${styles.btn} ${styles.btnSecondary}`} onClick={addItem}>
          + Add Update Card
        </button>
        {items.map((item, idx) => (
          <div key={item.id} className={styles.cardBox}>
            <div className={styles.row2}>
              <input
                className={styles.input}
                value={item.badge}
                placeholder="Badge (NEW, LIVE)"
                onChange={(e) => setItems((p) => p.map((x, i) => (i === idx ? { ...x, badge: e.target.value } : x)))}
              />
              <select
                className={styles.select}
                value={item.destinationRoute ?? ''}
                onChange={(e) => setItems((p) => p.map((x, i) => (i === idx ? { ...x, destinationRoute: e.target.value || undefined } : x)))}
              >
                <option value="">No page link</option>
                {PAGE_LINK_OPTIONS.map((o) => (
                  <option key={o.value} value={o.value}>{o.label}</option>
                ))}
              </select>
            </div>
            <input
              className={styles.input}
              value={item.title}
              placeholder="Headline"
              onChange={(e) => setItems((p) => p.map((x, i) => (i === idx ? { ...x, title: e.target.value } : x)))}
            />
            <input
              className={styles.input}
              value={item.subtitle}
              placeholder="Subtitle"
              onChange={(e) => setItems((p) => p.map((x, i) => (i === idx ? { ...x, subtitle: e.target.value } : x)))}
            />
            <button
              type="button"
              className={`${styles.miniBtn} ${styles.miniBtnDanger}`}
              onClick={() => setItems((p) => p.filter((_, i) => i !== idx))}
            >
              Remove Update
            </button>
          </div>
        ))}
      </div>
      <div className={styles.sheetFooter}>
        <button type="button" className={`${styles.btn} ${styles.btnSecondary} ${styles.btnGrow}`} onClick={onClose}>Cancel</button>
        <button
          type="button"
          className={`${styles.btn} ${styles.btnPrimary} ${styles.btnGrow}`}
          onClick={() => {
            updateDraft((d) => {
              d.home.updatesSectionTitle = title;
              d.home.updates = items;
              return d;
            }, 'Updated Latest Updates');
            onClose();
          }}
        >
          Apply
        </button>
      </div>
    </>
  );
}

export function HomeFaqEditorSheet({ onClose }: { onClose: () => void }) {
  const { draftSite, updateDraft } = useVisualCms();
  const [faqTitle, setFaqTitle] = useState(draftSite.home.faqTitle);
  const [faqs, setFaqs] = useState(() => structuredClone(draftSite.home.faqs));

  const addFaq = () => {
    setFaqs((prev) => [
      ...prev,
      { id: `faq-${Date.now().toString(36)}`, tag: 'INFO', question: 'New Question?', answer: 'Write a clear answer here.' },
    ]);
  };

  return (
    <>
      <div className={styles.sheetBody}>
        <div className={styles.field}>
          <label className={styles.fieldLabel}>Section Title</label>
          <input className={styles.input} value={faqTitle} onChange={(e) => setFaqTitle(e.target.value)} />
        </div>
        <button type="button" className={`${styles.btn} ${styles.btnSecondary}`} onClick={addFaq}>
          + Add Question
        </button>
        {faqs.map((item, idx) => (
          <div key={item.id} className={styles.cardBox}>
            <div className={styles.row2}>
              <input
                className={styles.input}
                value={item.tag}
                placeholder="Tag"
                onChange={(e) => setFaqs((p) => p.map((x, i) => (i === idx ? { ...x, tag: e.target.value } : x)))}
              />
              <button
                type="button"
                className={`${styles.miniBtn} ${styles.miniBtnDanger}`}
                onClick={() => setFaqs((p) => p.filter((_, i) => i !== idx))}
              >
                Remove
              </button>
            </div>
            <input
              className={styles.input}
              value={item.question}
              placeholder="Question"
              onChange={(e) => setFaqs((p) => p.map((x, i) => (i === idx ? { ...x, question: e.target.value } : x)))}
            />
            <textarea
              className={styles.textarea}
              value={item.answer}
              placeholder="Answer"
              onChange={(e) => setFaqs((p) => p.map((x, i) => (i === idx ? { ...x, answer: sanitizePlainOrRichText(e.target.value) } : x)))}
            />
          </div>
        ))}
      </div>
      <div className={styles.sheetFooter}>
        <button type="button" className={`${styles.btn} ${styles.btnSecondary} ${styles.btnGrow}`} onClick={onClose}>Cancel</button>
        <button
          type="button"
          className={`${styles.btn} ${styles.btnPrimary} ${styles.btnGrow}`}
          onClick={() => {
            updateDraft((d) => {
              d.home.faqTitle = faqTitle;
              d.home.faqs = faqs;
              return d;
            }, 'Updated FAQs');
            onClose();
          }}
        >
          Apply
        </button>
      </div>
    </>
  );
}

export function FramesEditorSheet({ onClose }: { onClose: () => void }) {
  const { user } = useAuth();
  const { draftSite, updateDraft } = useVisualCms();
  const [frames, setFrames] = useState<ManagedFrameItem[]>(() => structuredClone(draftSite.frames));
  const [selectedId, setSelectedId] = useState<string>(frames[0]?.id ?? '');
  const [sectionTitle, setSectionTitle] = useState(draftSite.arena.framesTitle);
  const [sectionSub, setSectionSub] = useState(draftSite.arena.framesSubtitle);

  const selected = frames.find((f) => f.id === selectedId) ?? frames[0] ?? null;

  const addFrame = () => {
    const f: ManagedFrameItem = {
      id: `frame-${Date.now().toString(36)}`,
      name: 'NEW FRAME',
      src: '',
      category: 'Custom',
      sortOrder: frames.length + 1,
    };
    setFrames((p) => [...p, f]);
    setSelectedId(f.id);
  };

  const moveFrame = (id: string, delta: -1 | 1) => {
    setFrames((prev) => {
      const idx = prev.findIndex((x) => x.id === id);
      const next = idx + delta;
      if (idx < 0 || next < 0 || next >= prev.length) return prev;
      const copy = [...prev];
      const [item] = copy.splice(idx, 1);
      copy.splice(next, 0, item);
      return copy.map((x, i) => ({ ...x, sortOrder: i + 1 }));
    });
  };

  return (
    <>
      <div className={styles.sheetBody}>
        <div className={styles.field}>
          <label className={styles.fieldLabel}>Section Heading</label>
          <input className={styles.input} value={sectionTitle} onChange={(e) => setSectionTitle(e.target.value)} />
        </div>
        <div className={styles.field}>
          <label className={styles.fieldLabel}>Helper Subtitle</label>
          <input className={styles.input} value={sectionSub} onChange={(e) => setSectionSub(e.target.value)} />
        </div>

        <div className={styles.listRow} style={{ padding: 0, border: 'none', background: 'transparent' }}>
          <span className={styles.fieldLabel}>FRAME TEMPLATES ({frames.length})</span>
          <button type="button" className={`${styles.miniBtn} ${styles.miniBtnPrimary}`} onClick={addFrame}>
            + Add Frame
          </button>
        </div>

        {frames.map((f, idx) => (
          <div key={f.id} className={`${styles.listRow} ${selected?.id === f.id ? styles.tileChoiceActive : ''}`}>
            <button
              type="button"
              style={{ display: 'flex', alignItems: 'center', gap: 10, flex: 1, minWidth: 0, textAlign: 'left' }}
              onClick={() => setSelectedId(f.id)}
            >
              {f.src ? (
                <img src={f.src} alt={f.name} style={{ width: 38, height: 38, objectFit: 'contain', background: 'var(--bg)', borderRadius: 2 }} />
              ) : (
                <div style={{ width: 38, height: 38, background: 'var(--card-top1)', display: 'grid', placeItems: 'center', color: 'var(--gold)' }}>
                  <CmsIcon name="intro" size={16} />
                </div>
              )}
              <div className={styles.listRowMain}>
                <span className={styles.listRowTitle}>{f.name}</span>
                <span className={styles.listRowSub}>{f.hidden ? 'Hidden' : f.category}</span>
              </div>
            </button>
            <div className={styles.btnRow} style={{ gap: 4 }}>
              <button type="button" className={styles.miniBtn} aria-label="Move frame up" disabled={idx === 0} onClick={() => moveFrame(f.id, -1)}><CmsIcon name="arrowUp" size={13} /></button>
              <button type="button" className={styles.miniBtn} aria-label="Move frame down" disabled={idx === frames.length - 1} onClick={() => moveFrame(f.id, 1)}><CmsIcon name="arrowDown" size={13} /></button>
              <button type="button" className={`${styles.miniBtn} ${styles.miniBtnDanger}`} aria-label="Delete frame" onClick={() => setFrames((p) => p.filter((x) => x.id !== f.id))}><CmsIcon name="trash" size={13} /></button>
            </div>
          </div>
        ))}

        {selected && (
          <div className={styles.cardBox} style={{ borderColor: 'var(--gold)' }}>
            <span className={styles.fieldLabel}>EDITING FRAME: {selected.name}</span>
            <div className={styles.row2}>
              <input
                className={styles.input}
                value={selected.name}
                placeholder="Frame Name"
                onChange={(e) => setFrames((p) => p.map((x) => (x.id === selected.id ? { ...x, name: e.target.value } : x)))}
              />
              <input
                className={styles.input}
                value={selected.category}
                placeholder="Category"
                onChange={(e) => setFrames((p) => p.map((x) => (x.id === selected.id ? { ...x, category: e.target.value } : x)))}
              />
            </div>
            <VisualImageEditor
              label="Transparent Frame Artwork"
              recommendedText="Square 1254×1254 PNG or WebP with transparent center."
              value={selected.src}
              aspect="square"
              adminUserId={user?.id || 'admin'}
              category="frames"
              maxDimension={1254}
              onChange={(url) => setFrames((p) => p.map((x) => (x.id === selected.id ? { ...x, src: url } : x)))}
            />
            <label className={styles.toggleRow}>
              <span>Hide this frame from visitors</span>
              <input
                type="checkbox"
                checked={Boolean(selected.hidden)}
                onChange={(e) => setFrames((p) => p.map((x) => (x.id === selected.id ? { ...x, hidden: e.target.checked } : x)))}
              />
            </label>
          </div>
        )}
      </div>

      <div className={styles.sheetFooter}>
        <button type="button" className={`${styles.btn} ${styles.btnSecondary} ${styles.btnGrow}`} onClick={onClose}>Cancel</button>
        <button
          type="button"
          className={`${styles.btn} ${styles.btnPrimary} ${styles.btnGrow}`}
          onClick={() => {
            updateDraft((d) => {
              d.arena.framesTitle = sectionTitle;
              d.arena.framesSubtitle = sectionSub;
              d.frames = frames;
              return d;
            }, 'Updated Frame Studio');
            onClose();
          }}
        >
          Apply
        </button>
      </div>
    </>
  );
}

export function StaffEditorSheet({
  memberId,
  onClose,
}: {
  memberId?: string;
  onClose: () => void;
}) {
  const { user } = useAuth();
  const { draftSite, updateDraft } = useVisualCms();
  const [groups, setGroups] = useState(() => structuredClone(draftSite.about.staffGroups));
  const [selectedGroupId, setSelectedGroupId] = useState<string>(groups[0]?.id ?? 'FOUNDER');
  const [selectedMemberId, setSelectedMemberId] = useState(memberId ?? groups[0]?.members[0]?.id ?? '');

  // Find current member
  let currentGroup = groups.find((g) => g.members.some((m) => m.id === selectedMemberId));
  let currentMember = currentGroup?.members.find((m) => m.id === selectedMemberId);
  if (!currentGroup) {
    currentGroup = groups.find((g) => g.id === selectedGroupId) ?? groups[0];
    currentMember = currentGroup?.members[0];
  }

  const updateMember = (groupId: string, mId: string, patch: Record<string, unknown>) => {
    setGroups((prev) =>
      prev.map((g) =>
        g.id === groupId
          ? { ...g, members: g.members.map((m) => (m.id === mId ? { ...m, ...patch } : m)) }
          : g,
      ),
    );
  };

  const addStaffMember = () => {
    const newId = `st-${Date.now().toString(36)}`;
    const targetGid = currentGroup?.id ?? groups[0]?.id;
    setGroups((prev) =>
      prev.map((g) =>
        g.id === targetGid
          ? {
              ...g,
              members: [
                ...g.members,
                {
                  id: newId,
                  handle: '@NEWSTAFF',
                  initials: 'NS',
                  roleLabel: g.title,
                  tier: g.id,
                  bio: 'Community host and organizer.',
                },
              ],
            }
          : g,
      ),
    );
    setSelectedMemberId(newId);
  };

  const removeMember = (groupId: string, mId: string) => {
    if (!window.confirm('Remove this staff card from the About page?')) return;
    setGroups((prev) =>
      prev.map((g) => (g.id === groupId ? { ...g, members: g.members.filter((m) => m.id !== mId) } : g)),
    );
  };

  return (
    <>
      <div className={styles.sheetBody}>
        <div className={styles.bannerInfo}>
          Staff cards are display-only badges for the About page. Changing a title to OWNER or ADMIN never grants website editing permissions.
        </div>

        <div className={styles.row2}>
          <select
            className={styles.select}
            value={currentGroup?.id ?? ''}
            onChange={(e) => {
              setSelectedGroupId(e.target.value);
              const g = groups.find((x) => x.id === e.target.value);
              setSelectedMemberId(g?.members[0]?.id ?? '');
            }}
          >
            {groups.map((g) => (
              <option key={g.id} value={g.id}>
                {g.title} ({g.members.length})
              </option>
            ))}
          </select>
          <button type="button" className={`${styles.btn} ${styles.btnPrimary}`} onClick={addStaffMember}>
            + Add Staff Card
          </button>
        </div>

        {currentGroup && (
          <div className={styles.btnRow}>
            {currentGroup.members.map((m) => (
              <button
                key={m.id}
                type="button"
                className={`${styles.miniBtn} ${currentMember?.id === m.id ? styles.miniBtnPrimary : ''}`}
                onClick={() => setSelectedMemberId(m.id)}
              >
                {m.handle}
              </button>
            ))}
          </div>
        )}

        {currentGroup && currentMember && (
          <div className={styles.cardBox} style={{ borderColor: 'var(--gold)' }}>
            <div className={styles.field}>
              <label className={styles.fieldLabel}>Plato Handle / Name</label>
              <input
                className={styles.input}
                value={currentMember.handle}
                onChange={(e) => updateMember(currentGroup!.id, currentMember!.id, { handle: e.target.value })}
              />
            </div>
            <div className={styles.field}>
              <label className={styles.fieldLabel}>Public Role Label</label>
              <input
                className={styles.input}
                value={currentMember.roleLabel}
                onChange={(e) => updateMember(currentGroup!.id, currentMember!.id, { roleLabel: e.target.value })}
              />
            </div>
            <div className={styles.field}>
              <label className={styles.fieldLabel}>Bio / Description</label>
              <textarea
                className={styles.textarea}
                value={currentMember.bio ?? ''}
                onChange={(e) => updateMember(currentGroup!.id, currentMember!.id, { bio: e.target.value })}
              />
            </div>
            <VisualImageEditor
              label="Staff Avatar (Optional)"
              value={(currentMember as { avatarUrl?: string }).avatarUrl ?? ''}
              aspect="square"
              adminUserId={user?.id || 'admin'}
              category="sponsors"
              maxDimension={512}
              onChange={(url) => updateMember(currentGroup!.id, currentMember!.id, { avatarUrl: url })}
            />
            <button
              type="button"
              className={`${styles.btn} ${styles.btnDanger}`}
              onClick={() => removeMember(currentGroup!.id, currentMember!.id)}
            >
              Remove Staff Card
            </button>
          </div>
        )}
      </div>

      <div className={styles.sheetFooter}>
        <button type="button" className={`${styles.btn} ${styles.btnSecondary} ${styles.btnGrow}`} onClick={onClose}>Cancel</button>
        <button
          type="button"
          className={`${styles.btn} ${styles.btnPrimary} ${styles.btnGrow}`}
          onClick={() => {
            updateDraft((d) => {
              d.about.staffGroups = groups;
              return d;
            }, 'Updated Staff Directory');
            onClose();
          }}
        >
          Apply
        </button>
      </div>
    </>
  );
}

export function SponsorsEditorSheet({ onClose }: { onClose: () => void }) {
  const { user } = useAuth();
  const { draftSite, updateDraft } = useVisualCms();
  const [sponsors, setSponsors] = useState<ManagedSponsorItem[]>(() => structuredClone(draftSite.sponsors));

  const addSponsor = () => {
    setSponsors((p) => [
      ...p,
      { id: `sp-${Date.now().toString(36)}`, name: 'New Sponsor', subtitle: 'Official Community Partner', tier: 'partner', logoUrl: '', linkUrl: '' },
    ]);
  };

  return (
    <>
      <div className={styles.sheetBody}>
        <button type="button" className={`${styles.btn} ${styles.btnPrimary}`} onClick={addSponsor}>
          + Add Sponsor Card
        </button>
        {sponsors.length === 0 && <p className={styles.fieldHelp}>No sponsor cards added yet.</p>}
        {sponsors.map((sp, idx) => (
          <div key={sp.id} className={styles.cardBox}>
            <input
              className={styles.input}
              value={sp.name}
              placeholder="Sponsor Name"
              onChange={(e) => setSponsors((p) => p.map((x, i) => (i === idx ? { ...x, name: e.target.value } : x)))}
            />
            <input
              className={styles.input}
              value={sp.subtitle}
              placeholder="Tagline"
              onChange={(e) => setSponsors((p) => p.map((x, i) => (i === idx ? { ...x, subtitle: e.target.value } : x)))}
            />
            <VisualImageEditor
              label="Sponsor Logo"
              value={sp.logoUrl}
              aspect="square"
              adminUserId={user?.id || 'admin'}
              category="sponsors"
              maxDimension={512}
              onChange={(url) => setSponsors((p) => p.map((x, i) => (i === idx ? { ...x, logoUrl: url } : x)))}
            />
            <button
              type="button"
              className={`${styles.miniBtn} ${styles.miniBtnDanger}`}
              onClick={() => setSponsors((p) => p.filter((_, i) => i !== idx))}
            >
              Remove Sponsor
            </button>
          </div>
        ))}
      </div>
      <div className={styles.sheetFooter}>
        <button type="button" className={`${styles.btn} ${styles.btnSecondary} ${styles.btnGrow}`} onClick={onClose}>Cancel</button>
        <button
          type="button"
          className={`${styles.btn} ${styles.btnPrimary} ${styles.btnGrow}`}
          onClick={() => {
            updateDraft((d) => {
              d.sponsors = sponsors;
              return d;
            }, 'Updated Sponsors');
            onClose();
          }}
        >
          Apply
        </button>
      </div>
    </>
  );
}

export function AboutHeroEditorSheet({ onClose }: { onClose: () => void }) {
  const { draftSite, updateDraft } = useVisualCms();
  const [about, setAbout] = useState(() => structuredClone(draftSite.about));

  return (
    <>
      <div className={styles.sheetBody}>
        <div className={styles.field}>
          <label className={styles.fieldLabel}>Top Banner Tag</label>
          <input className={styles.input} value={about.bannerTag} onChange={(e) => setAbout({ ...about, bannerTag: e.target.value })} />
        </div>
        <div className={styles.row2}>
          <div className={styles.field}>
            <label className={styles.fieldLabel}>Title Line 1</label>
            <input className={styles.input} value={about.titlePrimary} onChange={(e) => setAbout({ ...about, titlePrimary: e.target.value })} />
          </div>
          <div className={styles.field}>
            <label className={styles.fieldLabel}>Title Accent</label>
            <input className={styles.input} value={about.titleAccent} onChange={(e) => setAbout({ ...about, titleAccent: e.target.value })} />
          </div>
        </div>
        <div className={styles.field}>
          <label className={styles.fieldLabel}>Subtitle</label>
          <input className={styles.input} value={about.subtitle} onChange={(e) => setAbout({ ...about, subtitle: e.target.value })} />
        </div>
        <div className={styles.field}>
          <label className={styles.fieldLabel}>Community Story Lead</label>
          <textarea className={styles.textarea} value={about.storyLead} onChange={(e) => setAbout({ ...about, storyLead: sanitizePlainOrRichText(e.target.value) })} />
        </div>
        <div className={styles.field}>
          <label className={styles.fieldLabel}>Community Story Body (Optional)</label>
          <textarea className={styles.textarea} value={about.storyBody ?? ''} onChange={(e) => setAbout({ ...about, storyBody: sanitizePlainOrRichText(e.target.value) })} />
        </div>
        {about.pillars.map((pil, idx) => (
          <div key={pil.code} className={styles.cardBox}>
            <span className={styles.fieldLabel}>PILLAR {pil.code}</span>
            <input
              className={styles.input}
              value={pil.title}
              onChange={(e) =>
                setAbout({
                  ...about,
                  pillars: about.pillars.map((p, i) => (i === idx ? { ...p, title: e.target.value } : p)),
                })
              }
            />
            <textarea
              className={styles.textarea}
              value={pil.description}
              onChange={(e) =>
                setAbout({
                  ...about,
                  pillars: about.pillars.map((p, i) => (i === idx ? { ...p, description: e.target.value } : p)),
                })
              }
            />
          </div>
        ))}
      </div>
      <div className={styles.sheetFooter}>
        <button type="button" className={`${styles.btn} ${styles.btnSecondary} ${styles.btnGrow}`} onClick={onClose}>Cancel</button>
        <button
          type="button"
          className={`${styles.btn} ${styles.btnPrimary} ${styles.btnGrow}`}
          onClick={() => {
            updateDraft((d) => {
              d.about = about;
              return d;
            }, 'Updated About page');
            onClose();
          }}
        >
          Apply
        </button>
      </div>
    </>
  );
}

export function FormsEditorSheet({ onClose }: { onClose: () => void }) {
  const navigate = useNavigate();
  const { draftSite, updateDraft } = useVisualCms();
  const [forms, setForms] = useState(() => structuredClone(draftSite.forms));
  const [selectedType, setSelectedType] = useState(forms[0]?.type ?? 'staff');
  const current = forms.find((f) => f.type === selectedType) ?? forms[0];

  const patchForm = (patch: Record<string, unknown>) => {
    setForms((p) => p.map((f) => (f.type === current.type ? { ...f, ...patch } : f)));
  };

  return (
    <>
      <div className={styles.sheetBody}>
        <div className={styles.btnRow}>
          {forms.map((f) => (
            <button
              key={f.type}
              type="button"
              className={`${styles.miniBtn} ${selectedType === f.type ? styles.miniBtnPrimary : ''}`}
              onClick={() => setSelectedType(f.type)}
            >
              {f.categoryLabel}
            </button>
          ))}
        </div>

        {current && (
          <div className={styles.cardBox}>
            <div className={styles.field}>
              <label className={styles.fieldLabel}>Form Title</label>
              <input className={styles.input} value={current.title} onChange={(e) => patchForm({ title: e.target.value })} />
            </div>
            <div className={styles.field}>
              <label className={styles.fieldLabel}>Description</label>
              <textarea className={styles.textarea} value={current.description} onChange={(e) => patchForm({ description: e.target.value })} />
            </div>
            <div className={styles.field}>
              <label className={styles.fieldLabel}>Helper Hint</label>
              <input className={styles.input} value={current.helpText} onChange={(e) => patchForm({ helpText: e.target.value })} />
            </div>
            <label className={styles.toggleRow}>
              <span>Allow submissions on this form</span>
              <input type="checkbox" checked={current.enabled} onChange={(e) => patchForm({ enabled: e.target.checked })} />
            </label>
          </div>
        )}

        <button
          type="button"
          className={`${styles.btn} ${styles.btnSecondary}`}
          onClick={() => {
            onClose();
            navigate('/admin/manage?section=rewards');
          }}
        >
          View Form Submissions &amp; Tickets →
        </button>
      </div>
      <div className={styles.sheetFooter}>
        <button type="button" className={`${styles.btn} ${styles.btnSecondary} ${styles.btnGrow}`} onClick={onClose}>Cancel</button>
        <button
          type="button"
          className={`${styles.btn} ${styles.btnPrimary} ${styles.btnGrow}`}
          onClick={() => {
            updateDraft((d) => {
              d.forms = forms;
              return d;
            }, 'Updated Community Forms');
            onClose();
          }}
        >
          Apply
        </button>
      </div>
    </>
  );
}

export function RulesEditorSheet({ onClose }: { onClose: () => void }) {
  const { draftSite, updateDraft } = useVisualCms();
  const [rules, setRules] = useState(() => structuredClone(draftSite.rules));
  const [catId, setCatId] = useState(rules.sections[0]?.id ?? '');
  const currentCat = rules.sections.find((s) => s.id === catId) ?? rules.sections[0];

  const addRule = () => {
    if (!currentCat) return;
    const code = String(currentCat.rules.length + 1).padStart(2, '0');
    setRules((prev) => ({
      ...prev,
      sections: prev.sections.map((s) =>
        s.id === currentCat.id
          ? {
              ...s,
              rules: [...s.rules, { code, title: 'NEW RULE', description: 'Describe the rule clearly.', penalty: 'Warning / Mute' }],
            }
          : s,
      ),
    }));
  };

  const addCategory = () => {
    const id = `cat-${Date.now().toString(36)}`;
    setRules((prev) => ({
      ...prev,
      sections: [
        ...prev.sections,
        {
          id,
          eyebrow: 'COMMUNITY GUIDELINES',
          title: 'NEW RULE CATEGORY',
          accent: 'green',
          rules: [{ code: '01', title: 'FIRST RULE', description: 'Explain expectation.' }],
        },
      ],
    }));
    setCatId(id);
  };

  return (
    <>
      <div className={styles.sheetBody}>
        <div className={styles.field}>
          <label className={styles.fieldLabel}>Page Subtitle</label>
          <input className={styles.input} value={rules.subtitle} onChange={(e) => setRules({ ...rules, subtitle: e.target.value })} />
        </div>

        <div className={styles.btnRow}>
          {rules.sections.map((s) => (
            <button
              key={s.id}
              type="button"
              className={`${styles.miniBtn} ${currentCat?.id === s.id ? styles.miniBtnPrimary : ''}`}
              onClick={() => setCatId(s.id)}
            >
              {s.title}
            </button>
          ))}
          <button type="button" className={styles.miniBtn} onClick={addCategory}>+ Category</button>
        </div>

        {currentCat && (
          <>
            <div className={styles.field}>
              <label className={styles.fieldLabel}>Category Title</label>
              <input
                className={styles.input}
                value={currentCat.title}
                onChange={(e) =>
                  setRules({
                    ...rules,
                    sections: rules.sections.map((s) => (s.id === currentCat.id ? { ...s, title: e.target.value } : s)),
                  })
                }
              />
            </div>

            <button type="button" className={`${styles.btn} ${styles.btnSecondary}`} onClick={addRule}>
              + Add Rule to {currentCat.title}
            </button>

            {currentCat.rules.map((r, rIdx) => (
              <div key={`${currentCat.id}-${rIdx}`} className={styles.cardBox}>
                <div className={styles.row2}>
                  <input
                    className={styles.input}
                    value={r.title}
                    placeholder="Rule Title"
                    onChange={(e) =>
                      setRules({
                        ...rules,
                        sections: rules.sections.map((s) =>
                          s.id === currentCat.id
                            ? { ...s, rules: s.rules.map((x, i) => (i === rIdx ? { ...x, title: e.target.value } : x)) }
                            : s,
                        ),
                      })
                    }
                  />
                  <input
                    className={styles.input}
                    value={r.penalty ?? ''}
                    placeholder="Penalty (optional)"
                    onChange={(e) =>
                      setRules({
                        ...rules,
                        sections: rules.sections.map((s) =>
                          s.id === currentCat.id
                            ? { ...s, rules: s.rules.map((x, i) => (i === rIdx ? { ...x, penalty: e.target.value } : x)) }
                            : s,
                        ),
                      })
                    }
                  />
                </div>
                <textarea
                  className={styles.textarea}
                  value={r.description}
                  onChange={(e) =>
                    setRules({
                      ...rules,
                      sections: rules.sections.map((s) =>
                        s.id === currentCat.id
                          ? { ...s, rules: s.rules.map((x, i) => (i === rIdx ? { ...x, description: e.target.value } : x)) }
                          : s,
                      ),
                    })
                  }
                />
                <button
                  type="button"
                  className={`${styles.miniBtn} ${styles.miniBtnDanger}`}
                  onClick={() =>
                    setRules({
                      ...rules,
                      sections: rules.sections.map((s) =>
                        s.id === currentCat.id ? { ...s, rules: s.rules.filter((_, i) => i !== rIdx) } : s,
                      ),
                    })
                  }
                >
                  Remove Rule
                </button>
              </div>
            ))}
          </>
        )}
      </div>
      <div className={styles.sheetFooter}>
        <button type="button" className={`${styles.btn} ${styles.btnSecondary} ${styles.btnGrow}`} onClick={onClose}>Cancel</button>
        <button
          type="button"
          className={`${styles.btn} ${styles.btnPrimary} ${styles.btnGrow}`}
          onClick={() => {
            updateDraft((d) => {
              d.rules = rules;
              return d;
            }, 'Updated Rules page');
            onClose();
          }}
        >
          Apply
        </button>
      </div>
    </>
  );
}

export function ContestEditorSheet({ onClose }: { onClose: () => void }) {
  const { user } = useAuth();
  const navigate = useNavigate();
  const { draftSite, updateDraft } = useVisualCms();
  const [contests, setContests] = useState<ManagedContestItem[]>(() => structuredClone(draftSite.contests));
  const [selId, setSelId] = useState(contests[0]?.id ?? '');
  const current = contests.find((c) => c.id === selId) ?? contests[0];

  const patch = (p: Partial<ManagedContestItem>) => {
    if (!current) return;
    setContests((prev) => prev.map((c) => (c.id === current.id ? { ...c, ...p } : c)));
  };

  const addContest = () => {
    const item: ManagedContestItem = {
      id: `contest-${Date.now().toString(36)}`,
      slug: `contest-${Date.now().toString(36)}`,
      title: 'NEW CREATIVE CONTEST',
      description: 'Show off your creativity!',
      rules: 'One entry per member.',
      eligibility: 'Linked NOVA BLAZE members',
      prizeLabel: '5,000 PIPS',
      bannerUrl: '',
      startsLabel: 'Now Open',
      endsLabel: 'TBA',
      judgingMode: 'community_and_judges',
      isOpen: true,
    };
    setContests((prev) => [item, ...prev]);
    setSelId(item.id);
  };

  return (
    <>
      <div className={styles.sheetBody}>
        <div className={styles.btnRow}>
          {contests.map((c) => (
            <button
              key={c.id}
              type="button"
              className={`${styles.miniBtn} ${current?.id === c.id ? styles.miniBtnPrimary : ''}`}
              onClick={() => setSelId(c.id)}
            >
              {c.title}
            </button>
          ))}
          <button type="button" className={styles.miniBtn} onClick={addContest}>+ Add Contest</button>
        </div>

        {current && (
          <>
            <div className={styles.field}>
              <label className={styles.fieldLabel}>Contest Name</label>
              <input className={styles.input} value={current.title} onChange={(e) => patch({ title: e.target.value })} />
            </div>
            <VisualImageEditor
              label="Contest Banner"
              value={current.bannerUrl}
              aspect="banner"
              adminUserId={user?.id || 'admin'}
              category="events"
              onChange={(url) => patch({ bannerUrl: url })}
            />
            <div className={styles.field}>
              <label className={styles.fieldLabel}>Prize</label>
              <input className={styles.input} value={current.prizeLabel} onChange={(e) => patch({ prizeLabel: e.target.value })} />
            </div>
            <div className={styles.field}>
              <label className={styles.fieldLabel}>Description</label>
              <textarea className={styles.textarea} value={current.description} onChange={(e) => patch({ description: e.target.value })} />
            </div>
            <div className={styles.field}>
              <label className={styles.fieldLabel}>Judging &amp; Rules</label>
              <textarea className={styles.textarea} value={current.rules} onChange={(e) => patch({ rules: e.target.value })} />
            </div>
            <label className={styles.toggleRow}>
              <span>Submissions Open</span>
              <input type="checkbox" checked={current.isOpen} onChange={(e) => patch({ isOpen: e.target.checked })} />
            </label>
          </>
        )}

        <button
          type="button"
          className={`${styles.btn} ${styles.btnSecondary}`}
          onClick={() => {
            onClose();
            navigate('/admin/manage?section=events');
          }}
        >
          Review Entries &amp; Judge Picks →
        </button>
      </div>
      <div className={styles.sheetFooter}>
        <button type="button" className={`${styles.btn} ${styles.btnSecondary} ${styles.btnGrow}`} onClick={onClose}>Cancel</button>
        <button
          type="button"
          className={`${styles.btn} ${styles.btnPrimary} ${styles.btnGrow}`}
          onClick={() => {
            updateDraft((d) => {
              d.contests = contests;
              return d;
            }, 'Updated Creative Contests');
            onClose();
          }}
        >
          Apply
        </button>
      </div>
    </>
  );
}

export function ZenoEditorSheet({ onClose }: { onClose: () => void }) {
  const { user } = useAuth();
  const navigate = useNavigate();
  const { draftSite, updateDraft } = useVisualCms();
  const [zeno, setZeno] = useState(() => structuredClone(draftSite.zeno));

  return (
    <>
      <div className={styles.sheetBody}>
        <VisualImageEditor
          label="Zeno Banner Artwork"
          value={zeno.bannerUrl}
          aspect="banner"
          adminUserId={user?.id || 'admin'}
          category="banners"
          onChange={(url) => setZeno({ ...zeno, bannerUrl: url })}
        />
        <div className={styles.row2}>
          <div className={styles.field}>
            <label className={styles.fieldLabel}>Banner Title</label>
            <input
              className={styles.input}
              value={zeno.bannerTitlePrimary}
              onChange={(e) => setZeno({ ...zeno, bannerTitlePrimary: e.target.value })}
            />
          </div>
          <div className={styles.field}>
            <label className={styles.fieldLabel}>Banner Highlight</label>
            <input
              className={styles.input}
              value={zeno.bannerTitleAccent}
              onChange={(e) => setZeno({ ...zeno, bannerTitleAccent: e.target.value })}
            />
          </div>
        </div>
        <div className={styles.field}>
          <label className={styles.fieldLabel}>Banner Subtitle</label>
          <input
            className={styles.input}
            value={zeno.bannerSubtitle}
            onChange={(e) => setZeno({ ...zeno, bannerSubtitle: e.target.value })}
          />
        </div>
        <div className={styles.field}>
          <label className={styles.fieldLabel}>About Zeno Headline</label>
          <input
            className={styles.input}
            value={zeno.aboutHeadline}
            onChange={(e) => setZeno({ ...zeno, aboutHeadline: e.target.value })}
          />
        </div>
        <div className={styles.field}>
          <label className={styles.fieldLabel}>About Zeno Description (Line 1)</label>
          <textarea
            className={styles.textarea}
            value={zeno.aboutLineOne}
            onChange={(e) => setZeno({ ...zeno, aboutLineOne: e.target.value })}
          />
        </div>
        <div className={styles.field}>
          <label className={styles.fieldLabel}>About Zeno Description (Line 2)</label>
          <textarea
            className={styles.textarea}
            value={zeno.aboutLineTwo}
            onChange={(e) => setZeno({ ...zeno, aboutLineTwo: e.target.value })}
          />
        </div>
        <button
          type="button"
          className={`${styles.btn} ${styles.btnSecondary}`}
          onClick={() => {
            onClose();
            navigate('/admin/manage?section=activity');
          }}
        >
          Manage Leaderboard Seasons →
        </button>
      </div>
      <div className={styles.sheetFooter}>
        <button type="button" className={`${styles.btn} ${styles.btnSecondary} ${styles.btnGrow}`} onClick={onClose}>Cancel</button>
        <button
          type="button"
          className={`${styles.btn} ${styles.btnPrimary} ${styles.btnGrow}`}
          onClick={() => {
            updateDraft((d) => {
              d.zeno = zeno;
              return d;
            }, 'Updated Zeno page');
            onClose();
          }}
        >
          Apply
        </button>
      </div>
    </>
  );
}

export function IntroEditorSheet({ onClose }: { onClose: () => void }) {
  const { user } = useAuth();
  const { draftSite, updateDraft } = useVisualCms();
  const [intro, setIntro] = useState(() => structuredClone(draftSite.intro));

  return (
    <>
      <div className={styles.sheetBody}>
        <div className={styles.bannerInfo}>
          Google Sign-In authentication is always protected. You can safely edit the welcome heading, tagline, artwork, button text, and footer.
        </div>
        <div className={styles.row2}>
          <div className={styles.field}>
            <label className={styles.fieldLabel}>Title First Word</label>
            <input className={styles.input} value={intro.titleFirst} onChange={(e) => setIntro({ ...intro, titleFirst: e.target.value })} />
          </div>
          <div className={styles.field}>
            <label className={styles.fieldLabel}>Title Highlight Word</label>
            <input className={styles.input} value={intro.titleSecond} onChange={(e) => setIntro({ ...intro, titleSecond: e.target.value })} />
          </div>
        </div>
        <div className={styles.field}>
          <label className={styles.fieldLabel}>Tagline</label>
          <input className={styles.input} value={intro.tagline} onChange={(e) => setIntro({ ...intro, tagline: e.target.value })} />
        </div>
        <div className={styles.field}>
          <label className={styles.fieldLabel}>Subtitle</label>
          <input className={styles.input} value={intro.subtitle} onChange={(e) => setIntro({ ...intro, subtitle: e.target.value })} />
        </div>
        <div className={styles.field}>
          <label className={styles.fieldLabel}>Welcome Card Hint</label>
          <textarea className={styles.textarea} value={intro.gateHint} onChange={(e) => setIntro({ ...intro, gateHint: e.target.value })} />
        </div>
        <div className={styles.field}>
          <label className={styles.fieldLabel}>Sign-In Button Label</label>
          <input className={styles.input} value={intro.signInLabel} onChange={(e) => setIntro({ ...intro, signInLabel: e.target.value })} />
        </div>
        <div className={styles.field}>
          <label className={styles.fieldLabel}>Bottom Footer Text</label>
          <input className={styles.input} value={intro.footerText} onChange={(e) => setIntro({ ...intro, footerText: e.target.value })} />
        </div>
        <VisualImageEditor
          label="Center Emblem / Artwork Override (Optional)"
          recommendedText="Leave empty to use the official NOVA BLAZE crest inside the orbital HUD."
          value={intro.artworkUrl}
          aspect="square"
          adminUserId={user?.id || 'admin'}
          category="banners"
          maxDimension={512}
          onChange={(url) => setIntro({ ...intro, artworkUrl: url })}
        />
        <label className={styles.toggleRow}>
          <span>Show cosmic planet horizon glow</span>
          <input type="checkbox" checked={intro.showPlanet} onChange={(e) => setIntro({ ...intro, showPlanet: e.target.checked })} />
        </label>
      </div>
      <div className={styles.sheetFooter}>
        <button type="button" className={`${styles.btn} ${styles.btnSecondary} ${styles.btnGrow}`} onClick={onClose}>Cancel</button>
        <button
          type="button"
          className={`${styles.btn} ${styles.btnPrimary} ${styles.btnGrow}`}
          onClick={() => {
            updateDraft((d) => {
              d.intro = intro;
              return d;
            }, 'Updated Intro Sign-In page');
            onClose();
          }}
        >
          Apply
        </button>
      </div>
    </>
  );
}

export function WinnersEditorSheet({ onClose }: { onClose: () => void }) {
  const { user } = useAuth();
  const navigate = useNavigate();
  const { draftSite, updateDraft } = useVisualCms();
  const [winners, setWinners] = useState(() => structuredClone(draftSite.winners));

  return (
    <>
      <div className={styles.sheetBody}>
        <div className={styles.field}>
          <label className={styles.fieldLabel}>Page Heading</label>
          <input className={styles.input} value={winners.heroTitle} onChange={(e) => setWinners({ ...winners, heroTitle: e.target.value })} />
        </div>
        <div className={styles.field}>
          <label className={styles.fieldLabel}>Subtitle</label>
          <input className={styles.input} value={winners.heroSub} onChange={(e) => setWinners({ ...winners, heroSub: e.target.value })} />
        </div>
        <div className={styles.field}>
          <label className={styles.fieldLabel}>Prize Claim Instructions</label>
          <textarea className={styles.textarea} value={winners.claimInstructions} onChange={(e) => setWinners({ ...winners, claimInstructions: e.target.value })} />
        </div>
        <VisualImageEditor
          label="Winners Header Banner"
          value={winners.bannerUrl}
          aspect="banner"
          adminUserId={user?.id || 'admin'}
          category="events"
          onChange={(url) => setWinners({ ...winners, bannerUrl: url })}
        />
        <button
          type="button"
          className={`${styles.btn} ${styles.btnSecondary}`}
          onClick={() => {
            onClose();
            navigate('/admin/manage?section=rewards');
          }}
        >
          Manage Official Winners &amp; Rewards →
        </button>
      </div>
      <div className={styles.sheetFooter}>
        <button type="button" className={`${styles.btn} ${styles.btnSecondary} ${styles.btnGrow}`} onClick={onClose}>Cancel</button>
        <button
          type="button"
          className={`${styles.btn} ${styles.btnPrimary} ${styles.btnGrow}`}
          onClick={() => {
            updateDraft((d) => {
              d.winners = winners;
              return d;
            }, 'Updated Winners presentation');
            onClose();
          }}
        >
          Apply
        </button>
      </div>
    </>
  );
}

export function SimpleTextBlockSheet({
  title,
  fields,
  onSave,
  onClose,
}: {
  title: string;
  fields: Array<{ key: string; label: string; value: string; multiline?: boolean }>;
  onSave: (values: Record<string, string>) => void;
  onClose: () => void;
}) {
  const [vals, setVals] = useState<Record<string, string>>(() =>
    Object.fromEntries(fields.map((f) => [f.key, f.value])),
  );

  return (
    <>
      <div className={styles.sheetBody}>
        <span className={styles.fieldHelp}>Editing {title}</span>
        {fields.map((f) => (
          <div key={f.key} className={styles.field}>
            <label className={styles.fieldLabel}>{f.label}</label>
            {f.multiline ? (
              <textarea
                className={styles.textarea}
                value={vals[f.key] ?? ''}
                onChange={(e) => setVals({ ...vals, [f.key]: sanitizePlainOrRichText(e.target.value) })}
              />
            ) : (
              <input
                className={styles.input}
                value={vals[f.key] ?? ''}
                onChange={(e) => setVals({ ...vals, [f.key]: sanitizePlainOrRichText(e.target.value) })}
              />
            )}
          </div>
        ))}
      </div>
      <div className={styles.sheetFooter}>
        <button type="button" className={`${styles.btn} ${styles.btnSecondary} ${styles.btnGrow}`} onClick={onClose}>Cancel</button>
        <button
          type="button"
          className={`${styles.btn} ${styles.btnPrimary} ${styles.btnGrow}`}
          onClick={() => {
            onSave(vals);
            onClose();
          }}
        >
          Apply
        </button>
      </div>
    </>
  );
}

export function QuickLinksEditorSheet({ onClose }: { onClose: () => void }) {
  const { draftSite, updateDraft } = useVisualCms();
  const [links, setLinks] = useState(() => structuredClone(draftSite.quickLinks));
  const [err, setErr] = useState<string | null>(null);

  const handleApply = () => {
    for (const l of links) {
      if (l.destination.type === 'external') {
        const chk = sanitizeSafeUrl(l.destination.url);
        if (!chk.valid) {
          setErr(`Invalid URL on "${l.label}": ${chk.reason}`);
          return;
        }
      }
    }
    updateDraft((d) => {
      d.quickLinks = links;
      return d;
    }, 'Updated Quick Links');
    onClose();
  };

  return (
    <>
      <div className={styles.sheetBody}>
        {err && <div className={styles.bannerErr}>{err}</div>}
        {links.map((item, idx) => (
          <div key={item.id} className={styles.cardBox}>
            <input
              className={styles.input}
              value={item.label}
              placeholder="Button Label"
              onChange={(e) => setLinks((p) => p.map((x, i) => (i === idx ? { ...x, label: e.target.value } : x)))}
            />
            {item.destination.type === 'external' && (
              <input
                className={styles.input}
                value={item.destination.url}
                placeholder="https://..."
                onChange={(e) =>
                  setLinks((p) =>
                    p.map((x, i) => (i === idx ? { ...x, destination: { type: 'external', url: e.target.value } } : x)),
                  )
                }
              />
            )}
          </div>
        ))}
      </div>
      <div className={styles.sheetFooter}>
        <button type="button" className={`${styles.btn} ${styles.btnSecondary} ${styles.btnGrow}`} onClick={onClose}>Cancel</button>
        <button type="button" className={`${styles.btn} ${styles.btnPrimary} ${styles.btnGrow}`} onClick={handleApply}>Apply</button>
      </div>
    </>
  );
}
