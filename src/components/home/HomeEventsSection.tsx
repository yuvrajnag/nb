import { useNavigate } from 'react-router-dom';
import { useArena } from '../../context/ArenaContext';
import { EventCard } from '../events/EventCard';
import { SectionHeader } from '../ui/SectionHeader';
import styles from './HomeEventsSection.module.css';

interface HomeEventsSectionProps {
  isDesktop: boolean;
}

export function HomeEventsSection({ isDesktop }: HomeEventsSectionProps) {
  const { data } = useArena();
  const navigate = useNavigate();

  const upcomingEvent = data.events.find(
    (ev) => ev.status === 'UPCOMING' || ev.status === 'COMING SOON',
  );
  const latestEvents = data.events
    .filter((ev) => ev.id !== upcomingEvent?.id)
    .slice(0, isDesktop ? 3 : 2);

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

      <div className={isDesktop ? styles.desktopGrid : styles.phoneGrid}>
        {latestEvents.map((ev) => (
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
    </section>
  );
}
