import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { getSupabaseClient, isSupabaseConfigured } from '../lib/supabase';
import type { AccountLinkStatus, RankTierName, UserRole } from '../types/arena';

export interface AuthUser {
  /** Immutable Supabase Auth UUID (or verified OAuth subject) */
  id: string;
  /** Public NOVA BLAZE identity — NEVER Google display name or email */
  publicDisplayName: string;
  role: UserRole;
  /** Null for unlinked Watchers (visually displayed as ∞) */
  level: number | null;
  levelProgress: number;
  xp: number;
  rankTitle: RankTierName | 'Unranked';
  accountStatus: AccountLinkStatus;
  platoHandle: string | null;
  /** Default NOVA BLAZE avatar or verified Plato avatar — NEVER Google avatar */
  avatarUrl: string | null;
  /** Verified provider auth indicator (email kept private, never rendered publicly) */
  provider: 'google';
  isVerifiedPlato: boolean;
}

interface AuthContextValue {
  user: AuthUser | null;
  isLoadingSession: boolean;
  isSigningIn: boolean;
  authError: string | null;
  isSupabaseReady: boolean;
  registrationModalOpen: boolean;
  openRegistrationModal: () => void;
  closeRegistrationModal: () => void;
  signInWithGoogle: (openRegistrationAfter?: boolean) => void;
  signOut: () => Promise<void>;
  refreshProfile: () => Promise<void>;
  clearAuthError: () => void;
}

const DEFAULT_GOOGLE_CLIENT_ID =
  '135400540148-8je1tdic3ctplm78dkgcbsqn32ndo95k.apps.googleusercontent.com';

const GOOGLE_CLIENT_ID =
  (import.meta.env.VITE_GOOGLE_CLIENT_ID as string | undefined)?.trim() ||
  DEFAULT_GOOGLE_CLIENT_ID;

const PENDING_REG_KEY = 'nb_open_reg_after_oauth';

interface GoogleTokenResponse {
  access_token?: string;
  error?: string;
}

interface GoogleTokenClient {
  requestAccessToken: (overrideConfig?: { prompt?: string }) => void;
}

interface GoogleWindow extends Window {
  google?: {
    accounts?: {
      oauth2?: {
        initTokenClient: (config: {
          client_id: string;
          scope: string;
          callback: (response: GoogleTokenResponse) => void;
          error_callback?: (err: { type?: string }) => void;
        }) => GoogleTokenClient;
      };
    };
  };
}

let gisLoadPromise: Promise<void> | null = null;

function loadGoogleIdentityScript(): Promise<void> {
  const win = window as GoogleWindow;
  if (win.google?.accounts?.oauth2) return Promise.resolve();
  if (gisLoadPromise) return gisLoadPromise;

  gisLoadPromise = new Promise<void>((resolve, reject) => {
    const existing = document.querySelector<HTMLScriptElement>(
      'script[src="https://accounts.google.com/gsi/client"]',
    );
    if (existing) {
      existing.addEventListener('load', () => resolve(), { once: true });
      existing.addEventListener(
        'error',
        () => {
          gisLoadPromise = null;
          reject(new Error('Failed to load Google Sign-In.'));
        },
        { once: true },
      );
      return;
    }

    const script = document.createElement('script');
    script.src = 'https://accounts.google.com/gsi/client';
    script.async = true;
    script.defer = true;
    script.onload = () => resolve();
    script.onerror = () => {
      gisLoadPromise = null;
      reject(new Error('Could not connect to Google Sign-In. Check your connection.'));
    };
    document.head.appendChild(script);
  });

  return gisLoadPromise;
}

/** Strict default Watcher identity for any newly authenticated Google account */
export function createDefaultWatcherUser(id: string): AuthUser {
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
    isVerifiedPlato: false,
  };
}

