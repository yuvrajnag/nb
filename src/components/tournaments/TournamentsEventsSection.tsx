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

  const upcomingEvent = data.events.find(
    (ev) => ev.status === 'UPCOMING' || ev.status === 'COMING SOON',
  );

  const count = isDesktop ? 3 : 2;
  const latestNonUpcoming = data.events
    .filter((ev) => ev.id !== upcomingEvent?.id)
    .slice(0, count);

  const filteredEvents =
    filter === 'LIVE'
      ? data.events.filter((ev) => ev.status === 'LIVE').slice(0, count)
      : filter === 'OVER'
        ? data.events.filter((ev) => ev.status === 'OVER').slice(0, count)
        : filter === 'UPCOMING'
          ? data.events.filter(
              (ev) => ev.status === 'UPCOMING' || ev.status === 'COMING SOON',
            )
          : latestNonUpcoming;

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

      {filter === 'ALL' ? (
        <>
          <div className={isDesktop ? styles.desktopGrid : styles.phoneGrid}>
            {latestNonUpcoming.map((ev) => (
              <EventCard
                key={ev.id}
                event={ev}
                isDesktop={isDesktop}
                compact={!isDesktop}
              />
            ))}
          </div>

          {upcomingEvent && (
            <div className={styles.upcomingWrap}>
              <EventCard
                event={upcomingEvent}
                isDesktop={isDesktop}
                variant="wide"
              />
            </div>
          )}
        </>
      ) : filter === 'UPCOMING' && filteredEvents.length > 0 ? (
        <div className={styles.upcomingStack}>
          {filteredEvents.map((ev) => (
            <EventCard
              key={ev.id}
              event={ev}
              isDesktop={isDesktop}
              variant="wide"
            />
          ))}
        </div>
      ) : filteredEvents.length === 0 ? (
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
        <div className={isDesktop ? styles.desktopGrid : styles.phoneGrid}>
          {filteredEvents.map((ev) => (
            <EventCard
              key={ev.id}
              event={ev}
              isDesktop={isDesktop}
              compact={!isDesktop}
            />
          ))}
        </div>
      )}
    </section>
  );
}
