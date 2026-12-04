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
  const featuredEvents = data.events.slice(0, 3);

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
        {featuredEvents.map((ev) => (
          <EventCard key={ev.id} event={ev} isDesktop={isDesktop} />
        ))}
      </div>
    </section>
  );
}
