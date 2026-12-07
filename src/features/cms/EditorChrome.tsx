import { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useVisualCms } from '../../context/VisualCmsContext';
import { useIsDesktop } from '../../hooks/useIsDesktop';
import type { EditablePageKey } from './siteModel';
import {
  AddSectionSheet,
  BannerCarouselEditorSheet,
  CustomSectionEditorSheet,
  EDITOR_PAGES,
  EventEditorSheet,
  PagesNavSheet,
  SectionsOrganizerSheet,
} from './PageLayoutSheets';
import {
  AboutHeroEditorSheet,
  ContestEditorSheet,
  FormsEditorSheet,
  FramesEditorSheet,
  HomeAboutEditorSheet,
  HomeFaqEditorSheet,
  HomeThemeKitEditorSheet,
  HomeUpdatesEditorSheet,
  IntroEditorSheet,
  QuickLinksEditorSheet,
  RulesEditorSheet,
  SimpleTextBlockSheet,
  SponsorsEditorSheet,
  StaffEditorSheet,
  WinnersEditorSheet,
  ZenoEditorSheet,
} from './ContentDomainSheets';
import { BrandingEditorSheet, ThemeEditorSheet } from './ThemeBrandSheets';
import { HistorySavepointsSheet, MediaLibrarySheet, PublishSheet } from './HistoryPublishSheets';
import { CmsIcon } from './CmsIcons';
import styles from './VisualEditor.module.css';

export function resolvePageKeyFromPath(pathname: string): EditablePageKey {
  if (pathname.startsWith('/admin/edit/arena') || pathname.startsWith('/tournaments')) return 'arena';
  if (pathname.startsWith('/admin/edit/events') || pathname.startsWith('/events')) return 'events';
  if (pathname.startsWith('/admin/edit/contests') || pathname.startsWith('/contest')) return 'contests';
  if (pathname.startsWith('/admin/edit/zeno') || pathname.startsWith('/zeno')) return 'zeno';
  if (pathname.startsWith('/admin/edit/about') || pathname.startsWith('/about')) return 'about';
  if (pathname.startsWith('/admin/edit/rules') || pathname.startsWith('/rules')) return 'rules';
  if (pathname.startsWith('/admin/edit/winners') || pathname.startsWith('/winners')) return 'winners';
  if (pathname.startsWith('/admin/edit/intro')) return 'intro';
  return 'home';
}

