import { useNavigate } from 'react-router-dom';
import { useArena } from '../../context/ArenaContext';
import { ChamferBox } from '../ui/ChamferBox';
import { ChamferButton } from '../ui/ChamferButton';
import { HexAvatar } from '../ui/Icons';
import { SectionHeader } from '../ui/SectionHeader';
import { SleepyRobot } from '../ui/SleepyRobot';
import styles from './ProfileContestSection.module.css';

interface ProfileContestSectionProps {
  isDesktop: boolean;
}

export function ProfileContestSection({
  isDesktop,
}: ProfileContestSectionProps) {
  const { data, voteProfileContest } = useArena();
  const navigate = useNavigate();
  const contest = data.profileContest;
  const hasVoted = contest.votedEntryId !== null;
  const previewEntries = contest.entries.slice(0, 3);

  const entriesGrid = (
    <>
      <p className={styles.description}>{contest.description}</p>
      {previewEntries.length === 0 ? (
        <div className={styles.emptyWrap}>
          <SleepyRobot className={styles.sleepyMascot} />
          <p className={styles.emptyTitle}>NOTHING TO SEE YET</p>
          <p className={styles.emptySub}>
            No contest is live right now. Uploads open when the next contest is announced.
          </p>
        </div>
      ) : (
        <div className={styles.grid}>
          {previewEntries.map((entry) => {
            const isVoted = contest.votedEntryId === entry.id;
            return (
              <ChamferBox
                key={entry.id}
                as="article"
                className={styles.entryCard}
                innerClassName={styles.entryInner}
              >
                {entry.imageUrl ? (
                  <img
                    src={entry.imageUrl}
                    alt={entry.avatarAlt}
                    className={styles.previewImg}
                  />
                ) : (
                  <HexAvatar
                    alt={entry.avatarAlt}
                    frameStyle="SOLID"
                    frameColor={entry.accentColor}
                    avatarColor={entry.accentColor}
                    bgColor="#151B6D"
                    strokeWidth={9}
                    className={styles.avatar}
                  />
                )}
                <h3 className={styles.playerName}>{entry.playerName}</h3>
                <p className={styles.votes}>
                  {entry.votes} VOTES
                  {entry.isJudgePick ? ' · JUDGE PICK' : ''}
                </p>
                <ChamferButton
                  variant="outline"
                  className={styles.voteBtn}
                  disabled={hasVoted}
                  onClick={() => voteProfileContest(entry.id)}
                  aria-label={
                    isVoted
                      ? `Voted for ${entry.playerName}`
                      : `Vote for ${entry.playerName}`
                  }
                >
                  {isVoted ? 'VOTED' : 'VOTE'}
                </ChamferButton>
              </ChamferBox>
            );
          })}
        </div>
      )}

      <div className={styles.enterWrap}>
        <ChamferButton
          variant="primary"
          className={styles.enterBtn}
          to="/contest#submit"
        >
          {!contest.isOpen ? 'OPEN SHOWCASE' : contest.userEntered ? 'VIEW YOUR SUBMISSION' : 'SUBMIT YOUR ENTRY'}
        </ChamferButton>
      </div>
    </>
  );

  return (
    <section
      className={`${styles.section} ${isDesktop ? styles.desktop : ''}`}
      aria-label="Community showcase"
    >
      <SectionHeader
        title="COMMUNITY SHOWCASE"
        isDesktop={isDesktop}
        showDivider={false}
        viewAllLabel="VIEW ALL >"
        onViewAll={() => navigate('/contest')}
      />

      {isDesktop ? (
        <ChamferBox
          className={styles.desktopOuterCard}
          innerClassName={styles.desktopOuterInner}
        >
          {entriesGrid}
        </ChamferBox>
      ) : (
        entriesGrid
      )}
    </section>
  );
}
