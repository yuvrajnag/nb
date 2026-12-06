import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { getSupabaseClient, isSupabaseConfigured } from '../lib/supabase';
import type { AccountLinkStatus, RankTierName, UserRole } from '../types/arena';

export interface AuthUser {
  id: string;
  publicDisplayName: string;
  role: UserRole;
  level: number | null;
  levelProgress: number;
  xp: number;
  rankTitle: RankTierName | 'Unranked';
  accountStatus: AccountLinkStatus;
  platoHandle: string | null;
  avatarUrl: string | null;
  provider: 'google';
  isLinkedMember: boolean;
  isVerifiedPlato: boolean;
  isAdmin: boolean;
}

interface AuthContextValue {
  user: AuthUser | null;
  isLoadingSession: boolean;
  isSigningIn: boolean;
  authError: string | null;
  isSupabaseReady: boolean;
  connectModalMode: 'connect' | 'refresh' | null;
  openConnectModal: (mode?: 'connect' | 'refresh', onConnected?: () => void) => void;
  closeConnectModal: () => void;
  requireMemberAccess: (onAllowed: () => void) => boolean;
  signInWithGoogle: () => void;
  signOut: () => Promise<void>;
  refreshProfile: () => Promise<AuthUser | null>;
  completeLocalProfileLink: (profile: {
    platoHandle: string;
    avatarUrl?: string | null;
    xp?: number;
    level?: number | null;
    rankTitle?: RankTierName | 'Unranked';
  }) => void;
  clearAuthError: () => void;
}

export function createDefaultWatcherUser(
  id: string,
  overrides?: Partial<AuthUser>,
): AuthUser {
  return {
    id,
    publicDisplayName: 'UNKNOWN',
    role: 'WATCHER',
    level: null,
    levelProgress: 0,
    xp: 0,
    rankTitle: 'Unranked',
    accountStatus: 'UNLINKED',
    platoHandle: null,
    avatarUrl: null,
    provider: 'google',
    isLinkedMember: false,
    isVerifiedPlato: false,
    isAdmin: false,
    ...overrides,
  };
}

