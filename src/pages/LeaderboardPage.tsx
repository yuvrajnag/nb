import { useMemo, useState } from 'react';
import { ChamferBox } from '../components/ui/ChamferBox';
import { ChamferButton } from '../components/ui/ChamferButton';
import { SectionHeader } from '../components/ui/SectionHeader';
import { useArena } from '../context/ArenaContext';
import { useIsDesktop } from '../hooks/useIsDesktop';
import type { RankTierName } from '../types/arena';
import styles from './LeaderboardPage.module.css';

type TierFilter = 'ALL' | RankTierName;

const TIER_FILTERS: TierFilter[] = ['ALL', 'APEX', 'COMMANDER', 'SENTINEL', 'VANGUARD'];

function getTierStyle(tier: RankTierName): string {
  switch (tier) {
    case 'APEX':
      return styles.tierApex;
    case 'COMMANDER':
      return styles.tierCommander;
    case 'SENTINEL':
      return styles.tierSentinel;
    case 'VANGUARD':
      return styles.tierVanguard;
    default:
      return styles.tierDefault;
  }
}

export function LeaderboardPage() {
  const isDesktop = useIsDesktop();
  const { data, joinLeaderboard } = useArena();
  const [activeTier, setActiveTier] = useState<TierFilter>('ALL');
  const [query, setQuery] = useState('');

  const topThree = data.fullLeaderboard.slice(0, 3);
  // Desktop podium order: 2nd, 1st, 3rd
  const podiumOrdered = isDesktop
    ? [topThree[1], topThree[0], topThree[2]].filter(Boolean)
    : topThree;

  const tierCounts = useMemo(() => {
    const counts: Record<string, number> = { ALL: data.fullLeaderboard.length };
    for (const row of data.fullLeaderboard) {
      counts[row.rankTitle] = (counts[row.rankTitle] ?? 0) + 1;
    }
    return counts;
  }, [data.fullLeaderboard]);

  const filteredRows = useMemo(() => {
    const clean = query.trim().toLowerCase().replace(/^@/, '');
    return data.fullLeaderboard.filter((row) => {
      if (activeTier !== 'ALL' && row.rankTitle !== activeTier) return false;
      if (!clean) return true;
      return (
        row.playerName.toLowerCase().includes(clean) ||
        row.rankTitle.toLowerCase().includes(clean) ||
        row.rankLabel.includes(clean)
      );
    });
  }, [data.fullLeaderboard, activeTier, query]);

  const topPlayer = data.fullLeaderboard[0];

  return (
    <div className={`${styles.page} ${isDesktop ? styles.desktop : ''}`}>
      {/* Hero Banner */}
      <section className={styles.section} aria-label="Monthly Leaderboard Overview">
        <ChamferBox
          className={styles.bannerCard}
          innerClassName={styles.bannerInner}
          accent="both-bevel"
        >
          <svg
            className={styles.bgArt}
            viewBox="0 0 1200 440"
            preserveAspectRatio="xMaxYMid slice"
            aria-hidden="true"
          >
            <g fill="none" stroke="#24483A" strokeWidth="1.5" opacity="0.55">
              <polygon points="940,30 1090,115 1090,285 940,370 790,285 790,115" />
              <polygon points="940,72 1054,136 1054,264 940,328 826,264 826,136" />
              <line x1="650" y1="0" x2="890" y2="440" />
              <line x1="720" y1="0" x2="960" y2="440" />
            </g>
            <g fill="#2BFF99" opacity="0.14">
              <rect x="855" y="210" width="46" height="106" />
              <rect x="917" y="138" width="46" height="178" />
              <rect x="979" y="178" width="46" height="138" />
            </g>
          </svg>

          <div className={styles.leftCol}>
            <span className={styles.tag}>
              <span className={styles.tagDot} aria-hidden="true" />
              ZENO 2.0  ·  LIVE XP RANKINGS
            </span>

            <h1 className={styles.titlePrimary}>MONTHLY</h1>
            <div className={styles.titleAccent}>LEADERBOARD</div>
            <p className={styles.subtitle}>
              TRACKED BY ZENO 2.0 IN PLATO GC  ·  REFRESHES EVERY MONTH
            </p>

            <div className={styles.actions}>
              <ChamferButton
                variant="primary"
                className={styles.primaryBtn}
                disabled={data.joinedLeaderboard}
                onClick={joinLeaderboard}
              >
                {data.joinedLeaderboard ? 'JOINED LEADERBOARD' : 'JOIN LEADERBOARD'}
              </ChamferButton>
              <ChamferButton variant="chip" className={styles.backBtn} to="/">
                &lt; BACK TO HOME
              </ChamferButton>
            </div>
          </div>

          <div className={styles.rightCol}>
            <div className={styles.statsGrid}>
              <ChamferBox className={styles.statTile} innerClassName={styles.statInner}>
                <span className={styles.statLabel}>RANKED PROFILES</span>
                <span className={styles.statValue}>498</span>
              </ChamferBox>
              <ChamferBox className={styles.statTile} innerClassName={styles.statInner}>
                <span className={styles.statLabel}>TOP XP</span>
                <span className={`${styles.statValue} ${styles.statAccent}`}>
                  {topPlayer ? topPlayer.points.toLocaleString() : '0'}
                </span>
              </ChamferBox>
              <ChamferBox className={styles.statTile} innerClassName={styles.statInner}>
                <span className={styles.statLabel}>XP / LEVEL</span>
                <span className={styles.statValue}>250</span>
              </ChamferBox>
              <ChamferBox className={styles.statTile} innerClassName={styles.statInner}>
                <span className={styles.statLabel}>RESET CYCLE</span>
                <span className={styles.statValue}>MONTHLY</span>
              </ChamferBox>
            </div>
          </div>
        </ChamferBox>
      </section>

      {/* Top 3 Podium */}
      <section className={styles.section} aria-label="Top 3 Monthly Leaders">
        <SectionHeader title="TOP 3 LEADERS" isDesktop={isDesktop} />

        <div className={styles.podiumGrid}>
          {podiumOrdered.map((entry) => {
            const placeClass =
              entry.rank === 1
                ? styles.podiumFirst
                : entry.rank === 2
                  ? styles.podiumSecond
                  : styles.podiumThird;
            const placeLabel =
              entry.rank === 1 ? '1ST PLACE' : entry.rank === 2 ? '2ND PLACE' : '3RD PLACE';

            return (
              <ChamferBox
                key={entry.playerName}
                className={`${styles.podiumCard} ${placeClass}`}
                innerClassName={styles.podiumInner}
                accent={entry.rank === 1 ? 'both-bevel' : 'top-left'}
              >
                <div className={styles.podiumTop}>
                  <span className={styles.podiumPlace}>{placeLabel}</span>
                  <span className={`${styles.tierChip} ${getTierStyle(entry.rankTitle)}`}>
                    {entry.rankTitle}
                  </span>
                </div>

                <div className={styles.podiumPlayer}>{entry.playerName}</div>

                <div className={styles.podiumMetrics}>
                  <div>
                    <span className={styles.metricLabel}>LEVEL</span>
                    <span className={styles.metricVal}>{entry.level}</span>
                  </div>
                  <div>
                    <span className={styles.metricLabel}>TOTAL XP</span>
                    <span className={`${styles.metricVal} ${styles.metricXp}`}>
                      {entry.points.toLocaleString()}
                    </span>
                  </div>
                  <div>
                    <span className={styles.metricLabel}>MESSAGES</span>
                    <span className={styles.metricVal}>
                      {(entry.messages ?? 0).toLocaleString()}
                    </span>
                  </div>
                </div>
              </ChamferBox>
            );
          })}
        </div>
      </section>

      {/* Full Zeno Rankings Table */}
      <section className={styles.section} aria-label="Zeno 2.0 Full Leaderboard">
        <SectionHeader title="ZENO 2.0 RANKINGS" isDesktop={isDesktop} />

        <div className={styles.toolbar}>
          <div className={styles.filterTabs} role="tablist" aria-label="Filter by rank tier">
            {TIER_FILTERS.map((tier) => {
              const isActive = activeTier === tier;
              const count = tierCounts[tier] ?? 0;
              return (
                <ChamferButton
                  key={tier}
                  variant={isActive ? 'chipActive' : 'chip'}
                  className={styles.filterBtn}
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => setActiveTier(tier)}
                >
                  {tier} ({count})
                </ChamferButton>
              );
            })}
          </div>

          <div className={styles.searchWrap}>
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search @player or tier..."
              aria-label="Search leaderboard players"
              className={styles.searchInput}
            />
          </div>
        </div>

        <ChamferBox className={styles.tableCard} innerClassName={styles.tableInner}>
          <div className={styles.tableHead} aria-hidden="true">
            <span>RANK</span>
            <span>PLAYER</span>
            <span className={styles.colTier}>TIER</span>
            <span className={styles.colLevel}>LVL</span>
            {isDesktop && <span className={styles.colMsgs}>MSGS</span>}
            <span className={styles.colXp}>XP</span>
          </div>

          {filteredRows.length === 0 ? (
            <div className={styles.emptyState}>
              No players match &ldquo;{query}&rdquo;. Try another Plato handle or switch to ALL.
            </div>
          ) : (
            <ol className={styles.rows} aria-label="Full Zeno leaderboard">
              {filteredRows.map((row) => (
                <li key={row.playerName}>
                  <ChamferBox
                    className={`${styles.rowBox} ${row.isFirst ? styles.rowFirst : ''}`}
                    innerClassName={styles.rowInner}
                  >
                    <span
                      className={`${styles.rank} ${row.isTopThree ? styles.rankTop : ''}`}
                    >
                      {row.rankLabel}
                    </span>
                    <span className={styles.player}>{row.playerName}</span>
                    <span className={styles.colTier}>
                      <span className={`${styles.tierChip} ${getTierStyle(row.rankTitle)}`}>
                        {row.rankTitle}
                      </span>
                    </span>
                    <span className={styles.level}>{row.level}</span>
                    {isDesktop && (
                      <span className={styles.msgs}>
                        {(row.messages ?? 0).toLocaleString()}
                      </span>
                    )}
                    <span
                      className={`${styles.xp} ${row.isFirst ? styles.xpFirst : ''}`}
                    >
                      {row.points.toLocaleString()}
                    </span>
                  </ChamferBox>
                </li>
              ))}
            </ol>
          )}
        </ChamferBox>
      </section>

      {/* Rank Tier Legend */}
      <section className={styles.lastSection} aria-label="XP Rank Tiers">
        <SectionHeader title="XP RANK TIERS" isDesktop={isDesktop} />
        <ChamferBox className={styles.tiersCard} innerClassName={styles.tiersInner}>
          <div className={styles.tiersMeta}>
            <span>250 XP PER LEVEL  ·  45S CHAT COOLDOWN</span>
            <span className={styles.tiersBonus}>MARRIED COUPLES EARN +10% XP</span>
          </div>
          <div className={styles.tiersGrid}>
            {data.zeno.rankTiers.map((t) => (
              <div
                key={t.title}
                className={`${styles.tierBox} ${t.title === 'APEX' ? styles.tierBoxApex : ''}`}
              >
                <span className={styles.tierLvl}>
                  LVL {String(t.minLevel).padStart(2, '0')}
                  {t.title === 'APEX' ? '+' : ''}
                </span>
                <span className={styles.tierName}>{t.title}</span>
              </div>
            ))}
          </div>
        </ChamferBox>
      </section>
    </div>
  );
}
