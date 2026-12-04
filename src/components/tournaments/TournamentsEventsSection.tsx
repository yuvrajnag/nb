import { useState } from 'react';
import { useArena } from '../../context/ArenaContext';
import type { ArenaEvent, EventStatus } from '../../types/arena';
import { ChamferBox } from '../ui/ChamferBox';
import { ChamferButton } from '../ui/ChamferButton';
import { EventEmblem } from '../ui/Icons';
import { SectionHeader } from '../ui/SectionHeader';
import { StatusTag } from '../ui/StatusTag';
import styles from './TournamentsEventsSection.module.css';

type EventFilter = 'ALL' | EventStatus;

const FILTERS: EventFilter[] = ['ALL', 'LIVE', 'UPCOMING', 'OVER'];

interface TournamentsEventsSectionProps {
  isDesktop: boolean;
}

export function TournamentsEventsSection({
  isDesktop,
}: TournamentsEventsSectionProps) {
  const { data, registerForEvent } = useArena();
  const [filter, setFilter] = useState<EventFilter>('ALL');

  const visibleEvents =
    filter === 'ALL'
      ? data.events
      : data.events.filter((ev) => ev.status === filter);

  const handleAction = async (ev: ArenaEvent) => {
    if (ev.status === 'OVER') {
      const target = document.getElementById('winners');
      if (target) {
        target.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
      return;
    }
    await registerForEvent(ev.id);
  };

  const filterControls = (
    <div
      className={isDesktop ? styles.desktopChips : styles.phoneChips}
      role="tablist"
      aria-label="Filter events by status"
    >
      {FILTERS.map((f) => {
        const active = filter === f;
        return (
          <ChamferButton
            key={f}
            role="tab"
            aria-selected={active}
            variant={active ? 'chipActive' : 'chip'}
            className={styles.chipBtn}
            onClick={() => setFilter(f)}
          >
            {f}
          </ChamferButton>
        );
      })}
    </div>
  );

  return (
    <section
      className={`${styles.section} ${isDesktop ? styles.desktop : ''}`}
      aria-label="Events"
    >
      <SectionHeader
        title="EVENTS"
        isDesktop={isDesktop}
        rightSlot={isDesktop ? filterControls : undefined}
      />

      {!isDesktop && filterControls}

      {isDesktop ? (
        <div className={styles.desktopGrid}>
          {visibleEvents.map((ev) => {
            const isOver = ev.status === 'OVER';
            const ctaText =
              ev.registered && !isOver ? 'ENTERED' : `${ev.ctaLabel} >`;

            return (
              <ChamferBox
                key={ev.id}
                as="article"
                className={styles.desktopCard}
                innerClassName={styles.desktopInner}
              >
                <div className={styles.desktopArt}>
                  <StatusTag
                    status={ev.status}
                    isDesktop
                    className={styles.desktopArtTag}
                  />
                  <EventEmblem
                    type={ev.emblem}
                    muted={isOver}
                    className={styles.desktopEmblem}
                  />
                </div>

                <div className={styles.desktopBody}>
                  <h3
                    className={`${styles.eventTitle} ${isOver ? styles.titleMuted : ''}`}
                  >
                    {ev.title}
                  </h3>
                  <p className={styles.schedule}>{ev.schedule}</p>

                  <div className={styles.desktopFoot}>
                    <span
                      className={`${styles.statusNote} ${isOver ? styles.statusNoteOver : ''}`}
                    >
                      {ev.statusNote}
                    </span>
                    <button
                      type="button"
                      className={`${styles.actionBtn} ${ev.registered && !isOver ? styles.actionDone : ''}`}
                      onClick={() => handleAction(ev)}
                    >
                      {ctaText}
                    </button>
                  </div>
                </div>
              </ChamferBox>
            );
          })}
        </div>
      ) : (
        <div className={styles.phoneList}>
          {visibleEvents.map((ev) => {
            const isOver = ev.status === 'OVER';
            const ctaText =
              ev.registered && !isOver ? 'ENTERED' : `${ev.ctaLabel} >`;

            return (
              <ChamferBox
                key={ev.id}
                as="article"
                className={styles.phoneCard}
                innerClassName={styles.phoneInner}
              >
                <div className={styles.phoneTopRow}>
                  <div className={styles.phoneArt}>
                    <EventEmblem
                      type={ev.emblem}
                      muted={isOver}
                      className={styles.phoneEmblem}
                    />
                  </div>

                  <div className={styles.phoneMeta}>
                    <h3 className={`${styles.eventTitle} ${isOver ? styles.titleMuted : ''}`}>
                      {ev.title}
                    </h3>
                    <p className={styles.schedule}>{ev.schedule}</p>
                  </div>

                  <StatusTag status={ev.status} isDesktop={false} />
                </div>

                <div className={styles.phoneFootRow}>
                  <span
                    className={`${styles.statusNote} ${isOver ? styles.statusNoteOver : ''}`}
                  >
                    {ev.statusNote}
                  </span>
                  <button
                    type="button"
                    className={`${styles.actionBtn} ${ev.registered && !isOver ? styles.actionDone : ''}`}
                    onClick={() => handleAction(ev)}
                  >
                    {ctaText}
                  </button>
                </div>
              </ChamferBox>
            );
          })}
        </div>
      )}
    </section>
  );
}
