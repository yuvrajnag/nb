import type { ReactNode } from 'react';
import { useVisualCms } from '../../context/VisualCmsContext';
import { ChamferBox } from '../../components/ui/ChamferBox';
import { ChamferButton } from '../../components/ui/ChamferButton';
import { SectionHeader } from '../../components/ui/SectionHeader';
import {
  isSectionVisibleForDevice,
  sanitizeSafeUrl,
  type EditablePageKey,
  type PageSectionConfig,
} from './siteModel';
import { CmsIcon } from './CmsIcons';
import styles from './VisualEditor.module.css';

interface EditablePencilProps {
  label: string;
  onClick: () => void;
  compact?: boolean;
  className?: string;
}

export function EditablePencil({
  label,
  onClick,
  compact = false,
  className = '',
}: EditablePencilProps) {
  const { isEditMode, isPreviewMode } = useVisualCms();
  if (!isEditMode || isPreviewMode) return null;

  return (
    <button
      type="button"
      className={`${styles.pencilBtn} ${compact ? styles.pencilBtnCompact : ''} ${className}`}
      aria-label={`Edit ${label}`}
      title={`Edit ${label}`}
      onClick={(e) => {
        e.preventDefault();
        e.stopPropagation();
        onClick();
      }}
    >
      <CmsIcon name="pencil" size={compact ? 14 : 13} />
      {!compact && <span>Edit</span>}
    </button>
  );
}

interface EditableSectionProps {
  pageKey: EditablePageKey;
  section: PageSectionConfig;
  index: number;
  total: number;
  isDesktop: boolean;
  onEdit: () => void;
  canDelete?: boolean;
  canDuplicate?: boolean;
  children: ReactNode;
}

