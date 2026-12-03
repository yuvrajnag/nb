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
  const { data, registerForEvent } = useArena();
  const navigate = useNavigate();

  const handleEventAction = async (ev: ArenaEvent) => {
    if (ev.status === 'OVER') {
      navigate('/tournaments#winners');
      return;
    }
    await registerForEvent(ev.id);
    navigate('/tournaments');
  };

  const renderCard = (ev: ArenaEvent) => {
    const isOver = ev.status === 'OVER';
    const ctaText =
      ev.registered && !isOver ? 'ENTERED' : `${ev.ctaLabel} >`;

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

          <div
            className={styles.progressTrack}
            role="progressbar"
            aria-label={`${ev.title} slots filled`}
            aria-valuenow={Math.round(ev.slotsFilledRatio * 100)}
            aria-valuemin={0}
            aria-valuemax={100}
          >
            <div
              className={`${styles.progressFill} ${isOver ? styles.progressFillOver : ''}`}
              style={{ width: `${Math.round(ev.slotsFilledRatio * 100)}%` }}
            />
          </div>

          <div className={styles.cardFoot}>
            <span
              className={`${styles.statusNote} ${isOver ? styles.statusNoteOver : ''}`}
            >
              {ev.statusNote}
            </span>
            <button
              type="button"
              className={styles.actionLink}
              onClick={() => handleEventAction(ev)}
            >
              {ctaText}
            </button>
          </div>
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
                <button
                  type="button"
                  className={styles.actionLink}
                  onClick={() => handleEventAction(ev)}
                >
                  {ev.ctaLabel} &gt;
                </button>
              </div>
            </ChamferBox>
          ))}
        </>
      )}
    </section>
  );
}
