import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { SectionHeader } from '../components/ui/SectionHeader';
import { useIsDesktop } from '../hooks/useIsDesktop';
import { StatusPage } from './StatusPage';
import {
  ADMIN_MODULES,
  QUICK_NAV_IDS,
  type AdminModuleId,
  type AdminModuleMeta,
} from '../features/admin/adminTypes';
import { OverviewModule } from '../features/admin/OverviewModule';
import { WebsiteEditorModule } from '../features/admin/WebsiteEditorModule';
import { ContestsModule, EventsModule } from '../features/admin/EventsContestsModules';
import { TicketsAdminModule, WinnersModule } from '../features/admin/WinnersTicketsModules';
import {
  BracketsAdminModule,
  MembersModule,
  SpinsAdminModule,
} from '../features/admin/CommunityToolsModules';
import {
  FramesAdminModule,
  MediaLibraryModule,
  StaffSponsorsModule,
  ZenoAdminModule,
} from '../features/admin/MediaBrandModules';
import {
  AnalyticsModule,
  AnnouncementsModule,
  AppearanceModule,
  AuditLogsModule,
  SecurityModule,
  SiteSettingsModule,
} from '../features/admin/PlatformConfigModules';
import styles from './AdminPage.module.css';

const MODULE_GROUPS: Array<{ id: AdminModuleMeta['group']; title: string }> = [
  { id: 'CORE', title: 'Essentials' },
  { id: 'COMPETITION', title: 'Events & Prizes' },
  { id: 'COMMUNITY', title: 'Community' },
  { id: 'STUDIO & CONTENT', title: 'Media & Brand' },
  { id: 'PLATFORM', title: 'Site & Safety' },
];

const VALID_IDS = new Set<string>(ADMIN_MODULES.map((m) => m.id));

