import { Link, useParams } from 'react-router-dom';
import { ChamferBox } from '../components/ui/ChamferBox';
import { ChamferButton } from '../components/ui/ChamferButton';
import { EventCategoryIcon, NovaBlazeCrest } from '../components/ui/Icons';
import { SectionHeader } from '../components/ui/SectionHeader';
import { StatusTag } from '../components/ui/StatusTag';
import { useArena } from '../context/ArenaContext';
import { useVisualCms } from '../context/VisualCmsContext';
import { EditablePencil } from '../features/cms/EditableRegion';
import { useIsDesktop } from '../hooks/useIsDesktop';
import styles from './EventDetailPage.module.css';

export function EventDetailPage() {
  const { eventId } = useParams<{ eventId: string }>();
  const isDesktop = useIsDesktop();
  const { data } = useArena();
  const { site, openSheet } = useVisualCms();

  // Resolve by immutable ID, active slug, or historical previousSlugs
  const managedMatch = site.events.find(
    (ev) =>
      ev.id === eventId ||
      ev.slug === eventId ||
      (Array.isArray(ev.previousSlugs) && eventId ? ev.previousSlugs.includes(eventId) : false),
  );
  const event = data.events.find((ev) => ev.id === (managedMatch?.id ?? eventId));

  if (!event) {
    return (
      <div className={`${styles.page} ${isDesktop ? styles.desktop : ''}`}>
        <ChamferBox
          className={styles.notFoundCard}
          innerClassName={styles.notFoundInner}
          accent="both-bevel"
        >
          <h1 className={styles.notFoundTitle}>EVENT NOT FOUND</h1>
          <p className={styles.notFoundText}>
            The event you&apos;re looking for doesn&apos;t exist or has been archived.
          </p>
          <div className={styles.notFoundActions}>
            <ChamferButton variant="primary" to="/events">
              BROWSE ALL EVENTS
            </ChamferButton>
            <ChamferButton variant="chip" to="/">
              &lt; BACK TO HOME
            </ChamferButton>
          </div>
        </ChamferBox>
      </div>
    );
  }

  const categoryName =
    event.category === 'bday' ? 'BIRTHDAY EVENT' : 'THEMED EVENT';

  return (
    <div className={`${styles.page} ${isDesktop ? styles.desktop : ''}`}>
      {/* Top Navigation + Title Header */}
      <div className={styles.topNavRow}>
        <Link to="/events" className={styles.backLink}>
          &lt; ALL EVENTS
        </Link>
        <Link to="/tournaments" className={styles.backLink}>
          &lt; ARENA
        </Link>
        <EditablePencil
          label={`Edit ${event.title}`}
          onClick={() => openSheet({ kind: 'event', pageKey: 'events', id: event.id, label: `Edit ${event.title}` })}
        />
      </div>

      {/* 1. Event Image Showcase */}
      <section className={styles.section} aria-label={`${event.title} Artwork`}>
        <ChamferBox
          className={styles.artworkCard}
          innerClassName={styles.artworkInner}
          accent="both-bevel"
        >
          <div className={styles.mediaWrap}>
            {event.image ? (
              <img
                src={event.image}
                srcSet={
                  event.image.startsWith('/events/') && event.image.endsWith('.webp')
                    ? `${event.image.replace(/\.webp$/, '-sm.webp')} 640w, ${event.image} 1280w`
                    : undefined
                }
                sizes="(max-width: 899px) 94vw, 1048px"
                width={1280}
                height={720}
                alt={event.title}
                loading="eager"
                decoding="async"
                draggable={false}
                className={styles.heroImg}
              />
            ) : (
              <div className={styles.placeholderWrap} aria-hidden="true">
                <NovaBlazeCrest
                  variant="etched"
                  className={styles.placeholderCrest}
                />
                <span className={styles.placeholderLabel}>
                  EVENT POSTER COMING SOON
                </span>
              </div>
            )}

            <div className={styles.mediaVignette} aria-hidden="true" />

            <StatusTag
              status={event.status}
              isDesktop={isDesktop}
              className={styles.statusOverlay}
            />

            <span className={styles.categoryPill}>
              <EventCategoryIcon
                category={event.category}
                className={styles.categoryPillIcon}
              />
              <span>{categoryName}</span>
            </span>
          </div>

          <div className={styles.titleStrip}>
            <h1 className={styles.eventTitle}>{event.title}</h1>
            {event.theme && (
              <p className={styles.eventTheme}>{event.theme}</p>
            )}
          </div>
        </ChamferBox>
      </section>

      {/* 2. Date, Timings, Duration & Requirements */}
      <section className={styles.section} aria-label="Schedule and Event Info">
        <SectionHeader title="EVENT SCHEDULE & DETAILS" isDesktop={isDesktop} />

        <div className={styles.infoGrid}>
          <ChamferBox className={styles.infoTile} innerClassName={styles.infoTileInner}>
            <span className={styles.tileLabel}>DATE</span>
            <span className={styles.tileValue}>{event.date}</span>
          </ChamferBox>

          <ChamferBox className={styles.infoTile} innerClassName={styles.infoTileInner}>
            <span className={styles.tileLabel}>TIMINGS</span>
            <span className={styles.tileValue}>{event.timings}</span>
          </ChamferBox>

          <ChamferBox className={styles.infoTile} innerClassName={styles.infoTileInner}>
            <span className={styles.tileLabel}>DURATION</span>
            <span className={styles.tileValue}>{event.duration}</span>
          </ChamferBox>

          <ChamferBox className={styles.infoTile} innerClassName={styles.infoTileInner}>
            <span className={styles.tileLabel}>REQUIREMENTS</span>
            <span className={styles.tileValue}>{event.requirements}</span>
          </ChamferBox>
        </div>
      </section>

      {/* 3. Prize Pool */}
      <section className={styles.section} aria-label="Prize Pool">
        <SectionHeader title="PRIZE POOL" isDesktop={isDesktop} />

        <ChamferBox
          className={styles.prizeCard}
          innerClassName={styles.prizeInner}
          accent="top-left"
        >
          <div className={styles.prizeHeadlineRow}>
            <span className={styles.prizeEyebrow}>TOTAL REWARDS</span>
            <span className={styles.prizeTotal}>{event.prizePool}</span>
          </div>

          {event.prizeBreakdown.length > 0 && (
            <ul className={styles.breakdownList}>
              {event.prizeBreakdown.map((item, idx) => (
                <li key={item} className={styles.breakdownItem}>
                  <span className={styles.breakdownIndex}>
                    {String(idx + 1).padStart(2, '0')}
                  </span>
                  <span className={styles.breakdownText}>{item}</span>
                </li>
              ))}
            </ul>
          )}
        </ChamferBox>
      </section>

      {/* 4. About The Event */}
      <section className={styles.lastSection} aria-label="About The Event">
        <SectionHeader title="ABOUT THE EVENT" isDesktop={isDesktop} />

        <ChamferBox
          className={styles.aboutCard}
          innerClassName={styles.aboutInner}
          accent="both-bevel"
        >
          <p className={styles.aboutCopy}>{event.about}</p>

          {event.highlights.length > 0 && (
            <div className={styles.highlightsBlock}>
              <h3 className={styles.highlightsHeading}>EVENT HIGHLIGHTS</h3>
              <ul className={styles.highlightsList}>
                {event.highlights.map((hl) => (
                  <li key={hl} className={styles.highlightItem}>
                    <span className={styles.highlightDot} aria-hidden="true" />
                    <span>{hl}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          <div className={styles.bottomActions}>
            <ChamferButton variant="primary" to="/events" className={styles.actionBtn}>
              &lt; BACK TO ALL EVENTS
            </ChamferButton>
            <ChamferButton variant="chip" to="/tournaments#frame-creation" className={styles.actionBtn}>
              GET NOVA FRAME
            </ChamferButton>
          </div>
        </ChamferBox>
      </section>
    </div>
  );
}
