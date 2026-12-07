import { useState } from 'react';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useVisualCms } from '../context/VisualCmsContext';
import { StatusPage } from './StatusPage';
import { EDITOR_PAGES } from '../features/cms/PageLayoutSheets';
import { CmsIcon, type CmsIconName } from '../features/cms/CmsIcons';
import { ContestsModule } from '../features/admin/EventsContestsModules';
import { TicketsAdminModule, WinnersModule } from '../features/admin/WinnersTicketsModules';
import {
  BracketsAdminModule,
  MembersModule,
  SpinsAdminModule,
} from '../features/admin/CommunityToolsModules';
import { ZenoAdminModule } from '../features/admin/MediaBrandModules';
import {
  AnalyticsModule,
  AnnouncementsModule,
  AuditLogsModule,
  SecurityModule,
  SiteSettingsModule,
} from '../features/admin/PlatformConfigModules';
import { OverviewModule } from '../features/admin/OverviewModule';
import styles from './AdminPage.module.css';

type ManageSection = 'members' | 'events' | 'rewards' | 'activity' | 'security';

const MANAGE_TABS: Array<{ id: ManageSection; icon: CmsIconName; label: string; desc: string }> = [
  { id: 'members', icon: 'users', label: 'Members', desc: 'Player accounts, Plato links, and restrictions' },
  { id: 'events', icon: 'events', label: 'Events & Contests', desc: 'Contest judging, community brackets & spin wheels' },
  { id: 'rewards', icon: 'tickets', label: 'Rewards & Tickets', desc: 'Ticket inbox, prize claims & official winners' },
  { id: 'activity', icon: 'activity', label: 'Website Activity', desc: 'Live counts, announcements, analytics & Zeno seasons' },
  { id: 'security', icon: 'shield', label: 'Security & Settings', desc: 'Feature toggles, invite links, audit logs & Super Admins' },
];

