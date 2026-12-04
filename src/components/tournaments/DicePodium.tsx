import { useRef } from 'react';
import { DICE_BDAY_PODIUM } from '../../data/diceBdayBash';
import { useCountUp } from '../../hooks/useCountUp';
import { ChamferBox } from '../ui/ChamferBox';
import styles from './DicePodium.module.css';

interface DicePodiumProps {
  isDesktop: boolean;
}

export function DicePodium({ isDesktop }: DicePodiumProps) {
  const first = DICE_BDAY_PODIUM.find((s) => s.place === 1)!;
  const runnersUp = DICE_BDAY_PODIUM.filter((s) => s.place !== 1).sort(
    (a, b) => a.place - b.place,
  );

  return (
    <div className={`${styles.podiumWrap} ${isDesktop ? styles.desktop : ''}`}>
      <div className={styles.podiumHeader}>
        <span className={styles.tourEyebrow}>DICE BDAY BASH · FINAL RESULTS</span>
        <p className={styles.podiumSub}>MIXED TOUR TOP 3 · 1 PIP = 100 COINS</p>
      </div>

      {isDesktop ? (
        /* Desktop: Stepped Architectural Obsidian Podium (2ND · 1ST · 3RD) */
        <div className={styles.podiumStage}>
          <div className={styles.podiumGrid}>
            {DICE_BDAY_PODIUM.map((spot) => {
              const rankClass =
                spot.place === 1
                  ? styles.rank1
                  : spot.place === 2
                    ? styles.rank2
                    : styles.rank3;

              const rankNum = `0${spot.place}`;

              return (
                <div key={spot.place} className={`${styles.col} ${rankClass}`}>
                  <div className={styles.emblemStack}>
                    {spot.place === 1 && (
                      <svg
                        width="18"
                        height="13"
                        viewBox="0 0 24 18"
                        fill="none"
                        stroke={spot.accentColor}
                        strokeWidth="1.8"
                        aria-hidden="true"
                        className={styles.crownIcon}
                      >
                        <path d="M2 15L4 4L9 9L12 2L15 9L20 4L22 15H2Z" />
                      </svg>
                    )}
                    <div
                      className={styles.monogramBox}
                      style={{
                        borderColor: spot.accentColor,
                        color: spot.accentColor,
                      }}
                    >
                      <span>{spot.initial}</span>
                    </div>
                  </div>

                  <ChamferBox
                    className={styles.pedestal}
                    innerClassName={styles.pedestalInner}
                    style={{ '--ch-border': spot.accentColor } as React.CSSProperties}
                  >
                    <span
                      className={styles.topEdgeGlow}
                      style={{ background: spot.accentColor }}
                      aria-hidden="true"
                    />
                    <span className={styles.watermarkNum} aria-hidden="true">
                      {rankNum}
                    </span>

                    <div className={styles.pedestalContent}>
                      <span
                        className={styles.placeLabel}
                        style={{ color: spot.accentColor }}
                      >
                        {spot.placeLabel}
                      </span>
                      <strong className={styles.winnerName}>{spot.winner}</strong>

                      <div className={styles.hairline} aria-hidden="true" />

                      <div className={styles.payoutBlock}>
                        <span className={styles.pipsVal}>{spot.pips} PIPS</span>
                        <span className={styles.coinsVal}>
                          {spot.coins.toLocaleString('en-US')} COINS
                        </span>
                      </div>

                      <span className={styles.claimFooter}>
                        CLAIM · {spot.claimFrom}
                      </span>
                    </div>
                  </ChamferBox>
                </div>
              );
            })}
          </div>
          <div className={styles.basePlinth} aria-hidden="true" />
        </div>
      ) : (
        /* Phone: Compact Champion-Top Podium (1ST full-width hero + 2ND & 3RD side-by-side) */
        <div className={styles.mobileStage}>
          <ChamferBox
            className={`${styles.mobileHeroCard} ${styles.rank1}`}
            innerClassName={styles.mobileHeroInner}
            style={{ '--ch-border': first.accentColor } as React.CSSProperties}
          >
            <span
              className={styles.topEdgeGlow}
              style={{ background: first.accentColor }}
              aria-hidden="true"
            />
            <span className={styles.mobileWatermark} aria-hidden="true">
              01
            </span>

            <div className={styles.mobileHeroLeft}>
              <div className={styles.mobileCrestCol}>
                <svg
                  width="15"
                  height="11"
                  viewBox="0 0 24 18"
                  fill="none"
                  stroke={first.accentColor}
                  strokeWidth="2"
                  aria-hidden="true"
                >
                  <path d="M2 15L4 4L9 9L12 2L15 9L20 4L22 15H2Z" />
                </svg>
                <div
                  className={styles.mobileHeroMonogram}
                  style={{
                    borderColor: first.accentColor,
                    color: first.accentColor,
                  }}
                >
                  {first.initial}
                </div>
              </div>

              <div className={styles.mobileHeroIdentity}>
                <span
                  className={styles.mobileRankTag}
                  style={{ color: first.accentColor }}
                >
                  {first.placeLabel} · CHAMPION
                </span>
                <strong className={styles.mobileHeroName}>{first.winner}</strong>
                <span className={styles.mobileClaimLine}>
                  CLAIM · {first.claimFrom}
                </span>
              </div>
            </div>

            <div className={styles.mobileHeroRight}>
              <span className={styles.mobileHeroPips}>{first.pips} PIPS</span>
              <span className={styles.mobileHeroCoins}>
                {first.coins.toLocaleString('en-US')} COINS
              </span>
            </div>
          </ChamferBox>

          <div className={styles.mobileRunnerGrid}>
            {runnersUp.map((spot) => (
              <ChamferBox
                key={spot.place}
                className={styles.mobileRunnerCard}
                innerClassName={styles.mobileRunnerInner}
                style={{ '--ch-border': spot.accentColor } as React.CSSProperties}
              >
                <span
                  className={styles.topEdgeGlow}
                  style={{ background: spot.accentColor }}
                  aria-hidden="true"
                />
                <span className={styles.mobileWatermarkSm} aria-hidden="true">
                  0{spot.place}
                </span>

                <div className={styles.mobileRunnerHead}>
                  <span
                    className={styles.mobileRunnerMonogram}
                    style={{
                      borderColor: spot.accentColor,
                      color: spot.accentColor,
                    }}
                  >
                    {spot.initial}
                  </span>
                  <span
                    className={styles.mobileRankTag}
                    style={{ color: spot.accentColor }}
                  >
                    {spot.placeLabel}
                  </span>
                </div>

                <strong className={styles.mobileRunnerName}>{spot.winner}</strong>

                <div className={styles.mobileRunnerPayout}>
                  <span className={styles.mobileRunnerPips}>{spot.pips} PIPS</span>
                  <span className={styles.mobileRunnerCoins}>
                    {spot.coins.toLocaleString('en-US')} COINS
                  </span>
                </div>

                <span className={styles.mobileClaimLine}>
                  CLAIM · {spot.claimFrom}
                </span>
              </ChamferBox>
            ))}
          </div>

          <div className={styles.basePlinth} aria-hidden="true" />
        </div>
      )}
    </div>
  );
}

