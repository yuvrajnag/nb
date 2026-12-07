import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { EventCard } from '../components/events/EventCard';
import { ChamferBox } from '../components/ui/ChamferBox';
import { ChamferButton } from '../components/ui/ChamferButton';
import { EventCategoryIcon } from '../components/ui/Icons';
import { useArena } from '../context/ArenaContext';
import { useVisualCms } from '../context/VisualCmsContext';
import { EditablePencil } from '../features/cms/EditableRegion';
import { useIsDesktop } from '../hooks/useIsDesktop';
import type { EventCategory } from '../types/arena';
import styles from './EventsDirectoryPage.module.css';

type CategoryFilter = 'ALL' | EventCategory;

export function EventsDirectoryPage() {
  const isDesktop = useIsDesktop();
  const { data } = useArena();
  const { site, isEditMode, isPreviewMode, openSheet } = useVisualCms();
  const [selectedCategory, setSelectedCategory] = useState<CategoryFilter>('ALL');

  const editingActive = isEditMode && !isPreviewMode;

  const eventCategories = useMemo(
    () => [
      {
        id: 'bday' as EventCategory,
        tabLabel: site.eventsPage.bdayTitle || 'BIRTHDAY EVENTS',
        title: site.eventsPage.bdayTitle || 'BIRTHDAY EVENTS',
        subtitle: site.eventsPage.bdaySubtitle,
      },
      {
        id: 'themed' as EventCategory,
        tabLabel: site.eventsPage.themedTitle || 'THEMED EVENTS',
        title: site.eventsPage.themedTitle || 'THEMED EVENTS',
        subtitle: site.eventsPage.themedSubtitle,
      },
    ],
    [site.eventsPage],
  );

  const sectionsToRender = useMemo(() => {
    const activeCats =
      selectedCategory === 'ALL'
        ? eventCategories
        : eventCategories.filter((c) => c.id === selectedCategory);

    return activeCats
      .map((meta) => ({
        meta,
        items: data.events.filter((ev) => ev.category === meta.id),
      }))
      .filter((section) => section.items.length > 0);
  }, [data.events, selectedCategory, eventCategories]);

  return (
    <div className={`${styles.page} ${isDesktop ? styles.desktop : ''}`}>
      {/* Header Banner */}
      <section className={styles.heroSection} aria-label="All Nova Blaze Events">
        <ChamferBox
          className={styles.heroCard}
          innerClassName={styles.heroInner}
          accent="both-bevel"
        >
          <div className={styles.heroCopy}>
            <span className={styles.heroTag}>{site.eventsPage.heroTag}</span>
            <h1 className={styles.heroTitle}>{site.eventsPage.heroTitle}</h1>
            <p className={styles.heroSub}>{site.eventsPage.heroSub}</p>
          </div>

          <div className={styles.heroActions}>
            {editingActive && (
              <>
                <EditablePencil
                  label="Events Header"
                  onClick={() => openSheet({ kind: 'events-hero', pageKey: 'events', label: 'Edit Events Header' })}
                />
                <ChamferButton
                  variant="primary"
                  onClick={() => openSheet({ kind: 'event', pageKey: 'events', label: 'Add New Event' })}
                >
                  + ADD EVENT
                </ChamferButton>
              </>
            )}
            <Link to="/tournaments" className={styles.backLink}>
              &lt; ARENA
            </Link>
            <Link to="/" className={styles.backLink}>
              &lt; HOME
            </Link>
          </div>
        </ChamferBox>
      </section>

      {/* Category Filter Tabs */}
      <div
        className={styles.filterBar}
        role="tablist"
        aria-label="Filter events by category"
      >
        <ChamferButton
          role="tab"
          aria-selected={selectedCategory === 'ALL'}
          variant={selectedCategory === 'ALL' ? 'chipActive' : 'chip'}
          className={styles.filterBtn}
          onClick={() => setSelectedCategory('ALL')}
        >
          ALL ({data.events.length})
        </ChamferButton>
        {eventCategories.map((cat) => {
          const count = data.events.filter((e) => e.category === cat.id).length;
          if (count === 0) return null;
          const active = selectedCategory === cat.id;
          return (
            <ChamferButton
              key={cat.id}
              role="tab"
              aria-selected={active}
              variant={active ? 'chipActive' : 'chip'}
              className={styles.filterBtn}
              onClick={() => setSelectedCategory(cat.id)}
            >
              {cat.tabLabel} ({count})
            </ChamferButton>
          );
        })}
      </div>

      {/* Category Sections (or genuine empty state when all events removed/archived) */}
      {sectionsToRender.length === 0 ? (
        <ChamferBox accent="both-bevel">
          <div style={{ padding: 28, textAlign: 'center', display: 'flex', flexDirection: 'column', gap: 12, alignItems: 'center' }}>
            <strong style={{ fontFamily: 'var(--font-display)', fontSize: 16 }}>NO EVENTS PUBLISHED RIGHT NOW</strong>
            <p style={{ color: 'var(--muted)', fontSize: 14 }}>Check back soon for upcoming community events and tournaments.</p>
            {editingActive && (
              <ChamferButton
                variant="primary"
                onClick={() => openSheet({ kind: 'event', pageKey: 'events', label: 'Add New Event' })}
              >
                + ADD FIRST EVENT
              </ChamferButton>
            )}
          </div>
        </ChamferBox>
      ) : (
        <div className={styles.sectionsStack}>
          {sectionsToRender.map(({ meta, items }) => (
            <section
              key={meta.id}
              id={`events-${meta.id}`}
              className={styles.categorySection}
              aria-label={meta.title}
            >
              <div className={styles.categoryHeader}>
                <div className={styles.categoryHeadingWrap}>
                  <span className={styles.categoryIconBox} aria-hidden="true">
                    <EventCategoryIcon
                      category={meta.id}
                      className={styles.categoryHeaderIcon}
                    />
                  </span>
                  <div>
                    <h2 className={styles.categoryTitle}>{meta.title}</h2>
                    <p className={styles.categorySub}>{meta.subtitle}</p>
                  </div>
                </div>

                <span className={styles.categoryCount}>
                  {String(items.length).padStart(2, '0')}
                </span>
              </div>

              <div className={isDesktop ? styles.desktopGrid : styles.phoneGrid}>
                {items.map((ev) => (
                  <EventCard key={ev.id} event={ev} isDesktop={isDesktop} />
                ))}
              </div>
            </section>
          ))}
        </div>
      )}
    </div>
  );
}
