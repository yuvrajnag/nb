import { useEffect, useState } from 'react';
import { useArena } from '../../context/ArenaContext';
import { ChamferBox } from '../ui/ChamferBox';
import { ChamferButton } from '../ui/ChamferButton';
import { SectionHeader } from '../ui/SectionHeader';
import { StatusTag } from '../ui/StatusTag';
import styles from './CurrentTournamentSection.module.css';

interface CurrentTournamentSectionProps {
  isDesktop: boolean;
}

function formatCountdown(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const hrs = Math.floor(safe / 3600);
  const mins = Math.floor((safe % 3600) / 60);
  const secs = safe % 60;
  return [hrs, mins, secs].map((n) => String(n).padStart(2, '0')).join(':');
}

export function CurrentTournamentSection({
  isDesktop,
}: CurrentTournamentSectionProps) {
  const { data, openComingSoon } = useArena();
  const tour = data.currentTournament;
  const [secondsLeft, setSecondsLeft] = useState(tour.nextMatchSeconds);

  useEffect(() => {
    setSecondsLeft(tour.nextMatchSeconds);
  }, [tour.nextMatchSeconds]);

  useEffect(() => {
    const id = window.setInterval(() => {
      setSecondsLeft((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => window.clearInterval(id);
  }, []);

  const statsAndProgress = (
    <div className={styles.rightCol}>
      <div className={styles.statsGrid}>
        <ChamferBox className={styles.statTile} innerClassName={styles.statInner}>
          <span className={styles.statLabel}>PRIZE POOL</span>
          <span className={styles.statValue}>
            {tour.prizePool.toLocaleString()}
          </span>
        </ChamferBox>

        <ChamferBox className={styles.statTile} innerClassName={styles.statInner}>
          <span className={styles.statLabel}>SQUADS</span>
          <span className={styles.statValue}>{tour.squadsCount}</span>
        </ChamferBox>

        <ChamferBox className={styles.statTile} innerClassName={styles.statInner}>
          <span className={styles.statLabel}>NEXT MATCH</span>
          <span
            className={`${styles.statValue} ${styles.statClock}`}
            aria-label={`Next match in ${formatCountdown(secondsLeft)}`}
          >
            {formatCountdown(secondsLeft)}
          </span>
        </ChamferBox>
      </div>

      <div className={styles.progressHeader}>
        <span className={styles.progressLabel}>TOURNAMENT PROGRESS</span>
        <span className={styles.progressPct}>{tour.progressPercent}%</span>
      </div>

      <div
        className={styles.segments}
        role="progressbar"
        aria-label="Tournament progress"
        aria-valuenow={tour.progressPercent}
        aria-valuemin={0}
        aria-valuemax={100}
      >
        {Array.from({ length: tour.totalSegments }, (_, idx) => (
          <span
            key={idx}
            className={`${styles.seg} ${idx < tour.completedSegments ? styles.segFilled : ''}`}
          />
        ))}
      </div>
    </div>
  );

  const actionButtons = (
    <div className={styles.actions}>
      <ChamferButton
        variant="primary"
        className={styles.primaryBtn}
        onClick={() =>
          openComingSoon(
            'Live Match Room',
            'Real-time match lobby, check-in status, and spectator stream are coming soon.',
          )
        }
      >
        VIEW MATCH
      </ChamferButton>
      <ChamferButton
        variant="outline"
        className={styles.outlineBtn}
        to="/rules"
      >
        RULES
      </ChamferButton>
    </div>
  );

  return (
    <section
      className={`${styles.section} ${isDesktop ? styles.desktop : ''}`}
      aria-label="Current tournament"
    >
      <SectionHeader title="CURRENT TOURNAMENT" isDesktop={isDesktop} />

      <ChamferBox
        className={styles.card}
        innerClassName={styles.inner}
        accent="both-bevel"
      >
        <div className={styles.leftCol}>
          <div className={styles.metaRow}>
            <StatusTag status={tour.status} isDesktop={isDesktop} />
            <span className={styles.roundLabel}>{tour.roundLabel}</span>
          </div>

          <h1 className={styles.title}>{tour.name}</h1>
          <p className={styles.subtitle}>{tour.subtitle}</p>

          {isDesktop && actionButtons}
        </div>

        {statsAndProgress}

        {!isDesktop && actionButtons}
      </ChamferBox>
    </section>
  );
}
