import { useArena } from '../../context/ArenaContext';
import { ChamferBox } from '../ui/ChamferBox';
import { SectionHeader } from '../ui/SectionHeader';
import styles from './ZenoGamesSection.module.css';

interface ZenoGamesSectionProps {
  isDesktop: boolean;
}

export function ZenoGamesSection({ isDesktop }: ZenoGamesSectionProps) {
  const { data } = useArena();

  return (
    <section
      id="zeno-games"
      className={`${styles.section} ${isDesktop ? styles.desktop : ''}`}
      aria-label="Zeno 2.0 Game Grid"
    >
      <SectionHeader title="GAME GRID — IN-CHAT MINI-GAMES" isDesktop={isDesktop} />

      <div className={styles.grid}>
        {data.zeno.games.map((game) => {
          const isHold = game.status === 'HOLD';
          return (
            <ChamferBox
              key={game.id}
              as="article"
              className={`${styles.card} ${isHold ? styles.cardHold : ''}`}
              innerClassName={styles.inner}
            >
              <div className={styles.topBar}>
                <span className={styles.code}>{game.code}</span>
                <span
                  className={`${styles.statusPill} ${isHold ? styles.statusHold : styles.statusLive}`}
                >
                  {!isHold && (
                    <span className={`${styles.dot} live-dot-pulse`} aria-hidden="true" />
                  )}
                  <span>{isHold ? 'ON HOLD' : 'LIVE'}</span>
                </span>
              </div>

              <div className={styles.body}>
                <span
                  className={`${styles.bankTag} ${isHold ? styles.bankTagHold : ''}`}
                >
                  {game.bankTag}
                </span>
                <h3 className={styles.name}>{game.name}</h3>
                <p className={styles.desc}>{game.description}</p>
                <div className={styles.foot}>
                  <code
                    className={`${styles.trigger} ${isHold ? styles.triggerHold : ''}`}
                  >
                    {game.command}
                  </code>
                  <span className={styles.mode}>{game.mode}</span>
                </div>
              </div>
            </ChamferBox>
          );
        })}
      </div>
    </section>
  );
}
