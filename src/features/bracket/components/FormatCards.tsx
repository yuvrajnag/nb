import { estimateGroupsMatches } from '../engine/groups';
import { countRoundRobinMatches } from '../engine/roundRobin';
import { nextPowerOfTwo } from '../engine/seeding';
import type { BestOfValue, TournamentFormat, TournamentSettings } from '../engine/types';
import styles from './SetupWizard.module.css';

interface FormatCardsProps {
  playerCount: number;
  settings: TournamentSettings;
  disabled?: boolean;
  onUpdateSettings: (patch: Partial<TournamentSettings>, rebuild?: boolean) => void;
}

function getRecommendedFormat(count: number): TournamentFormat {
  if (count <= 6) return 'round_robin';
  if (count <= 24) return 'single_elim';
  return 'groups';
}

function formatSummary(format: TournamentFormat, n: number, settings: TournamentSettings) {
  const safeN = Math.max(2, n);
  const pow = nextPowerOfTwo(safeN);
  const rounds = Math.log2(pow);

  if (format === 'single_elim') {
    const matches = safeN - 1 + (settings.thirdPlaceMatch && safeN >= 4 ? 1 : 0);
    return {
      meta: `${matches} matches · ${rounds} rounds`,
      warning: null,
    };
  }
  if (format === 'double_elim') {
    const matches = Math.max(2, safeN * 2 - 2);
    return {
      meta: `~${matches} matches · Winners + Losers`,
      warning: safeN > 48 ? 'Large double-elim bracket — consider Groups → Knockout.' : null,
    };
  }
  if (format === 'round_robin') {
    const matches = countRoundRobinMatches(safeN);
    return {
      meta: `${matches} matches · ${safeN % 2 === 0 ? safeN - 1 : safeN} rounds`,
      warning:
        matches > 66
          ? `Heads up: ${matches} matches is a lot for Round Robin. Groups → Knockout is faster.`
          : null,
    };
  }
  const est = estimateGroupsMatches(
    safeN,
    settings.groupSize,
    settings.groupAdvanceCount,
  );
  return {
    meta: `${est.groupCount} groups · ${est.total} total matches`,
    warning: safeN < 6 ? 'Groups shine best with 6+ players.' : null,
  };
}

