import { useMemo, useState } from 'react';
import { useArena } from '../../context/ArenaContext';
import type {
  ZenoCommandCategory,
  ZenoCommandItem,
  ZenoCommandStatus,
  ZenoHoldGroup,
} from '../../types/arena';
import { ChamferBox } from '../ui/ChamferBox';
import { ChamferButton } from '../ui/ChamferButton';
import { SectionHeader } from '../ui/SectionHeader';
import styles from './ZenoCommandsSection.module.css';

const CATEGORY_TABS: Array<{ id: ZenoCommandCategory; label: string }> = [
  { id: 'CORE', label: 'CORE' },
  { id: 'ROMANCE', label: 'ROMANCE' },
  { id: 'FUN', label: 'FUN' },
  { id: 'GAMES', label: 'GAMES' },
  { id: 'STICKERS', label: 'STICKERS' },
  { id: 'STAFF', label: 'STAFF' },
  { id: 'HOLD', label: 'ON HOLD' },
];

const HOLD_GROUPS: Array<{ id: ZenoHoldGroup; title: string }> = [
  { id: 'REWORK', title: 'UNDER REWORK' },
  { id: 'SOCIAL', title: 'PARTY, SOCIAL & ECONOMY (BUILT IN CODE · ON HOLD)' },
  { id: 'TOURNEY', title: 'TOURNAMENTS, GIVEAWAYS & SETUP (ON HOLD)' },
];

const STATUS_BADGE: Record<ZenoCommandStatus, { label: string; cls: string }> = {
  LIVE: { label: 'LIVE', cls: styles.badgeLive },
  NEW: { label: 'NEW 2.0', cls: styles.badgeNew },
  STAFF: { label: 'STAFF', cls: styles.badgeStaff },
  HOLD: { label: 'ON HOLD', cls: styles.badgeHold },
};

interface ZenoCommandsSectionProps {
  isDesktop: boolean;
}

