import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useArena } from '../../context/ArenaContext';
import { EventCard } from '../events/EventCard';
import { ChamferButton } from '../ui/ChamferButton';
import { SectionHeader } from '../ui/SectionHeader';
import styles from './TournamentsEventsSection.module.css';

type EventFilter = 'ALL' | 'LIVE' | 'UPCOMING' | 'OVER';

const FILTERS: EventFilter[] = ['ALL', 'LIVE', 'UPCOMING', 'OVER'];

interface TournamentsEventsSectionProps {
  isDesktop: boolean;
}

export function TournamentsEventsSection({
  isDesktop,
}: TournamentsEventsSectionProps) {
  const { data } = useArena();
  const navigate = useNavigate();
  const [filter, setFilter] = useState<EventFilter>('ALL');

  const visibleEvents = (
    filter === 'ALL'
      ? data.events
      : filter === 'UPCOMING'
        ? data.events.filter(
            (ev) => ev.status === 'UPCOMING' || ev.status === 'COMING SOON',
          )
        : data.events.filter((ev) => ev.status === filter)
  ).slice(0, 3);

  return (
    <section
      className={`${styles.section} ${isDesktop ? styles.desktop : ''}`}
      aria-label="Events"
    >
      <SectionHeader
        title="EVENTS"
        isDesktop={isDesktop}
        viewAllLabel="VIEW ALL >"
        onViewAll={() => navigate('/events')}
      />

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

      {visibleEvents.length === 0 ? (
        <div className={styles.emptyBox}>
          <p className={styles.emptyText}>
            No {filter} events right now — check back soon or browse our past events archive.
          </p>
          <ChamferButton
            variant="chip"
            className={styles.emptyBtn}
            onClick={() => setFilter('ALL')}
          >
            SHOW ALL EVENTS
          </ChamferButton>
        </div>
      ) : (
        <div className={isDesktop ? styles.desktopGrid : styles.phoneList}>
          {visibleEvents.map((ev) => (
            <EventCard key={ev.id} event={ev} isDesktop={isDesktop} />
          ))}
        </div>
      )}
    </section>
  );
}
