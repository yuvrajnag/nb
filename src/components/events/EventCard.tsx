import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useVisualCms } from '../../context/VisualCmsContext';
import { EditablePencil } from '../../features/cms/EditableRegion';
import type { ManagedEventItem } from '../../features/cms/siteModel';
import type { ArenaEvent } from '../../types/arena';
import { prefetchRoute } from '../../utils/prefetchRoute';
import { ChamferBox } from '../ui/ChamferBox';
import { InfoIcon, NovaBlazeCrest } from '../ui/Icons';
import { StatusTag } from '../ui/StatusTag';
import styles from './EventCard.module.css';

interface EventCardProps {
  event: ArenaEvent;
  isDesktop: boolean;
  variant?: 'default' | 'wide';
  compact?: boolean;
  priority?: boolean;
}

function getSmallEventImage(src: string): string {
  return src.startsWith('/events/') && src.endsWith('.webp') && !src.endsWith('-sm.webp')
    ? src.replace(/\.webp$/, '-sm.webp')
    : src;
}

/**
 * Sharp chamfered Info button with a complete unbroken 6-sided SVG border
 * (including the top-right and bottom-left bevel edges).
 */
function CardInfoButton({ to, title }: { to: string; title: string }) {
  return (
    <Link
      to={to}
      className={styles.infoBtn}
      aria-label={`Event info for ${title}`}
      title="View event details"
      onMouseEnter={() => prefetchRoute(to)}
      onTouchStart={() => prefetchRoute(to)}
      onFocus={() => prefetchRoute(to)}
    >
      <svg
        className={styles.infoFrame}
        viewBox="0 0 40 40"
        fill="none"
        aria-hidden="true"
      >
        <polygon
          points="1.5,1.5 31,1.5 38.5,9 38.5,38.5 9,38.5 1.5,31"
          className={styles.infoPolygon}
        />
      </svg>
      <InfoIcon className={styles.infoIcon} />
    </Link>
  );
}

