import { useEffect, useMemo, useState } from 'react';
import { getSupabaseClient } from '../../../lib/supabase';
import { validateCustomSlug } from '../../../utils/platoValidation';
import { estimateGroupsMatches } from '../engine/groups';
import { countRoundRobinMatches } from '../engine/roundRobin';
import { nextPowerOfTwo } from '../engine/seeding';
import type {
  DrawMode,
  Participant,
  TournamentFormat,
  TournamentSettings,
  TournamentState,
} from '../engine/types';
import { IconBolt, IconClose, IconShuffle } from './BracketIcons';
import { DrawControls } from './DrawControls';
import { FormatCards } from './FormatCards';
import { PlayerPasteInput } from './PlayerPasteInput';
import styles from './SetupWizard.module.css';

interface SetupWizardProps {
  state: TournamentState;
  isDesktop: boolean;
  isViewerMode: boolean;
  onUpdateMeta: (patch: { name?: string; game?: string }) => void;
  onChangeParticipants: (next: Participant[], push?: boolean) => void;
  onToggleLock: (id: string) => void;
  onSwapParticipants: (idA: string, idB: string) => void;
  onChangeDrawMode: (mode: DrawMode) => void;
  onRedraw: (explicitCode?: string) => void;
  onUpdateSettings: (patch: Partial<TournamentSettings>, rebuild?: boolean) => void;
  onStartTournament: () => void;
  onCopyMatchups: () => void;
  onUndo: () => void;
}

function shortFormatName(fmt: TournamentFormat): string {
  switch (fmt) {
    case 'single_elim':
      return 'Single Elim';
    case 'double_elim':
      return 'Double Elim';
    case 'round_robin':
      return 'Round Robin';
    case 'groups':
      return 'Groups → KO';
  }
}