function FormatIcon({ format }: { format: TournamentFormat }) {
  if (format === 'single_elim') {
    return (
      <svg viewBox="0 0 48 32" width="48" height="32" aria-hidden="true">
        <path d="M4 6 H16 V16 H28 M4 26 H16 V16 M28 16 H44" fill="none" stroke="currentColor" strokeWidth="2" />
        <rect x="2" y="3" width="6" height="6" fill="currentColor" />
        <rect x="2" y="23" width="6" height="6" fill="currentColor" />
        <rect x="40" y="13" width="6" height="6" fill="currentColor" />
      </svg>
    );
  }
  if (format === 'double_elim') {
    return (
      <svg viewBox="0 0 48 32" width="48" height="32" aria-hidden="true">
        <path d="M4 8 H20 V12 H36 M4 24 H24 V18 H36 M36 12 V18 H44" fill="none" stroke="currentColor" strokeWidth="2" />
        <circle cx="6" cy="8" r="2.5" fill="currentColor" />
        <circle cx="6" cy="24" r="2.5" fill="currentColor" />
        <rect x="40" y="12" width="6" height="6" fill="currentColor" />
      </svg>
    );
  }
  if (format === 'round_robin') {
    return (
      <svg viewBox="0 0 48 32" width="48" height="32" aria-hidden="true">
        <circle cx="14" cy="10" r="3" fill="currentColor" />
        <circle cx="34" cy="10" r="3" fill="currentColor" />
        <circle cx="14" cy="24" r="3" fill="currentColor" />
        <circle cx="34" cy="24" r="3" fill="currentColor" />
        <path d="M14 10 L34 10 L34 24 L14 24 Z M14 10 L34 24 M34 10 L14 24" fill="none" stroke="currentColor" strokeWidth="1.5" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 48 32" width="48" height="32" aria-hidden="true">
      <rect x="3" y="4" width="14" height="10" fill="none" stroke="currentColor" strokeWidth="1.8" />
      <rect x="3" y="18" width="14" height="10" fill="none" stroke="currentColor" strokeWidth="1.8" />
      <path d="M17 9 H27 V16 H42 M17 23 H27 V16" fill="none" stroke="currentColor" strokeWidth="2" />
      <rect x="39" y="13" width="6" height="6" fill="currentColor" />
    </svg>
  );
}

const FORMAT_OPTIONS: Array<{
  id: TournamentFormat;
  title: string;
  desc: string;
}> = [
  {
    id: 'single_elim',
    title: 'Single Elimination',
    desc: 'Lose once and you are out. Clean & fast.',
  },
  {
    id: 'double_elim',
    title: 'Double Elimination',
    desc: 'Winners + Losers bracket. Must lose twice.',
  },
  {
    id: 'round_robin',
    title: 'Round Robin',
    desc: 'Everyone plays everyone once. Ranked table.',
  },
  {
    id: 'groups',
    title: 'Groups → Knockout',
    desc: 'Small groups first, then top players battle.',
  },
];

export function FormatCards({
  playerCount,
  settings,
  disabled = false,
  onUpdateSettings,
}: FormatCardsProps) {
  const recommended = getRecommendedFormat(Math.max(2, playerCount));

  return (
    <div className={styles.formatSection}>
      <div className={styles.formatGrid} role="radiogroup" aria-label="Tournament format">
        {FORMAT_OPTIONS.map((opt) => {
          const active = settings.format === opt.id;
          const isRec = recommended === opt.id;
          const info = formatSummary(opt.id, playerCount, settings);
          return (
            <button
              key={opt.id}
              type="button"
              role="radio"
              aria-checked={active}
              disabled={disabled}
              className={`${styles.formatCard} ${active ? styles.formatCardActive : ''}`}
              onClick={() => onUpdateSettings({ format: opt.id }, true)}
            >
              <div className={styles.formatCardTop}>
                <span className={styles.formatIcon}>
                  <FormatIcon format={opt.id} />
                </span>
                {isRec && <span className={styles.recBadge}>RECOMMENDED</span>}
              </div>
              <div className={styles.formatTitle}>{opt.title}</div>
              <p className={styles.formatDesc}>{opt.desc}</p>
              <div className={styles.formatMeta}>{info.meta}</div>
              {info.warning && (
                <div className={styles.formatWarn} role="note">
                  {info.warning}
                </div>
              )}
            </button>
          );
        })}
      </div>

      {/* Format rules row */}
      <div className={styles.rulesRow}>
        <div className={styles.ruleGroup}>
          <span className={styles.ruleLabel}>MATCH FORMAT</span>
          <div className={styles.boPills}>
            {([1, 3, 5, 7] as BestOfValue[]).map((bo) => (
              <button
                key={bo}
                type="button"
                disabled={disabled}
                className={`${styles.boBtn} ${
                  settings.bestOfDefault === bo ? styles.boBtnActive : ''
                }`}
                onClick={() => onUpdateSettings({ bestOfDefault: bo }, true)}
              >
                Bo{bo}
              </button>
            ))}
          </div>
        </div>

        {settings.format === 'single_elim' && (
          <label className={styles.checkToggle}>
            <input
              type="checkbox"
              disabled={disabled}
              checked={settings.thirdPlaceMatch}
              onChange={(e) =>
                onUpdateSettings({ thirdPlaceMatch: e.target.checked }, true)
              }
            />
            <span>Include 3rd-place match</span>
          </label>
        )}

        {settings.format === 'double_elim' && (
          <label className={styles.checkToggle}>
            <input
              type="checkbox"
              disabled={disabled}
              checked={settings.grandFinalReset}
              onChange={(e) =>
                onUpdateSettings({ grandFinalReset: e.target.checked }, true)
              }
            />
            <span>Allow Grand Final Reset</span>
          </label>
        )}

        {settings.format === 'groups' && (
          <div className={styles.ruleGroup}>
            <span className={styles.ruleLabel}>GROUP SIZE</span>
            <div className={styles.boPills}>
              {[4, 5, 6].map((sz) => (
                <button
                  key={sz}
                  type="button"
                  disabled={disabled}
                  className={`${styles.boBtn} ${
                    settings.groupSize === sz ? styles.boBtnActive : ''
                  }`}
                  onClick={() => onUpdateSettings({ groupSize: sz }, true)}
                >
                  {sz}
                </button>
              ))}
            </div>
            <span className={styles.ruleLabel}>ADVANCE</span>
            <div className={styles.boPills}>
              {([1, 2] as const).map((adv) => (
                <button
                  key={adv}
                  type="button"
                  disabled={disabled}
                  className={`${styles.boBtn} ${
                    settings.groupAdvanceCount === adv ? styles.boBtnActive : ''
                  }`}
                  onClick={() => onUpdateSettings({ groupAdvanceCount: adv }, true)}
                >
                  Top {adv}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