export function ZenoCommandsSection({ isDesktop }: ZenoCommandsSectionProps) {
  const { data } = useArena();
  const [activeCategory, setActiveCategory] =
    useState<ZenoCommandCategory>('CORE');
  const [query, setQuery] = useState('');

  const trimmedQuery = query.trim().toLowerCase();
  const isSearching = trimmedQuery.length > 0;

  const countsByCategory = useMemo(() => {
    const map: Record<ZenoCommandCategory, number> = {
      CORE: 0,
      ROMANCE: 0,
      FUN: 0,
      GAMES: 0,
      STICKERS: 0,
      STAFF: 0,
      HOLD: 0,
    };
    for (const cmd of data.zeno.commands) {
      map[cmd.category] += 1;
    }
    return map;
  }, [data.zeno.commands]);

  const visibleCommands = useMemo(() => {
    if (isSearching) {
      return data.zeno.commands.filter((cmd) => {
        const haystack = [
          cmd.command,
          cmd.description,
          cmd.scope,
          cmd.category,
          ...(cmd.aliases ?? []),
        ]
          .join(' ')
          .toLowerCase();
        return haystack.includes(trimmedQuery);
      });
    }
    return data.zeno.commands.filter((cmd) => cmd.category === activeCategory);
  }, [data.zeno.commands, activeCategory, isSearching, trimmedQuery]);

  const renderCommandCard = (item: ZenoCommandItem) => {
    const badge = STATUS_BADGE[item.status];
    const isHold = item.status === 'HOLD';

    return (
      <ChamferBox
        key={item.id}
        as="article"
        className={`${styles.cmdCard} ${isHold ? styles.cmdCardHold : ''}`}
        innerClassName={styles.cmdInner}
      >
        <div className={styles.cmdTop}>
          <code
            className={`${styles.cmdSyntax} ${isHold ? styles.cmdSyntaxHold : ''}`}
          >
            {item.command}
          </code>
          <span className={`${styles.badge} ${badge.cls}`}>{badge.label}</span>
        </div>

        <p className={styles.cmdDesc}>{item.description}</p>

        <div className={styles.cmdFoot}>
          {item.aliases && item.aliases.length > 0 && (
            <div className={styles.aliases}>
              {item.aliases.map((al) => (
                <span key={al} className={styles.aliasPill}>
                  {al}
                </span>
              ))}
            </div>
          )}
          <span className={styles.scopeLabel}>{item.scope}</span>
        </div>
      </ChamferBox>
    );
  };

  return (
    <section
      id="zeno-commands"
      className={`${styles.section} ${isDesktop ? styles.desktop : ''}`}
      aria-label="Zeno 2.0 commands"
    >
      <SectionHeader title="COMMANDS DIRECTORY" isDesktop={isDesktop} />

      <div className={styles.controls}>
        <div
          className={styles.chips}
          role="tablist"
          aria-label="Filter Zeno commands by category"
        >
          {CATEGORY_TABS.map((tab) => {
            const active = !isSearching && activeCategory === tab.id;
            return (
              <ChamferButton
                key={tab.id}
                role="tab"
                aria-selected={active}
                variant={active ? 'chipActive' : 'chip'}
                className={styles.chipBtn}
                onClick={() => {
                  setQuery('');
                  setActiveCategory(tab.id);
                }}
              >
                <span>{tab.label}</span>
                <span className={styles.chipCount}>
                  ({countsByCategory[tab.id]})
                </span>
              </ChamferButton>
            );
          })}
        </div>

        <ChamferBox className={styles.searchWrap}>
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search any /command or alias..."
            aria-label="Search Zeno commands"
            className={styles.searchInput}
          />
        </ChamferBox>
      </div>

      {isSearching && (
        <ChamferBox
          className={`${styles.contextBanner} ${styles.bannerSearch}`}
          innerClassName={styles.contextInner}
        >
          <span>
            SEARCHING ALL CATEGORIES — {visibleCommands.length} MATCH
            {visibleCommands.length === 1 ? '' : 'ES'} FOR &ldquo;{query.trim()}
            &rdquo;
          </span>
          <button
            type="button"
            className={styles.clearSearchBtn}
            onClick={() => setQuery('')}
          >
            CLEAR
          </button>
        </ChamferBox>
      )}

      {!isSearching && activeCategory === 'ROMANCE' && (
        <ChamferBox
          className={`${styles.contextBanner} ${styles.bannerRomance}`}
          innerClassName={styles.contextInner}
        >
          <span>
            MARRIAGE PERKS ACTIVE — +10% XP BOOST ON CHAT · 100% SHIP LOCK ·
            ANTI-FLIRT SHIELD
          </span>
        </ChamferBox>
      )}

      {!isSearching && activeCategory === 'HOLD' && (
        <ChamferBox
          className={`${styles.contextBanner} ${styles.bannerHold}`}
          innerClassName={styles.contextInner}
        >
          <span>
            ON HOLD IN ZENO 2.0 — Built in the Zeno 2.0 codebase and currently
            paused for rework or staged rollout (/bomb rework has +5 XP Levels
            compensation issued).
          </span>
        </ChamferBox>
      )}

      {visibleCommands.length === 0 ? (
        <ChamferBox>
          <p className={styles.emptyState}>
            No Zeno commands matched &ldquo;{query}&rdquo;.
          </p>
        </ChamferBox>
      ) : !isSearching && activeCategory === 'HOLD' ? (
        <div className={styles.groupStack}>
          {HOLD_GROUPS.map((group) => {
            const items = visibleCommands.filter(
              (cmd) => cmd.holdGroup === group.id,
            );
            if (items.length === 0) return null;
            return (
              <div key={group.id}>
                <div className={styles.subGroupHead}>
                  <span className={styles.subGroupBar} aria-hidden="true" />
                  <h3 className={styles.subGroupTitle}>{group.title}</h3>
                </div>
                <div className={styles.grid}>{items.map(renderCommandCard)}</div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className={styles.grid}>
          {visibleCommands.map(renderCommandCard)}
        </div>
      )}
    </section>
  );
}
