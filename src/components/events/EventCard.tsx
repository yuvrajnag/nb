import type { ArenaEvent, EventCategory } from '../../types/arena';
import { ChamferBox } from '../ui/ChamferBox';
import { EventCategoryIcon, NovaBlazeCrest } from '../ui/Icons';
import { StatusTag } from '../ui/StatusTag';
import styles from './EventCard.module.css';

interface EventCardProps {
  event: ArenaEvent;
  isDesktop: boolean;
}

const CATEGORY_LABEL: Record<EventCategory, string> = {
  bday: 'Birthday Event',
  tournament: 'Tournament',
  themed: 'Themed Tour',
  giveaway: 'Giveaway',
  contest: 'Contest',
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
            className={`${styles.coverImg} ${isOver ? styles.coverImgMuted : ''}`}
          />
        ) : (
          <div className={styles.placeholderArt} aria-hidden="true">
            <NovaBlazeCrest
              variant="etched"
              className={`${styles.placeholderCrest} ${isOver ? styles.placeholderMuted : ''}`}
            />
          </div>
        )}

        <div className={styles.mediaVignette} aria-hidden="true" />

        <StatusTag
          status={event.status}
          isDesktop={isDesktop}
          className={styles.statusTag}
        />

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
        <h3 className={`${styles.eventTitle} ${isOver ? styles.titleMuted : ''}`}>
          {event.title}
        </h3>

        <div className={styles.metaRow}>
          <span className={styles.schedule}>{event.schedule}</span>
          <span className={`${styles.prizePool} ${isOver ? styles.prizeMuted : ''}`}>
            {event.prizePool}
          </span>
        </div>
      </div>
    </ChamferBox>
  );
}
