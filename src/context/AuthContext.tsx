import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';

export interface AuthUser {
  sub: string;
  name: string;
  givenName: string;
  email: string;
  picture?: string;
}

interface AuthContextValue {
  user: AuthUser | null;
  isSigningIn: boolean;
  authError: string | null;
  signInWithGoogle: () => void;
  signOut: () => void;
  clearAuthError: () => void;
}

const AUTH_STORAGE_KEY = 'nb_google_auth_v1';
const DEFAULT_GOOGLE_CLIENT_ID =
  '135400540148-8je1tdic3ctplm78dkgcbsqn32ndo95k.apps.googleusercontent.com';

const GOOGLE_CLIENT_ID =
  (import.meta.env.VITE_GOOGLE_CLIENT_ID as string | undefined)?.trim() ||
  DEFAULT_GOOGLE_CLIENT_ID;

interface GoogleTokenResponse {
  access_token?: string;
  error?: string;
  error_description?: string;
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
          error_callback?: (err: { type?: string; message?: string }) => void;
        }) => GoogleTokenClient;
        revoke?: (token: string, done?: () => void) => void;
      };
    };
  };
}

let gisLoadPromise: Promise<void> | null = null;

function loadGoogleIdentityScript(): Promise<void> {
  const win = window as GoogleWindow;
  if (win.google?.accounts?.oauth2) {
    return Promise.resolve();
  }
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
          reject(new Error('Failed to load Google Sign-In script.'));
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
      reject(new Error('Could not connect to Google Sign-In. Check your internet connection.'));
    };
    document.head.appendChild(script);
  });

  return gisLoadPromise;
}

function readStoredUser(): AuthUser | null {
  try {
    const raw = window.localStorage.getItem(AUTH_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<AuthUser>;
    if (typeof parsed.sub === 'string' && typeof parsed.email === 'string') {
      return {
        sub: parsed.sub,
        name: parsed.name || parsed.email.split('@')[0] || 'Nova Member',
        givenName:
          parsed.givenName ||
          (parsed.name ? parsed.name.split(' ')[0] : parsed.email.split('@')[0]) ||
          'Member',
        email: parsed.email,
        picture: parsed.picture,
      };
    }
    return null;
  } catch {
    return null;
  }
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
    initialUser !== undefined ? initialUser : readStoredUser(),
  );
  const [isSigningIn, setIsSigningIn] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  // Preload Google Identity script while user is on the intro gate
  useEffect(() => {
    if (!user && typeof document !== 'undefined') {
      void loadGoogleIdentityScript().catch(() => {
        // Defer error messaging until user explicitly clicks Sign In
      });
    }
  }, [user]);

  const signInWithGoogle = useCallback(() => {
    setAuthError(null);
    setIsSigningIn(true);

    void loadGoogleIdentityScript()
      .then(() => {
        const win = window as GoogleWindow;
        const oauth2 = win.google?.accounts?.oauth2;
        if (!oauth2) {
          throw new Error('Google Sign-In is unavailable in this browser.');
        }

        const tokenClient = oauth2.initTokenClient({
          client_id: GOOGLE_CLIENT_ID,
          scope: 'openid email profile',
          callback: async (response) => {
            if (response.error || !response.access_token) {
              setIsSigningIn(false);
              setAuthError(
                response.error === 'access_denied'
                  ? 'Sign-in was cancelled. Click below to try again.'
                  : 'Google sign-in failed. Verify this site origin is added in Google Cloud Console.',
              );
              return;
            }

            try {
              const res = await fetch(
                'https://www.googleapis.com/oauth2/v3/userinfo',
                {
                  headers: {
                    Authorization: `Bearer ${response.access_token}`,
                  },
                },
              );
              if (!res.ok) {
                throw new Error('Could not fetch Google profile.');
              }
              const profile = (await res.json()) as {
                sub?: string;
                name?: string;
                given_name?: string;
                email?: string;
                picture?: string;
              };

              if (!profile.sub || !profile.email) {
                throw new Error('Incomplete Google profile returned.');
              }

              const nextUser: AuthUser = {
                sub: profile.sub,
                name: profile.name || profile.email.split('@')[0],
                givenName:
                  profile.given_name ||
                  (profile.name
                    ? profile.name.split(' ')[0]
                    : profile.email.split('@')[0]),
                email: profile.email,
                picture: profile.picture,
              };

              try {
                window.localStorage.setItem(
                  AUTH_STORAGE_KEY,
                  JSON.stringify(nextUser),
                );
              } catch {
                // ignore storage quota errors
              }

              setUser(nextUser);
              setAuthError(null);
            } catch {
              setAuthError(
                'Signed in with Google, but failed to load profile details. Please try again.',
              );
            } finally {
              setIsSigningIn(false);
            }
          },
          error_callback: (err) => {
            setIsSigningIn(false);
            if (err.type === 'popup_closed') {
              setAuthError('Sign-in popup was closed before completing.');
            } else if (err.type === 'popup_failed_to_open') {
              setAuthError('Popup was blocked. Please allow popups for Nova Blaze.');
            } else {
              setAuthError('Google sign-in could not be completed. Please try again.');
            }
          },
        });

        tokenClient.requestAccessToken({ prompt: 'select_account' });
      })
      .catch((err: unknown) => {
        setIsSigningIn(false);
        setAuthError(
          err instanceof Error
            ? err.message
            : 'Unable to initialize Google Sign-In.',
        );
      });
  }, []);

  const signOut = useCallback(() => {
    try {
      window.localStorage.removeItem(AUTH_STORAGE_KEY);
    } catch {
      // ignore
    }
    setUser(null);
    setAuthError(null);
  }, []);

  const clearAuthError = useCallback(() => setAuthError(null), []);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      isSigningIn,
      authError,
      signInWithGoogle,
      signOut,
      clearAuthError,
    }),
    [user, isSigningIn, authError, signInWithGoogle, signOut, clearAuthError],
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
