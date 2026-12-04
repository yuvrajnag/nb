import { Link } from 'react-router-dom';
import type { ArenaEvent, EventCategory } from '../../types/arena';
import { ChamferBox } from '../ui/ChamferBox';
import { EventCategoryIcon, InfoIcon, NovaBlazeCrest } from '../ui/Icons';
import { StatusTag } from '../ui/StatusTag';
import styles from './EventCard.module.css';

interface EventCardProps {
  event: ArenaEvent;
  isDesktop: boolean;
}

const CATEGORY_LABEL: Record<EventCategory, string> = {
  bday: 'Birthday Event',
  themed: 'Themed Event',
};

export function EventCard({ event, isDesktop }: EventCardProps) {
  const isOver = event.status === 'OVER';

  return (
    <ChamferBox
      as="article"
      className={`${styles.card} ${isDesktop ? styles.desktop : ''} ${isOver ? styles.cardOver : ''}`}
      innerClassName={styles.cardInner}
    >
      <div className={styles.mediaBox}>
        {event.image ? (
          <img
            src={event.image}
            alt={event.title}
            loading="lazy"
            decoding="async"
            draggable={false}
            className={styles.coverImg}
          />
        ) : (
          <div className={styles.placeholderArt} aria-hidden="true">
            <NovaBlazeCrest
              variant="etched"
              className={styles.placeholderCrest}
            />
          </div>
        )}

        <div className={styles.mediaVignette} aria-hidden="true" />

        <StatusTag
          status={event.status}
          isDesktop={isDesktop}
          className={styles.statusTag}
        />

        <Link
          to={`/events/${event.id}`}
          className={styles.infoBtn}
          aria-label={`Event info for ${event.title}`}
          title="View event details"
        >
          <InfoIcon className={styles.infoIcon} />
        </Link>

        <span
          className={styles.categoryBadge}
          title={CATEGORY_LABEL[event.category]}
          aria-label={CATEGORY_LABEL[event.category]}
        >
          <EventCategoryIcon
            category={event.category}
            className={styles.categoryIcon}
          />
        </span>
      </div>

      <div className={styles.body}>
        <h3 className={styles.eventTitle}>
          <Link to={`/events/${event.id}`} className={styles.titleLink}>
            {event.title}
          </Link>
        </h3>

        <div className={styles.metaRow}>
          <span className={styles.schedule}>{event.schedule}</span>
          <span className={styles.prizePool}>
            {event.prizePool}
          </span>
        </div>
      </div>
    </ChamferBox>
  );
}
