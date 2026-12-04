import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { EventCard } from '../components/events/EventCard';
import { ChamferBox } from '../components/ui/ChamferBox';
import { ChamferButton } from '../components/ui/ChamferButton';
import { EventCategoryIcon } from '../components/ui/Icons';
import { useArena } from '../context/ArenaContext';
import { useIsDesktop } from '../hooks/useIsDesktop';
import type { EventCategory } from '../types/arena';
import styles from './EventsDirectoryPage.module.css';

type CategoryFilter = 'ALL' | EventCategory;

interface CategoryMeta {
  id: EventCategory;
  tabLabel: string;
  title: string;
  subtitle: string;
}

const EVENT_CATEGORIES: CategoryMeta[] = [
  {
    id: 'bday',
    tabLabel: 'BDAY',
    title: 'BIRTHDAY EVENTS',
    subtitle: 'Community birthday bashes, milestone celebrations & massive coin drops.',
  },
  {
    id: 'tournament',
    tabLabel: 'TOURNAMENTS',
    title: 'TOURNAMENTS',
    subtitle: 'Competitive solo, duo, and squad brackets across flagship Plato games.',
  },
  {
    id: 'themed',
    tabLabel: 'THEMED TOURS',
    title: 'THEMED TOURS',
    subtitle: 'Special-edition aesthetic tours with custom themes and seasonal prizes.',
  },
  {
    id: 'giveaway',
    tabLabel: 'GIVEAWAYS',
    title: 'GIVEAWAYS',
    subtitle: 'Plato, Instagram & Discord coin drops and lucky community rewards.',
  },
  {
    id: 'contest',
    tabLabel: 'CONTESTS',
    title: 'CONTESTS',
    subtitle: 'Creative showcases, profile contests, and community art challenges.',
  },
];

export function EventsDirectoryPage() {
  const isDesktop = useIsDesktop();
  const { data } = useArena();
  const [selectedCategory, setSelectedCategory] = useState<CategoryFilter>('ALL');

  const sectionsToRender = useMemo(() => {
    const activeCats =
      selectedCategory === 'ALL'
        ? EVENT_CATEGORIES
        : EVENT_CATEGORIES.filter((c) => c.id === selectedCategory);

    return activeCats
      .map((meta) => ({
        meta,
        items: data.events.filter((ev) => ev.category === meta.id),
      }))
      .filter((section) => section.items.length > 0);
  }, [data.events, selectedCategory]);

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
            <span className={styles.heroTag}>
              NOVA BLAZE · EVENTS DIRECTORY
            </span>
            <h1 className={styles.heroTitle}>ALL EVENTS</h1>
            <p className={styles.heroSub}>
              BROWSE EVERY BIRTHDAY BASH, TOURNAMENT, THEMED TOUR, GIVEAWAY &amp; CONTEST
            </p>
          </div>

          <div className={styles.heroActions}>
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
        {EVENT_CATEGORIES.map((cat) => {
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

      {/* Category Sections */}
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
    </div>
  );
}
