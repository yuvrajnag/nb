import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type ChangeEvent,
  type FormEvent,
  type PointerEvent as ReactPointerEvent,
} from 'react';
import { createPortal } from 'react-dom';
import { useLocation } from 'react-router-dom';
import { ChamferBox } from '../components/ui/ChamferBox';
import { ChamferButton } from '../components/ui/ChamferButton';
import { HexAvatar } from '../components/ui/Icons';
import { SectionHeader } from '../components/ui/SectionHeader';
import { SleepyRobot } from '../components/ui/SleepyRobot';
import { useArena } from '../context/ArenaContext';
import { useAuth } from '../context/AuthContext';
import { useVisualCms } from '../context/VisualCmsContext';
import { EditablePencil } from '../features/cms/EditableRegion';
import { useIsDesktop } from '../hooks/useIsDesktop';
import type { ProfileContestData } from '../types/arena';
type ContestEntry = ProfileContestData['entries'][number];
import { soundEngine } from '../utils/soundEngine';
import styles from './ContestPage.module.css';

type FeedFilter = 'ALL' | 'TOP' | 'JUDGE' | 'MINE';
type ViewMode = 'scroll' | 'swipe';

export function ContestPage() {
  const isDesktop = useIsDesktop();
  const location = useLocation();
  const { data, voteProfileContest, submitProfileEntry } = useArena();
  const { user: authUser, requireMemberAccess } = useAuth();
  const { openSheet } = useVisualCms();
  const contest = data.profileContest;

  const [filter, setFilter] = useState<FeedFilter>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [viewMode, setViewMode] = useState<ViewMode>('scroll');
  const [inspectEntry, setInspectEntry] = useState<ContestEntry | null>(null);

  // Submission form state (identity derived from authenticated linked account — never manual input)
  const [caption, setCaption] = useState('');
  const [previewUrl, setPreviewUrl] = useState<string>('');
  const [fileName, setFileName] = useState<string>('');
  const [error, setError] = useState<string | null>(null);
  const [justSubmitted, setJustSubmitted] = useState(false);

  // Tinder-style swipe deck state
  const [swipeIndex, setSwipeIndex] = useState(0);
  const [dragOffset, setDragOffset] = useState({ x: 0, y: 0 });
  const [isDraggingCard, setIsDraggingCard] = useState(false);
  const [swipeNotice, setSwipeNotice] = useState<string | null>(null);
  const dragStartRef = useRef<{ x: number; y: number } | null>(null);

  useEffect(() => {
    if (location.hash === '#submit') {
      const timer = window.setTimeout(() => {
        document.getElementById('submit')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 60);
      return () => window.clearTimeout(timer);
    }
  }, [location.hash]);

  const hasVoted = contest.votedEntryId !== null;

  const totalVotes = useMemo(
    () => Math.max(1, contest.entries.reduce((sum, e) => sum + e.votes, 0)),
    [contest.entries],
  );

  const communityLeader = useMemo(() => {
    return [...contest.entries].sort((a, b) => b.votes - a.votes)[0] ?? null;
  }, [contest.entries]);

  // Only explicitly recorded judge selections are displayed — never fabricate a fallback judge winner
  const judgeWinner = useMemo(() => {
    return contest.entries.find((e) => e.isJudgePick) ?? null;
  }, [contest.entries]);

  const userSubmission = useMemo(() => {
    return contest.entries.find((e) => e.isUserSubmission) ?? null;
  }, [contest.entries]);

  const displayedEntries = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    let list = [...contest.entries];
    if (filter === 'TOP') {
      list.sort((a, b) => b.votes - a.votes);
    } else if (filter === 'JUDGE') {
      list = list.filter((e) => e.isJudgePick);
    } else if (filter === 'MINE') {
      list = list.filter((e) => e.isUserSubmission);
    }
    if (q) {
      list = list.filter(
        (e) =>
          e.playerName.toLowerCase().includes(q) ||
          (e.caption ?? '').toLowerCase().includes(q),
      );
    }
    return list;
  }, [contest.entries, filter, searchQuery]);

  // Reset swipe index cleanly when filtered list changes
  useEffect(() => {
    setSwipeIndex(0);
    setDragOffset({ x: 0, y: 0 });
  }, [filter, searchQuery]);

  const handleFileChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      soundEngine.playError();
      setError('Please upload an image file (PNG, JPG, or WEBP).');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      soundEngine.playError();
      setError('Image must be under 5 MB.');
      return;
    }
    setError(null);
    setFileName(file.name);
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setPreviewUrl(reader.result);
        soundEngine.playClick();
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!requireMemberAccess(() => undefined)) {
      return;
    }
    if (!previewUrl) {
      soundEngine.playError();
      setError('Upload your contest entry image first.');
      return;
    }

    setError(null);
    const fullCaption = caption.trim() || 'Nova Blaze Showcase Entry';

    await submitProfileEntry({
      playerName: authUser?.platoHandle || data.currentUser.username,
      caption: fullCaption,
      imageUrl: previewUrl,
      accentColor: '#3474F7',
    });
    setJustSubmitted(true);
    setFilter('ALL');
  };

  // Swipe Deck actions (Right = Vote, Left = Skip)
  const activeSwipeCard = displayedEntries[swipeIndex] ?? null;

  const commitSwipe = async (direction: 'left' | 'right') => {
    if (!activeSwipeCard) return;
    if (direction === 'right') {
      if (!hasVoted) {
        await voteProfileContest(activeSwipeCard.id);
        setSwipeNotice(`VOTED FOR ${activeSwipeCard.playerName}`);
        try {
          navigator.vibrate?.(20);
        } catch {
          // ignore
        }
      } else {
        setSwipeNotice('VOTE ALREADY CAST — SKIPPED');
        soundEngine.playTab();
      }
    } else {
      setSwipeNotice(`SKIPPED ${activeSwipeCard.playerName}`);
      soundEngine.playTab();
    }
    setDragOffset({ x: 0, y: 0 });
    setIsDraggingCard(false);
    setSwipeIndex((i) => i + 1);
  };

  const onCardPointerDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement)?.closest('button')) return;
    e.currentTarget.setPointerCapture?.(e.pointerId);
    dragStartRef.current = { x: e.clientX, y: e.clientY };
    setIsDraggingCard(true);
  };

  const onCardPointerMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (!isDraggingCard || !dragStartRef.current) return;
    setDragOffset({
      x: e.clientX - dragStartRef.current.x,
      y: (e.clientY - dragStartRef.current.y) * 0.25,
    });
  };

  const onCardPointerUp = () => {
    if (!isDraggingCard) return;
    const dx = dragOffset.x;
    dragStartRef.current = null;
    if (dx > 78) {
      void commitSwipe('right');
    } else if (dx < -78) {
      void commitSwipe('left');
    } else {
      setDragOffset({ x: 0, y: 0 });
      setIsDraggingCard(false);
    }
  };

  const swipeIntent =
    dragOffset.x > 36 ? 'vote' : dragOffset.x < -36 ? 'skip' : null;

  return (
    <div className={`${styles.page} ${isDesktop ? styles.desktop : ''}`}>
      {/* Hero Banner */}
      <section className={styles.section} aria-label="Community showcase overview">
        <ChamferBox
          className={styles.bannerCard}
          innerClassName={styles.bannerInner}
          accent="both-bevel"
        >
          <div className={styles.bannerLeft}>
            <span className={styles.tag}>
              <span className={styles.tagDot} aria-hidden="true" />
              NOVA BLAZE · UPLOAD, LIKE &amp; WIN
            </span>
            <h1 className={styles.titlePrimary}>COMMUNITY SHOWCASE</h1>
            <p className={styles.subtitle}>
              {contest.isOpen
                ? `UPLOAD YOUR IMAGE · EVERYONE CAN VIEW & LIKE · TOP ENTRIES WIN PRIZES (${contest.prizeLabel})`
                : 'NO CONTEST IS LIVE RIGHT NOW · UPLOADS OPEN WHEN THE NEXT CONTEST STARTS'}
            </p>
          </div>

          <div className={styles.bannerActions}>
            {contest.isOpen && (
              <ChamferButton
                variant="primary"
                className={styles.actionBtn}
                onClick={() =>
                  document
                    .getElementById('submit')
                    ?.scrollIntoView({ behavior: 'smooth', block: 'start' })
                }
              >
                {userSubmission ? 'UPDATE SUBMISSION' : '+ SUBMIT ENTRY'}
              </ChamferButton>
            )}
            <ChamferButton variant="chip" className={styles.backBtn} to="/tournaments">
              &lt; ARENA
            </ChamferButton>
            <EditablePencil
              label="Creative Contest"
              onClick={() => openSheet({ kind: 'contest', pageKey: 'contests', label: 'Edit Creative Contests' })}
            />
          </div>
        </ChamferBox>
      </section>

      {/* Dual Winners Spotlight — shown once community entries exist */}
      {(communityLeader || judgeWinner) && (
        <section className={styles.section} aria-label="Current contest winners">
          <SectionHeader title="DUAL WINNER SPOTLIGHT" isDesktop={isDesktop} />
          <div className={styles.winnersGrid}>
            {communityLeader && (
              <ChamferBox
                className={`${styles.winnerCard} ${styles.communityWinCard}`}
                innerClassName={styles.winnerInner}
                accent="both-bevel"
              >
                <span className={styles.winBadgeGreen}>COMMUNITY WINNER · LEADING VOTE</span>
                <div className={styles.winPlayerRow}>
                  <span className={styles.winName}>{communityLeader.playerName}</span>
                  <span className={styles.winMeta}>{communityLeader.votes} VOTES</span>
                </div>
                <p className={styles.winCaption}>
                  {communityLeader.caption ?? 'Voted #1 by Nova Blaze community members.'}
                </p>
              </ChamferBox>
            )}

            {judgeWinner && (
              <ChamferBox
                className={`${styles.winnerCard} ${styles.judgeWinCard}`}
                innerClassName={styles.winnerInner}
                accent="both-bevel"
              >
                <span className={styles.winBadgeGold}>JUDGE WINNER · STAFF SELECTION</span>
                <div className={styles.winPlayerRow}>
                  <span className={styles.winName}>{judgeWinner.playerName}</span>
                  <span className={styles.winMeta}>STAFF PICK</span>
                </div>
                <p className={styles.winCaption}>
                  {judgeWinner.caption ?? 'Selected by Nova Blaze Owners & Judges for best showcase.'}
                </p>
              </ChamferBox>
            )}
          </div>
        </section>
      )}

      {/* Submit Entry Form (NO Card Accent Colour!) */}
      {contest.isOpen && (
      <section id="submit" className={styles.section} aria-label="Submit your contest entry">
        <SectionHeader
          title={userSubmission ? 'UPDATE YOUR SUBMISSION' : 'SUBMIT YOUR ENTRY'}
          isDesktop={isDesktop}
        />

        <ChamferBox
          className={styles.submitCard}
          innerClassName={styles.submitInner}
          accent="top-left"
        >
          <form className={styles.submitForm} onSubmit={handleSubmit} noValidate>
            <div className={styles.uploadCol}>
              <label htmlFor="pc-file-input" className={styles.uploadZone}>
                {previewUrl ? (
                  <img
                    src={previewUrl}
                    alt="Uploaded contest entry preview"
                    className={styles.uploadedPreview}
                  />
                ) : (
                  <div className={styles.uploadPlaceholder}>
                    <span className={styles.uploadIcon}>+</span>
                    <span className={styles.uploadTitle}>UPLOAD CONTEST ENTRY</span>
                    <span className={styles.uploadHint}>PNG, JPG or WEBP · Max 5 MB</span>
                  </div>
                )}
              </label>
              <input
                id="pc-file-input"
                type="file"
                accept="image/*"
                onChange={handleFileChange}
                className="sr-only"
              />
              {fileName && <span className={styles.fileName}>FILE: {fileName}</span>}
            </div>

            <div className={styles.fieldsCol}>
              <div className={styles.field}>
                <span className={styles.label}>SUBMITTING AS</span>
                <div className={styles.input} aria-label="Authenticated player identity">
                  @{authUser?.platoHandle ?? 'LINK PLATO ACCOUNT REQUIRED'}
                </div>
              </div>

              <div className={styles.field}>
                <label htmlFor="pc-caption" className={styles.label}>
                  ENTRY TITLE / DESCRIPTION
                </label>
                <input
                  id="pc-caption"
                  type="text"
                  value={caption}
                  onChange={(e) => setCaption(e.target.value)}
                  placeholder="e.g. Zeno Cyber UI concept, Neon Sunset shot, or Profile layout"
                  className={styles.input}
                />
              </div>

              {error && (
                <div className={styles.errorBanner} role="alert">
                  {error}
                </div>
              )}

              {justSubmitted && (
                <div className={styles.successBanner} role="status">
                  YOUR SUBMISSION IS LIVE IN THE FEED BELOW!
                </div>
              )}

              <ChamferButton type="submit" variant="primary" className={styles.submitBtn}>
                {userSubmission ? 'SAVE UPDATED ENTRY' : 'POST TO CONTEST FEED'}
              </ChamferButton>
            </div>
          </form>
        </ChamferBox>
      </section>
      )}

      {/* Community Submission Feed — Scroll Mode + Tinder-Style Swipe Mode + Username Search */}
      <section className={styles.section} aria-label="Contest submissions feed">
        <div className={styles.feedHeader}>
          <SectionHeader
            title={`SUBMISSION FEED (${displayedEntries.length})`}
            isDesktop={isDesktop}
            showDivider={false}
          />
          <div className={styles.filterTabs} role="tablist" aria-label="Filter submissions">
            {(
              [
                { id: 'ALL', label: 'ALL' },
                { id: 'TOP', label: 'MOST VOTED' },
                { id: 'JUDGE', label: 'JUDGE PICK' },
                { id: 'MINE', label: 'MY ENTRY' },
              ] as const
            ).map((tab) => (
              <ChamferButton
                key={tab.id}
                variant={filter === tab.id ? 'chipActive' : 'chip'}
                className={styles.filterBtn}
                role="tab"
                aria-selected={filter === tab.id}
                onClick={() => setFilter(tab.id)}
              >
                {tab.label}
              </ChamferButton>
            ))}
          </div>
        </div>

        {/* Search by Username + Scroll / Swipe Mode Toggle */}
        <div className={styles.feedTools}>
          <div className={styles.searchWrap}>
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
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search submissions by @username..."
              aria-label="Search submissions by username"
              className={styles.searchInput}
            />
          </div>

          <div className={styles.viewModeSwitch} role="group" aria-label="Viewing mode">
            <button
              type="button"
              aria-pressed={viewMode === 'scroll'}
              className={`${styles.viewModeBtn} ${
                viewMode === 'scroll' ? styles.viewModeActive : ''
              }`}
              onClick={() => setViewMode('scroll')}
            >
              SCROLL MODE
            </button>
            <button
              type="button"
              aria-pressed={viewMode === 'swipe'}
              className={`${styles.viewModeBtn} ${
                viewMode === 'swipe' ? styles.viewModeActive : ''
              }`}
              onClick={() => setViewMode('swipe')}
            >
              SWIPE MODE
            </button>
          </div>
        </div>

        {displayedEntries.length === 0 ? (
          <ChamferBox className={styles.emptyCard} innerClassName={styles.emptyInner}>
            <SleepyRobot />
            <p className={styles.emptyHeading}>NOTHING TO SEE YET</p>
            <p className={styles.emptyText}>
              {contest.entries.length === 0
                ? contest.isOpen
                  ? 'No submissions yet — upload your image using the form above to kick off the showcase!'
                  : 'No contest is live right now. Uploads open when the next contest is announced.'
                : 'No matching submissions found. Try clearing your search or submit your entry above!'}
            </p>
          </ChamferBox>
        ) : viewMode === 'swipe' ? (
          /* Tinder-Style Sci-Fi Swipe Deck (Swipe Right = Vote, Swipe Left = Skip) */
          <div className={styles.swipeArena}>
            <div className={styles.swipeHintBar}>
              <span>SWIPE LEFT TO SKIP · SWIPE RIGHT TO VOTE</span>
              <span>
                {Math.min(swipeIndex + 1, displayedEntries.length)} / {displayedEntries.length}
              </span>
            </div>

            {swipeNotice && (
              <div className={styles.swipeStatus} role="status">
                {swipeNotice}
              </div>
            )}

            {activeSwipeCard ? (
              <>
                <div className={styles.swipeDeckStage}>
                  <div
                    className={`${styles.swipeCard} ${
                      swipeIntent === 'vote'
                        ? styles.swipeCardVote
                        : swipeIntent === 'skip'
                          ? styles.swipeCardSkip
                          : ''
                    }`}
                    style={{
                      transform: `translate3d(${dragOffset.x}px, ${dragOffset.y}px, 0) rotate(${(
                        dragOffset.x * 0.045
                      ).toFixed(2)}deg)`,
                    }}
                    onPointerDown={onCardPointerDown}
                    onPointerMove={onCardPointerMove}
                    onPointerUp={onCardPointerUp}
                    onPointerCancel={onCardPointerUp}
                  >
                    {swipeIntent === 'vote' && (
                      <div className={styles.stampVote}>VOTE</div>
                    )}
                    {swipeIntent === 'skip' && (
                      <div className={styles.stampSkip}>SKIP</div>
                    )}

                    <div className={styles.swipeVisual}>
                      {activeSwipeCard.imageUrl ? (
                        <img
                          src={activeSwipeCard.imageUrl}
                          alt={activeSwipeCard.avatarAlt}
                          className={styles.entryImage}
                          draggable={false}
                        />
                      ) : (
                        <div className={styles.profileMockShowcase}>
                          <HexAvatar
                            alt={activeSwipeCard.avatarAlt}
                            frameStyle="DOUBLE"
                            frameColor={activeSwipeCard.accentColor}
                            avatarColor={activeSwipeCard.accentColor}
                            bgColor="#09124D"
                            strokeWidth={8}
                            className={styles.mockHex}
                          />
                          <span className={styles.mockLabel}>CONTEST SHOWCASE</span>
                        </div>
                      )}
                    </div>

                    <div className={styles.swipeCardBody}>
                      <div className={styles.entryTopRow}>
                        <h3 className={styles.entryPlayer}>
                          {activeSwipeCard.playerName}
                        </h3>
                        <span className={styles.voteCount}>
                          {activeSwipeCard.votes} VOTES
                        </span>
                      </div>
                      {activeSwipeCard.caption && (
                        <p className={styles.entryCaption}>{activeSwipeCard.caption}</p>
                      )}
                    </div>
                  </div>
                </div>

                <div className={styles.swipeActions}>
                  <button
                    type="button"
                    className={styles.swipeSkipBtn}
                    onClick={() => void commitSwipe('left')}
                  >
                    <svg
                      width="16"
                      height="16"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2.4"
                      aria-hidden="true"
                    >
                      <path d="M5 5l14 14M19 5L5 19" />
                    </svg>
                    <span>SKIP</span>
                  </button>
                  <button
                    type="button"
                    className={styles.swipeVoteBtn}
                    disabled={hasVoted}
                    onClick={() => void commitSwipe('right')}
                  >
                    <svg
                      width="16"
                      height="16"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2.4"
                      aria-hidden="true"
                    >
                      <path d="M4 12l5 5L20 6" />
                    </svg>
                    <span>{hasVoted ? 'VOTED' : 'VOTE'}</span>
                  </button>
                </div>
              </>
            ) : (
              <ChamferBox className={styles.emptyCard} innerClassName={styles.emptyInner}>
                <p className={styles.emptyText}>
                  You reviewed all {displayedEntries.length} submissions!
                </p>
                <button
                  type="button"
                  className={styles.resetDeckBtn}
                  onClick={() => {
                    setSwipeIndex(0);
                    setSwipeNotice(null);
                  }}
                >
                  RESTART SWIPE DECK
                </button>
              </ChamferBox>
            )}
          </div>
        ) : (
          /* Normal Scroll / Grid Feed with Vote Share Bar & Fullscreen Lightbox Inspect */
          <div className={styles.feedGrid}>
            {displayedEntries.map((entry) => {
              const isVoted = contest.votedEntryId === entry.id;
              const isLeader = communityLeader?.id === entry.id;
              const votePct = Math.round((entry.votes / totalVotes) * 100);

              return (
                <ChamferBox
                  key={entry.id}
                  as="article"
                  className={`${styles.entryCard} ${
                    entry.isUserSubmission ? styles.entryMine : ''
                  }`}
                  innerClassName={styles.entryInner}
                  accent={entry.isJudgePick || entry.isUserSubmission ? 'top-left' : 'none'}
                >
                  <button
                    type="button"
                    className={styles.entryVisualBtn}
                    aria-label={`Inspect ${entry.playerName} submission`}
                    onClick={() => setInspectEntry(entry)}
                  >
                    {entry.imageUrl ? (
                      <img
                        src={entry.imageUrl}
                        alt={entry.avatarAlt}
                        className={styles.entryImage}
                      />
                    ) : (
                      <div
                        className={styles.profileMockShowcase}
                        style={{ borderColor: entry.accentColor }}
                      >
                        <HexAvatar
                          alt={entry.avatarAlt}
                          frameStyle="DOUBLE"
                          frameColor={entry.accentColor}
                          avatarColor={entry.accentColor}
                          bgColor="#09124D"
                          strokeWidth={8}
                          className={styles.mockHex}
                        />
                        <span className={styles.mockLabel}>CONTEST ENTRY</span>
                      </div>
                    )}

                    <div className={styles.entryBadges}>
                      {entry.isUserSubmission && (
                        <span className={styles.badgeMine}>YOUR ENTRY</span>
                      )}
                      {entry.isJudgePick && (
                        <span className={styles.badgeJudge}>JUDGE WINNER</span>
                      )}
                      {isLeader && (
                        <span className={styles.badgeCommunity}>#1 COMMUNITY</span>
                      )}
                    </div>
                  </button>

                  <div className={styles.entryBody}>
                    <div className={styles.entryTopRow}>
                      <h3 className={styles.entryPlayer}>{entry.playerName}</h3>
                      {entry.submittedAt && (
                        <span className={styles.entryTime}>{entry.submittedAt}</span>
                      )}
                    </div>

                    {entry.caption && (
                      <p className={styles.entryCaption}>{entry.caption}</p>
                    )}

                    {/* Vote Share Telemetry Bar */}
                    <div className={styles.voteMeterWrap}>
                      <div className={styles.voteMeterTrack}>
                        <div
                          className={styles.voteMeterFill}
                          style={{ width: `${Math.max(4, votePct)}%` }}
                        />
                      </div>
                      <span className={styles.votePctText}>{votePct}% SHARE</span>
                    </div>

                    <div className={styles.entryFooter}>
                      <span className={styles.voteCount}>{entry.votes} VOTES</span>
                      <ChamferButton
                        variant={isVoted ? 'chipActive' : 'outline'}
                        className={styles.voteBtn}
                        disabled={hasVoted}
                        onClick={() => void voteProfileContest(entry.id)}
                        aria-label={
                          isVoted
                            ? `Voted for ${entry.playerName}`
                            : `Vote for ${entry.playerName}`
                        }
                      >
                        {isVoted ? 'VOTED' : 'VOTE'}
                      </ChamferButton>
                    </div>
                  </div>
                </ChamferBox>
              );
            })}
          </div>
        )}
      </section>

      {/* Enlarged Lightbox Preview Modal */}
      {inspectEntry &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            className={styles.lightboxBackdrop}
            role="presentation"
            onClick={() => setInspectEntry(null)}
          >
            <div
              className={styles.lightboxModal}
              role="dialog"
              aria-modal="true"
              aria-label={`Submission by ${inspectEntry.playerName}`}
              onClick={(e) => e.stopPropagation()}
            >
              <div className={styles.lightboxHead}>
                <div>
                  <span className={styles.lightboxEyebrow}>CONTEST SUBMISSION</span>
                  <h3 className={styles.lightboxTitle}>{inspectEntry.playerName}</h3>
                </div>
                <button
                  type="button"
                  className={styles.lightboxClose}
                  aria-label="Close submission preview"
                  onClick={() => setInspectEntry(null)}
                >
                  <svg
                    width="15"
                    height="15"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.2"
                  >
                    <path d="M5 5l14 14M19 5L5 19" />
                  </svg>
                </button>
              </div>

              <div className={styles.lightboxVisual}>
                {inspectEntry.imageUrl ? (
                  <img
                    src={inspectEntry.imageUrl}
                    alt={inspectEntry.avatarAlt}
                    className={styles.lightboxImg}
                  />
                ) : (
                  <HexAvatar
                    alt={inspectEntry.avatarAlt}
                    frameStyle="DOUBLE"
                    frameColor={inspectEntry.accentColor}
                    avatarColor={inspectEntry.accentColor}
                    bgColor="#09124D"
                    strokeWidth={8}
                    className={styles.lightboxHex}
                  />
                )}
              </div>

              {inspectEntry.caption && (
                <p className={styles.lightboxCaption}>{inspectEntry.caption}</p>
              )}

              <div className={styles.lightboxFoot}>
                <span className={styles.voteCount}>{inspectEntry.votes} VOTES</span>
                <ChamferButton
                  variant={contest.votedEntryId === inspectEntry.id ? 'chipActive' : 'primary'}
                  disabled={hasVoted}
                  onClick={() => {
                    void voteProfileContest(inspectEntry.id);
                    setInspectEntry(null);
                  }}
                >
                  {contest.votedEntryId === inspectEntry.id ? 'VOTED' : 'VOTE FOR ENTRY'}
                </ChamferButton>
              </div>
            </div>
          </div>,
          document.body,
        )}
    </div>
  );
}