function getSafeRedirectUrl(): string {
  return `${window.location.origin}/`;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({
  children,
  initialUser,
}: {
  children: ReactNode;
  initialUser?: AuthUser | null;
}) {
  const [user, setUser] = useState<AuthUser | null>(() =>
    initialUser !== undefined ? initialUser : null,
  );
  const [isLoadingSession, setIsLoadingSession] = useState<boolean>(
    initialUser === undefined && isSupabaseConfigured,
  );
  const [isSigningIn, setIsSigningIn] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [connectModalMode, setConnectModalMode] = useState<'connect' | 'refresh' | null>(null);
  const pendingActionRef = useRef<(() => void) | null>(null);

  const hydrateFromSupabase = useCallback(async (uid: string): Promise<AuthUser> => {
    const supabase = getSupabaseClient();
    const fallbackWatcher = createDefaultWatcherUser(uid);
    if (!supabase) return fallbackWatcher;

    try {
      const [
        { data: profile },
        { data: roleRow },
        { data: linkedClaim },
        { data: verifiedRow },
        { data: adminFlag },
      ] = await Promise.all([
        supabase
          .from('profiles')
          .select('public_display_name, avatar_url, link_status, level, xp, rank_title')
          .eq('id', uid)
          .maybeSingle(),
        supabase.from('user_roles').select('role').eq('user_id', uid).maybeSingle(),
        supabase
          .from('linked_identity_claims')
          .select('plato_handle, plato_avatar_url')
          .eq('user_id', uid)
          .maybeSingle(),
        supabase
          .from('plato_identities')
          .select('plato_handle, plato_avatar_url')
          .eq('user_id', uid)
          .maybeSingle(),
        supabase.rpc('is_super_admin', { p_uid: uid }),
      ]);

      const linkStatus = (profile?.link_status as AccountLinkStatus | undefined) ?? 'UNLINKED';
      const isVerified = linkStatus === 'VERIFIED' && Boolean(verifiedRow?.plato_handle);
      const isLinked =
        isVerified || (linkStatus === 'LINKED' && Boolean(linkedClaim?.plato_handle || profile?.public_display_name !== 'UNKNOWN'));
      const handle =
        verifiedRow?.plato_handle ??
        linkedClaim?.plato_handle ??
        (isLinked ? profile?.public_display_name ?? null : null);
      const avatar =
        verifiedRow?.plato_avatar_url ??
        linkedClaim?.plato_avatar_url ??
        (isLinked ? profile?.avatar_url ?? null : null);

      const role = (roleRow?.role as UserRole | undefined) ?? (isLinked ? 'MEMBER' : 'WATCHER');
      const xp = typeof profile?.xp === 'number' ? profile.xp : 0;
      const level = isLinked
        ? typeof profile?.level === 'number'
          ? profile.level
          : 1
        : null;
      const levelProgress =
        isLinked && level !== null ? Math.min(100, Math.round(((xp % 250) / 250) * 100)) : 0;

      return {
        id: uid,
        publicDisplayName: isLinked && handle ? handle : 'UNKNOWN',
        role: isLinked ? role : 'WATCHER',
        level,
        levelProgress,
        xp,
        rankTitle: isLinked
          ? ((profile?.rank_title as RankTierName | undefined) ?? 'Unranked')
          : 'Unranked',
        accountStatus: linkStatus,
        platoHandle: isLinked ? handle : null,
        avatarUrl: isLinked ? avatar : null,
        provider: 'google',
        isLinkedMember: isLinked,
        isVerifiedPlato: isVerified,
        isAdmin: Boolean(adminFlag),
      };
    } catch {
      return fallbackWatcher;
    }
  }, []);

  useEffect(() => {
    if (initialUser !== undefined) return;
    const supabase = getSupabaseClient();
    if (!supabase) {
      setIsLoadingSession(false);
      return;
    }

    let mounted = true;
    void supabase.auth
      .getSession()
      .then(async ({ data, error }) => {
        if (!mounted) return;
        if (error) {
          setAuthError('Your session expired. Please sign in with Google again.');
          setUser(null);
        } else if (data.session?.user?.id) {
          const hydrated = await hydrateFromSupabase(data.session.user.id);
          if (mounted) setUser(hydrated);
        } else {
          setUser(null);
        }
      })
      .finally(() => {
        if (mounted) setIsLoadingSession(false);
      });

    const { data: sub } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!mounted) return;
      if (session?.user?.id) {
        void hydrateFromSupabase(session.user.id).then((hydrated) => {
          if (mounted) setUser(hydrated);
        });
      } else {
        setUser(null);
        setConnectModalMode(null);
        pendingActionRef.current = null;
      }
    });

    return () => {
      mounted = false;
      sub.subscription.unsubscribe();
    };
  }, [initialUser, hydrateFromSupabase]);

  const refreshProfile = useCallback(async (): Promise<AuthUser | null> => {
    if (!user?.id) return null;
    const hydrated = await hydrateFromSupabase(user.id);
    setUser(hydrated);
    return hydrated;
  }, [user?.id, hydrateFromSupabase]);

  const signInWithGoogle = useCallback(() => {
    setAuthError(null);
    const supabase = getSupabaseClient();
    if (!supabase) {
      setAuthError(
        'Google authentication is unavailable until Supabase is configured for this deployment.',
      );
      return;
    }

    setIsSigningIn(true);
    void supabase.auth
      .signInWithOAuth({
        provider: 'google',
        options: {
          redirectTo: getSafeRedirectUrl(),
          scopes: 'openid email',
        },
      })
      .then(({ error }) => {
        if (error) {
          setIsSigningIn(false);
          setAuthError(error.message || 'Unable to sign in with Google. Please try again.');
        }
      });
  }, []);

  const signOut = useCallback(async () => {
    const supabase = getSupabaseClient();
    if (supabase) {
      await supabase.auth.signOut().catch(() => undefined);
    }
    try {
      window.localStorage.removeItem('nb_google_auth_v1');
      window.sessionStorage.clear();
    } catch {
      // ignore
    }
    pendingActionRef.current = null;
    setConnectModalMode(null);
    setUser(null);
    setAuthError(null);
  }, []);

  const openConnectModal = useCallback(
    (mode: 'connect' | 'refresh' = 'connect', onConnected?: () => void) => {
      pendingActionRef.current = onConnected ?? null;
      setConnectModalMode(mode);
    },
    [],
  );

  const closeConnectModal = useCallback(() => {
    setConnectModalMode(null);
    pendingActionRef.current = null;
  }, []);

  const requireMemberAccess = useCallback(
    (onAllowed: () => void): boolean => {
      if (user?.isLinkedMember) {
        onAllowed();
        return true;
      }
      pendingActionRef.current = onAllowed;
      setConnectModalMode('connect');
      return false;
    },
    [user?.isLinkedMember],
  );

  const completeLocalProfileLink = useCallback(
    (profile: {
      platoHandle: string;
      avatarUrl?: string | null;
      xp?: number;
      level?: number | null;
      rankTitle?: RankTierName | 'Unranked';
    }) => {
      setUser((prev) => {
        if (!prev) return prev;
        const xp = profile.xp ?? prev.xp;
        const level =
          typeof profile.level === 'number'
            ? profile.level
            : prev.level ?? 1;
        return {
          ...prev,
          publicDisplayName: profile.platoHandle,
          platoHandle: profile.platoHandle,
          avatarUrl: profile.avatarUrl ?? prev.avatarUrl,
          role: prev.role === 'WATCHER' ? 'MEMBER' : prev.role,
          accountStatus: prev.accountStatus === 'VERIFIED' ? 'VERIFIED' : 'LINKED',
          isLinkedMember: true,
          xp,
          level,
          levelProgress: Math.min(100, Math.round(((xp % 250) / 250) * 100)),
          rankTitle: profile.rankTitle ?? prev.rankTitle,
        };
      });
      const next = pendingActionRef.current;
      pendingActionRef.current = null;
      setConnectModalMode(null);
      if (next) next();
    },
    [],
  );

  const clearAuthError = useCallback(() => setAuthError(null), []);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      isLoadingSession,
      isSigningIn,
      authError,
      isSupabaseReady: isSupabaseConfigured,
      connectModalMode,
      openConnectModal,
      closeConnectModal,
      requireMemberAccess,
      signInWithGoogle,
      signOut,
      refreshProfile,
      completeLocalProfileLink,
      clearAuthError,
    }),
    [
      user,
      isLoadingSession,
      isSigningIn,
      authError,
      connectModalMode,
      openConnectModal,
      closeConnectModal,
      requireMemberAccess,
      signInWithGoogle,
      signOut,
      refreshProfile,
      completeLocalProfileLink,
      clearAuthError,
    ],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside <AuthProvider>');
  }
  return ctx;
}