export function EditorChrome() {
  const location = useLocation();
  const navigate = useNavigate();
  const isDesktop = useIsDesktop();
  const {
    isAdmin,
    isEditMode,
    isPreviewMode,
    previewDevice,
    previewSnapshotLabel,
    activeSheet,
    saveStatus,
    conflictNotice,
    hasPendingChanges,
    pendingChanges,
    canUndo,
    canRedo,
    toastMessage,
    showGuide,
    setShowGuide,
    draftSite,
    updateDraft,
    exitEditMode,
    togglePreviewMode,
    setPreviewDevice,
    openSheet,
    closeSheet,
    undo,
    redo,
    saveDraftNow,
    reloadLatestDraft,
    exitHistoricalPreview,
    restoreHistoricalState,
    site,
  } = useVisualCms();

  const [moreOpen, setMoreOpen] = useState(false);
  const [sheetExpanded, setSheetExpanded] = useState(false);

  const currentPageKey = resolvePageKeyFromPath(location.pathname);
  const currentPageMeta = EDITOR_PAGES.find((p) => p.key === currentPageKey) ?? EDITOR_PAGES[0];

  useEffect(() => {
    setSheetExpanded(false);
  }, [activeSheet?.kind, activeSheet?.id]);

  // Close sheet on Escape key
  useEffect(() => {
    if (!activeSheet) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeSheet();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [activeSheet, closeSheet]);

  if (!isAdmin || (!isEditMode && !isPreviewMode)) {
    return null;
  }

  const handleExit = () => {
    exitEditMode();
    if (location.pathname.startsWith('/admin/edit')) {
      const publicMap: Record<EditablePageKey, string> = {
        home: '/',
        arena: '/tournaments',
        events: '/events',
        contests: '/contest',
        zeno: '/zeno',
        about: '/about',
        rules: '/rules',
        winners: '/winners',
        intro: '/',
        global: '/',
      };
      navigate(publicMap[currentPageKey] || '/');
    }
  };

  const statusInfo = (() => {
    if (saveStatus === 'saving') return { dot: styles.dotSaving, text: 'Saving...' };
    if (saveStatus === 'unsaved') return { dot: styles.dotUnsaved, text: 'Unsaved' };
    if (saveStatus === 'offline') return { dot: styles.dotError, text: 'Offline' };
    if (saveStatus === 'error') return { dot: styles.dotError, text: 'Save failed' };
    return { dot: styles.dotSaved, text: 'Draft saved' };
  })();

  const renderActiveSheetContent = () => {
    if (!activeSheet) return null;
    switch (activeSheet.kind) {
      case 'pages':
        return <PagesNavSheet currentPageKey={currentPageKey} onClose={closeSheet} />;
      case 'sections':
        return <SectionsOrganizerSheet pageKey={activeSheet.pageKey} onClose={closeSheet} />;
      case 'add-section':
        return (
          <AddSectionSheet
            pageKey={activeSheet.pageKey}
            insertIndex={activeSheet.id ? Number(activeSheet.id) : undefined}
            onClose={closeSheet}
          />
        );
      case 'theme':
        return <ThemeEditorSheet onClose={closeSheet} />;
      case 'branding':
        return <BrandingEditorSheet onClose={closeSheet} />;
      case 'media':
        return <MediaLibrarySheet onClose={closeSheet} />;
      case 'publish':
        return <PublishSheet currentPageKey={currentPageKey} onClose={closeSheet} />;
      case 'history':
        return <HistorySavepointsSheet currentPageKey={currentPageKey} onClose={closeSheet} />;
      case 'banner':
        return <BannerCarouselEditorSheet initialSlideId={activeSheet.id} onClose={closeSheet} />;
      case 'home-about':
        return <HomeAboutEditorSheet onClose={closeSheet} />;
      case 'home-theme-kit':
        return <HomeThemeKitEditorSheet onClose={closeSheet} />;
      case 'home-updates':
        return <HomeUpdatesEditorSheet onClose={closeSheet} />;
      case 'home-faq':
        return <HomeFaqEditorSheet onClose={closeSheet} />;
      case 'event':
        return <EventEditorSheet eventId={activeSheet.id} onClose={closeSheet} />;
      case 'events-hero':
        return (
          <SimpleTextBlockSheet
            title="All Events Header"
            fields={[
              { key: 'heroTag', label: 'Small Top Label', value: draftSite.eventsPage.heroTag },
              { key: 'heroTitle', label: 'Main Heading', value: draftSite.eventsPage.heroTitle },
              { key: 'heroSub', label: 'Subtitle', value: draftSite.eventsPage.heroSub },
              { key: 'bdayTitle', label: 'Birthday Category Title', value: draftSite.eventsPage.bdayTitle },
              { key: 'themedTitle', label: 'Themed Category Title', value: draftSite.eventsPage.themedTitle },
            ]}
            onSave={(vals) =>
              updateDraft((d) => {
                d.eventsPage = { ...d.eventsPage, ...vals };
                return d;
              }, 'Updated Events header')
            }
            onClose={closeSheet}
          />
        );
      case 'arena-section':
        return (
          <SimpleTextBlockSheet
            title="Arena Section Labels"
            fields={[
              { key: 'currentTitle', label: 'Current Tournament Title', value: draftSite.arena.currentTitle },
              { key: 'currentTournamentName', label: 'Featured Tournament Name', value: draftSite.arena.currentTournamentName },
              { key: 'currentTournamentPrize', label: 'Featured Prize', value: draftSite.arena.currentTournamentPrize },
              { key: 'eventsTitle', label: 'Events Section Heading', value: draftSite.arena.eventsTitle },
              { key: 'bracketTitle', label: 'Bracket Section Heading', value: draftSite.arena.bracketTitle },
              { key: 'walletTitle', label: 'Wallet Section Heading', value: draftSite.arena.walletTitle },
              { key: 'winnersTitle', label: 'Winners Section Heading', value: draftSite.arena.winnersTitle },
            ]}
            onSave={(vals) =>
              updateDraft((d) => {
                d.arena = { ...d.arena, ...vals };
                return d;
              }, 'Updated Arena section headings')
            }
            onClose={closeSheet}
          />
        );
      case 'frame':
        return <FramesEditorSheet onClose={closeSheet} />;
      case 'contest':
        return <ContestEditorSheet onClose={closeSheet} />;
      case 'zeno':
        return <ZenoEditorSheet onClose={closeSheet} />;
      case 'about-hero':
        return <AboutHeroEditorSheet onClose={closeSheet} />;
      case 'staff':
        return <StaffEditorSheet memberId={activeSheet.id} onClose={closeSheet} />;
      case 'sponsor':
        return <SponsorsEditorSheet onClose={closeSheet} />;
      case 'forms':
        return <FormsEditorSheet onClose={closeSheet} />;
      case 'rules':
        return <RulesEditorSheet onClose={closeSheet} />;
      case 'winners':
        return <WinnersEditorSheet onClose={closeSheet} />;
      case 'intro':
        return <IntroEditorSheet onClose={closeSheet} />;
      case 'quicklinks':
        return <QuickLinksEditorSheet onClose={closeSheet} />;
      case 'custom-section':
        return activeSheet.id ? (
          <CustomSectionEditorSheet pageKey={activeSheet.pageKey} sectionId={activeSheet.id} onClose={closeSheet} />
        ) : null;
      default:
        return null;
    }
  };

  return (
    <>
      {/* 1. PREVIEW MODE FLOATING PILL (All edit chrome hidden!) */}
      {isPreviewMode ? (
        <div className={styles.previewPillBar} role="region" aria-label="Administrator preview controls">
          <span>
            {previewSnapshotLabel ? `Previewing: ${previewSnapshotLabel}` : 'Preview Mode (Draft)'}
          </span>
          {isDesktop && (
            <div className={styles.deviceGroup}>
              {(['desktop', 'tablet', 'mobile'] as const).map((dev) => (
                <button
                  key={dev}
                  type="button"
                  className={`${styles.deviceBtn} ${previewDevice === dev ? styles.deviceBtnActive : ''}`}
                  onClick={() => setPreviewDevice(dev)}
                >
                  {dev === 'desktop' ? 'PC' : dev === 'tablet' ? 'Tablet' : 'Phone'}
                </button>
              ))}
            </div>
          )}
          {previewSnapshotLabel ? (
            <>
              <button
                type="button"
                className={`${styles.miniBtn} ${styles.miniBtnPrimary}`}
                onClick={() => {
                  void restoreHistoricalState(site, previewSnapshotLabel, false);
                }}
              >
                Restore to Draft
              </button>
              <button type="button" className={styles.miniBtn} onClick={exitHistoricalPreview}>
                Back to Edit
              </button>
            </>
          ) : (
            <button
              type="button"
              className={`${styles.miniBtn} ${styles.miniBtnPrimary}`}
              onClick={() => {
                setPreviewDevice('auto');
                togglePreviewMode();
              }}
            >
              Back to Edit
            </button>
          )}
        </div>
      ) : (
        <>
          {/* 2. COMPACT TOP VISUAL EDITOR TOOLBAR (Mobile + PC) */}
          <div className={styles.topBar} role="toolbar" aria-label="Visual website editor toolbar">
            <div className={styles.topBarGroup}>
              <button
                type="button"
                className={styles.pagePill}
                onClick={() => openSheet({ kind: 'pages', pageKey: currentPageKey, label: 'Switch Page' })}
                aria-label="Pages"
              >
                <CmsIcon name={currentPageMeta.icon} size={15} />
                <span className={styles.pagePillText}>{currentPageMeta.label}</span>
                <CmsIcon name="chevronDown" size={13} />
              </button>

              <button
                type="button"
                className={`${styles.barBtn} ${styles.barBtnIcon}`}
                disabled={!canUndo}
                onClick={undo}
                title="Undo"
                aria-label="Undo"
              >
                <CmsIcon name="undo" size={16} />
              </button>
              <button
                type="button"
                className={`${styles.barBtn} ${styles.barBtnIcon}`}
                disabled={!canRedo}
                onClick={redo}
                title="Redo"
                aria-label="Redo"
              >
                <CmsIcon name="redo" size={16} />
              </button>

              {isDesktop && (
                <span className={styles.statusDotWrap} title="Draft autosave status">
                  <span className={`${styles.statusDot} ${statusInfo.dot}`} />
                  <span>{statusInfo.text}</span>
                </span>
              )}
            </div>

            {isDesktop && (
              <div className={styles.topBarGroup}>
                <button
                  type="button"
                  className={styles.barBtn}
                  onClick={() => openSheet({ kind: 'sections', pageKey: currentPageKey, label: 'Page Sections' })}
                >
                  <CmsIcon name="sections" size={14} />
                  <span>Sections</span>
                </button>
                <button
                  type="button"
                  className={styles.barBtn}
                  onClick={() => openSheet({ kind: 'add-section', pageKey: currentPageKey, label: 'Add Section' })}
                >
                  <CmsIcon name="plus" size={14} />
                  <span>Add</span>
                </button>
                <button
                  type="button"
                  className={styles.barBtn}
                  onClick={() => openSheet({ kind: 'theme', pageKey: currentPageKey, label: 'Colors & Theme' })}
                >
                  <CmsIcon name="palette" size={14} />
                  <span>Theme</span>
                </button>
                <button
                  type="button"
                  className={styles.barBtn}
                  onClick={() => openSheet({ kind: 'branding', pageKey: 'global', label: 'Logo & Branding' })}
                >
                  <CmsIcon name="brand" size={14} />
                  <span>Brand</span>
                </button>
                <button
                  type="button"
                  className={styles.barBtn}
                  onClick={() => openSheet({ kind: 'history', pageKey: currentPageKey, label: 'History & Savepoints' })}
                >
                  <CmsIcon name="history" size={14} />
                  <span>History</span>
                </button>
              </div>
            )}

            <div className={styles.topBarGroup}>
              <button
                type="button"
                className={styles.barBtn}
                onClick={togglePreviewMode}
                aria-label="Preview"
              >
                <CmsIcon name="eye" size={15} />
                {isDesktop && <span>Preview</span>}
              </button>
              <button
                type="button"
                className={`${styles.barBtn} ${styles.barBtnPrimary}`}
                onClick={() => openSheet({ kind: 'publish', pageKey: currentPageKey, label: 'Publish Website' })}
              >
                <CmsIcon name="publish" size={14} />
                <span>Publish{hasPendingChanges ? ` (${pendingChanges.length})` : ''}</span>
              </button>
              <button
                type="button"
                className={`${styles.barBtn} ${styles.barBtnIcon}`}
                aria-label="More editor options"
                onClick={() => setMoreOpen((v) => !v)}
              >
                <CmsIcon name="more" size={16} />
              </button>
            </div>
          </div>

          {/* 3. MOBILE BOTTOM QUICK DOCK (thumb-reachable, replaces bottom HUD during Edit Mode) */}
          {!isDesktop && (
            <div className={styles.mobileBottomDock} role="navigation" aria-label="Mobile visual editor controls">
              <button
                type="button"
                className={styles.dockBtn}
                onClick={() => openSheet({ kind: 'sections', pageKey: currentPageKey, label: 'Page Sections' })}
              >
                <span className={styles.dockIcon}><CmsIcon name="sections" size={18} /></span>
                <span>Sections</span>
              </button>
              <button
                type="button"
                className={styles.dockBtn}
                onClick={() => openSheet({ kind: 'add-section', pageKey: currentPageKey, label: 'Add Section' })}
              >
                <span className={styles.dockIcon}><CmsIcon name="plus" size={18} /></span>
                <span>Add</span>
              </button>
              <button
                type="button"
                className={styles.dockBtn}
                onClick={() => openSheet({ kind: 'theme', pageKey: currentPageKey, label: 'Colors & Theme' })}
              >
                <span className={styles.dockIcon}><CmsIcon name="palette" size={18} /></span>
                <span>Theme</span>
              </button>
              <button
                type="button"
                className={styles.dockBtn}
                onClick={() => openSheet({ kind: 'branding', pageKey: 'global', label: 'Logo & Branding' })}
              >
                <span className={styles.dockIcon}><CmsIcon name="brand" size={18} /></span>
                <span>Brand</span>
              </button>
              <button type="button" className={styles.dockBtn} onClick={handleExit}>
                <span className={styles.dockIcon}><CmsIcon name="close" size={18} /></span>
                <span>Exit</span>
              </button>
            </div>
          )}
        </>
      )}

      {/* 4. MORE MENU POPOVER */}
      {moreOpen && (
        <>
          <div className={styles.moreMenuBackdrop} onClick={() => setMoreOpen(false)} />
          <div className={styles.moreMenu} role="menu">
            <div className={styles.listRow} style={{ padding: '6px 10px' }}>
              <span className={styles.listRowSub}>Status: {statusInfo.text}</span>
              <button
                type="button"
                className={styles.miniBtn}
                onClick={() => {
                  void saveDraftNow(false);
                  setMoreOpen(false);
                }}
              >
                Save Now
              </button>
            </div>
            <button
              type="button"
              className={styles.moreMenuItem}
              onClick={() => {
                setMoreOpen(false);
                openSheet({ kind: 'media', pageKey: currentPageKey, label: 'Media Library' });
              }}
            >
              <CmsIcon name="media" size={16} />
              <span>Media Library</span>
            </button>
            <button
              type="button"
              className={styles.moreMenuItem}
              onClick={() => {
                setMoreOpen(false);
                openSheet({ kind: 'history', pageKey: currentPageKey, label: 'History & Savepoints' });
              }}
            >
              <CmsIcon name="history" size={16} />
              <span>History &amp; Savepoints</span>
            </button>
            <button
              type="button"
              className={styles.moreMenuItem}
              onClick={() => {
                setMoreOpen(false);
                openSheet({ kind: 'quicklinks', pageKey: 'global', label: 'Edit Quick Links' });
              }}
            >
              <CmsIcon name="link" size={16} />
              <span>Edit Quick Links</span>
            </button>
            <button
              type="button"
              className={styles.moreMenuItem}
              onClick={() => {
                setMoreOpen(false);
                setShowGuide(true);
              }}
            >
              <CmsIcon name="help" size={16} />
              <span>Quick Guide</span>
            </button>
            <div className={styles.moreMenuDivider} />
            <button
              type="button"
              className={styles.moreMenuItem}
              onClick={() => {
                setMoreOpen(false);
                exitEditMode();
                navigate('/admin/manage');
              }}
            >
              <CmsIcon name="settings" size={16} />
              <span>Manage Community (Tickets, Users, Prizes)</span>
            </button>
            <button
              type="button"
              className={styles.moreMenuItem}
              style={{ color: '#fecaca' }}
              onClick={() => {
                setMoreOpen(false);
                handleExit();
              }}
            >
              <CmsIcon name="close" size={16} />
              <span>Exit Edit Mode</span>
            </button>
          </div>
        </>
      )}

      {/* 5. MULTI-ADMIN REVISION CONFLICT BANNER */}
      {conflictNotice && (
        <div className={styles.conflictBar} role="alert">
          <span>{conflictNotice}</span>
          <div className={styles.btnRow}>
            <button type="button" className={styles.miniBtn} onClick={() => void reloadLatestDraft()}>
              Reload Latest
            </button>
            <button type="button" className={`${styles.miniBtn} ${styles.miniBtnPrimary}`} onClick={() => void saveDraftNow(true)}>
              Save Mine Anyway
            </button>
          </div>
        </div>
      )}

      {/* 6. CONTEXTUAL BOTTOM SHEET (Mobile) / RIGHT SLIDE-OVER (Desktop) */}
      {activeSheet && (
        <div
          className={styles.sheetBackdrop}
          role="presentation"
          onClick={(e) => {
            if (e.target === e.currentTarget) closeSheet();
          }}
        >
          <div
            className={`${styles.sheetPanel} ${sheetExpanded ? styles.sheetPanelExpanded : ''}`}
            role="dialog"
            aria-modal="true"
            aria-label={activeSheet.label}
          >
            <div className={styles.sheetHandle} />
            <div className={styles.sheetHeader}>
              <div className={styles.sheetTitleWrap}>
                <span className={styles.sheetEyebrow}>VISUAL EDITOR</span>
                <h3 className={styles.sheetTitle}>{activeSheet.label}</h3>
              </div>
              <div className={styles.btnRow} style={{ gap: 6 }}>
                {!isDesktop && (
                  <button
                    type="button"
                    className={styles.miniBtn}
                    onClick={() => setSheetExpanded((v) => !v)}
                    aria-label={sheetExpanded ? 'Shrink sheet' : 'Expand full screen'}
                  >
                    <CmsIcon name={sheetExpanded ? 'shrink' : 'expand'} size={14} />
                  </button>
                )}
                <button type="button" className={styles.miniBtn} onClick={closeSheet} aria-label="Close editor">
                  <CmsIcon name="close" size={14} />
                </button>
              </div>
            </div>
            {renderActiveSheetContent()}
          </div>
        </div>
      )}

      {/* 7. FIRST-TIME OPTIONAL 6-STEP QUICK GUIDE */}
      {showGuide && (
        <div className={styles.sheetBackdrop} style={{ alignItems: 'center', justifyContent: 'center' }} onClick={() => setShowGuide(false)}>
          <div className={styles.guideModal} onClick={(e) => e.stopPropagation()}>
            <div className={styles.listRow} style={{ padding: 0, border: 'none', background: 'transparent' }}>
              <h3 className={styles.sheetTitle}>Welcome to Visual Website Editor</h3>
              <button type="button" className={styles.miniBtn} onClick={() => setShowGuide(false)}>Skip</button>
            </div>
            <div className={styles.guideStep}><span className={styles.guideNum}>1</span><span><strong>Open any page</strong> using the top Pages menu.</span></div>
            <div className={styles.guideStep}><span className={styles.guideNum}>2</span><span><strong>Tap any glowing Pencil</strong> to edit text, images, events, staff, or rules right on the page.</span></div>
            <div className={styles.guideStep}><span className={styles.guideNum}>3</span><span><strong>Tap + Add</strong> to insert new banners, cards, galleries, or notices.</span></div>
            <div className={styles.guideStep}><span className={styles.guideNum}>4</span><span><strong>Tap Sections</strong> to rearrange order or hide sections without deleting them.</span></div>
            <div className={styles.guideStep}><span className={styles.guideNum}>5</span><span><strong>Tap Preview &amp; Publish</strong> when you are happy — drafts never change the live site until you publish.</span></div>
            <div className={styles.guideStep}><span className={styles.guideNum}>6</span><span><strong>Tap History</strong> anytime to restore a savepoint or return to Original NOVA BLAZE.</span></div>
            <button type="button" className={`${styles.btn} ${styles.btnPrimary}`} onClick={() => setShowGuide(false)}>
              Start Editing
            </button>
          </div>
        </div>
      )}

      {/* 8. TOAST FEEDBACK */}
      {toastMessage && (
        <div className={styles.toast} role="status" aria-live="polite">
          {toastMessage}
        </div>
      )}
    </>
  );
}