export function EditableSection({
  pageKey,
  section,
  index,
  total,
  isDesktop,
  onEdit,
  canDelete = false,
  canDuplicate = false,
  children,
}: EditableSectionProps) {
  const {
    isEditMode,
    isPreviewMode,
    selectedSectionId,
    selectSection,
    updateDraft,
    openSheet,
  } = useVisualCms();

  const visibleNow = isSectionVisibleForDevice(section.visibility, isDesktop);

  // Visitor mode OR Preview mode: ZERO editor overlays, honor visibility strictly!
  if (!isEditMode || isPreviewMode) {
    if (!visibleNow) return null;
    return <>{children}</>;
  }

  const isSelected = selectedSectionId === section.id;

  const move = (delta: -1 | 1) => {
    const targetIdx = index + delta;
    if (targetIdx < 0 || targetIdx >= total) return;
    updateDraft((draft) => {
      const list = draft.pageSections[pageKey];
      const [moved] = list.splice(index, 1);
      list.splice(targetIdx, 0, moved);
      return draft;
    }, delta < 0 ? `Moved "${section.label}" up` : `Moved "${section.label}" down`);
  };

  const toggleHide = () => {
    updateDraft((draft) => {
      const target = draft.pageSections[pageKey].find((s) => s.id === section.id);
      if (target) {
        target.visibility = target.visibility === 'hidden' ? 'all' : 'hidden';
      }
      return draft;
    }, section.visibility === 'hidden' ? `Showed "${section.label}"` : `Hidden "${section.label}"`);
  };

  const duplicate = () => {
    updateDraft((draft) => {
      const list = draft.pageSections[pageKey];
      const copy: PageSectionConfig = {
        ...structuredClone(section),
        id: `${section.type}-${Date.now().toString(36)}`,
        label: `${section.label} (Copy)`,
      };
      list.splice(index + 1, 0, copy);
      return draft;
    }, `Duplicated "${section.label}"`);
  };

  const remove = () => {
    if (!window.confirm(`Remove "${section.label}" from this page? You can press Undo to bring it back.`)) {
      return;
    }
    updateDraft((draft) => {
      draft.pageSections[pageKey] = draft.pageSections[pageKey].filter((s) => s.id !== section.id);
      return draft;
    }, `Removed "${section.label}"`);
  };

  const isCustom = section.type.startsWith('custom-');

  return (
    <div
      className={`${styles.editableSection} ${isSelected ? styles.editableSectionSelected : ''} ${
        section.visibility === 'hidden' ? styles.editableSectionHidden : ''
      }`}
      onClick={() => selectSection(section.id)}
    >
      <div className={styles.sectionToolbar}>
        <span className={styles.sectionTag}>
          <span>{section.label}</span>
          {section.visibility === 'hidden' && <span className={styles.hiddenPill}>HIDDEN</span>}
          {section.visibility === 'desktop' && <span className={styles.hiddenPill}>PC ONLY</span>}
          {section.visibility === 'mobile' && <span className={styles.hiddenPill}>PHONE ONLY</span>}
        </span>

        <div className={styles.sectionActionBtns}>
          <button
            type="button"
            className={`${styles.miniBtn} ${styles.miniBtnPrimary}`}
            aria-label={`Edit ${section.label}`}
            onClick={(e) => {
              e.stopPropagation();
              selectSection(section.id);
              onEdit();
            }}
          >
            <CmsIcon name="pencil" size={12} />
            <span>Edit</span>
          </button>
          <button
            type="button"
            className={styles.miniBtn}
            aria-label={`Move ${section.label} up`}
            disabled={index === 0}
            onClick={(e) => {
              e.stopPropagation();
              move(-1);
            }}
          >
            <CmsIcon name="arrowUp" size={13} />
          </button>
          <button
            type="button"
            className={styles.miniBtn}
            aria-label={`Move ${section.label} down`}
            disabled={index === total - 1}
            onClick={(e) => {
              e.stopPropagation();
              move(1);
            }}
          >
            <CmsIcon name="arrowDown" size={13} />
          </button>
          <button
            type="button"
            className={styles.miniBtn}
            aria-label={section.visibility === 'hidden' ? `Show ${section.label}` : `Hide ${section.label}`}
            onClick={(e) => {
              e.stopPropagation();
              toggleHide();
            }}
          >
            <CmsIcon name={section.visibility === 'hidden' ? 'eye' : 'eyeOff'} size={13} />
            <span>{section.visibility === 'hidden' ? 'Show' : 'Hide'}</span>
          </button>
          {(canDuplicate || isCustom) && (
            <button
              type="button"
              className={styles.miniBtn}
              aria-label={`Duplicate ${section.label}`}
              onClick={(e) => {
                e.stopPropagation();
                duplicate();
              }}
            >
              <CmsIcon name="copy" size={12} />
              <span>Copy</span>
            </button>
          )}
          {(canDelete || isCustom) && (
            <button
              type="button"
              className={`${styles.miniBtn} ${styles.miniBtnDanger}`}
              aria-label={`Remove ${section.label}`}
              onClick={(e) => {
                e.stopPropagation();
                remove();
              }}
            >
              <CmsIcon name="trash" size={13} />
            </button>
          )}
        </div>
      </div>

      {children}

      <div className={styles.addBetweenRow}>
        <button
          type="button"
          className={styles.addBetweenBtn}
          onClick={(e) => {
            e.stopPropagation();
            openSheet({
              kind: 'add-section',
              pageKey,
              id: String(index + 1),
              label: 'Add Section',
            });
          }}
        >
          <CmsIcon name="plus" size={13} />
          <span>Add Section Here</span>
        </button>
      </div>
    </div>
  );
}

/**
 * Renders safe markdown-lite text (**bold**, *italic*, bullet lines) without raw HTML.
 */
function SafeFormattedText({ text }: { text?: string }) {
  if (!text) return null;
  const lines = text.split('\n');
  const renderInline = (line: string) => {
    const parts = line.split(/(\*\*[^*]+\*\*|\*[^*]+\*)/g);
    return parts.map((part, i) => {
      if (part.startsWith('**') && part.endsWith('**')) {
        return <strong key={i}>{part.slice(2, -2)}</strong>;
      }
      if (part.startsWith('*') && part.endsWith('*')) {
        return <em key={i}>{part.slice(1, -1)}</em>;
      }
      return <span key={i}>{part}</span>;
    });
  };
  return (
    <div className={styles.customBody}>
      {lines.map((line, idx) => (
        <div key={idx}>{renderInline(line)}</div>
      ))}
    </div>
  );
}