export function SetupWizard({
  state,
  isDesktop,
  isViewerMode,
  onUpdateMeta,
  onChangeParticipants,
  onToggleLock,
  onSwapParticipants,
  onChangeDrawMode,
  onRedraw,
  onUpdateSettings,
  onStartTournament,
  onCopyMatchups,
  onUndo,
}: SetupWizardProps) {
  const [showTip, setShowTip] = useState(true);
  const [phoneStep, setPhoneStep] = useState<'players' | 'details' | 'format'>('details');
  const [slugAvailability, setSlugAvailability] = useState<
    'idle' | 'checking' | 'available' | 'taken' | 'invalid'
  >('idle');
  const [slugHint, setSlugHint] = useState<string>('');

  const derivedSlugCheck = useMemo(() => validateCustomSlug(state.name), [state.name]);

  useEffect(() => {
    if (!state.name.trim()) {
      setSlugAvailability('idle');
      setSlugHint('');
      return;
    }
    if (!derivedSlugCheck.valid || !derivedSlugCheck.slug) {
      setSlugAvailability('invalid');
      setSlugHint(derivedSlugCheck.reason ?? 'Use 4+ letters or numbers for your live link.');
      return;
    }
    const supabase = getSupabaseClient();
    if (!supabase) {
      setSlugAvailability('available');
      setSlugHint('Ready to publish');
      return;
    }
    setSlugAvailability('checking');
    const timer = window.setTimeout(() => {
      void supabase
        .from('shared_resources')
        .select('slug')
        .eq('slug', derivedSlugCheck.slug!)
        .maybeSingle()
        .then(({ data }) => {
          if (data?.slug) {
            setSlugAvailability('taken');
            setSlugHint('Already taken — pick a unique tournament name.');
          } else {
            setSlugAvailability('available');
            setSlugHint('Unique link available!');
          }
        });
    }, 320);
    return () => window.clearTimeout(timer);
  }, [state.name, derivedSlugCheck]);

  const count = state.participants.length;
  const canGenerate = count >= 2 && !isViewerMode;
  const lockedCount = state.participants.filter((p) => p.locked).length;

  const summaryLine = useMemo(() => {
    if (count < 2) return 'Add at least 2 players to build your bracket.';
    const fmt = state.settings.format;
    if (fmt === 'round_robin') {
      const m = countRoundRobinMatches(count);
      return `${count} players · ${m} matches · ${count % 2 === 0 ? count - 1 : count} rounds`;
    }
    if (fmt === 'groups') {
      const est = estimateGroupsMatches(
        count,
        state.settings.groupSize,
        state.settings.groupAdvanceCount,
      );
      return `${count} players · ${est.groupCount} groups · ${est.total} total matches`;
    }
    const pow = nextPowerOfTwo(count);
    const byes = pow - count;
    const rounds = Math.log2(pow);
    const playable = state.matches.filter((m) => m.status !== 'bye').length;
    return `${count} players · ${byes} bye${byes === 1 ? '' : 's'} · ${playable} matches · ${rounds} rounds`;
  }, [count, state.settings, state.matches]);

  const participantsById = useMemo(
    () => new Map(state.participants.map((p) => [p.id, p])),
    [state.participants],
  );

  const previewMatches = useMemo(() => {
    const r0 = state.matches.filter(
      (m) => (m.lane === 'winners' || m.lane === 'group') && m.round === 0,
    );
    return r0.slice(0, 12);
  }, [state.matches]);

  const liveLinkPreview = (
    <div className={styles.liveLinkBox}>
      <div className={styles.liveLinkHead}>
        <span className={styles.liveLinkLabel}>THIS WILL BE YOUR LIVE LINK</span>
        {slugAvailability === 'checking' && (
          <span className={styles.slugChecking}>CHECKING...</span>
        )}
        {slugAvailability === 'available' && (
          <span className={styles.slugAvailable}>✓ AVAILABLE</span>
        )}
        {slugAvailability === 'taken' && (
          <span className={styles.slugTaken}>✕ ALREADY TAKEN</span>
        )}
        {slugAvailability === 'invalid' && (
          <span className={styles.slugTaken}>! SHORT / RESERVED</span>
        )}
      </div>
      <div className={styles.liveLinkUrl}>
        <span className={styles.liveLinkOrigin}>
          {typeof window !== 'undefined' ? window.location.host : 'nb-fawn-eight.vercel.app'}/
        </span>
        <strong className={styles.liveLinkSlug}>
          {derivedSlugCheck.slug || 'your-bracket-name'}
        </strong>
      </div>
      {slugHint && <span className={styles.liveLinkHint}>{slugHint}</span>}
    </div>
  );

  const metaFields = (
    <div className={styles.metaWrap}>
      <div className={styles.metaGrid}>
        <label className={styles.field}>
          <span className={styles.fieldLabel}>UNIQUE BRACKET NAME</span>
          <input
            type="text"
            value={state.name}
            disabled={isViewerMode}
            onChange={(e) => onUpdateMeta({ name: e.target.value })}
            placeholder="e.g. Friday Plato Ocho Cup"
            className={styles.textInput}
          />
        </label>
        <label className={styles.field}>
          <span className={styles.fieldLabel}>GAME / MODE</span>
          <input
            type="text"
            value={state.game}
            disabled={isViewerMode}
            onChange={(e) => onUpdateMeta({ game: e.target.value })}
            placeholder="e.g. Plato Ocho, Pool, Bankroll"
            className={styles.textInput}
          />
        </label>
      </div>
      {liveLinkPreview}
    </div>
  );

  const livePreviewCard = (
    <div className={styles.previewPanel}>
      <div className={styles.previewHead}>
        <span className={styles.previewEyebrow}>LIVE DRAW PREVIEW</span>
        <span className={styles.summaryPill}>{summaryLine}</span>
      </div>

      <DrawControls
        drawMode={state.settings.drawMode}
        drawSeedCode={state.drawSeedCode}
        started={state.started}
        lockedCount={lockedCount}
        onChangeMode={onChangeDrawMode}
        onRedraw={onRedraw}
        onCopyMatchups={onCopyMatchups}
      />

      {count >= 2 ? (
        <div className={styles.matchupList} aria-label="Round 1 draw preview">
          {previewMatches.map((m) => {
            const p1 = m.p1 ? participantsById.get(m.p1) : null;
            const p2 = m.p2 ? participantsById.get(m.p2) : null;
            return (
              <div
                key={m.id}
                className={`${styles.previewRow} ${
                  m.status === 'bye' ? styles.previewBye : ''
                }`}
              >
                <span className={styles.previewMatchNum}>M{m.matchNumber}</span>
                {m.status === 'bye' ? (
                  <span className={styles.previewPlayers}>
                    <strong>{p1?.name ?? p2?.name}</strong>{' '}
                    <span className={styles.byeTag}>gets a BYE → R2</span>
                  </span>
                ) : (
                  <span className={styles.previewPlayers}>
                    <span>{p1?.name ?? 'TBD'}</span>
                    <span className={styles.vsText}>vs</span>
                    <span>{p2?.name ?? 'TBD'}</span>
                  </span>
                )}
              </div>
            );
          })}
          {state.matches.filter(
            (m) => (m.lane === 'winners' || m.lane === 'group') && m.round === 0,
          ).length > 12 && (
            <div className={styles.moreNotice}>
              +{' '}
              {state.matches.filter(
                (m) => (m.lane === 'winners' || m.lane === 'group') && m.round === 0,
              ).length - 12}{' '}
              more Round 1 matches ready in the full bracket
            </div>
          )}
        </div>
      ) : (
        <div className={styles.emptyPreview}>
          Paste or add at least <strong>2 players</strong> to see your automatic draw.
        </div>
      )}

      {!canGenerate && !isViewerMode && (
        <p className={styles.inlineValidation} role="alert">
          Add {Math.max(1, 2 - count)} more player{2 - count === 1 ? '' : 's'} to start.
        </p>
      )}

      <button
        type="button"
        className={styles.generateBtn}
        disabled={!canGenerate}
        onClick={onStartTournament}
      >
        <IconBolt size={14} />
        <span>
          {state.started ? 'OPEN LIVE BRACKET' : 'GENERATE & START TOURNAMENT'}
        </span>
      </button>
    </div>
  );

  // Desktop: clean 2-column fast setup
  if (isDesktop) {
    return (
      <div className={styles.desktopGrid}>
        <div className={styles.leftCol}>
          {showTip && (
            <div className={styles.tipBar}>
              <span>
                <strong>Quick start:</strong> Paste up to 100 names in any format (lines,
                commas, or <code>@mentions</code>), pick a format, and hit Generate.
              </span>
              <button
                type="button"
                className={styles.tipDismiss}
                aria-label="Dismiss tip"
                onClick={() => setShowTip(false)}
              >
                <IconClose size={13} />
              </button>
            </div>
          )}

          {metaFields}

          <div className={styles.sectionBlock}>
            <div className={styles.blockTitle}>1. PARTICIPANTS (2 – 100 PLAYERS)</div>
            <PlayerPasteInput
              participants={state.participants}
              drawMode={state.settings.drawMode}
              disabled={state.started || isViewerMode}
              onChangeParticipants={onChangeParticipants}
              onToggleLock={onToggleLock}
              onSwap={onSwapParticipants}
              onUndo={onUndo}
            />
          </div>

          <div className={styles.sectionBlock}>
            <div className={styles.blockTitle}>2. FORMAT &amp; RULES</div>
            <FormatCards
              playerCount={count}
              settings={state.settings}
              disabled={state.started || isViewerMode}
              onUpdateSettings={onUpdateSettings}
            />
          </div>
        </div>

        <div className={styles.rightCol}>{livePreviewCard}</div>
      </div>
    );
  }

  // Phone: super-clean 3-step guided setup (1. Name & Link -> 2. Players -> 3. Format -> Start!)
  return (
    <div className={styles.phoneSimple}>
      {/* Step Switcher Pills */}
      <div className={styles.phoneStepBar} role="tablist" aria-label="Bracket setup steps">
        <button
          type="button"
          role="tab"
          aria-selected={phoneStep === 'details'}
          className={`${styles.phoneStepPill} ${phoneStep === 'details' ? styles.phoneStepActive : ''}`}
          onClick={() => setPhoneStep('details')}
        >
          1. NAME &amp; LINK
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={phoneStep === 'players'}
          className={`${styles.phoneStepPill} ${phoneStep === 'players' ? styles.phoneStepActive : ''}`}
          onClick={() => setPhoneStep('players')}
        >
          2. PLAYERS ({count})
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={phoneStep === 'format'}
          className={`${styles.phoneStepPill} ${phoneStep === 'format' ? styles.phoneStepActive : ''}`}
          onClick={() => setPhoneStep('format')}
        >
          3. FORMAT
        </button>
      </div>

      {/* Focused Step Card */}
      <div className={styles.phoneStepCard}>
        {phoneStep === 'details' && (
          <>
            {metaFields}
            <button
              type="button"
              className={styles.phoneNextBtn}
              onClick={() => setPhoneStep('players')}
            >
              NEXT: ADD PLAYERS ({count}) →
            </button>
          </>
        )}

        {phoneStep === 'players' && (
          <>
            <PlayerPasteInput
              participants={state.participants}
              drawMode={state.settings.drawMode}
              disabled={state.started || isViewerMode}
              onChangeParticipants={onChangeParticipants}
              onToggleLock={onToggleLock}
              onSwap={onSwapParticipants}
              onUndo={onUndo}
            />
            <div className={styles.phoneStepNavRow}>
              {!state.started && !isViewerMode && (
                <button
                  type="button"
                  className={styles.phoneRedrawBtn}
                  onClick={() => onRedraw()}
                >
                  <IconShuffle size={13} />
                  <span>SHUFFLE</span>
                </button>
              )}
              <button
                type="button"
                className={styles.phoneNextBtn}
                onClick={() => setPhoneStep('format')}
              >
                NEXT: FORMAT →
              </button>
            </div>
          </>
        )}

        {phoneStep === 'format' && (
          <>
            <FormatCards
              playerCount={count}
              settings={state.settings}
              disabled={state.started || isViewerMode}
              onUpdateSettings={onUpdateSettings}
            />
            <div className={styles.phoneQuickSummary}>{summaryLine}</div>
          </>
        )}
      </div>

      {/* Clear Single Launch Action */}
      <div className={styles.phoneLaunchBar}>
        <div className={styles.phoneQuickSummary}>
          <strong>{shortFormatName(state.settings.format)}</strong> · {count} Players
        </div>
        <button
          type="button"
          className={styles.generateBtn}
          disabled={!canGenerate}
          onClick={onStartTournament}
        >
          <IconBolt size={14} />
          <span>
            {state.started ? 'OPEN LIVE BRACKET' : `START BRACKET (${count} PLAYERS)`}
          </span>
        </button>
      </div>
    </div>
  );
}
