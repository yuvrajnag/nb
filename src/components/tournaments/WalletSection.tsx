import { useRef, useState, type PointerEvent as ReactPointerEvent } from 'react';
import { useArena } from '../../context/ArenaContext';
import { useCountUp } from '../../hooks/useCountUp';
import { usePrefersReducedMotion } from '../../hooks/usePrefersReducedMotion';
import { ChamferBox } from '../ui/ChamferBox';
import { SectionHeader } from '../ui/SectionHeader';
import styles from './WalletSection.module.css';

interface WalletSectionProps {
  isDesktop: boolean;
}

export function WalletSection({ isDesktop }: WalletSectionProps) {
  const { data } = useArena();
  const { wallet, currentUser } = data;
  const reducedMotion = usePrefersReducedMotion();
  const sectionRef = useRef<HTMLElement | null>(null);
  const [tilt, setTilt] = useState({ rx: 0, ry: 0 });

  const animBalance = useCountUp(wallet.balance, sectionRef, 950);

  const handleCardMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (reducedMotion || !isDesktop || e.pointerType !== 'mouse') return;
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = (e.clientX - rect.left) / rect.width - 0.5;
    const ny = (e.clientY - rect.top) / rect.height - 0.5;
    setTilt({
      rx: Number((-ny * 5).toFixed(2)),
      ry: Number((nx * 6).toFixed(2)),
    });
  };

  const resetTilt = () => setTilt({ rx: 0, ry: 0 });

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
          <ChamferBox
            className={styles.card}
            innerClassName={styles.cardInner}
          >
            {/* Subtle architectural metallic sheen & precision hairline accents only */}
            <div className={styles.topGlowLine} aria-hidden="true" />
            <div className={styles.cornerTickTL} aria-hidden="true" />
            <div className={styles.cornerTickBR} aria-hidden="true" />

            {/* Top Row: Minimal Brand Wordmark + Brushed Metal Chip */}
            <div className={styles.topRow}>
              <div className={styles.brandGroup}>
                <svg
                  width="18"
                  height="18"
                  viewBox="0 0 24 24"
                  fill="none"
                  aria-hidden="true"
                  className={styles.brandIcon}
                >
                  <polygon
                    points="12,2 21,7 21,17 12,22 3,17 3,7"
                    stroke="#2BFF99"
                    strokeWidth="1.5"
                  />
                  <polygon
                    points="13,6 8.5,13 12,13 11,18 15.5,11 12,11"
                    fill="#2BFF99"
                  />
                </svg>
                <div className={styles.brandText}>
                  <span className={styles.brandName}>NOVA BLAZE</span>
                  <span className={styles.brandSub}>BLACK TITANIUM VAULT</span>
                </div>
              </div>

              <svg
                width="42"
                height="30"
                viewBox="0 0 42 30"
                fill="none"
                aria-hidden="true"
                className={styles.emvChip}
              >
                <rect
                  x="0.75"
                  y="0.75"
                  width="40.5"
                  height="28.5"
                  fill="#151d19"
                  stroke="#9db8ac"
                  strokeWidth="1"
                />
                <path
                  d="M1 10.5H14M28 10.5H41M1 19.5H14M28 19.5H41M14 1V29M28 1V29M14 15H28"
                  stroke="#9db8ac"
                  strokeOpacity="0.65"
                  strokeWidth="0.9"
                />
              </svg>
            </div>

            {/* Centerpiece: Calm, authoritative Balance */}
            <div className={styles.centerBalance}>
              <span className={styles.balanceCaption}>BALANCE</span>
              <div className={styles.balanceRow}>
                <span className={styles.balanceNum}>
                  {animBalance.toLocaleString('en-US')}
                </span>
                <span className={styles.balanceUnit}>COINS</span>
              </div>
            </div>

            {/* Bottom Row: Minimal Centurion-style Identity Strip */}
            <div className={styles.bottomRow}>
              <div className={styles.metaCol}>
                <span className={styles.metaLabel}>MEMBER</span>
                <strong className={styles.metaValue}>@{currentUser.username}</strong>
              </div>
              <div className={styles.metaCol}>
                <span className={styles.metaLabel}>LEVEL</span>
                <strong className={styles.metaValue}>{currentUser.level}</strong>
              </div>
              <div className={`${styles.metaCol} ${styles.metaRight}`}>
                <span className={styles.metaLabel}>STATUS</span>
                <strong className={styles.metaValueAccent}>{currentUser.role}</strong>
              </div>
            </div>
          </ChamferBox>
        </div>
      </div>
    </section>
  );
}