export function CustomSectionRenderer({
  section,
  isDesktop,
}: {
  section: PageSectionConfig;
  isDesktop: boolean;
}) {
  const c = section.custom ?? {};
  const alignStyle = c.align === 'center' ? { textAlign: 'center' as const, alignItems: 'center' as const } : undefined;
  const safePrimary = sanitizeSafeUrl(c.buttonUrl || '');
  const safeSecondary = sanitizeSafeUrl(c.secondaryUrl || '');

  if (section.type === 'custom-divider') {
    return <div className={styles.customDivider} role="separator" />;
  }

  if (section.type === 'custom-spacer') {
    return <div style={{ height: Math.max(12, Math.min(160, Number(c.heightPx || 32))) }} aria-hidden="true" />;
  }

  if (section.type === 'custom-cards') {
    return (
      <section className={styles.customSectionWrap}>
        {c.title && <SectionHeader title={c.title} isDesktop={isDesktop} />}
        <div className={styles.customCardsGrid}>
          {(c.cards ?? []).map((card) => (
            <ChamferBox key={card.id} accent="top-left">
              <div className={styles.customCardInner}>
                {card.imageUrl && (
                  <img
                    src={card.imageUrl}
                    alt={card.title}
                    style={{ width: '100%', height: 140, objectFit: 'cover', borderRadius: 6 }}
                  />
                )}
                {card.badge && <span className={styles.customEyebrow}>{card.badge}</span>}
                <h3 className={styles.customHeading} style={{ fontSize: 16 }}>
                  {card.title}
                </h3>
                <SafeFormattedText text={card.description} />
              </div>
            </ChamferBox>
          ))}
        </div>
      </section>
    );
  }

  if (section.type === 'custom-gallery') {
    return (
      <section className={styles.customSectionWrap}>
        {c.title && <SectionHeader title={c.title} isDesktop={isDesktop} />}
        <div className={styles.customCardsGrid}>
          {(c.images ?? []).map((img) => (
            <ChamferBox key={img.id}>
              <div style={{ padding: 10, display: 'flex', flexDirection: 'column', gap: 8 }}>
                <img
                  src={img.url}
                  alt={img.caption || 'Gallery item'}
                  style={{ width: '100%', height: 180, objectFit: 'cover', borderRadius: 6 }}
                />
                {img.caption && <span className={styles.customBody}>{img.caption}</span>}
              </div>
            </ChamferBox>
          ))}
        </div>
      </section>
    );
  }

  if (section.type === 'custom-image-text') {
    return (
      <section className={styles.customSectionWrap}>
        <ChamferBox accent="both-bevel">
          <div className={styles.customCardInner}>
            <div className={styles.customSplit}>
              {c.imageUrl && (
                <img
                  src={c.imageUrl}
                  alt={c.imageAlt || c.title || 'Section artwork'}
                  style={{
                    width: '100%',
                    maxHeight: 260,
                    objectFit: c.imageFit ?? 'cover',
                    borderRadius: 8,
                  }}
                />
              )}
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                {c.eyebrow && <span className={styles.customEyebrow}>{c.eyebrow}</span>}
                {c.title && <h3 className={styles.customHeading}>{c.title}</h3>}
                <SafeFormattedText text={c.body} />
                {c.buttonLabel && safePrimary.valid && safePrimary.value && (
                  <div>
                    <ChamferButton variant="primary" to={safePrimary.value.startsWith('/') ? safePrimary.value : undefined}>
                      {c.buttonLabel}
                    </ChamferButton>
                  </div>
                )}
              </div>
            </div>
          </div>
        </ChamferBox>
      </section>
    );
  }

  // custom-banner, custom-text, custom-cta, custom-announcement
  return (
    <section className={styles.customSectionWrap}>
      <ChamferBox accent="both-bevel">
        <div className={styles.customCardInner} style={alignStyle}>
          {c.imageUrl && (
            <img
              src={c.imageUrl}
              alt={c.imageAlt || c.title || 'Banner'}
              style={{
                width: '100%',
                maxHeight: 260,
                objectFit: c.imageFit ?? 'cover',
                borderRadius: 8,
              }}
            />
          )}
          {c.eyebrow && <span className={styles.customEyebrow}>{c.eyebrow}</span>}
          {c.title && <h3 className={styles.customHeading}>{c.title}</h3>}
          <SafeFormattedText text={c.body} />
          {(c.buttonLabel || c.secondaryLabel) && (
            <div className={styles.btnRow} style={c.align === 'center' ? { justifyContent: 'center' } : undefined}>
              {c.buttonLabel && safePrimary.valid && (
                <ChamferButton
                  variant="primary"
                  to={safePrimary.value.startsWith('/') ? safePrimary.value : undefined}
                >
                  {c.buttonLabel}
                </ChamferButton>
              )}
              {c.secondaryLabel && safeSecondary.valid && (
                <ChamferButton
                  variant="outline"
                  to={safeSecondary.value.startsWith('/') ? safeSecondary.value : undefined}
                >
                  {c.secondaryLabel}
                </ChamferButton>
              )}
            </div>
          )}
        </div>
      </ChamferBox>
    </section>
  );
}
