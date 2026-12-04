import { useNavigate } from 'react-router-dom';
import { DICE_BDAY_WINNERS } from '../../data/diceBdayBash';
import { ChamferBox } from '../ui/ChamferBox';
import { ChamferButton } from '../ui/ChamferButton';
import { SectionHeader } from '../ui/SectionHeader';
import { AnimatedKpiStrip, DicePodium } from './DicePodium';
import styles from './WinnersClaimsSection.module.css';

interface WinnersClaimsSectionProps {
  isDesktop: boolean;
}

const TOTAL_WINNERS = DICE_BDAY_WINNERS.length; // 145
const TOTAL_WINS = DICE_BDAY_WINNERS.reduce((s, r) => s + r.wins, 0); // 245
const TOTAL_PRIZE_POOL_COINS = 1_300_000;
const TOTAL_PRIZE_POOL_PIPS = 300;

// Featured 5 preview winners: Mixed Tour 1st-3rd + top 2 Bingo champions (@cuw, @kushal)
const PREVIEW_FIVE = [
  DICE_BDAY_WINNERS.find((w) => w.id === 'mixed-1-rose786'),
  DICE_BDAY_WINNERS.find((w) => w.id === 'mixed-2-lisichka'),
  DICE_BDAY_WINNERS.find((w) => w.id === 'mixed-3-ziuc'),
  DICE_BDAY_WINNERS.find((w) => w.id === 'bingo-27-cuw'),
  DICE_BDAY_WINNERS.find((w) => w.id === 'bingo-63-kushal'),
].filter((x): x is NonNullable<typeof x> => Boolean(x));

export function WinnersClaimsSection({ isDesktop }: WinnersClaimsSectionProps) {
  const navigate = useNavigate();

  return (
    <section
      id="winners"
      className={`${styles.section} ${isDesktop ? styles.desktop : ''}`}
      aria-label="Winners and claims"
    >
      <SectionHeader
        title="WINNERS & CLAIMS"
        isDesktop={isDesktop}
        viewAllLabel="VIEW ALL >"
        onViewAll={() => navigate('/winners')}
      />

      <ChamferBox
        className={styles.card}
        innerClassName={isDesktop ? styles.desktopInner : styles.phoneInner}
      >
        <DicePodium isDesktop={isDesktop} />

        <div className={styles.listDivider} />

        <AnimatedKpiStrip
          winnersCount={TOTAL_WINNERS}
          totalWins={TOTAL_WINS}
          totalCoins={TOTAL_PRIZE_POOL_COINS}
          totalPips={TOTAL_PRIZE_POOL_PIPS}
        />

        <div className={styles.previewHeader}>
          <h3 className={styles.claimHeading}>TOP WINNERS PREVIEW</h3>
          <span className={styles.previewMeta}>
            SHOWING 5 OF {TOTAL_WINNERS} WINNERS
          </span>
        </div>

        <div className={styles.tableWrap}>
          <table className={styles.table} aria-label="Top 5 Dice Bday Bash winners">
            <thead>
              <tr>
                <th>WINNER</th>
                <th>WINS</th>
                <th>PRIZE MONEY</th>
                <th className={styles.thRight}>CLAIM FROM</th>
              </tr>
            </thead>
            <tbody>
              {PREVIEW_FIVE.map((row) => (
                <tr key={row.id}>
                  <td>
                    <div className={styles.winnerCell}>
                      <span className={styles.winnerName}>{row.winner}</span>
                      <span className={styles.eventPill}>{row.eventLabel}</span>
                    </div>
                  </td>
                  <td className={styles.winsCell}>{row.winsLabel}</td>
                  <td className={styles.prizeCell}>{row.prizeDisplay}</td>
                  <td className={`${styles.claimFromCell} ${styles.thRight}`}>
                    {row.claimFrom}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className={styles.viewAllRow}>
          <ChamferButton
            variant="primary"
            className={styles.viewAllBtn}
            to="/winners"
          >
            VIEW ALL {TOTAL_WINNERS} WINNERS &amp; TABLES
          </ChamferButton>
        </div>
      </ChamferBox>
    </section>
  );
}