export function AdminPage({ defaultArea }: { defaultArea?: 'edit' | 'manage' }) {
  const { user } = useAuth();
  const { enterEditMode, openSheet, hasPendingChanges, pendingChanges } = useVisualCms();
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams, setSearchParams] = useSearchParams();

  const initialArea: 'edit' | 'manage' =
    defaultArea ?? (location.pathname.startsWith('/admin/manage') || searchParams.get('area') === 'manage' ? 'manage' : 'edit');

  const [area, setArea] = useState<'edit' | 'manage'>(initialArea);
  const initialSec = (searchParams.get('section') as ManageSection) || 'rewards';
  const [manageSection, setManageSection] = useState<ManageSection>(
    MANAGE_TABS.some((t) => t.id === initialSec) ? initialSec : 'rewards',
  );
  const [subPanel, setSubPanel] = useState<string>('primary');

  // Strict server-verified Super Admin gate
  if (!user || !user.isAdmin) {
    return (
      <StatusPage
        code="403"
        title="ACCESS DENIED"
        message="This area is restricted to authorized NOVA BLAZE Super Administrators."
      />
    );
  }

  const switchArea = (next: 'edit' | 'manage') => {
    setArea(next);
    navigate(next === 'manage' ? '/admin/manage' : '/admin', { replace: true });
  };

  const selectManageSection = (sec: ManageSection) => {
    setManageSection(sec);
    setSubPanel('primary');
    const next = new URLSearchParams(searchParams);
    next.set('section', sec);
    setSearchParams(next, { replace: true });
  };

  const openVisualEditAt = (route: string, sheetKind?: 'theme' | 'branding' | 'media' | 'history') => {
    enterEditMode();
    navigate(route);
    if (sheetKind) {
      window.setTimeout(() => {
        openSheet({
          kind: sheetKind,
          pageKey: 'home',
          label:
            sheetKind === 'theme'
              ? 'Colors & Theme'
              : sheetKind === 'branding'
                ? 'Logo & Branding'
                : sheetKind === 'media'
                  ? 'Media Library'
                  : 'History & Savepoints',
        });
      }, 60);
    }
  };

  return (
    <div data-page="admin" className={styles.pageRoot}>
      {/* Clean Mobile-First Top Bar */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 10,
          flexWrap: 'wrap',
          marginBottom: 16,
        }}
      >
        <div>
          <span className={styles.sidebarEyebrow}>NOVA BLAZE ADMINISTRATOR</span>
          <h1 className={styles.moduleTitle} style={{ marginTop: 2 }}>
            {area === 'edit' ? 'EDIT WEBSITE' : 'MANAGE COMMUNITY'}
          </h1>
        </div>
        <Link to="/" className={styles.viewSiteLink} style={{ width: 'auto', padding: '10px 14px' }}>
          <CmsIcon name="arrowLeft" size={14} />
          <span>BACK TO WEBSITE</span>
        </Link>
      </div>

      {/* Simple 2-Area Switcher */}
      <div
        role="tablist"
        aria-label="Administrator area"
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
          gap: 10,
          marginBottom: 18,
        }}
      >
        <button
          type="button"
          role="tab"
          aria-selected={area === 'edit'}
          className={area === 'edit' ? styles.btnPrimary : styles.btnSecondary}
          style={{ minHeight: 48, fontSize: 12 }}
          onClick={() => switchArea('edit')}
        >
          <CmsIcon name="pencil" size={15} />
          <span>EDIT WEBSITE</span>
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={area === 'manage'}
          className={area === 'manage' ? styles.btnPrimary : styles.btnSecondary}
          style={{ minHeight: 48, fontSize: 12 }}
          onClick={() => switchArea('manage')}
        >
          <CmsIcon name="settings" size={15} />
          <span>MANAGE COMMUNITY</span>
        </button>
      </div>

      {area === 'edit' ? (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          {/* Primary Visual Builder Callout */}
          <div className={styles.sectionCard} style={{ borderColor: 'rgba(var(--highlight-rgb), 0.52)' }}>
            <span className={styles.label}>VISUAL WEBSITE BUILDER</span>
            <p className={styles.moduleDesc} style={{ margin: 0 }}>
              Open any page below, tap a glowing <strong>Edit</strong> pencil to customize text, images, events, staff, or colors right on the live website, preview your draft, and tap <strong>Publish</strong> when ready.
            </p>
            {hasPendingChanges && (
              <div className={styles.bannerInfo}>
                You have <strong>{pendingChanges.length}</strong> unpublished draft update(s) saved.
              </div>
            )}
            <div className={styles.btnRow}>
              <button
                type="button"
                className={styles.btnPrimary}
                onClick={() => openVisualEditAt('/admin/edit/home')}
              >
                <CmsIcon name="pencil" size={14} />
                <span>START EDITING HOME PAGE</span>
              </button>
              <button
                type="button"
                className={styles.btnSecondary}
                onClick={() => openVisualEditAt('/admin/edit/home', 'theme')}
              >
                <CmsIcon name="palette" size={14} />
                <span>COLORS &amp; THEME</span>
              </button>
              <button
                type="button"
                className={styles.btnSecondary}
                onClick={() => openVisualEditAt('/admin/edit/home', 'branding')}
              >
                <CmsIcon name="brand" size={14} />
                <span>LOGO &amp; BRANDING</span>
              </button>
              <button
                type="button"
                className={styles.btnSecondary}
                onClick={() => openVisualEditAt('/admin/edit/home', 'media')}
              >
                <CmsIcon name="media" size={14} />
                <span>MEDIA LIBRARY</span>
              </button>
              <button
                type="button"
                className={styles.btnSecondary}
                onClick={() => openVisualEditAt('/admin/edit/home', 'history')}
              >
                <CmsIcon name="history" size={14} />
                <span>HISTORY &amp; SAVEPOINTS</span>
              </button>
            </div>
          </div>

          {/* Direct Visual Page Launcher */}
          <div className={styles.sectionCard}>
            <span className={styles.label}>CHOOSE A PAGE TO EDIT VISUALLY</span>
            <div className={styles.actionGrid}>
              {EDITOR_PAGES.map((p) => (
                <button
                  key={p.key}
                  type="button"
                  className={styles.actionTile}
                  onClick={() =>
                    p.key === 'global'
                      ? openVisualEditAt('/admin/edit/home', 'branding')
                      : openVisualEditAt(p.route)
                  }
                >
                  <span className={styles.actionTileIcon} aria-hidden="true">
                    <CmsIcon name={p.icon} size={18} />
                  </span>
                  <span className={styles.actionTileBody}>
                    <span className={styles.actionTileTitle}>{p.label.toUpperCase()}</span>
                    <span className={styles.actionTileDesc}>{p.desc}</span>
                  </span>
                </button>
              ))}
            </div>
          </div>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          {/* 5 Simple Community Management Categories */}
          <div className={styles.quickRail} role="tablist" aria-label="Community management sections">
            {MANAGE_TABS.map((t) => (
              <button
                key={t.id}
                type="button"
                role="tab"
                aria-selected={manageSection === t.id}
                className={`${styles.quickChip} ${manageSection === t.id ? styles.quickChipActive : ''}`}
                onClick={() => selectManageSection(t.id)}
              >
                <CmsIcon name={t.icon} size={14} />
                <span>{t.label}</span>
              </button>
            ))}
          </div>

          {manageSection === 'members' && <MembersModule adminUserId={user.id} />}

          {manageSection === 'events' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div className={styles.btnRow}>
                <button
                  type="button"
                  className={subPanel === 'primary' ? styles.btnPrimary : styles.btnSecondary}
                  onClick={() => setSubPanel('primary')}
                >
                  Creative Contest Judging
                </button>
                <button
                  type="button"
                  className={subPanel === 'brackets' ? styles.btnPrimary : styles.btnSecondary}
                  onClick={() => setSubPanel('brackets')}
                >
                  Community Brackets
                </button>
                <button
                  type="button"
                  className={subPanel === 'spins' ? styles.btnPrimary : styles.btnSecondary}
                  onClick={() => setSubPanel('spins')}
                >
                  Spin Wheels
                </button>
                <button
                  type="button"
                  className={styles.btnSecondary}
                  onClick={() => openVisualEditAt('/admin/edit/events')}
                >
                  <CmsIcon name="pencil" size={13} />
                  <span>Edit Event Cards Visually</span>
                </button>
              </div>
              {subPanel === 'primary' && <ContestsModule adminUserId={user.id} />}
              {subPanel === 'brackets' && <BracketsAdminModule adminUserId={user.id} />}
              {subPanel === 'spins' && <SpinsAdminModule adminUserId={user.id} />}
            </div>
          )}

          {manageSection === 'rewards' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div className={styles.btnRow}>
                <button
                  type="button"
                  className={subPanel === 'primary' ? styles.btnPrimary : styles.btnSecondary}
                  onClick={() => setSubPanel('primary')}
                >
                  Tickets &amp; Claims Inbox
                </button>
                <button
                  type="button"
                  className={subPanel === 'winners' ? styles.btnPrimary : styles.btnSecondary}
                  onClick={() => setSubPanel('winners')}
                >
                  Publish Winners &amp; Rewards
                </button>
              </div>
              {subPanel === 'primary' && <TicketsAdminModule adminUserId={user.id} />}
              {subPanel === 'winners' && <WinnersModule adminUserId={user.id} />}
            </div>
          )}

          {manageSection === 'activity' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div className={styles.btnRow}>
                <button
                  type="button"
                  className={subPanel === 'primary' ? styles.btnPrimary : styles.btnSecondary}
                  onClick={() => setSubPanel('primary')}
                >
                  Live Summary
                </button>
                <button
                  type="button"
                  className={subPanel === 'announcements' ? styles.btnPrimary : styles.btnSecondary}
                  onClick={() => setSubPanel('announcements')}
                >
                  Announcements
                </button>
                <button
                  type="button"
                  className={subPanel === 'zeno' ? styles.btnPrimary : styles.btnSecondary}
                  onClick={() => setSubPanel('zeno')}
                >
                  Zeno Seasons
                </button>
                <button
                  type="button"
                  className={subPanel === 'analytics' ? styles.btnPrimary : styles.btnSecondary}
                  onClick={() => setSubPanel('analytics')}
                >
                  Analytics
                </button>
              </div>
              {subPanel === 'primary' && (
                <OverviewModule
                  adminUserId={user.id}
                  onNavigate={(tab) => {
                    if (tab === 'editor') openVisualEditAt('/admin/edit/home');
                    else if (tab === 'events') openVisualEditAt('/admin/edit/events');
                    else if (tab === 'media') openVisualEditAt('/admin/edit/home', 'media');
                    else if (tab === 'tickets') selectManageSection('rewards');
                    else if (tab === 'members') selectManageSection('members');
                    else if (tab === 'winners') {
                      selectManageSection('rewards');
                      setSubPanel('winners');
                    } else if (tab === 'announcements') setSubPanel('announcements');
                    else if (tab === 'audit') {
                      selectManageSection('security');
                      setSubPanel('audit');
                    }
                  }}
                />
              )}
              {subPanel === 'announcements' && <AnnouncementsModule adminUserId={user.id} />}
              {subPanel === 'zeno' && <ZenoAdminModule adminUserId={user.id} />}
              {subPanel === 'analytics' && <AnalyticsModule />}
            </div>
          )}

          {manageSection === 'security' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div className={styles.btnRow}>
                <button
                  type="button"
                  className={subPanel === 'primary' ? styles.btnPrimary : styles.btnSecondary}
                  onClick={() => setSubPanel('primary')}
                >
                  Features &amp; Links
                </button>
                <button
                  type="button"
                  className={subPanel === 'audit' ? styles.btnPrimary : styles.btnSecondary}
                  onClick={() => setSubPanel('audit')}
                >
                  Activity Log
                </button>
                <button
                  type="button"
                  className={subPanel === 'security' ? styles.btnPrimary : styles.btnSecondary}
                  onClick={() => setSubPanel('security')}
                >
                  Admin Security
                </button>
              </div>
              {subPanel === 'primary' && <SiteSettingsModule adminUserId={user.id} />}
              {subPanel === 'audit' && <AuditLogsModule />}
              {subPanel === 'security' && <SecurityModule />}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
