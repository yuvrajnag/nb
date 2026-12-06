import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useIsDesktop } from '../hooks/useIsDesktop';
import { BracketCanvas } from '../features/bracket/components/BracketCanvas';
import {
  IconArrowLeft,
  IconCopy,
  IconShare,
  IconSliders,
  IconTrophy,
} from '../features/bracket/components/BracketIcons';
import { CoachMarks } from '../features/bracket/components/CoachMarks';
import { CopyMenu, MessagePreview, RoundCompleteBar } from '../features/bracket/components/CopyMenu';
import { ManageDrawer } from '../features/bracket/components/ManageDrawer';
import { NextUpBar } from '../features/bracket/components/NextUpBar';
import { RoundPager } from '../features/bracket/components/RoundPager';
import { ScoreSheet } from '../features/bracket/components/ScoreSheet';
import { SetupWizard } from '../features/bracket/components/SetupWizard';
import { ShareMenu } from '../features/bracket/components/ShareMenu';
import { StandingsTable } from '../features/bracket/components/StandingsTable';
import type { AnnouncementKind, AnnouncementOptions } from '../features/bracket/engine/announcements';
import type { Match } from '../features/bracket/engine/types';
import { useBracket } from '../features/bracket/hooks/useBracket';
import { TutorialButton, ZenoGuideModal } from '../components/ui/ZenoGuideModal';
import { useAuth } from '../context/AuthContext';
import styles from './BracketPage.module.css';

