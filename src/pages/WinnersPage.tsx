import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AnimatedKpiStrip,
  DicePodium,
} from '../components/tournaments/DicePodium';
import { ChamferBox } from '../components/ui/ChamferBox';
import {
  DICE_BDAY_WINNERS,
  DICE_CATEGORY_META,
  type ClaimHost,
  type DiceEventCategory,
} from '../data/diceBdayBash';
import { useIsDesktop } from '../hooks/useIsDesktop';
import styles from './WinnersPage.module.css';

type SortKey = 'prize_desc' | 'wins_desc' | 'name_asc' | 'name_desc';

const CLAIM_FILTERS: Array<'ALL' | ClaimHost> = [
  'ALL',
  '@Dice',
  '@Zuriah',
  '@Lucifer',
  '@F2',
];

const ALL_WINNERS_COUNT = DICE_BDAY_WINNERS.length; // 145
const ALL_TOTAL_WINS = DICE_BDAY_WINNERS.reduce((s, r) => s + r.wins, 0); // 245
const ALL_TOTAL_COINS = DICE_BDAY_WINNERS.reduce((s, r) => s + r.coins, 0); // 1,224,000

export function WinnersPage() {
  const isDesktop = useIsDesktop();
  const [category, setCategory] = useState<DiceEventCategory>('all');
  const [search, setSearch] = useState('');
  const [claimFilter, setClaimFilter] = useState<'ALL' | ClaimHost>('ALL');
  const [sortBy, setSortBy] = useState<SortKey>('prize_desc');

  const activeCategoryMeta =
    DICE_CATEGORY_META.find((c) => c.id === category) ?? DICE_CATEGORY_META[0];

  const filteredRows = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = DICE_BDAY_WINNERS.filter((row) => {
      if (category !== 'all' && row.category !== category) return false;
      if (claimFilter !== 'ALL' && row.claimFrom !== claimFilter) return false;
      if (!q) return true;
      return (
        row.winner.toLowerCase().includes(q) ||
        row.eventLabel.toLowerCase().includes(q) ||
        row.claimFrom.toLowerCase().includes(q) ||
        row.prizeDisplay.toLowerCase().includes(q)
      );
    });

    const sorted = [...list];
    sorted.sort((a, b) => {
      if (sortBy === 'prize_desc') {
        if (b.coins !== a.coins) return b.coins - a.coins;
        if (b.wins !== a.wins) return b.wins - a.wins;
        return a.winner.localeCompare(b.winner);
      }
      if (sortBy === 'wins_desc') {
        if (b.wins !== a.wins) return b.wins - a.wins;
        if (b.coins !== a.coins) return b.coins - a.coins;
        return a.winner.localeCompare(b.winner);
      }
      if (sortBy === 'name_asc') return a.winner.localeCompare(b.winner);
      return b.winner.localeCompare(a.winner);
    });
    return sorted;
  }, [category, claimFilter, search, sortBy]);

  const filteredCoins = useMemo(
    () => filteredRows.reduce((s, r) => s + r.coins, 0),
    [filteredRows],
  );
  const filteredWins = useMemo(
    () => filteredRows.reduce((s, r) => s + r.wins, 0),
    [filteredRows],
  );

  return (
    <div className={`${styles.page} ${isDesktop ? styles.desktop : ''}`}>
      <div className={styles.topBar}>
        <Link to="/tournaments" className={styles.backLink}>
          <svg
            width="13"
            height="13"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            aria-hidden="true"
          >
            <path d="M19 12H5M11 6l-6 6 6 6" />
          </svg>
          <span>BACK TO TOURNAMENTS</span>
        </Link>
        <h1 className={styles.pageTitle}>DICE BDAY BASH — ALL WINNERS</h1>
      </div>

      <ChamferBox className={styles.card} innerClassName={styles.cardInner}>
        <DicePodium isDesktop={isDesktop} />

        <div className={styles.divider} />

        {/* Grand Animated Totals: 145 winners · 245 total wins · 1,224,000 total coins */}
        <AnimatedKpiStrip
          winnersCount={ALL_WINNERS_COUNT}
          totalWins={ALL_TOTAL_WINS}
          totalCoins={ALL_TOTAL_COINS}
        />

        <div className={styles.divider} />

        <div className={styles.tableHeadBlock}>
          <div>
            <h2 className={styles.sectionHeading}>{activeCategoryMeta.label}</h2>
            <p className={styles.sectionNote}>{activeCategoryMeta.subtitle}</p>
          </div>
          <span className={styles.filteredBadge}>
            {filteredRows.length} WINNERS · {filteredWins} WINS ·{' '}
            {filteredCoins.toLocaleString('en-US')} COINS
          </span>
        </div>

        {/* Category Tabs */}
        <div
          className={styles.categoryTabs}
          role="tablist"
          aria-label="Dice Bday Bash winner tables"
        >
          {DICE_CATEGORY_META.map((cat) => (
            <button
              key={cat.id}
              type="button"
              role="tab"
              aria-selected={category === cat.id}
              className={`${styles.catTab} ${
                category === cat.id ? styles.catTabActive : ''
              }`}
              onClick={() => setCategory(cat.id)}
            >
              <span>{cat.label}</span>
              <span className={styles.catCount}>{cat.count}</span>
            </button>
          ))}
        </div>

        {/* Search & Sort Controls */}
        <div className={styles.controlsBar}>
          <div className={styles.searchBox}>
            <svg
              width="14"
              height="14"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              aria-hidden="true"
              className={styles.searchIcon}
            >
              <circle cx="11" cy="11" r="7" />
              <path d="M21 21l-4.35-4.35" />
            </svg>
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search winner username, event, or claim contact..."
              aria-label="Search all Dice Bday Bash winners"
              className={styles.searchInput}
            />
          </div>

          <label className={styles.sortWrap}>
            <span className={styles.sortLabel}>SORT</span>
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as SortKey)}
              aria-label="Sort winners"
              className={styles.sortSelect}
            >
              <option value="prize_desc">Prize: High to Low</option>
              <option value="wins_desc">Wins: High to Low</option>
              <option value="name_asc">Name: A to Z</option>
              <option value="name_desc">Name: Z to A</option>
            </select>
          </label>
        </div>

        {/* Claim From Filter */}
        <div
          className={styles.claimFilterRow}
          role="group"
          aria-label="Filter by claim contact"
        >
          <span className={styles.filterCaption}>CLAIM FROM:</span>
          {CLAIM_FILTERS.map((host) => (
            <button
              key={host}
              type="button"
              aria-pressed={claimFilter === host}
              className={`${styles.filterBtn} ${
                claimFilter === host ? styles.filterBtnActive : ''
              }`}
              onClick={() => setClaimFilter(host)}
            >
              {host}
            </button>
          ))}
        </div>

        {/* Clean 4-column table (NO Ticket column) */}
        <div className={styles.tableWrap}>
          <table
            className={styles.table}
            aria-label={`${activeCategoryMeta.label} full winners table`}
          >
            <thead>
              <tr>
                <th>WINNER</th>
                <th>WINS</th>
                <th>PRIZE MONEY</th>
                <th className={styles.thRight}>CLAIM FROM</th>
              </tr>
            </thead>
            <tbody>
              {filteredRows.map((row) => (
                <tr
                  key={row.id}
                  className={row.wins >= 4 || row.coins >= 100000 ? styles.topRow : ''}
                >
                  <td>
                    <div className={styles.winnerCell}>
                      <span className={styles.winnerName}>{row.winner}</span>
                      {category === 'all' && (
                        <span className={styles.eventPill}>{row.eventLabel}</span>
                      )}
                    </div>
                  </td>
                  <td className={styles.winsCell}>{row.winsLabel}</td>
                  <td className={styles.prizeCell}>{row.prizeDisplay}</td>
                  <td className={`${styles.claimFromCell} ${styles.thRight}`}>
                    {row.claimFrom}
                  </td>
                </tr>
              ))}
              {filteredRows.length === 0 && (
                <tr>
                  <td colSpan={4} className={styles.emptyCell}>
                    No winners match your current search or filter.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </ChamferBox>
    </div>
  );
}