function getSafeRedirectUrl(): string {
  // Prevent open redirects by strictly anchoring to current origin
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
  const [registrationModalOpen, setRegistrationModalOpen] = useState(false);

  const hydrateFromSupabase = useCallback(async (uid: string): Promise<AuthUser> => {
    const supabase = getSupabaseClient();
    const fallbackWatcher = createDefaultWatcherUser(uid);
    if (!supabase) return fallbackWatcher;

    try {
      const [{ data: profile }, { data: roleRow }, { data: platoRow }] = await Promise.all([
        supabase
          .from('profiles')
          .select('public_display_name, avatar_url, link_status, level, xp, rank_title')
          .eq('id', uid)
          .maybeSingle(),
        supabase.from('user_roles').select('role').eq('user_id', uid).maybeSingle(),
        supabase
          .from('plato_identities')
          .select('plato_handle, plato_avatar_url')
          .eq('user_id', uid)
          .maybeSingle(),
      ]);

      const linkStatus = (profile?.link_status as AccountLinkStatus | undefined) ?? 'UNLINKED';
      const isVerified = linkStatus === 'VERIFIED' && Boolean(platoRow?.plato_handle);
      const role = (roleRow?.role as UserRole | undefined) ?? 'WATCHER';
      const xp = typeof profile?.xp === 'number' ? profile.xp : 0;
      const level = isVerified && typeof profile?.level === 'number' ? profile.level : null;
      const levelProgress =
        isVerified && level !== null ? Math.min(100, Math.round(((xp % 250) / 250) * 100)) : 0;

      return {
        id: uid,
        publicDisplayName: isVerified
          ? (platoRow?.plato_handle || profile?.public_display_name || 'UNKNOWN')
          : 'UNKNOWN',
        role: isVerified ? role : 'WATCHER',
        level,
        levelProgress,
        xp,
        rankTitle: isVerified
          ? ((profile?.rank_title as RankTierName | undefined) ?? 'Unranked')
          : 'Unranked',
        accountStatus: linkStatus,
        platoHandle: isVerified ? (platoRow?.plato_handle ?? null) : null,
        avatarUrl: isVerified ? (platoRow?.plato_avatar_url ?? profile?.avatar_url ?? null) : null,
        provider: 'google',
        isVerifiedPlato: isVerified,
      };
    } catch {
      return fallbackWatcher;
    }
  }, []);

  // Restore trusted Supabase PKCE session (never from arbitrary localStorage)
  useEffect(() => {
    if (initialUser !== undefined) return;
    const supabase = getSupabaseClient();
    if (!supabase) {
      setIsLoadingSession(false);
      // Preload GIS script when Supabase URL is not yet configured
      if (typeof document !== 'undefined') {
        void loadGoogleIdentityScript().catch(() => {
          // handled on click
        });
      }
      return;
    }

    let mounted = true;
    void supabase.auth
      .getSession()
      .then(async ({ data, error }) => {
        if (!mounted) return;
        if (error) {
          setAuthError('Session expired or invalid. Please sign in again.');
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
          if (!mounted) return;
          setUser(hydrated);
          try {
            if (window.sessionStorage.getItem(PENDING_REG_KEY) === '1') {
              window.sessionStorage.removeItem(PENDING_REG_KEY);
              if (!hydrated.isVerifiedPlato) setRegistrationModalOpen(true);
            }
          } catch {
            // ignore
          }
        });
      } else {
        setUser(null);
        setRegistrationModalOpen(false);
      }
    });

    return () => {
      mounted = false;
      sub.subscription.unsubscribe();
    };
  }, [initialUser, hydrateFromSupabase]);

  const refreshProfile = useCallback(async () => {
    if (!user?.id) return;
    const hydrated = await hydrateFromSupabase(user.id);
    setUser(hydrated);
  }, [user?.id, hydrateFromSupabase]);

  const signInWithGoogle = useCallback((openRegistrationAfter = false) => {
    setAuthError(null);
    setIsSigningIn(true);

    if (openRegistrationAfter) {
      try {
        window.sessionStorage.setItem(PENDING_REG_KEY, '1');
      } catch {
        // ignore
      }
    }

    const supabase = getSupabaseClient();
    if (supabase) {
      void supabase.auth
        .signInWithOAuth({
          provider: 'google',
          options: {
            redirectTo: getSafeRedirectUrl(),
            scopes: 'openid email',
            queryParams: {
              prompt: 'select_account',
            },
          },
        })
        .then(({ error }) => {
          if (error) {
            setIsSigningIn(false);
            setAuthError(error.message || 'Unable to start Google sign-in.');
          }
        });
      return;
    }

    // Fallback: Direct Google OAuth 2.0 popup (minimal openid scope only; session-only in memory,
    // strictly maps to default UNKNOWN / WATCHER / LVL ∞ identity — never exposes Google name/avatar)
    void loadGoogleIdentityScript()
      .then(() => {
        const win = window as GoogleWindow;
        const oauth2 = win.google?.accounts?.oauth2;
        if (!oauth2) {
          throw new Error('Google Sign-In is unavailable in this browser.');
        }

        const tokenClient = oauth2.initTokenClient({
          client_id: GOOGLE_CLIENT_ID,
          scope: 'openid',
          callback: async (response) => {
            if (response.error || !response.access_token) {
              setIsSigningIn(false);
              setAuthError(
                response.error === 'access_denied'
                  ? 'Sign-in was cancelled. Try again when ready.'
                  : 'Google sign-in failed. Confirm this site origin is allowed in Google Cloud.',
              );
              return;
            }

            try {
              const res = await fetch(
                'https://www.googleapis.com/oauth2/v3/userinfo',
                {
                  headers: { Authorization: `Bearer ${response.access_token}` },
                },
              );
              if (!res.ok) throw new Error('Unable to verify Google identity.');
              const data = (await res.json()) as { sub?: string };
              if (!data.sub) throw new Error('Missing verified Google subject.');

              // Strictly assign default Watcher identity; never expose Google display name/email/avatar
              const watcher = createDefaultWatcherUser(`google:${data.sub}`);
              setUser(watcher);
              setAuthError(null);
              if (openRegistrationAfter) {
                setRegistrationModalOpen(true);
                try {
                  window.sessionStorage.removeItem(PENDING_REG_KEY);
                } catch {
                  // ignore
                }
              }
            } catch {
              setAuthError('Could not verify Google sign-in. Please try again.');
            } finally {
              setIsSigningIn(false);
            }
          },
          error_callback: (err) => {
            setIsSigningIn(false);
            if (err.type === 'popup_closed') {
              setAuthError('Sign-in popup was closed before completing.');
            } else if (err.type === 'popup_failed_to_open') {
              setAuthError('Popup was blocked. Allow popups for NOVA BLAZE and retry.');
            } else {
              setAuthError('Google sign-in could not be completed.');
            }
          },
        });

        tokenClient.requestAccessToken({ prompt: 'select_account' });
      })
      .catch((err: unknown) => {
        setIsSigningIn(false);
        setAuthError(
          err instanceof Error ? err.message : 'Unable to initialize Google Sign-In.',
        );
      });
  }, []);

  const signOut = useCallback(async () => {
    const supabase = getSupabaseClient();
    if (supabase) {
      await supabase.auth.signOut().catch(() => {
        // ignore network logout failure, still clear local session state
      });
    }
    try {
      window.sessionStorage.removeItem(PENDING_REG_KEY);
      // Clear any legacy untrusted localStorage auth cache
      window.localStorage.removeItem('nb_google_auth_v1');
    } catch {
      // ignore
    }
    setRegistrationModalOpen(false);
    setUser(null);
    setAuthError(null);
  }, []);

  const clearAuthError = useCallback(() => setAuthError(null), []);
  const openRegistrationModal = useCallback(() => setRegistrationModalOpen(true), []);
  const closeRegistrationModal = useCallback(() => setRegistrationModalOpen(false), []);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      isLoadingSession,
      isSigningIn,
      authError,
      isSupabaseReady: isSupabaseConfigured,
      registrationModalOpen,
      openRegistrationModal,
      closeRegistrationModal,
      signInWithGoogle,
      signOut,
      refreshProfile,
      clearAuthError,
    }),
    [
      user,
      isLoadingSession,
      isSigningIn,
      authError,
      registrationModalOpen,
      openRegistrationModal,
      closeRegistrationModal,
      signInWithGoogle,
      signOut,
      refreshProfile,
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
