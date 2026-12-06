import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react';
import { useArena } from '../../context/ArenaContext';
import { useAuth } from '../../context/AuthContext';
import { useCountUp } from '../../hooks/useCountUp';
import { usePrefersReducedMotion } from '../../hooks/usePrefersReducedMotion';
import { soundEngine } from '../../utils/soundEngine';
import { ChamferBox } from '../ui/ChamferBox';
import { NovaBlazeCrest } from '../ui/Icons';
import { SectionHeader } from '../ui/SectionHeader';
import styles from './WalletSection.module.css';

interface WalletSectionProps {
  isDesktop: boolean;
}

export function WalletSection({ isDesktop }: WalletSectionProps) {
  const { data } = useArena();
  const { user: authUser, openConnectModal } = useAuth();
  const { wallet, currentUser } = data;
  const reducedMotion = usePrefersReducedMotion();
  const sectionRef = useRef<HTMLElement | null>(null);
  const [tilt, setTilt] = useState({ rx: 0, ry: 0, gx: 72, gy: 24 });
  /** Privacy-first default: ALL balances masked on initial load & account changes */
  const [hidden, setHidden] = useState(true);

  useEffect(() => {
    setHidden(true);
  }, [authUser?.id]);

  const animCoins = useCountUp(hidden ? 0 : wallet.coinsBalance, sectionRef, 650);
  const animPips = useCountUp(hidden ? 0 : wallet.pipsBalance, sectionRef, 650);

  const isLinked = authUser?.isLinkedMember ?? false;
  const displayName = authUser?.publicDisplayName ?? currentUser.username;
  const displayRole = authUser?.role ?? currentUser.role;
  const rawLevel = authUser ? authUser.level : currentUser.level;
  const effectiveLevel = isLinked ? (rawLevel ?? 1) : null;
  const levelLabel = effectiveLevel === null ? 'LVL ∞' : `LVL ${effectiveLevel}`;

  const handleCardMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (reducedMotion || !isDesktop || e.pointerType !== 'mouse') return;
    const rect = e.currentTarget.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width;
    const py = (e.clientY - rect.top) / rect.height;
    setTilt({
      rx: Number((-(py - 0.5) * 7).toFixed(2)),
      ry: Number(((px - 0.5) * 9).toFixed(2)),
      gx: Math.round(px * 100),
      gy: Math.round(py * 100),
    });
  };

  const resetTilt = () => setTilt({ rx: 0, ry: 0, gx: 72, gy: 24 });

  const togglePrivacy = () => {
    soundEngine.playClick();
    setHidden((prev) => !prev);
  };

  return (
    <section
      ref={sectionRef}
      id="wallet"
      className={`${styles.section} ${isDesktop ? styles.desktop : ''}`}
      aria-label="Member wallet"
    >
      <SectionHeader title="YOUR WALLET" isDesktop={isDesktop} />

      <div
        className={styles.stage}
        onPointerMove={handleCardMove}
        onPointerLeave={resetTilt}
      >
        <div
          className={styles.tiltShell}
          style={{
            transform: `perspective(1100px) rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg)`,
          }}
        >
          {/* Ambient backplate halo */}
          <div className={styles.cardHalo} aria-hidden="true" />

          <ChamferBox
            className={styles.card}
            innerClassName={styles.cardInner}
            accent="both-bevel"
          >
            {/* Dynamic cursor specular reflection + brushed titanium texture + inner engraved bezel */}
            <div
              className={styles.specularLayer}
              style={{
                background: `radial-gradient(420px circle at ${tilt.gx}% ${tilt.gy}%, rgba(52, 116, 247, 0.14), rgba(196, 201, 251, 0.04) 36%, transparent 72%)`,
              }}
              aria-hidden="true"
            />
            <div className={styles.brushedGrain} aria-hidden="true" />
            <div className={styles.metallicSheen} aria-hidden="true" />
            <div className={styles.engravedFrame} aria-hidden="true" />

            {/* Precision CNC laser-etched Nova Blaze Winged Crest watermark with cursor parallax */}
            <div
              className={styles.etchedEmblem}
              aria-hidden="true"
              style={
                !reducedMotion && isDesktop
                  ? {
                      transform: `translate3d(${((tilt.gx - 72) * 0.1).toFixed(1)}px, ${((tilt.gy - 24) * 0.08).toFixed(1)}px, 0)`,
                    }
                  : undefined
              }
            >
              <NovaBlazeCrest variant="etched" />
            </div>

            {/* Top Row: Engraved Brand Mark + Holographic EMV Chip & Contactless Wave */}
            <div className={styles.topRow}>
              <div className={styles.brandGroup}>
                <div className={styles.brandBadge}>
                  <NovaBlazeCrest variant="compact" />
                </div>
                <div className={styles.brandText}>
                  <span className={styles.brandName}>NOVA BLAZE</span>
                  <span className={styles.brandSub}>TITANIUM BLACK VAULT</span>
                </div>
              </div>

              <div className={styles.chipCluster}>
                {/* Minimal Contactless Wave Icon */}
                <svg
                  width="18"
                  height="18"
                  viewBox="0 0 24 24"
                  fill="none"
                  aria-hidden="true"
                  className={styles.nfcIcon}
                >
                  <path
                    d="M8.5 8.5C10.5 10.5 10.5 13.5 8.5 15.5"
                    stroke="#9BA9D8"
                    strokeWidth="1.6"
                    strokeLinecap="square"
                  />
                  <path
                    d="M12 6C15.5 9.5 15.5 14.5 12 18"
                    stroke="#9BA9D8"
                    strokeWidth="1.6"
                    strokeLinecap="square"
                  />
                  <path
                    d="M15.5 3.5C20.5 8.5 20.5 15.5 15.5 20.5"
                    stroke="#3474F7"
                    strokeOpacity="0.7"
                    strokeWidth="1.6"
                    strokeLinecap="square"
                  />
                </svg>

                {/* Brushed Champagne-Gold Metallic EMV Chip */}
                <svg
                  width="44"
                  height="32"
                  viewBox="0 0 44 32"
                  fill="none"
                  aria-hidden="true"
                  className={styles.emvChip}
                >
                  <defs>
                    <linearGradient id="nbGoldChip" x1="0" y1="0" x2="44" y2="32" gradientUnits="userSpaceOnUse">
                      <stop offset="0%" stopColor="#C4C9FB" />
                      <stop offset="35%" stopColor="#4E4BDD" />
                      <stop offset="70%" stopColor="#74AEF8" />
                      <stop offset="100%" stopColor="#2144D2" />
                    </linearGradient>
                  </defs>
                  <polygon
                    points="4,1 40,1 43,4 43,28 40,31 4,31 1,28 1,4"
                    fill="url(#nbGoldChip)"
                    stroke="#F4F6FF"
                    strokeOpacity="0.55"
                    strokeWidth="1"
                  />
                  <path
                    d="M1 11H15M29 11H43M1 21H15M29 21H43M15 1V31M29 1V31M15 16H29"
                    stroke="#010615"
                    strokeOpacity="0.58"
                    strokeWidth="1"
                  />
                  <rect
                    x="18"
                    y="12"
                    width="8"
                    height="8"
                    fill="none"
                    stroke="#010615"
                    strokeOpacity="0.45"
                    strokeWidth="0.9"
                  />
                </svg>
              </div>
            </div>

            {/* Centerpiece: Recessed Optical Balance Module with Privacy Mask Toggle */}
            <div className={styles.centerBalance}>
              <div className={styles.balanceHead}>
                <span className={styles.balanceCaption}>VERIFIED REWARDS VAULT</span>
                <button
                  type="button"
                  className={styles.eyeBtn}
                  onClick={togglePrivacy}
                  aria-label={hidden ? 'Show balances' : 'Hide balances'}
                  aria-pressed={!hidden}
                >
                  {hidden ? (
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
                      <path d="M3 3l18 18M10.6 10.6a2 2 0 0 0 2.8 2.8M9.9 5.1A10.4 10.4 0 0 1 12 5c6 0 10 7 10 7a16.8 16.8 0 0 1-3.3 4.2M6.2 6.2A16.7 16.7 0 0 0 2 12s4 7 10 7a10.4 10.4 0 0 0 4.8-1.2" />
                    </svg>
                  ) : (
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
                      <path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7-10-7-10-7Z" />
                      <circle cx="12" cy="12" r="3" />
                    </svg>
                  )}
                </button>
              </div>

              <div className={styles.dualCurrencyRow}>
                <div className={styles.balanceRow}>
                  <span className={styles.balanceNum}>
                    {hidden ? '• •' : animPips.toLocaleString('en-US')}
                  </span>
                  <span className={styles.balanceUnitPill}>PIPS</span>
                </div>
                <div className={styles.balanceRow}>
                  <span className={styles.balanceNum}>
                    {hidden ? '• •' : animCoins.toLocaleString('en-US')}
                  </span>
                  <span className={styles.balanceUnitPill}>COINS</span>
                </div>
              </div>

              <div className={styles.vaultStatusRow}>
                <span>
                  PENDING:{' '}
                  {hidden
                    ? '••••'
                    : `${wallet.pendingPips.toLocaleString('en-US')} PIPS · ${wallet.pendingCoins.toLocaleString('en-US')} COINS`}
                </span>
                <span>
                  DELIVERED:{' '}
                  {hidden
                    ? '••••'
                    : `${wallet.deliveredPips.toLocaleString('en-US')} PIPS · ${wallet.deliveredCoins.toLocaleString('en-US')} COINS`}
                </span>
              </div>
            </div>

            {/* Bottom Row: Machined Identity Bar + Subtle Rank Hairline */}
            <div className={styles.footerBlock}>
              <div className={styles.bottomRow}>
                <div className={styles.metaCol}>
                  <span className={styles.metaLabel}>CARDHOLDER</span>
                  <strong className={styles.metaValue}>@{displayName}</strong>
                </div>
                <div className={styles.metaCol}>
                  <span className={styles.metaLabel}>RANK</span>
                  <strong className={styles.metaValue}>{levelLabel}</strong>
                </div>
                <div className={`${styles.metaCol} ${styles.metaRight}`}>
                  <span className={styles.metaLabel}>TIER</span>
                  <strong className={styles.metaValueGold}>{displayRole}</strong>
                </div>
              </div>

              {!isLinked && (
                <button
                  type="button"
                  className={styles.linkWalletCta}
                  onClick={() => openConnectModal('connect')}
                >
                  LINK PLATO TO CHECK REWARDS
                </button>
              )}

              <div className={styles.levelRail} aria-hidden="true">
                <div
                  className={styles.levelRailFill}
                  style={{ width: `${authUser ? authUser.levelProgress : currentUser.levelProgress}%` }}
                />
              </div>
            </div>
          </ChamferBox>
        </div>
      </div>
    </section>
  );
}