export function AdminPage() {
  const isDesktop = useIsDesktop();
  const { user } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();

  const initialTab = (() => {
    const q = searchParams.get('tab');
    return q && VALID_IDS.has(q) ? (q as AdminModuleId) : 'overview';
  })();

  const [activeTab, setActiveTab] = useState<AdminModuleId>(initialTab);
  const [navSearch, setNavSearch] = useState('');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const initialPageKey = searchParams.get('page') ?? undefined;

  useEffect(() => {
    const q = searchParams.get('tab');
    if (q && VALID_IDS.has(q) && q !== activeTab) {
      setActiveTab(q as AdminModuleId);
    }
  }, [searchParams, activeTab]);

  const activeMeta = useMemo(
    () => ADMIN_MODULES.find((m) => m.id === activeTab) ?? ADMIN_MODULES[0],
    [activeTab],
  );

  const filteredModules = useMemo(() => {
    const q = navSearch.trim().toLowerCase();
    if (!q) return ADMIN_MODULES;
    return ADMIN_MODULES.filter((m) =>
      `${m.label} ${m.shortLabel} ${m.groupTitle} ${m.description} ${m.keywords}`
        .toLowerCase()
        .includes(q),
    );
  }, [navSearch]);

  const quickNavModules = useMemo(
    () =>
      QUICK_NAV_IDS.map((id) => ADMIN_MODULES.find((m) => m.id === id)).filter(
        (m): m is AdminModuleMeta => Boolean(m),
      ),
    [],
  );

  // Strict server-verified Super Admin gate (works independently of Plato link status!)
  if (!user || !user.isAdmin) {
    return (
      <StatusPage
        code="403"
        title="ACCESS DENIED"
        message="This administrative studio is restricted to authorized NOVA BLAZE Super Administrators verified on the server."
      />
    );
  }

  const handleSelectTab = (id: AdminModuleId) => {
    setActiveTab(id);
    setMobileMenuOpen(false);
    const next = new URLSearchParams(searchParams);
    next.set('tab', id);
    if (id !== 'editor') next.delete('page');
    setSearchParams(next, { replace: true });
    if (typeof window !== 'undefined' && typeof window.scrollTo === 'function') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const renderModule = () => {
    const common = {
      adminUserId: user.id,
      onNavigate: handleSelectTab,
      initialPageKey,
    };
    switch (activeTab) {
      case 'overview':
        return <OverviewModule {...common} />;
      case 'editor':
        return <WebsiteEditorModule {...common} />;
      case 'events':
        return <EventsModule {...common} />;
      case 'contests':
        return <ContestsModule {...common} />;
      case 'winners':
        return <WinnersModule {...common} />;
      case 'tickets':
        return <TicketsAdminModule {...common} />;
      case 'members':
        return <MembersModule {...common} />;
      case 'brackets':
        return <BracketsAdminModule {...common} />;
      case 'spins':
        return <SpinsAdminModule {...common} />;
      case 'media':
        return <MediaLibraryModule {...common} />;
      case 'frames':
        return <FramesAdminModule {...common} />;
      case 'zeno':
        return <ZenoAdminModule {...common} />;
      case 'staff':
        return <StaffSponsorsModule {...common} />;
      case 'announcements':
        return <AnnouncementsModule {...common} />;
      case 'appearance':
        return <AppearanceModule {...common} />;
      case 'settings':
        return <SiteSettingsModule {...common} />;
      case 'analytics':
        return <AnalyticsModule />;
      case 'audit':
        return <AuditLogsModule />;
      case 'security':
        return <SecurityModule />;
      default:
        return <OverviewModule {...common} />;
    }
  };

  return (
    <div data-page="admin" className={styles.pageRoot}>
      <SectionHeader title="NOVA BLAZE ADMIN STUDIO" isDesktop={isDesktop} />

      <div className={`${styles.studio} ${!isDesktop ? styles.studioMobile : ''}`}>
        {isDesktop ? (
          <aside className={styles.sidebar} aria-label="Admin Studio modules">
            <div className={styles.sidebarHeader}>
              <div className={styles.sidebarTopRow}>
                <span className={styles.sidebarEyebrow}>CONTROL CENTER</span>
                <span className={styles.countPill}>19 STUDIO MODULES</span>
              </div>
              <input
                type="search"
                className={styles.sidebarSearch}
                placeholder="Search tools (events, images...)"
                value={navSearch}
                onChange={(e) => setNavSearch(e.target.value)}
                aria-label="Search admin tools"
              />
            </div>

            <div className={styles.sidebarScroll} role="tablist" aria-orientation="vertical">
              {MODULE_GROUPS.map((group) => {
                const items = filteredModules.filter((m) => m.group === group.id);
                if (items.length === 0) return null;
                return (
                  <div key={group.id} className={styles.navGroup}>
                    <span className={styles.groupLabel}>{group.title}</span>
                    {items.map((mod) => (
                      <button
                        key={mod.id}
                        type="button"
                        role="tab"
                        aria-selected={activeTab === mod.id}
                        className={`${styles.navBtn} ${activeTab === mod.id ? styles.navBtnActive : ''}`}
                        onClick={() => handleSelectTab(mod.id)}
                      >
                        <span className={styles.navIcon} aria-hidden="true">
                          {mod.icon}
                        </span>
                        <span className={styles.navText}>{mod.label}</span>
                      </button>
                    ))}
                  </div>
                );
              })}
              {filteredModules.length === 0 && (
                <p className={styles.emptySearch}>No tools match “{navSearch}”.</p>
              )}
            </div>

            <div className={styles.sidebarFooter}>
              <Link to="/" className={styles.viewSiteLink}>
                ← BACK TO LIVE SITE
              </Link>
            </div>
          </aside>
        ) : (
          <div className={styles.mobileNavShell}>
            {/* Sticky Mobile Command Header */}
            <div className={styles.mobileBar}>
              <div className={styles.mobileBarTitleWrap}>
                <span className={styles.mobileBarIcon} aria-hidden="true">
                  {activeMeta.icon}
                </span>
                <div className={styles.mobileBarCopy}>
                  <span className={styles.mobileBarGroup}>{activeMeta.groupTitle}</span>
                  <strong className={styles.mobileBarTitle}>{activeMeta.label}</strong>
                </div>
              </div>
              <button
                type="button"
                className={`${styles.mobileMenuBtn} ${mobileMenuOpen ? styles.mobileMenuBtnOpen : ''}`}
                onClick={() => setMobileMenuOpen((v) => !v)}
                aria-expanded={mobileMenuOpen}
              >
                {mobileMenuOpen ? '✕ CLOSE' : '☰ ALL TOOLS (19)'}
              </button>
            </div>

            {/* 1-Tap Quick Shortcut Pills */}
            <div className={styles.quickRail} role="tablist" aria-label="Quick admin shortcuts">
              {quickNavModules.map((mod) => (
                <button
                  key={mod.id}
                  type="button"
                  role="tab"
                  aria-selected={activeTab === mod.id}
                  className={`${styles.quickChip} ${activeTab === mod.id ? styles.quickChipActive : ''}`}
                  onClick={() => handleSelectTab(mod.id)}
                >
                  <span aria-hidden="true">{mod.icon}</span>
                  <span>{mod.shortLabel}</span>
                </button>
              ))}
            </div>

            {/* Expandable Visual Tool Directory Drawer */}
            {mobileMenuOpen && (
              <div className={styles.mobileDrawer}>
                <div className={styles.mobileDrawerTop}>
                  <span className={styles.sidebarEyebrow}>19 STUDIO MODULES · TAP ANY TOOL</span>
                  <input
                    type="search"
                    className={styles.sidebarSearch}
                    placeholder="Find a tool (events, upload, tickets...)"
                    value={navSearch}
                    onChange={(e) => setNavSearch(e.target.value)}
                  />
                </div>

                {MODULE_GROUPS.map((group) => {
                  const items = filteredModules.filter((m) => m.group === group.id);
                  if (items.length === 0) return null;
                  return (
                    <div key={group.id} className={styles.drawerGroup}>
                      <span className={styles.groupLabel}>{group.title}</span>
                      <div className={styles.drawerGrid}>
                        {items.map((mod) => (
                          <button
                            key={mod.id}
                            type="button"
                            className={`${styles.drawerCard} ${
                              activeTab === mod.id ? styles.drawerCardActive : ''
                            }`}
                            onClick={() => handleSelectTab(mod.id)}
                          >
                            <span className={styles.drawerCardIcon} aria-hidden="true">
                              {mod.icon}
                            </span>
                            <span className={styles.drawerCardTitle}>{mod.label}</span>
                            <span className={styles.drawerCardDesc}>{mod.description}</span>
                          </button>
                        ))}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        <section className={styles.mainCol} aria-label={activeMeta.label}>
          <div className={styles.moduleHeader}>
            <div className={styles.moduleHeaderLeft}>
              {activeTab !== 'overview' && (
                <button
                  type="button"
                  className={styles.backDashBtn}
                  onClick={() => handleSelectTab('overview')}
                >
                  ← DASHBOARD
                </button>
              )}
              <div>
                <h2 className={styles.moduleTitle}>
                  <span className={styles.moduleTitleIcon} aria-hidden="true">
                    {activeMeta.icon}
                  </span>
                  {activeMeta.label}
                </h2>
                <p className={styles.moduleDesc}>{activeMeta.description}</p>
              </div>
            </div>
            <span className={styles.badge}>SUPER ADMIN</span>
          </div>

          {renderModule()}
        </section>
      </div>
    </div>
  );
}
