import { useNavigate } from 'react-router-dom';
import { useArena } from '../../context/ArenaContext';
import { ChamferBox } from '../ui/ChamferBox';
import { ChamferButton } from '../ui/ChamferButton';
import { SectionHeader } from '../ui/SectionHeader';
import styles from './LeaderboardSection.module.css';

interface LeaderboardSectionProps {
  isDesktop: boolean;
}

export function LeaderboardSection({ isDesktop }: LeaderboardSectionProps) {
  const { data, joinLeaderboard } = useArena();
  const navigate = useNavigate();

  return (
    <section
      id="leaderboard"
      className={`${styles.section} ${isDesktop ? styles.desktop : ''}`}
      aria-label="Leaderboard"
    >
      <SectionHeader
        title="LEADERBOARD"
        isDesktop={isDesktop}
        viewAllLabel="VIEW ALL >"
        onViewAll={() => navigate('/leaderboard')}
      />

      <ChamferBox className={styles.card} innerClassName={styles.inner}>
        <div className={styles.metaBar}>
          <span className={styles.metaTag}>SYNCED WITH ZENO 2.0</span>
          <span className={styles.metaNote}>REFRESHES EVERY MONTH</span>
        </div>

        <div className={styles.tableHead} aria-hidden="true">
          <span>RANK</span>
          <span>PLAYER</span>
          <span className={styles.colLevel}>LEVEL</span>
          <span className={styles.colPoints}>XP</span>
        </div>

        <ol className={styles.rows} aria-label="Top players leaderboard">
          {data.leaderboard.map((row) => (
            <li key={row.rank}>
              <ChamferBox
                className={`${styles.rowBox} ${row.isFirst ? styles.rowFirst : ''}`}
                innerClassName={styles.rowInner}
              >
                <span
                  className={`${styles.rank} ${row.isTopThree ? styles.rankTop : ''}`}
                >
                  {row.rankLabel}
                </span>
                <span className={styles.player}>{row.playerName}</span>
                <span className={styles.level}>{row.level}</span>
                <span
                  className={`${styles.points} ${row.isFirst ? styles.pointsFirst : ''}`}
                >
                  {row.points.toLocaleString()}
                </span>
              </ChamferBox>
            </li>
          ))}
        </ol>
      </ChamferBox>

      <div className={styles.ctaWrap}>
        <ChamferButton
          variant="primary"
          className={styles.ctaBtn}
          disabled={data.joinedLeaderboard}
          onClick={joinLeaderboard}
        >
          {data.joinedLeaderboard ? 'JOINED LEADERBOARD' : 'JOIN LEADERBOARD'}
        </ChamferButton>
      </div>
    </section>
  );
}