export function EventCard({
  event,
  isDesktop,
  variant = 'default',
  compact = false,
  priority = false,
}: EventCardProps) {
  const { isEditMode, isPreviewMode, openSheet } = useVisualCms();
  const managed = event as Partial<ManagedEventItem>;
  const isWide = variant === 'wide';
  const [imgLoaded, setImgLoaded] = useState(false);
  const smallImg = event.image ? getSmallEventImage(event.image) : undefined;
  const imgSrcSet =
    event.image && smallImg && smallImg !== event.image
      ? `${smallImg} 640w, ${event.image} 1280w`
      : undefined;
  const imgPosStyle = {
    objectFit: managed.imageFit ?? 'cover',
    objectPosition: `${managed.imageFocalX ?? 50}% ${managed.imageFocalY ?? 50}%`,
  } as const;
  const showEditControls = isEditMode && !isPreviewMode;

  if (isWide) {
    return (
      <ChamferBox
        as="article"
        className={`${styles.card} ${styles.wideCard} ${isDesktop ? styles.desktop : ''}`}
        innerClassName={styles.wideInner}
        accent="both-bevel"
      >
        <div className={styles.wideMediaBox}>
          {event.image ? (
            <>
              {!imgLoaded && <div className={styles.imgShimmer} aria-hidden="true" />}
              <img
                ref={(el) => {
                  if (el?.complete && el.naturalWidth > 0 && !imgLoaded) {
                    setImgLoaded(true);
                  }
                }}
                src={event.image}
                srcSet={imgSrcSet}
                sizes="(max-width: 899px) 94vw, 1320px"
                width={1280}
                height={720}
                alt={event.title}
                loading={priority ? 'eager' : 'lazy'}
                decoding="async"
                draggable={false}
                onLoad={() => setImgLoaded(true)}
                onError={() => setImgLoaded(true)}
                className={`${styles.wideCoverImg} ${imgLoaded ? styles.imgReady : styles.imgPending}`}
                style={imgPosStyle}
              />
            </>
          ) : (
            <div className={styles.placeholderArt} aria-hidden="true">
              <NovaBlazeCrest variant="etched" className={styles.placeholderCrest} />
            </div>
          )}

          <div className={styles.wideScrim} aria-hidden="true" />

          <StatusTag
            status={event.status}
            isDesktop={isDesktop}
            className={styles.statusTag}
          />

          <CardInfoButton to={`/events/${event.id}`} title={event.title} />

          {showEditControls && (
            <div style={{ position: 'absolute', top: 10, left: '50%', transform: 'translateX(-50%)', zIndex: 45, display: 'flex', gap: 6, alignItems: 'center' }}>
              {managed.hidden && (
                <span style={{ padding: '2px 8px', borderRadius: 999, background: 'rgba(245,158,11,0.88)', color: '#010615', fontSize: 10, fontWeight: 800 }}>
                  HIDDEN
                </span>
              )}
              <EditablePencil
                label={event.title}
                onClick={() => openSheet({ kind: 'event', pageKey: 'events', id: event.id, label: `Edit ${event.title}` })}
              />
            </div>
          )}

          <div className={styles.wideOverlayContent}>
            <div className={styles.wideLeft}>
              <h3 className={styles.wideTitle}>
                <Link to={`/events/${event.id}`} className={styles.titleLink}>
                  {event.title}
                </Link>
              </h3>
              <span className={styles.wideSchedule}>{event.schedule}</span>
            </div>

            <div className={styles.wideRight}>
              <span className={styles.widePrizeLabel}>PRIZE POOL</span>
              <span className={styles.widePrizeValue}>{event.prizePool}</span>
            </div>
          </div>
        </div>
      </ChamferBox>
    );
  }

  return (
    <ChamferBox
      as="article"
      className={`${styles.card} ${isDesktop ? styles.desktop : ''} ${compact ? styles.compact : ''}`}
      innerClassName={styles.cardInner}
    >
      <div className={styles.mediaBox}>
        {event.image ? (
          <>
            {!imgLoaded && <div className={styles.imgShimmer} aria-hidden="true" />}
            <img
              ref={(el) => {
                if (el?.complete && el.naturalWidth > 0 && !imgLoaded) {
                  setImgLoaded(true);
                }
              }}
              src={smallImg ?? event.image}
              srcSet={imgSrcSet}
              sizes={
                compact
                  ? '(max-width: 899px) 47vw, 31vw'
                  : '(max-width: 899px) 92vw, 31vw'
              }
              width={640}
              height={360}
              alt={event.title}
              loading={priority ? 'eager' : 'lazy'}
              decoding="async"
              draggable={false}
              onLoad={() => setImgLoaded(true)}
              onError={() => setImgLoaded(true)}
              className={`${styles.coverImg} ${imgLoaded ? styles.imgReady : styles.imgPending}`}
              style={imgPosStyle}
            />
          </>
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

        <CardInfoButton to={`/events/${event.id}`} title={event.title} />

        {showEditControls && (
          <div style={{ position: 'absolute', bottom: 8, right: 8, zIndex: 45, display: 'flex', gap: 6, alignItems: 'center' }}>
            {managed.hidden && (
              <span style={{ padding: '2px 7px', borderRadius: 999, background: 'rgba(245,158,11,0.9)', color: '#010615', fontSize: 9.5, fontWeight: 800 }}>
                HIDDEN
              </span>
            )}
            <EditablePencil
              compact
              label={event.title}
              onClick={() => openSheet({ kind: 'event', pageKey: 'events', id: event.id, label: `Edit ${event.title}` })}
            />
          </div>
        )}
      </div>

      <div className={styles.body}>
        <h3 className={styles.eventTitle}>
          <Link to={`/events/${event.id}`} className={styles.titleLink}>
            {event.title}
          </Link>
        </h3>

        <div className={styles.metaRow}>
          <span className={styles.schedule}>{event.schedule}</span>
          <span className={styles.prizePool}>{event.prizePool}</span>
        </div>
      </div>
    </ChamferBox>
  );
}