interface AnimatedKpiStripProps {
  winnersCount: number;
  totalWins: number;
  totalCoins: number;
  totalPips?: number;
}

export function AnimatedKpiStrip({
  winnersCount,
  totalWins,
  totalCoins,
  totalPips = 300,
}: AnimatedKpiStripProps) {
  const ref = useRef<HTMLDivElement | null>(null);
  const animWinners = useCountUp(winnersCount, ref, 950);
  const animWins = useCountUp(totalWins, ref, 1100);
  const animCoins = useCountUp(totalCoins, ref, 1300);

  return (
    <div ref={ref} className={styles.kpiGrid} aria-label="Dice Bday Bash totals">
      <div className={styles.kpiCard}>
        <span className={styles.kpiLabel}>WINNERS</span>
        <strong className={styles.kpiVal}>{animWinners.toLocaleString('en-US')}</strong>
      </div>
      <div className={styles.kpiCard}>
        <span className={styles.kpiLabel}>TOTAL WINS</span>
        <strong className={styles.kpiVal}>{animWins.toLocaleString('en-US')}</strong>
      </div>
      <div className={`${styles.kpiCard} ${styles.kpiCardAccent}`}>
        <span className={styles.kpiLabel}>TOTAL PRIZE POOL</span>
        <strong className={styles.kpiValGreen}>
          {animCoins.toLocaleString('en-US')} COINS
        </strong>
        <span className={styles.kpiSub}>
          &amp; {totalPips.toLocaleString('en-US')} PIPS
        </span>
      </div>
      <div className={styles.kpiCard}>
        <span className={styles.kpiLabel}>PIP RATE</span>
        <strong className={styles.kpiVal}>1 PIP = 100 COINS</strong>
      </div>
    </div>
  );
}
