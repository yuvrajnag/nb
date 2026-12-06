import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { useArena } from '../../context/ArenaContext';
import { useAuth } from '../../context/AuthContext';
import { getSupabaseClient } from '../../lib/supabase';
import {
  generateVerificationChallengeCode,
  validatePlatoProfileUrl,
} from '../../utils/platoValidation';
import { ChamferBox } from '../ui/ChamferBox';
import { ChamferButton } from '../ui/ChamferButton';
import { RoleBadge } from '../ui/RoleBadge';
import styles from './AccountRegistrationModal.module.css';

type Stage = 1 | 2 | 3 | 4 | 5 | 6;

interface ResolvedPreview {
  platoHandle: string;
  avatarUrl: string | null;
  zenoRank: number | null;
  xp: number | null;
  level: number | null;
  rankTitle: string;
  resolutionSource: 'authorized_resolver' | 'manual_entry';
}

export function AccountRegistrationModal() {
  const { data } = useArena();
  const {
    user,
    isSupabaseReady,
    registrationModalOpen,
    closeRegistrationModal,
    refreshProfile,
  } = useAuth();

  const [stage, setStage] = useState<Stage>(1);
  const [platoLink, setPlatoLink] = useState('');
  const [manualHandle, setManualHandle] = useState('');
  const [needsManualHandle, setNeedsManualHandle] = useState(false);
  const [resolving, setResolving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [preview, setPreview] = useState<ResolvedPreview | null>(null);
  const [challengeCode, setChallengeCode] = useState<string>('');
  const [challengeExpiresAt, setChallengeExpiresAt] = useState<string>('');
  const [copiedCmd, setCopiedCmd] = useState(false);

  useEffect(() => {
    if (!registrationModalOpen) return;
    setStage(1);
    setError(null);
    setNotice(null);
    setNeedsManualHandle(false);
    setCopiedCmd(false);
  }, [registrationModalOpen]);

  useEffect(() => {
    if (!registrationModalOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeRegistrationModal();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [registrationModalOpen, closeRegistrationModal]);

  if (!registrationModalOpen || !user) return null;

  const lookupZenoRanking = (handle: string) => {
    const clean = handle.trim().replace(/^@/, '').toLowerCase();
    return (
      data.fullLeaderboard.find(
        (entry) => entry.playerName.replace(/^@/, '').toLowerCase() === clean,
      ) ?? null
    );
  };

  const handleValidateAndResolve = async () => {
    setError(null);
    setNotice(null);

    const check = validatePlatoProfileUrl(platoLink);
    if (!check.valid) {
      setError(check.reason ?? 'Invalid Plato profile link.');
      return;
    }

    setStage(2);
    setResolving(true);

    try {
      const supabase = getSupabaseClient();
      if (supabase) {
        const { data: fnData, error: fnErr } = await supabase.functions.invoke(
          'resolve-plato-link',
          { body: { profileUrl: check.normalizedUrl } },
        );

        if (!fnErr && fnData?.resolved && fnData.profile?.platoHandle) {
          const handle = String(fnData.profile.platoHandle);
          const lb = lookupZenoRanking(handle);
          setPreview({
            platoHandle: handle,
            avatarUrl: fnData.profile.avatarUrl ?? null,
            zenoRank: lb ? lb.rank : null,
            xp: lb ? lb.points : null,
            level: lb ? lb.level : null,
            rankTitle: lb ? lb.rankTitle : 'Unranked',
            resolutionSource: 'authorized_resolver',
          });
          setStage(3);
          return;
        }
      }

      // Honest fallback: never simulate retrieving a Plato profile when automated resolution is unavailable
      setNeedsManualHandle(true);
      setStage(1);
      setNotice(
        'Automated Plato link resolution is not active yet. Enter your exact Plato ID below to proceed to Zeno ownership verification.',
      );
    } catch {
      setNeedsManualHandle(true);
      setStage(1);
      setNotice(
        'Could not reach the profile resolver. Enter your exact Plato ID below to verify ownership via Zeno or staff.',
      );
    } finally {
      setResolving(false);
    }
  };

  const handleContinueManual = () => {
    setError(null);
    const clean = manualHandle.trim().replace(/^@/, '');
    if (!/^[a-zA-Z0-9._-]{2,28}$/.test(clean)) {
      setError('Enter a valid Plato ID (2–28 letters, numbers, dots, underscores, or hyphens).');
      return;
    }
    const lb = lookupZenoRanking(clean);
    setPreview({
      platoHandle: clean,
      avatarUrl: null,
      zenoRank: lb ? lb.rank : null,
      xp: lb ? lb.points : null,
      level: lb ? lb.level : null,
      rankTitle: lb ? lb.rankTitle : 'Unranked',
      resolutionSource: 'manual_entry',
    });
    setStage(3);
  };

  const handleCreateChallenge = async () => {
    if (!preview) return;
    setError(null);
    const code = generateVerificationChallengeCode();
    const expires = new Date(Date.now() + 10 * 60 * 1000);
    setChallengeCode(code);
    setChallengeExpiresAt(expires.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }));

    const supabase = getSupabaseClient();
    if (supabase) {
      const { error: dbErr } = await supabase.from('verification_challenges').insert({
        user_id: user.id,
        intended_plato_handle: preview.platoHandle,
        intended_handle_normalized: preview.platoHandle.toLowerCase(),
        challenge_code: code,
        expires_at: expires.toISOString(),
      });
      if (dbErr) {
        setError('Could not register verification challenge with server. Please retry.');
        return;
      }
    }
    setStage(5);
  };

  const handleCopyVerifyCmd = async () => {
    try {
      await navigator.clipboard.writeText(`/verify ${challengeCode}`);
      setCopiedCmd(true);
      window.setTimeout(() => setCopiedCmd(false), 1800);
    } catch {
      setCopiedCmd(false);
    }
  };

  const handleCheckVerificationStatus = async () => {
    setError(null);
    if (!isSupabaseReady) {
      setError(
        'Backend database (VITE_SUPABASE_URL) is not configured yet. Automated Zeno verification will activate once your Supabase Project URL is connected.',
      );
      return;
    }
    await refreshProfile();
    setStage(6);
  };

  const modalNode = (
    <div
      className={styles.backdrop}
      role="presentation"
      onClick={(e) => {
        if (e.target === e.currentTarget) closeRegistrationModal();
      }}
    >
      <div
        className={styles.dialogWrap}
        role="dialog"
        aria-modal="true"
        aria-label={user.isVerifiedPlato ? 'Manage Nova Blaze Account' : 'Create Nova Blaze Account'}
      >
        <ChamferBox
          className={styles.card}
          innerClassName={styles.inner}
          accent="both-bevel"
        >
          <div className={styles.topRow}>
            <span className={styles.eyebrow}>
              {user.isVerifiedPlato ? 'ACCOUNT MANAGEMENT' : `LINK PLATO IDENTITY · STEP ${stage}/6`}
            </span>
            <button
              type="button"
              className={styles.closeBtn}
              onClick={closeRegistrationModal}
              aria-label="Close account modal"
            >
              CLOSE
            </button>
          </div>

          <h2 className={styles.title}>
            {user.isVerifiedPlato ? 'MANAGE ACCOUNT' : 'CREATE PLAYER ACCOUNT'}
          </h2>

          {user.isVerifiedPlato ? (
            <div className={styles.stageBody}>
              <div className={styles.summaryBox}>
                <div className={styles.summaryRow}>
                  <span>VERIFIED PLATO ID</span>
                  <strong>@{user.platoHandle}</strong>
                </div>
                <div className={styles.summaryRow}>
                  <span>ROLE</span>
                  <RoleBadge role={user.role} compact />
                </div>
                <div className={styles.summaryRow}>
                  <span>LEVEL / RANK</span>
                  <strong>
                    {user.level !== null ? `LVL ${user.level}` : 'LVL ∞'} · {user.rankTitle}
                  </strong>
                </div>
                <div className={styles.summaryRow}>
                  <span>ACCOUNT UUID</span>
                  <code className={styles.uuid}>{user.id.slice(0, 12)}…</code>
                </div>
              </div>
              <p className={styles.hint}>
                Plato profile links expire roughly every 7 days. Your verified NOVA BLAZE account stays active permanently — refresh your profile link anytime without losing ranks or rewards.
              </p>
              <div className={styles.actions}>
                <ChamferButton variant="outline" onClick={() => setStage(1)}>
                  REFRESH PLATO LINK
                </ChamferButton>
                <ChamferButton variant="chip" onClick={closeRegistrationModal}>
                  DONE
                </ChamferButton>
              </div>
            </div>
          ) : (
            <>
              {/* Stage 1: Paste Plato Link */}
              {stage === 1 && (
                <div className={styles.stageBody}>
                  <p className={styles.lead}>
                    Paste your temporary Plato profile link to start linking your verified player identity.
                  </p>
                  <label htmlFor="plato-link-input" className={styles.fieldLabel}>
                    PLATO PROFILE LINK (HTTPS)
                  </label>
                  <input
                    id="plato-link-input"
                    type="url"
                    className={styles.input}
                    placeholder="https://platoapp.com/link/..."
                    value={platoLink}
                    onChange={(e) => {
                      setPlatoLink(e.target.value);
                      setError(null);
                    }}
                  />
                  <p className={styles.hint}>
                    Plato links rotate every ~7 days and are never used as your login password or database key.
                  </p>

                  {needsManualHandle && (
                    <div className={styles.manualBox}>
                      <label htmlFor="plato-handle-input" className={styles.fieldLabel}>
                        EXACT PLATO ID (MANUAL VERIFICATION PATH)
                      </label>
                      <input
                        id="plato-handle-input"
                        type="text"
                        className={styles.input}
                        placeholder="e.g. YourPlatoID"
                        value={manualHandle}
                        onChange={(e) => {
                          setManualHandle(e.target.value);
                          setError(null);
                        }}
                      />
                    </div>
                  )}

                  {notice && <p className={styles.notice}>{notice}</p>}
                  {error && (
                    <p className={styles.error} role="alert">
                      {error}
                    </p>
                  )}

                  <div className={styles.actions}>
                    {!needsManualHandle ? (
                      <ChamferButton
                        variant="primary"
                        onClick={() => void handleValidateAndResolve()}
                        disabled={resolving}
                      >
                        VALIDATE &amp; CONTINUE
                      </ChamferButton>
                    ) : (
                      <ChamferButton variant="primary" onClick={handleContinueManual}>
                        CONTINUE TO PREVIEW
                      </ChamferButton>
                    )}
                  </div>
                </div>
              )}

              {/* Stage 2: Resolving */}
              {stage === 2 && (
                <div className={styles.stageBody}>
                  <p className={styles.lead}>
                    Validating Plato link through authorized server checks…
                  </p>
                </div>
              )}

              {/* Stage 3: Profile Preview */}
              {stage === 3 && preview && (
                <div className={styles.stageBody}>
                  <div className={styles.summaryBox}>
                    <div className={styles.summaryRow}>
                      <span>PLATO ID</span>
                      <strong>@{preview.platoHandle}</strong>
                    </div>
                    <div className={styles.summaryRow}>
                      <span>ZENO POSITION</span>
                      <strong>
                        {preview.zenoRank !== null ? `#${preview.zenoRank}` : 'Unranked'}
                      </strong>
                    </div>
                    <div className={styles.summaryRow}>
                      <span>LEVEL / XP</span>
                      <strong>
                        {preview.level !== null
                          ? `LVL ${preview.level} (${preview.xp?.toLocaleString()} XP)`
                          : 'Unranked (0 XP)'}
                      </strong>
                    </div>
                    <div className={styles.summaryRow}>
                      <span>RANK TIER</span>
                      <strong>{preview.rankTitle}</strong>
                    </div>
                    <div className={styles.summaryRow}>
                      <span>VERIFICATION STATUS</span>
                      <strong className={styles.pendingTag}>UNVERIFIED</strong>
                    </div>
                  </div>

                  <p className={styles.hint}>
                    {preview.zenoRank === null
                      ? 'Not yet on the Zeno leaderboard — you can still register and start climbing!'
                      : 'Zeno ranking record matched. Ownership proof is required before linking.'}
                  </p>

                  <div className={styles.actions}>
                    <ChamferButton variant="chip" onClick={() => setStage(1)}>
                      BACK
                    </ChamferButton>
                    <ChamferButton variant="primary" onClick={() => setStage(4)}>
                      CONFIRM GOOGLE ACCOUNT
                    </ChamferButton>
                  </div>
                </div>
              )}

              {/* Stage 4: Confirm Google Account */}
              {stage === 4 && preview && (
                <div className={styles.stageBody}>
                  <div className={styles.summaryBox}>
                    <div className={styles.summaryRow}>
                      <span>AUTHENTICATION PROVIDER</span>
                      <strong>GOOGLE OAUTH 2.0 (CONNECTED)</strong>
                    </div>
                    <div className={styles.summaryRow}>
                      <span>PUBLIC IDENTITY POLICY</span>
                      <strong>PLATO ID ONLY (GOOGLE EMAIL PRIVATE)</strong>
                    </div>
                    <div className={styles.summaryRow}>
                      <span>TARGET PLATO ID</span>
                      <strong>@{preview.platoHandle}</strong>
                    </div>
                  </div>

                  <p className={styles.hint}>
                    Your real Google name, email, and Google profile photo are never shown publicly on NOVA BLAZE.
                  </p>

                  {error && (
                    <p className={styles.error} role="alert">
                      {error}
                    </p>
                  )}

                  <div className={styles.actions}>
                    <ChamferButton variant="chip" onClick={() => setStage(3)}>
                      BACK
                    </ChamferButton>
                    <ChamferButton
                      variant="primary"
                      onClick={() => void handleCreateChallenge()}
                    >
                      GENERATE OWNERSHIP CHALLENGE
                    </ChamferButton>
                  </div>
                </div>
              )}

              {/* Stage 5: Verify Ownership */}
              {stage === 5 && preview && (
                <div className={styles.stageBody}>
                  <p className={styles.lead}>
                    A link alone cannot prove ownership. Send this one-time command from{' '}
                    <strong>@{preview.platoHandle}</strong> inside Nova Blaze GC:
                  </p>

                  <div className={styles.challengeBox}>
                    <code className={styles.challengeCode}>/verify {challengeCode}</code>
                    <button
                      type="button"
                      className={styles.copyBtn}
                      onClick={() => void handleCopyVerifyCmd()}
                    >
                      {copiedCmd ? 'COPIED' : 'COPY'}
                    </button>
                  </div>

                  <p className={styles.hint}>
                    Single-use challenge · Expires at {challengeExpiresAt}. Never share your Plato password or OTP — Zeno verifies your sender ID automatically.
                  </p>

                  {error && (
                    <p className={styles.error} role="alert">
                      {error}
                    </p>
                  )}

                  <div className={styles.actions}>
                    <ChamferButton variant="chip" onClick={() => setStage(4)}>
                      BACK
                    </ChamferButton>
                    <ChamferButton
                      variant="primary"
                      onClick={() => void handleCheckVerificationStatus()}
                    >
                      I SENT /VERIFY — CHECK STATUS
                    </ChamferButton>
                  </div>
                </div>
              )}

              {/* Stage 6: Status / Complete */}
              {stage === 6 && (
                <div className={styles.stageBody}>
                  <p className={styles.lead}>
                    {user.isVerifiedPlato
                      ? `Welcome, @${user.platoHandle}! Your NOVA BLAZE player account is now verified across the site.`
                      : 'Verification is pending Zeno webhook confirmation or staff review. Once confirmed, your Watcher badge will upgrade automatically.'}
                  </p>
                  <div className={styles.actions}>
                    <ChamferButton variant="primary" onClick={closeRegistrationModal}>
                      RETURN TO ARENA
                    </ChamferButton>
                  </div>
                </div>
              )}
            </>
          )}
        </ChamferBox>
      </div>
    </div>
  );

  return typeof document !== 'undefined'
    ? createPortal(modalNode, document.body)
    : modalNode;
}
