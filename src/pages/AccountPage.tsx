import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useArena } from '../context/ArenaContext';
import { useAuth } from '../context/AuthContext';
import { useIsDesktop } from '../hooks/useIsDesktop';
import { getSupabaseClient } from '../lib/supabase';
import { ChamferBox } from '../components/ui/ChamferBox';
import { ChamferButton } from '../components/ui/ChamferButton';
import { SquareAvatar } from '../components/ui/Icons';
import { RoleBadge } from '../components/ui/RoleBadge';
import { SectionHeader } from '../components/ui/SectionHeader';

interface NotificationRow {
  id: string;
  category: string;
  title: string;
  body: string;
  is_read: boolean;
  created_at: string;
}

export function AccountPage() {
  const isDesktop = useIsDesktop();
  const { data } = useArena();
  const { user, openConnectModal, signOut } = useAuth();
  const [notifications, setNotifications] = useState<NotificationRow[]>([]);
  const [statusNotice, setStatusNotice] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    const supabase = getSupabaseClient();
    if (!supabase || !user?.id) return;
    void supabase
      .from('notifications')
      .select('id, category, title, body, is_read, created_at')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false })
      .limit(12)
      .then(({ data: rows }) => {
        if (active && rows) setNotifications(rows as NotificationRow[]);
      });
    return () => {
      active = false;
    };
  }, [user?.id]);

  if (!user) return null;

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

  const requestPrivacyAction = async (kind: 'export' | 'delete') => {
    const supabase = getSupabaseClient();
    if (!supabase) {
      setStatusNotice('Connect Supabase to submit account privacy requests.');
      return;
    }
    const code = `NB-ACC-${Math.floor(10000 + Math.random() * 90000)}`;
    const { error } = await supabase.from('tickets').insert({
      ticket_code: code,
      category_slug: 'account-help',
      user_id: user.id,
      subject: kind === 'export' ? 'Personal Data Export Request' : 'Account Deletion Request',
      form_answers: { requestType: kind },
      status: 'OPEN',
    });
    setStatusNotice(
      error
        ? error.message
        : `Privacy request submitted (${code}). Track updates in My Tickets.`,
    );
  };

  return (
    <div style={{ paddingBottom: 56, display: 'flex', flexDirection: 'column', gap: 22 }} data-page="account">
      <SectionHeader title="MY ACCOUNT" isDesktop={isDesktop} />

      <ChamferBox accent="both-bevel">
        <div style={{ padding: isDesktop ? 24 : 16, display: 'grid', gap: 18, gridTemplateColumns: isDesktop ? '1.2fr 0.8fr' : '1fr' }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <span style={{ fontFamily: 'var(--font-display)', fontSize: 11, letterSpacing: '0.16em', color: '#74AEF8' }}>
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
            <p style={{ fontFamily: 'var(--font-body)', color: 'var(--muted)', fontSize: 13, margin: 0 }}>
              Your Google email and Google profile remain private and are never shown to other players.
            </p>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 10, justifyContent: 'center' }}>
            {user.isLinkedMember ? (
              <ChamferButton
                variant="primary"
                style={{ fontSize: 12 }}
                onClick={() => openConnectModal('refresh')}
              >
                REFRESH PLATO
              </ChamferButton>
            ) : (
              <ChamferButton
                variant="primary"
                style={{ fontSize: 12 }}
                onClick={() => openConnectModal('connect')}
              >
                LINK PLATO
              </ChamferButton>
            )}
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              <Link to="/tickets" style={{ textDecoration: 'none', flex: '1 1 130px' }}>
                <ChamferButton variant="outline" style={{ width: '100%', fontSize: 12 }}>
                  MY TICKETS
                </ChamferButton>
              </Link>
              {user.isAdmin && (
                <Link to="/admin" style={{ textDecoration: 'none', flex: '1 1 130px' }}>
                  <ChamferButton variant="outline" style={{ width: '100%', fontSize: 12 }}>
                    ADMIN STUDIO
                  </ChamferButton>
                </Link>
              )}
            </div>
          </div>
        </div>
      </ChamferBox>

      {/* Quick Activity & Rewards Summary */}
      <div style={{ display: 'grid', gap: 14, gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))' }}>
        <ChamferBox>
          <div style={{ padding: 18, display: 'flex', flexDirection: 'column', gap: 8 }}>
            <span style={{ fontFamily: 'var(--font-display)', fontSize: 11, color: '#74AEF8' }}>MY REWARDS</span>
            <strong style={{ fontFamily: 'var(--font-display)', fontSize: 18 }}>
              {data.wallet.entitlements.length} ENTITLEMENTS
            </strong>
            <Link to="/tickets?category=prize-claim" style={{ color: '#74AEF8', fontSize: 13 }}>
              Open Prize Claim →
            </Link>
          </div>
        </ChamferBox>
        <ChamferBox>
          <div style={{ padding: 18, display: 'flex', flexDirection: 'column', gap: 8 }}>
            <span style={{ fontFamily: 'var(--font-display)', fontSize: 11, color: '#74AEF8' }}>TOURNAMENT TOOLS</span>
            <div style={{ display: 'flex', gap: 12, fontSize: 14 }}>
              <Link to="/bracket" style={{ color: '#C4C9FB' }}>My Brackets</Link>
              <Link to="/spin" style={{ color: '#C4C9FB' }}>My Spin Wheels</Link>
              <Link to="/tournaments#frame-creation" style={{ color: '#C4C9FB' }}>Frame Studio</Link>
            </div>
          </div>
        </ChamferBox>
      </div>

      {/* Notifications */}
      <ChamferBox accent="top-left">
        <div style={{ padding: 20, display: 'flex', flexDirection: 'column', gap: 12 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontFamily: 'var(--font-display)', fontSize: 12, color: '#74AEF8' }}>
              NOTIFICATIONS ({notifications.filter((n) => !n.is_read).length} UNREAD)
            </span>
            {notifications.some((n) => !n.is_read) && (
              <button
                type="button"
                onClick={() => void markAllRead()}
                style={{ background: 'none', border: 'none', color: '#74AEF8', cursor: 'pointer', fontSize: 12 }}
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
                  border: '1px solid rgba(52,116,247,0.28)',
                  background: n.is_read ? 'transparent' : 'rgba(52,116,247,0.1)',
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
          <span style={{ fontFamily: 'var(--font-display)', fontSize: 12, color: '#74AEF8' }}>
            PRIVACY &amp; ACCOUNT CONTROLS
          </span>
          {statusNotice && (
            <p style={{ color: '#74AEF8', fontSize: 13.5, margin: 0 }} role="status">
              {statusNotice}
            </p>
          )}
          <div style={{ display: 'grid', gap: 10, gridTemplateColumns: isDesktop ? 'repeat(3, minmax(0, 1fr))' : '1fr' }}>
            <ChamferButton
              variant="chip"
              style={{ width: '100%', fontSize: 11.5 }}
              onClick={() => void requestPrivacyAction('export')}
            >
              EXPORT DATA
            </ChamferButton>
            <ChamferButton
              variant="chip"
              style={{ width: '100%', fontSize: 11.5 }}
              onClick={() => void requestPrivacyAction('delete')}
            >
              DELETE ACCOUNT
            </ChamferButton>
            <ChamferButton
              variant="outline"
              style={{ width: '100%', fontSize: 11.5 }}
              onClick={() => void signOut()}
            >
              SIGN OUT
            </ChamferButton>
          </div>
        </div>
      </ChamferBox>
    </div>
  );
}