export function BracketPage() {
  const isDesktop = useIsDesktop();
  const { requireMemberAccess } = useAuth();
  const bracket = useBracket();
  const { state } = bracket;

  const [viewMode, setViewMode] = useState<'setup' | 'live'>(() =>
    state.started ? 'live' : 'setup',
  );
  const [phoneLiveTab, setPhoneLiveTab] = useState<'canvas' | 'rounds'>('canvas');
  const [stageView, setStageView] = useState<'groups' | 'knockout'>(() =>
    state.knockoutStarted ? 'knockout' : 'groups',
  );
  const [activeMatchId, setActiveMatchId] = useState<string | null>(null);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [shareOpen, setShareOpen] = useState(false);
  const [copyModal, setCopyModal] = useState<{
    kind: AnnouncementKind;
    options?: AnnouncementOptions;
  } | null>(null);
  const [fullscreenSignal, setFullscreenSignal] = useState(0);
  const [liveAnnouncement, setLiveAnnouncement] = useState('');
  const [tutorialOpen, setTutorialOpen] = useState(false);

  const participantsById = useMemo(
    () => new Map(state.participants.map((p) => [p.id, p])),
    [state.participants],
  );

  const activeMatch = useMemo(
    () => state.matches.find((m) => m.id === activeMatchId) ?? null,
    [state.matches, activeMatchId],
  );

  const hasBracketTree =
    state.settings.format === 'single_elim' ||
    state.settings.format === 'double_elim' ||
    (state.settings.format === 'groups' && state.knockoutStarted);

  const showingStandings =
    state.settings.format === 'round_robin' ||
    (state.settings.format === 'groups' &&
      (!state.knockoutStarted || stageView === 'groups'));

  const handleOpenCopy = (kind: AnnouncementKind, options?: AnnouncementOptions) => {
    setCopyModal({ kind, options });
  };

  const handleStart = () => {
    requireMemberAccess(() => {
      bracket.startTournament();
      setViewMode('live');
      setPhoneLiveTab('canvas');
    });
  };

  const handleScoreMatch = (
    matchId: string,
    payload: Parameters<typeof bracket.scoreMatch>[1],
  ) => {
    requireMemberAccess(() => {
      const winnerName = participantsById.get(payload.winnerId)?.name ?? 'Winner';
      bracket.scoreMatch(matchId, payload);
      setLiveAnnouncement(`${winnerName} wins match and advances.`);
    });
  };

  const championName = bracket.championId
    ? participantsById.get(bracket.championId)?.name ?? null
    : null;

  return (
    <div className={styles.page} data-page="bracket">
      <div className="sr-only" aria-live="polite">
        {liveAnnouncement}
      </div>

      {bracket.isViewerMode && (
        <div className={styles.viewerBanner} role="status">
          <span>
            <strong>READ-ONLY SHARED BRACKET</strong>
          </span>
          <button
            type="button"
            className={styles.viewerCloneBtn}
            onClick={bracket.cloneSharedToEditable}
          >
            Make Editable Copy
          </button>
        </div>
      )}

      {isDesktop ? (
        <header className={styles.topHeader}>
          <div className={styles.titleBlock}>
            <Link to="/tournaments" className={styles.backLink}>
              <IconArrowLeft size={12} />
              <span>EVENTS</span>
            </Link>
            <div className={styles.titleRow}>
              <h1 className={styles.pageTitle}>{state.name || 'TOURNAMENT BRACKET'}</h1>
              <span className={styles.metaPill}>
                {state.participants.length} PLAYERS · {state.drawSeedCode}
              </span>
            </div>
          </div>

          {!bracket.isViewerMode && (
            <div className={styles.headerActions}>
              <div className={styles.modeSwitch} role="tablist" aria-label="Bracket view mode">
                <button
                  type="button"
                  role="tab"
                  aria-selected={viewMode === 'setup'}
                  className={`${styles.switchBtn} ${
                    viewMode === 'setup' ? styles.switchActive : ''
                  }`}
                  onClick={() => setViewMode('setup')}
                >
                  Setup
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={viewMode === 'live'}
                  className={`${styles.switchBtn} ${
                    viewMode === 'live' ? styles.switchActive : ''
                  }`}
                  onClick={() => setViewMode('live')}
                >
                  Live Bracket
                </button>
              </div>

              <TutorialButton onClick={() => setTutorialOpen(true)} />
              <CopyMenu onSelect={(kind) => handleOpenCopy(kind)} />

              <button
                type="button"
                className={styles.actionBtn}
                onClick={() => setShareOpen(true)}
              >
                <IconShare size={13} />
                <span>Share</span>
              </button>

              <button
                type="button"
                className={styles.actionBtn}
                onClick={() => setDrawerOpen(true)}
              >
                <IconSliders size={13} />
                <span>Manage</span>
              </button>
            </div>
          )}
        </header>
      ) : (
        <header className={styles.phoneHeader}>
          <div className={styles.phoneTitleBar}>
            <Link
              to="/tournaments"
              className={styles.phoneBackBtn}
              aria-label="Back to tournaments"
            >
              <IconArrowLeft size={14} />
            </Link>
            <h1 className={styles.phoneTitle}>{state.name || 'BRACKET'}</h1>
            <span className={styles.phoneCountBadge}>{state.participants.length}P</span>
            {!bracket.isViewerMode && (
              <>
                <TutorialButton compact onClick={() => setTutorialOpen(true)} label="Bracket tutorial" />
                <button
                  type="button"
                  className={styles.phoneIconBtn}
                  aria-label="Copy announcements"
                  title="Copy matchups"
                  onClick={() => handleOpenCopy('matchups')}
                >
                  <IconCopy size={14} />
                </button>
                <button
                  type="button"
                  className={styles.phoneIconBtn}
                  aria-label="Share or export bracket"
                  title="Share / Export"
                  onClick={() => setShareOpen(true)}
                >
                  <IconShare size={14} />
                </button>
              </>
            )}
          </div>

          <nav className={styles.challongeTabs} aria-label="Bracket tabs">
            <button
              type="button"
              className={`${styles.challongeTab} ${
                viewMode === 'live' && phoneLiveTab === 'canvas'
                  ? styles.challongeTabActive
                  : ''
              }`}
              onClick={() => {
                setViewMode('live');
                setPhoneLiveTab('canvas');
              }}
            >
              Bracket
            </button>
            <button
              type="button"
              className={`${styles.challongeTab} ${
                viewMode === 'live' && phoneLiveTab === 'rounds'
                  ? styles.challongeTabActive
                  : ''
              }`}
              onClick={() => {
                setViewMode('live');
                setPhoneLiveTab('rounds');
              }}
            >
              Matches
            </button>
            {!bracket.isViewerMode && (
              <>
                <button
                  type="button"
                  className={`${styles.challongeTab} ${
                    viewMode === 'setup' ? styles.challongeTabActive : ''
                  }`}
                  onClick={() => setViewMode('setup')}
                >
                  Setup
                </button>
                <button
                  type="button"
                  className={styles.challongeTab}
                  onClick={() => setDrawerOpen(true)}
                >
                  Manage
                </button>
              </>
            )}
          </nav>
        </header>
      )}

      {isDesktop && !bracket.isViewerMode && <CoachMarks />}

      {bracket.postGeneratePrompt && viewMode === 'live' && (
        <RoundCompleteBar
          message={`Bracket live! ${state.participants.length} players (${state.drawSeedCode}).`}
          actionLabel="Copy Matchups"
          onAction={() => {
            bracket.dismissPostGeneratePrompt();
            handleOpenCopy('matchups');
          }}
          onDismiss={bracket.dismissPostGeneratePrompt}
        />
      )}

      {bracket.roundCompletePrompt && (
        <RoundCompleteBar
          message={`${bracket.roundCompletePrompt.label} is complete!`}
          actionLabel="Copy Winners"
          onAction={() => {
            const p = bracket.roundCompletePrompt;
            bracket.dismissRoundCompletePrompt();
            if (p) handleOpenCopy('round_winners', { lane: p.lane, round: p.round });
          }}
          onDismiss={bracket.dismissRoundCompletePrompt}
        />
      )}

      {championName && viewMode === 'live' && (
        <div className={styles.championBanner} role="status">
          <span className={styles.champBannerText}>
            <IconTrophy size={16} />
            <span>
              <strong>{championName}</strong> is the {state.name} Champion!
            </span>
          </span>
          <button
            type="button"
            className={styles.champCopyBtn}
            onClick={() => handleOpenCopy('champion')}
          >
            <IconCopy size={12} />
            <span>Copy Champion</span>
          </button>
        </div>
      )}

      {viewMode === 'setup' && !bracket.isViewerMode ? (
        <SetupWizard
          state={state}
          isDesktop={isDesktop}
          isViewerMode={bracket.isViewerMode}
          onUpdateMeta={bracket.updateMeta}
          onChangeParticipants={bracket.setParticipants}
          onToggleLock={bracket.toggleLockParticipant}
          onSwapParticipants={bracket.swapParticipants}
          onChangeDrawMode={bracket.setDrawMode}
          onRedraw={bracket.redraw}
          onUpdateSettings={bracket.updateSettings}
          onStartTournament={handleStart}
          onCopyMatchups={() => handleOpenCopy('matchups')}
          onUndo={bracket.undo}
        />
      ) : (
        <div className={styles.liveWorkspace}>
          {bracket.nextReadyMatch && !bracket.isViewerMode && (
            <NextUpBar
              match={bracket.nextReadyMatch}
              p1={
                bracket.nextReadyMatch.p1
                  ? participantsById.get(bracket.nextReadyMatch.p1) ?? null
                  : null
              }
              p2={
                bracket.nextReadyMatch.p2
                  ? participantsById.get(bracket.nextReadyMatch.p2) ?? null
                  : null
              }
              onTapMatch={(m) => setActiveMatchId(m.id)}
              onCopyMatch={(matchId) => handleOpenCopy('single_match', { matchId })}
            />
          )}

          {state.settings.format === 'groups' && state.knockoutStarted && (
            <div className={styles.stageBar}>
              <button
                type="button"
                className={`${styles.switchBtn} ${
                  stageView === 'groups' ? styles.switchActive : ''
                }`}
                onClick={() => setStageView('groups')}
              >
                Stage 1 · Groups
              </button>
              <button
                type="button"
                className={`${styles.switchBtn} ${
                  stageView === 'knockout' ? styles.switchActive : ''
                }`}
                onClick={() => setStageView('knockout')}
              >
                Stage 2 · Knockout
              </button>
            </div>
          )}

          {showingStandings ? (
            <StandingsTable
              state={state}
              isViewerMode={bracket.isViewerMode}
              onSelectMatch={(m: Match) => setActiveMatchId(m.id)}
              onLaunchKnockout={() => {
                bracket.launchKnockoutStage();
                setStageView('knockout');
              }}
              onSwitchToKnockoutView={() => setStageView('knockout')}
            />
          ) : !isDesktop && phoneLiveTab === 'rounds' ? (
            <RoundPager
              state={state}
              onSelectMatch={(m) => {
                if (!bracket.isViewerMode) setActiveMatchId(m.id);
              }}
              onCopy={handleOpenCopy}
              onOpenFullBracket={() => {
                setPhoneLiveTab('canvas');
                setFullscreenSignal((n) => n + 1);
              }}
            />
          ) : hasBracketTree ? (
            <BracketCanvas
              state={state}
              isViewerMode={bracket.isViewerMode}
              canUndo={bracket.canUndo}
              canRedo={bracket.canRedo}
              autoFullscreenSignal={fullscreenSignal}
              onSelectMatch={(m) => {
                if (!bracket.isViewerMode) setActiveMatchId(m.id);
              }}
              onToggleDensity={(density) => bracket.updateSettings({ density })}
              onUndo={bracket.undo}
              onRedo={bracket.redo}
              onOpenCopy={handleOpenCopy}
            />
          ) : null}
        </div>
      )}

      {activeMatch && (
        <ScoreSheet
          match={activeMatch}
          p1={activeMatch.p1 ? participantsById.get(activeMatch.p1) ?? null : null}
          p2={activeMatch.p2 ? participantsById.get(activeMatch.p2) ?? null : null}
          scoringMode={state.settings.scoringMode}
          isViewerMode={bracket.isViewerMode}
          affectedDownstream={bracket.countAffectedDownstream(activeMatch.id)}
          onChangeScoringMode={(scoringMode) => bracket.updateSettings({ scoringMode })}
          onScore={handleScoreMatch}
          onClear={bracket.clearMatch}
          onToggleLive={bracket.toggleLive}
          onSwapSides={bracket.swapSides}
          onCopyMatch={(matchId) => handleOpenCopy('single_match', { matchId })}
          onClose={() => setActiveMatchId(null)}
        />
      )}

      {drawerOpen && (
        <ManageDrawer
          state={state}
          tournaments={bracket.tournaments}
          isViewerMode={bracket.isViewerMode}
          canUndo={bracket.canUndo}
          canRedo={bracket.canRedo}
          championId={bracket.championId}
          onClose={() => setDrawerOpen(false)}
          onSelectMatch={(m) => {
            setDrawerOpen(false);
            setActiveMatchId(m.id);
          }}
          onReplacePlayerName={bracket.replacePlayerName}
          onUpdateSettings={bracket.updateSettings}
          onResetScoresOnly={bracket.resetScoresOnly}
          onResetEverything={() => {
            bracket.resetEverything();
            setViewMode('setup');
          }}
          onLaunchKnockout={() => {
            bracket.launchKnockoutStage();
            setStageView('knockout');
            setDrawerOpen(false);
          }}
          onUndo={bracket.undo}
          onRedo={bracket.redo}
          onSelectBracket={(id) => {
            bracket.selectBracket(id);
            setDrawerOpen(false);
          }}
          onCreateBracket={() => {
            bracket.createAnotherBracket();
            setViewMode('setup');
            setDrawerOpen(false);
          }}
          onDuplicateBracket={bracket.duplicateActiveBracket}
          onDeleteBracket={bracket.deleteBracket}
        />
      )}

      {shareOpen && (
        <ShareMenu
          state={state}
          onImportBracket={(imp) => {
            bracket.importBracket(imp);
            setViewMode(imp.started ? 'live' : 'setup');
            setShareOpen(false);
          }}
          onClose={() => setShareOpen(false)}
        />
      )}

      {copyModal && (
        <MessagePreview
          state={state}
          kind={copyModal.kind}
          options={copyModal.options}
          onChangeFormat={(copyFormat) => bracket.updateSettings({ copyFormat })}
          onClose={() => setCopyModal(null)}
        />
      )}
      <ZenoGuideModal
        topic="bracket"
        open={tutorialOpen}
        onClose={() => setTutorialOpen(false)}
      />
    </div>
  );
}
