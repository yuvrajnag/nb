import { useEffect, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { useArena } from '../context/ArenaContext';
import { useAuth } from '../context/AuthContext';
import { useIsDesktop } from '../hooks/useIsDesktop';
import { getSupabaseClient } from '../lib/supabase';
import { validatePlatoProfileUrl } from '../utils/platoValidation';
import { ChamferBox } from '../components/ui/ChamferBox';
import { ChamferButton } from '../components/ui/ChamferButton';
import { SquareAvatar } from '../components/ui/Icons';
import { RoleBadge } from '../components/ui/RoleBadge';
import { SectionHeader } from '../components/ui/SectionHeader';
import { CmsIcon } from '../features/cms/CmsIcons';

interface NotificationRow {
  id: string;
  category: string;
  title: string;
  body: string;
  is_read: boolean;
  created_at: string;
}

const EXPORT_COOLDOWN_MS = 24 * 60 * 60 * 1000;

export function AccountPage() {
  const isDesktop = useIsDesktop();
  const { data } = useArena();
  const { user, openConnectModal, signOut } = useAuth();
  const [notifications, setNotifications] = useState<NotificationRow[]>([]);
  const [statusNotice, setStatusNotice] = useState<string | null>(null);
  const [errorNotice, setErrorNotice] = useState<string | null>(null);

  // Export data anti-spam state (1 export request per 24h)
  const [exportLockedUntil, setExportLockedUntil] = useState<number>(0);
  const [exporting, setExporting] = useState(false);

  // Direct account deletion modal/panel state (NO ticket — confirm + re-verify Plato link)
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deletePlatoLink, setDeletePlatoLink] = useState('');
  const [deleteAck, setDeleteAck] = useState(false);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    if (!user?.id) return;
    try {
      const saved = Number(window.localStorage.getItem(`nb_export_lock_${user.id}`) || '0');
      if (saved > Date.now()) setExportLockedUntil(saved);
    } catch {
      // ignore storage errors
    }

    let active = true;
    const supabase = getSupabaseClient();
    if (!supabase) return;

    void Promise.all([
      supabase
        .from('notifications')
        .select('id, category, title, body, is_read, created_at')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false })
        .limit(12),
      supabase
        .from('tickets')
        .select('created_at, status')
        .eq('user_id', user.id)
        .eq('category_slug', 'account-help')
        .ilike('subject', '%Data Export%')
        .order('created_at', { ascending: false })
        .limit(1),
    ]).then(([notifRes, expRes]) => {
      if (!active) return;
      if (notifRes.data) setNotifications(notifRes.data as NotificationRow[]);
      const latestExp = expRes.data?.[0];
      if (latestExp?.created_at) {
        const ts = new Date(latestExp.created_at).getTime() + EXPORT_COOLDOWN_MS;
        if (ts > Date.now()) setExportLockedUntil(ts);
      }
    });

    return () => {
      active = false;
    };
  }, [user?.id]);

  if (!user) return null;

  const isExportLocked = exportLockedUntil > Date.now();

  const markAllRead = async () => {
    const supabase = getSupabaseClient();
    if (!supabase) return;
    await supabase
      .from('notifications')
      .update({ is_read: true })
      .eq('user_id', user.id)
      .eq('is_read', false);
    setNotifications((prev) => prev.map((n) => ({ ...n, is_read: true })));
  };

  const handleExportData = async () => {
    setErrorNotice(null);
    setStatusNotice(null);

    if (isExportLocked) {
      setErrorNotice('You already exported/requested your data within the last 24 hours.');
      return;
    }

    setExporting(true);
    try {
      // Instant client-side personal account JSON download (zero ticket spam!)
      const exportPayload = {
        exportedAt: new Date().toISOString(),
        account: {
          id: user.id,
          publicDisplayName: user.publicDisplayName,
          platoHandle: user.platoHandle,
          role: user.role,
          level: user.isLinkedMember ? (user.level ?? 1) : null,
          xp: user.xp,
          rankTitle: user.rankTitle,
          status: user.accountStatus,
        },
        wallet: {
          coinsBalance: data.wallet.coinsBalance,
          pipsBalance: data.wallet.pipsBalance,
          pendingCoins: data.wallet.pendingCoins,
          pendingPips: data.wallet.pendingPips,
          deliveredCoins: data.wallet.deliveredCoins,
          deliveredPips: data.wallet.deliveredPips,
          entitlementsCount: data.wallet.entitlements.length,
        },
        notificationsCount: notifications.length,
      };

      const blob = new Blob([JSON.stringify(exportPayload, null, 2)], {
        type: 'application/json',
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `nova-blaze-data-${user.publicDisplayName.toLowerCase()}.json`;
      a.click();
      URL.revokeObjectURL(url);

      const lockUntil = Date.now() + EXPORT_COOLDOWN_MS;
      setExportLockedUntil(lockUntil);
      try {
        window.localStorage.setItem(`nb_export_lock_${user.id}`, String(lockUntil));
      } catch {
        // ignore
      }
      setStatusNotice('Your NOVA BLAZE account data JSON has been downloaded (1 export per 24h).');
    } catch {
      setErrorNotice('Unable to generate data export right now. Please try again later.');
    } finally {
      setExporting(false);
    }
  };

  const handleConfirmDeleteAccount = async (e: FormEvent) => {
    e.preventDefault();
    setErrorNotice(null);
    setStatusNotice(null);

    if (!deleteAck) {
      setErrorNotice('Please tick the confirmation box to proceed with account deletion.');
      return;
    }

    // Linked users must re-submit a valid Plato friend link before deletion
    if (user.isLinkedMember) {
      const check = validatePlatoProfileUrl(deletePlatoLink);
      if (!check.valid) {
        setErrorNotice(
          'Please paste your valid Plato friend link (https://platoapp.com/link/...) to confirm deletion.',
        );
        return;
      }
    }

    const supabase = getSupabaseClient();
    if (!supabase) {
      setErrorNotice('Backend connection is required to delete your account.');
      return;
    }

    setDeleting(true);
    try {
      const { error } = await supabase.rpc('delete_my_account');
      if (error) {
        setErrorNotice(error.message || 'Unable to delete account right now.');
        return;
      }
      setDeleteOpen(false);
      await signOut();
    } catch (err) {
      setErrorNotice(err instanceof Error ? err.message : 'Unable to delete account right now.');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div style={{ paddingBottom: 56, display: 'flex', flexDirection: 'column', gap: 22 }} data-page="account">
      <SectionHeader title="MY ACCOUNT" isDesktop={isDesktop} />

      <ChamferBox accent="both-bevel">
        <div style={{ padding: isDesktop ? 24 : 16, display: 'grid', gap: 18, gridTemplateColumns: isDesktop ? '1.2fr 0.8fr' : '1fr' }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <span style={{ fontFamily: 'var(--font-display)', fontSize: 11, letterSpacing: '0.16em', color: 'var(--gold)' }}>
              PUBLIC PLAYER IDENTITY
            </span>
            <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
              <SquareAvatar
                alt={`${user.publicDisplayName} avatar`}
                avatarUrl={user.avatarUrl}
                frameStyle={data.currentUser.appliedFrame.style}
                frameColor={data.currentUser.appliedFrame.color}
                style={{ width: 60, height: 60, flexShrink: 0 }}
              />
              <div style={{ display: 'flex', flexDirection: 'column', gap: 4, minWidth: 0 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                  <strong style={{ fontFamily: 'var(--font-display)', fontSize: 22 }}>
                    {user.publicDisplayName}
                  </strong>
                  <RoleBadge role={user.role} compact />
                </div>
                <p style={{ fontFamily: 'var(--font-body)', color: 'var(--muted)', fontSize: 14, margin: 0 }}>
                  Level: {user.isLinkedMember ? (user.level ?? 1) : '∞'} · Rank: {user.rankTitle} · Status: {user.accountStatus}
                </p>
              </div>
            </div>
            <p style={{ fontFamily: 'var(--font-body)', color: 'var(--muted)', fontSize: 13, margin: 0, lineHeight: 1.5 }}>
              {user.isLinkedMember
                ? 'To update your profile picture, ranks, and name to the latest, paste your latest Plato friend link using Update Account. Once connected, always sign in with this same Google account.'
                : 'Connect your Google account with your Plato friend link to create your NOVA BLAZE account. Once connected, you must use this same Google account to log in to this account.'}
            </p>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 10, justifyContent: 'center' }}>
            {user.isLinkedMember ? (
              <ChamferButton
                variant="primary"
                style={{ fontSize: 12 }}
                onClick={() => openConnectModal('refresh')}
              >
                UPDATE ACCOUNT
              </ChamferButton>
            ) : (
              <ChamferButton
                variant="primary"
                style={{ fontSize: 12 }}
                onClick={() => openConnectModal('connect')}
              >
                CONNECT GOOGLE WITH PLATO
              </ChamferButton>
            )}
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              <Link to="/tickets" style={{ textDecoration: 'none', flex: '1 1 130px' }}>
                <ChamferButton variant="outline" style={{ width: '100%', fontSize: 12 }}>
                  MY TICKETS
                </ChamferButton>
              </Link>
              {user.isAdmin && (
                <>
                  <Link to="/admin/edit/home" style={{ textDecoration: 'none', flex: '1 1 130px' }}>
                    <ChamferButton variant="primary" style={{ width: '100%', fontSize: 12 }}>
                      <CmsIcon name="pencil" size={13} />
                      <span>EDIT WEBSITE</span>
                    </ChamferButton>
                  </Link>
                  <Link to="/admin/manage" style={{ textDecoration: 'none', flex: '1 1 130px' }}>
                    <ChamferButton variant="outline" style={{ width: '100%', fontSize: 12 }}>
                      MANAGE COMMUNITY
                    </ChamferButton>
                  </Link>
                </>
              )}
            </div>
          </div>
        </div>
      </ChamferBox>

      {/* Rewards Summary */}
      <ChamferBox>
        <div style={{ padding: 18, display: 'flex', flexDirection: 'column', gap: 8 }}>
          <span style={{ fontFamily: 'var(--font-display)', fontSize: 11, color: 'var(--gold)' }}>MY REWARDS</span>
          <strong style={{ fontFamily: 'var(--font-display)', fontSize: 18 }}>
            {data.wallet.entitlements.length} ENTITLEMENTS
          </strong>
          <Link to="/tickets?category=prize-claim" style={{ color: 'var(--gold)', fontSize: 13 }}>
            Open Prize Claim →
          </Link>
        </div>
      </ChamferBox>

      {/* Notifications */}
      <ChamferBox accent="top-left">
        <div style={{ padding: 20, display: 'flex', flexDirection: 'column', gap: 12 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontFamily: 'var(--font-display)', fontSize: 12, color: 'var(--gold)' }}>
              NOTIFICATIONS ({notifications.filter((n) => !n.is_read).length} UNREAD)
            </span>
            {notifications.some((n) => !n.is_read) && (
              <button
                type="button"
                onClick={() => void markAllRead()}
                style={{ background: 'none', border: 'none', color: 'var(--gold)', cursor: 'pointer', fontSize: 12 }}
              >
                MARK ALL READ
              </button>
            )}
          </div>
          {notifications.length === 0 ? (
            <p style={{ color: 'var(--muted)', fontSize: 14 }}>No notifications yet.</p>
          ) : (
            notifications.map((n) => (
              <div
                key={n.id}
                style={{
                  padding: '10px 12px',
                  border: '1px solid rgba(var(--accent-rgb), 0.28)',
                  background: n.is_read ? 'transparent' : 'rgba(var(--accent-rgb), 0.12)',
                }}
              >
                <strong style={{ fontFamily: 'var(--font-display)', fontSize: 12 }}>{n.title}</strong>
                <p style={{ color: 'var(--muted)', fontSize: 13.5, marginTop: 4 }}>{n.body}</p>
              </div>
            ))
          )}
        </div>
      </ChamferBox>

      {/* Privacy & Session Controls */}
      <ChamferBox>
        <div style={{ padding: isDesktop ? 20 : 16, display: 'flex', flexDirection: 'column', gap: 12 }}>
          <span style={{ fontFamily: 'var(--font-display)', fontSize: 12, color: 'var(--gold)' }}>
            PRIVACY &amp; ACCOUNT CONTROLS
          </span>

          {statusNotice && (
            <p style={{ color: 'var(--gold)', fontSize: 13.5, margin: 0 }} role="status">
              {statusNotice}
            </p>
          )}
          {errorNotice && (
            <p style={{ color: '#fca5a5', fontSize: 13.5, margin: 0 }} role="alert">
              {errorNotice}
            </p>
          )}

          <div style={{ display: 'grid', gap: 10, gridTemplateColumns: isDesktop ? 'repeat(3, minmax(0, 1fr))' : '1fr' }}>
            <ChamferButton
              variant="chip"
              disabled={isExportLocked || exporting}
              style={{ width: '100%', fontSize: 11.5 }}
              onClick={() => void handleExportData()}
            >
              {isExportLocked ? 'EXPORTED (24H LIMIT)' : exporting ? 'EXPORTING...' : 'EXPORT DATA'}
            </ChamferButton>
            <ChamferButton
              variant="chip"
              style={{ width: '100%', fontSize: 11.5 }}
              onClick={() => {
                setDeleteOpen((v) => !v);
                setErrorNotice(null);
              }}
            >
              {deleteOpen ? 'CANCEL DELETE' : 'DELETE ACCOUNT'}
            </ChamferButton>
            <ChamferButton
              variant="outline"
              style={{ width: '100%', fontSize: 11.5 }}
              onClick={() => void signOut()}
            >
              SIGN OUT
            </ChamferButton>
          </div>

          {/* Direct Account Deletion Panel — NO ticket required! */}
          {deleteOpen && (
            <form
              onSubmit={(e) => void handleConfirmDeleteAccount(e)}
              style={{
                marginTop: 8,
                padding: 16,
                border: '1px solid rgba(239, 68, 68, 0.5)',
                background: 'rgba(127, 29, 29, 0.16)',
                display: 'flex',
                flexDirection: 'column',
                gap: 12,
              }}
            >
              <strong style={{ fontFamily: 'var(--font-display)', fontSize: 12, color: '#fca5a5', letterSpacing: '0.1em' }}>
                CONFIRM DIRECT ACCOUNT DELETION
              </strong>
              <p style={{ fontSize: 13, color: '#fecaca', margin: 0, lineHeight: 1.45 }}>
                This immediately deletes your NOVA BLAZE profile, unlinks your Plato ID, and signs you out — no ticket needed.
                {user.isLinkedMember && ' Paste your Plato friend link below to confirm.'}
              </p>

              {user.isLinkedMember && (
                <input
                  type="url"
                  value={deletePlatoLink}
                  onChange={(e) => setDeletePlatoLink(e.target.value)}
                  placeholder="Paste your Plato friend link (https://platoapp.com/link/...)"
                  aria-label="Confirm Plato friend link for account deletion"
                  style={{
                    width: '100%',
                    padding: '10px 12px',
                    background: 'rgba(var(--bg-rgb), 0.9)',
                    border: '1px solid rgba(239, 68, 68, 0.55)',
                    color: '#f4f6ff',
                    fontSize: 13.5,
                  }}
                />
              )}

              <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13, color: '#fecaca', cursor: 'pointer' }}>
                <input
                  type="checkbox"
                  checked={deleteAck}
                  onChange={(e) => setDeleteAck(e.target.checked)}
                />
                <span>I confirm I want to delete my NOVA BLAZE account right now.</span>
              </label>

              <button
                type="submit"
                disabled={deleting}
                style={{
                  padding: '10px 16px',
                  background: '#ef4444',
                  color: '#fff',
                  fontFamily: 'var(--font-display)',
                  fontWeight: 800,
                  fontSize: 11.5,
                  letterSpacing: '0.1em',
                  cursor: deleting ? 'wait' : 'pointer',
                  alignSelf: 'flex-start',
                }}
              >
                {deleting ? 'DELETING ACCOUNT...' : 'CONFIRM DELETE ACCOUNT'}
              </button>
            </form>
          )}
        </div>
      </ChamferBox>
    </div>
  );
}
