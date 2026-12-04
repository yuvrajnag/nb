import { useNavigate } from 'react-router-dom';
import { useArena } from '../../context/ArenaContext';
import type { ArenaEvent } from '../../types/arena';
import { ChamferBox } from '../ui/ChamferBox';
import { EventEmblem } from '../ui/Icons';
import { SectionHeader } from '../ui/SectionHeader';
import { StatusTag } from '../ui/StatusTag';
import styles from './HomeEventsSection.module.css';

interface HomeEventsSectionProps {
  isDesktop: boolean;
}

export function HomeEventsSection({ isDesktop }: HomeEventsSectionProps) {
  const { data } = useArena();
  const navigate = useNavigate();

  const renderCard = (ev: ArenaEvent) => {
    const isOver = ev.status === 'OVER';

    return (
      <ChamferBox
        key={ev.id}
        as="article"
        className={styles.card}
        innerClassName={styles.cardInner}
      >
        <div className={styles.artBox}>
          <StatusTag
            status={ev.status}
            isDesktop={isDesktop}
            className={styles.artTag}
          />
          <EventEmblem
            type={ev.emblem}
            muted={isOver}
            className={styles.emblem}
          />
        </div>

        <div className={styles.body}>
          <h3
            className={`${styles.eventTitle} ${isOver ? styles.titleMuted : ''}`}
          >
            {ev.title}
          </h3>
          <p className={styles.schedule}>{ev.schedule}</p>
        </div>
      </ChamferBox>
    );
  };

  const activeEvents = data.events.filter((e) => e.status !== 'OVER');
  const overEvents = data.events.filter((e) => e.status === 'OVER');

  return (
    <section
      className={`${styles.section} ${isDesktop ? styles.desktop : ''}`}
      aria-label="Events"
    >
      <SectionHeader
        title="EVENTS"
        isDesktop={isDesktop}
        viewAllLabel="VIEW ALL >"
        onViewAll={() => navigate('/tournaments')}
      />

      {isDesktop ? (
        <div className={styles.desktopGrid}>
          {data.events.map((ev) => renderCard(ev))}
        </div>
      ) : (
        <>
          <div className={styles.phoneTopGrid}>
            {activeEvents.map((ev) => renderCard(ev))}
          </div>

          {overEvents.map((ev) => (
            <ChamferBox
              key={ev.id}
              as="article"
              className={styles.overCard}
              innerClassName={styles.overInner}
            >
              <div className={styles.overArt}>
                <EventEmblem
                  type={ev.phoneHomeEmblem ?? ev.emblem}
                  muted
                  className={styles.overEmblem}
                />
              </div>
              <div className={styles.overMeta}>
                <h3 className={`${styles.eventTitle} ${styles.titleMuted}`}>
                  {ev.title}
                </h3>
                <p className={styles.schedule}>{ev.schedule}</p>
              </div>
              <div className={styles.overRight}>
                <StatusTag status={ev.status} isDesktop={false} />
              </div>
            </ChamferBox>
          ))}
        </>
      )}
    </section>
  );
}
