import { useEffect, useState, type FormEvent } from 'react';
import { createPortal } from 'react-dom';
import { useAuth } from '../../context/AuthContext';
import { getSupabaseClient } from '../../lib/supabase';
import { validatePlatoProfileUrl } from '../../utils/platoValidation';
import { ChamferBox } from '../ui/ChamferBox';
import { ChamferButton } from '../ui/ChamferButton';
import styles from './AccountRegistrationModal.module.css';

export function AccountRegistrationModal() {
  const {
    user,
    connectModalMode,
    closeConnectModal,
    completeLocalProfileLink,
    refreshProfile,
  } = useAuth();

  const [platoLink, setPlatoLink] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!connectModalMode) return;
    setError(null);
    setSuccessMsg(null);
    setSubmitting(false);
  }, [connectModalMode]);

  useEffect(() => {
    if (!connectModalMode) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !submitting) closeConnectModal();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [connectModalMode, submitting, closeConnectModal]);

  if (!connectModalMode || !user) return null;

  const isRefresh = connectModalMode === 'refresh';

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccessMsg(null);

    const check = validatePlatoProfileUrl(platoLink);
    if (!check.valid || !check.normalizedUrl) {
      setError(
        'This Plato link has expired or is invalid. Please generate a new friend link and try again.',
      );
      return;
    }

    const supabase = getSupabaseClient();
    if (!supabase) {
      setError('Unable to connect your Plato profile right now. Please try again later.');
      return;
    }

    setSubmitting(true);
    try {
      const { data, error: fnErr } = await supabase.functions.invoke('resolve-plato-link', {
        body: { profileUrl: check.normalizedUrl, mode: connectModalMode },
      });

      if (fnErr) {
        let serverMessage: string | null = null;
        try {
          const ctx = (fnErr as unknown as { context?: Response }).context;
          if (ctx && typeof ctx.json === 'function') {
            const payload = (await ctx.json()) as { error?: string };
            if (payload?.error) serverMessage = payload.error;
          }
        } catch {
          // fallback below
        }
        setError(
          serverMessage ||
            'Unable to connect your Plato profile right now. Please try again later.',
        );
        return;
      }

      if (!data?.resolved || !data?.profile?.platoHandle) {
        setError(
          data?.error ||
            'This Plato link has expired or is invalid. Please generate a new friend link and try again.',
        );
        return;
      }

      setSuccessMsg(
        isRefresh ? 'PROFILE REFRESHED SUCCESSFULLY.' : 'ACCOUNT CREATED SUCCESSFULLY.',
      );
      await refreshProfile();
      completeLocalProfileLink({
        platoHandle: String(data.profile.platoHandle),
        avatarUrl: data.profile.avatarUrl ?? null,
        xp: typeof data.profile.xp === 'number' ? data.profile.xp : 0,
        level: typeof data.profile.level === 'number' ? data.profile.level : null,
        rankTitle: data.profile.rankTitle ?? 'Unranked',
      });
      setPlatoLink('');
    } catch {
      setError('Unable to connect your Plato profile right now. Please try again later.');
    } finally {
      setSubmitting(false);
    }
  };

  const modalNode = (
    <div
      className={styles.backdrop}
      role="presentation"
      onClick={(e) => {
        if (e.target === e.currentTarget && !submitting) closeConnectModal();
      }}
    >
      <div
        className={styles.dialogWrap}
        role="dialog"
        aria-modal="true"
        aria-label={isRefresh ? 'Refresh Plato profile' : 'Connect Plato'}
      >
        <ChamferBox
          className={styles.card}
          innerClassName={styles.inner}
          accent="both-bevel"
        >
          <div className={styles.topRow}>
            <span className={styles.eyebrow}>
              {isRefresh ? 'UPDATE ACCOUNT' : 'NOVA BLAZE ACCOUNT'}
            </span>
            <button
              type="button"
              className={styles.closeBtn}
              onClick={closeConnectModal}
              disabled={submitting}
              aria-label="Close connect Plato modal"
            >
              CLOSE
            </button>
          </div>

          <h2 className={styles.title}>
            {isRefresh ? 'UPDATE ACCOUNT' : 'CONNECT PLATO'}
          </h2>

          <p className={styles.lead}>
            {isRefresh
              ? 'To update your profile picture, ranks, and name to the latest, paste your latest Plato friend link.'
              : 'Connect your Google account with your Plato friend link. Once connected, you must use this same Google account to log in.'}
          </p>

          <form className={styles.stageBody} onSubmit={(e) => void handleSubmit(e)} noValidate>
            <input
              id="plato-friend-link"
              type="url"
              className={styles.input}
              placeholder="Paste your Plato friend link..."
              aria-label="Plato friend link"
              value={platoLink}
              disabled={submitting}
              onChange={(e) => {
                setPlatoLink(e.target.value);
                setError(null);
              }}
            />

            <p className={styles.statusOk}>Google account connected.</p>

            {error && (
              <p className={styles.error} role="alert">
                {error}
              </p>
            )}
            {successMsg && (
              <p className={styles.notice} role="status">
                {successMsg}
              </p>
            )}

            <ChamferButton
              type="submit"
              variant="primary"
              disabled={submitting}
              className={styles.submitBtn}
            >
              {submitting
                ? 'CONNECTING...'
                : isRefresh
                  ? 'UPDATE ACCOUNT'
                  : 'CONNECT PLATO'}
            </ChamferButton>
          </form>
        </ChamferBox>
      </div>
    </div>
  );

  return typeof document !== 'undefined'
    ? createPortal(modalNode, document.body)
    : modalNode;
}
