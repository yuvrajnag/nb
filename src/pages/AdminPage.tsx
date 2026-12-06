import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { SectionHeader } from '../components/ui/SectionHeader';
import { useIsDesktop } from '../hooks/useIsDesktop';
import { StatusPage } from './StatusPage';
import {
  ADMIN_MODULES,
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

const MODULE_GROUPS: AdminModuleMeta['group'][] = [
  'CORE',
  'COMPETITION',
  'COMMUNITY',
  'STUDIO & CONTENT',
  'PLATFORM',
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
    const next = new URLSearchParams(searchParams);
    next.set('tab', id);
    if (id !== 'editor') next.delete('page');
    setSearchParams(next, { replace: true });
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
    <div data-page="admin">
      <SectionHeader title="NOVA BLAZE ADMIN STUDIO" isDesktop={isDesktop} />

      <div className={`${styles.studio} ${!isDesktop ? styles.studioMobile : ''}`}>
        {isDesktop ? (
          <aside className={styles.sidebar} aria-label="Admin Studio modules">
            <div className={styles.sidebarHeader}>
              <span className={styles.sidebarEyebrow}>NO-CODE CONTROL CENTER</span>
              <h2 className={styles.sidebarTitle}>19 STUDIO MODULES</h2>
            </div>

            {MODULE_GROUPS.map((group) => (
              <div key={group} className={styles.navGroup}>
                <span className={styles.groupLabel}>{group}</span>
                {ADMIN_MODULES.filter((m) => m.group === group).map((mod) => (
                  <button
                    key={mod.id}
                    type="button"
                    role="tab"
                    aria-selected={activeTab === mod.id}
                    className={`${styles.navBtn} ${activeTab === mod.id ? styles.navBtnActive : ''}`}
                    onClick={() => handleSelectTab(mod.id)}
                  >
                    {mod.label}
                  </button>
                ))}
              </div>
            ))}
          </aside>
        ) : (
          <div className={styles.mobileModuleSelect}>
            <label className={styles.label} htmlFor="admin-mobile-mod">
              SELECT ADMIN STUDIO MODULE (19)
            </label>
            <select
              id="admin-mobile-mod"
              className={styles.mobileSelect}
              value={activeTab}
              onChange={(e) => handleSelectTab(e.target.value as AdminModuleId)}
            >
              {ADMIN_MODULES.map((mod) => (
                <option key={mod.id} value={mod.id}>
                  [{mod.group}] {mod.label}
                </option>
              ))}
            </select>
          </div>
        )}

        <section className={styles.mainCol} aria-label={activeMeta.label}>
          <div className={styles.moduleHeader}>
            <div>
              <h2 className={styles.moduleTitle}>{activeMeta.label}</h2>
              <p className={styles.moduleDesc}>{activeMeta.description}</p>
            </div>
            <span className={styles.badge}>SUPER ADMIN · SERVER VERIFIED</span>
          </div>

          {renderModule()}
        </section>
      </div>
    </div>
  );
}
