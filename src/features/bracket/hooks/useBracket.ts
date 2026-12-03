import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  applyMatchResult,
  buildMatchesForFormat,
  clearMatchResult,
  countAffectedDownstream,
  getChampionId,
  isRoundComplete,
  swapMatchSides,
  toggleMatchLive,
  type ScoreMatchPayload,
} from '../engine/advance';
import { createDrawSeedCode, drawParticipants } from '../engine/draw';
import { buildKnockoutFromGroups } from '../engine/groups';
import {
  canRedo,
  canUndo,
  createUndoStack,
  pushHistory,
  redoHistory,
  replacePresent,
  undoHistory,
  type UndoStack,
} from '../engine/history';
import {
  loadStoredBrackets,
  saveStoredBrackets,
  decodeShareHash,
} from '../engine/serialize';
import type {
  DrawMode,
  MatchLane,
  Participant,
  TournamentFormat,
  TournamentSettings,
  TournamentState,
} from '../engine/types';
import { soundEngine } from '../../../utils/soundEngine';

export const DEMO_PLAYERS: Participant[] = [
  { id: 'p-1-sarlix', name: '@Sarlix', seed: 1 },
  { id: 'p-2-zuriah', name: '@zuriah', seed: 2 },
  { id: 'p-3-kithv', name: '@kithv', seed: 3 },
  { id: 'p-4-zeux', name: '@Zeux_', seed: 4 },
  { id: 'p-5-dice', name: '@Dice', seed: 5 },
  { id: 'p-6-diviii', name: '@diviii', seed: 6 },
  { id: 'p-7-viinay', name: '@Viinay', seed: 7 },
  { id: 'p-8-hawtshot', name: '@HawtShot', seed: 8 },
];

export function createDefaultSettings(
  overrides: Partial<TournamentSettings> = {},
): TournamentSettings {
  return {
    format: 'single_elim',
    bestOfDefault: 1,
    bestOfPerRound: {},
    thirdPlaceMatch: false,
    grandFinalReset: true,
    drawMode: 'random',
    scoringMode: 'quick',
    density: 'comfortable',
    copyFormat: 'chat',
    groupSize: 4,
    groupAdvanceCount: 2,
    announcementHeader: '',
    announcementFooter: '',
    ...overrides,
  };
}

export function createNewTournament(
  name = 'BLAZE CHAMPIONSHIP S01',
  game = 'Plato Ocho',
  initialPlayers: Participant[] = DEMO_PLAYERS,
  settingsOverrides: Partial<TournamentSettings> = {},
): TournamentState {
  const settings = createDefaultSettings(settingsOverrides);
  const drawSeedCode = createDrawSeedCode();
  const drawn = drawParticipants(initialPlayers, drawSeedCode, settings.drawMode);
  const { matches, groups } = buildMatchesForFormat(drawn, settings);
  const now = Date.now();
  return {
    id: `nb-br-${now}-${Math.random().toString(36).slice(2, 6)}`,
    name,
    game,
    createdAt: now,
    updatedAt: now,
    started: false,
    drawSeedCode,
    participants: drawn,
    groups,
    knockoutStarted: false,
    matches,
    settings,
    activityLog: [],
  };
}

export interface RoundCompletePrompt {
  lane: MatchLane;
  round: number;
  label: string;
}

export function useBracket() {
  const sharedSnapshot = useMemo(() => {
    if (typeof window === 'undefined') return null;
    return decodeShareHash(window.location.hash);
  }, []);

  const [isViewerMode, setIsViewerMode] = useState<boolean>(Boolean(sharedSnapshot));

  const initialBundle = useMemo(() => {
    if (sharedSnapshot) {
      return {
        tournaments: [sharedSnapshot],
        activeId: sharedSnapshot.id,
      };
    }
    const stored = loadStoredBrackets();
    if (stored && stored.tournaments.length > 0) {
      return {
        tournaments: stored.tournaments,
        activeId:
          stored.tournaments.some((t) => t.id === stored.activeId)
            ? stored.activeId
            : stored.tournaments[0].id,
      };
    }
    const fresh = createNewTournament();
    return {
      tournaments: [fresh],
      activeId: fresh.id,
    };
  }, [sharedSnapshot]);

  const [tournaments, setTournaments] = useState<TournamentState[]>(
    initialBundle.tournaments,
  );
  const [activeId, setActiveId] = useState<string>(initialBundle.activeId);

  const activeInitial =
    initialBundle.tournaments.find((t) => t.id === initialBundle.activeId) ??
    initialBundle.tournaments[0];

  const [stack, setStack] = useState<UndoStack<TournamentState>>(() =>
    createUndoStack(activeInitial, 60),
  );

  const [roundCompletePrompt, setRoundCompletePrompt] =
    useState<RoundCompletePrompt | null>(null);
  const [postGeneratePrompt, setPostGeneratePrompt] = useState(false);

  const state = stack.present;

  // Keep tournaments array synchronized with active stack.present
  useEffect(() => {
    setTournaments((prev) =>
      prev.map((t) => (t.id === state.id ? state : t)),
    );
  }, [state]);

  // Debounced auto-save to localStorage (skipped in read-only Viewer mode)
  const saveTimerRef = useRef<number | null>(null);
  useEffect(() => {
    if (isViewerMode) return;
    if (saveTimerRef.current !== null) window.clearTimeout(saveTimerRef.current);
    saveTimerRef.current = window.setTimeout(() => {
      saveStoredBrackets({
        version: 1,
        activeId,
        tournaments,
      });
    }, 180);
    return () => {
      if (saveTimerRef.current !== null) window.clearTimeout(saveTimerRef.current);
    };
  }, [tournaments, activeId, isViewerMode]);

  const commit = useCallback(
    (updater: (cur: TournamentState) => TournamentState, pushToHistory = true) => {
      if (isViewerMode) return;
      setStack((prev) => {
        const next = updater(prev.present);
        if (next === prev.present) return prev;
        return pushToHistory ? pushHistory(prev, next) : replacePresent(prev, next);
      });
    },
    [isViewerMode],
  );

  const undo = useCallback(() => {
    if (isViewerMode) return;
    setStack((prev) => {
      if (!canUndo(prev)) return prev;
      soundEngine.playTab();
      return undoHistory(prev);
    });
  }, [isViewerMode]);

  const redo = useCallback(() => {
    if (isViewerMode) return;
    setStack((prev) => {
      if (!canRedo(prev)) return prev;
      soundEngine.playTab();
      return redoHistory(prev);
    });
  }, [isViewerMode]);

  // Global Ctrl/Cmd+Z & Shift+Ctrl/Cmd+Z undo/redo shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) {
        return;
      }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        if (e.shiftKey) redo();
        else undo();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [undo, redo]);

  /** Updates participants before tournament starts & auto-draws the live bracket */
  const setParticipants = useCallback(
    (nextParticipants: Participant[], push = true) => {
      commit((cur) => {
        if (cur.started) return cur;
        const drawn = drawParticipants(
          nextParticipants,
          cur.drawSeedCode,
          cur.settings.drawMode,
        );
        const autoDensity =
          drawn.length >= 25 ? 'compact' : cur.settings.density;
        const nextSettings =
          autoDensity !== cur.settings.density
            ? { ...cur.settings, density: autoDensity }
            : cur.settings;
        const { matches, groups } = buildMatchesForFormat(drawn, nextSettings);
        return {
          ...cur,
          updatedAt: Date.now(),
          participants: drawn,
          groups,
          matches,
          settings: nextSettings,
        };
      }, push);
    },
    [commit],
  );

  /** One-tap Re-draw (keeps locked players pinned, generates a new DRAW-XXXX seed) */
  const redraw = useCallback(
    (explicitSeedCode?: string) => {
      commit((cur) => {
        if (cur.started) return cur;
        const nextCode = explicitSeedCode?.trim().toUpperCase() || createDrawSeedCode();
        const drawn = drawParticipants(cur.participants, nextCode, 'random');
        const nextSettings = { ...cur.settings, drawMode: 'random' as DrawMode };
        const { matches, groups } = buildMatchesForFormat(drawn, nextSettings);
        return {
          ...cur,
          updatedAt: Date.now(),
          drawSeedCode: nextCode,
          participants: drawn,
          groups,
          matches,
          settings: nextSettings,
        };
      }, true);
      soundEngine.playTab();
    },
    [commit],
  );

  const setDrawMode = useCallback(
    (mode: DrawMode) => {
      commit((cur) => {
        if (cur.started) return cur;
        const nextSettings = { ...cur.settings, drawMode: mode };
        const ordered = drawParticipants(cur.participants, cur.drawSeedCode, mode);
        const { matches, groups } = buildMatchesForFormat(ordered, nextSettings);
        return {
          ...cur,
          updatedAt: Date.now(),
          participants: ordered,
          groups,
          matches,
          settings: nextSettings,
        };
      }, true);
    },
    [commit],
  );

  const toggleLockParticipant = useCallback(
    (participantId: string) => {
      commit((cur) => {
        if (cur.started) return cur;
        const participants = cur.participants.map((p) =>
          p.id === participantId ? { ...p, locked: !p.locked } : p,
        );
        return { ...cur, participants, updatedAt: Date.now() };
      }, false);
    },
    [commit],
  );

  const swapParticipants = useCallback(
    (idA: string, idB: string) => {
      if (idA === idB) return;
      commit((cur) => {
        if (cur.started) return cur;
        const idxA = cur.participants.findIndex((p) => p.id === idA);
        const idxB = cur.participants.findIndex((p) => p.id === idB);
        if (idxA === -1 || idxB === -1) return cur;
        const next = [...cur.participants];
        [next[idxA], next[idxB]] = [next[idxB], next[idxA]];
        const reseeded = next.map((p, idx) => ({ ...p, seed: idx + 1 }));
        const nextSettings = { ...cur.settings, drawMode: 'manual' as DrawMode };
        const { matches, groups } = buildMatchesForFormat(reseeded, nextSettings);
        return {
          ...cur,
          updatedAt: Date.now(),
          participants: reseeded,
          groups,
          matches,
          settings: nextSettings,
        };
      }, true);
      soundEngine.playClick();
    },
    [commit],
  );

  const updateMeta = useCallback(
    (patch: { name?: string; game?: string }) => {
      commit(
        (cur) => ({
          ...cur,
          name: patch.name !== undefined ? patch.name : cur.name,
          game: patch.game !== undefined ? patch.game : cur.game,
          updatedAt: Date.now(),
        }),
        false,
      );
    },
    [commit],
  );

  const updateSettings = useCallback(
    (patch: Partial<TournamentSettings>, rebuildIfNotStarted = false) => {
      commit((cur) => {
        const nextSettings: TournamentSettings = { ...cur.settings, ...patch };
        if (rebuildIfNotStarted && !cur.started) {
          const { matches, groups } = buildMatchesForFormat(
            cur.participants,
            nextSettings,
          );
          return {
            ...cur,
            updatedAt: Date.now(),
            settings: nextSettings,
            matches,
            groups,
          };
        }
        return { ...cur, updatedAt: Date.now(), settings: nextSettings };
      }, rebuildIfNotStarted);
    },
    [commit],
  );

  const startTournament = useCallback(
    (overrideFormat?: TournamentFormat) => {
      commit((cur) => {
        const nextSettings = overrideFormat
          ? { ...cur.settings, format: overrideFormat }
          : cur.settings;
        const { matches, groups } = cur.started
          ? { matches: cur.matches, groups: cur.groups }
          : buildMatchesForFormat(cur.participants, nextSettings);
        return {
          ...cur,
          started: true,
          updatedAt: Date.now(),
          settings: nextSettings,
          matches,
          groups,
        };
      }, true);
      setPostGeneratePrompt(true);
      soundEngine.playSuccess();
    },
    [commit],
  );

  const scoreMatch = useCallback(
    (matchId: string, payload: ScoreMatchPayload) => {
      if (isViewerMode) return;
      setStack((prev) => {
        const cur = prev.present;
        const target = cur.matches.find((m) => m.id === matchId);
        if (!target) return prev;
        const wasRoundDone = isRoundComplete(cur.matches, target.lane, target.round);
        const prevChamp = getChampionId(cur);

        const next = applyMatchResult(cur, matchId, payload);
        const nowRoundDone = isRoundComplete(next.matches, target.lane, target.round);
        const nowChamp = getChampionId(next);

        if (nowChamp && nowChamp !== prevChamp) {
          soundEngine.playWheelWin();
        } else {
          soundEngine.playBracketAdvance();
        }

        if (!wasRoundDone && nowRoundDone && !nowChamp) {
          setRoundCompletePrompt({
            lane: target.lane,
            round: target.round,
            label:
              target.lane === 'losers'
                ? `Losers Round ${target.round + 1}`
                : target.lane === 'group'
                  ? `Round ${target.round + 1}`
                  : `Round ${target.round + 1}`,
          });
        }

        // Light mobile haptic feedback where supported
        try {
          navigator.vibrate?.(18);
        } catch {
          // ignore
        }

        return pushHistory(prev, next);
      });
    },
    [isViewerMode],
  );

  const clearMatch = useCallback(
    (matchId: string) => {
      commit((cur) => clearMatchResult(cur, matchId), true);
      soundEngine.playTab();
    },
    [commit],
  );

  const toggleLive = useCallback(
    (matchId: string) => {
      commit((cur) => toggleMatchLive(cur, matchId), false);
    },
    [commit],
  );

  const swapSides = useCallback(
    (matchId: string) => {
      commit((cur) => swapMatchSides(cur, matchId), true);
    },
    [commit],
  );

  const replacePlayerName = useCallback(
    (participantId: string, newName: string) => {
      const clean = newName.trim();
      if (!clean) return;
      commit((cur) => {
        const participants = cur.participants.map((p) =>
          p.id === participantId ? { ...p, name: clean } : p,
        );
        return { ...cur, participants, updatedAt: Date.now() };
      }, true);
    },
    [commit],
  );

  const launchKnockoutStage = useCallback(() => {
    commit((cur) => {
      if (cur.settings.format !== 'groups' || cur.knockoutStarted) return cur;
      const groupMatches = cur.matches.filter((m) => m.lane === 'group');
      const ko = buildKnockoutFromGroups(
        cur.participants,
        cur.groups,
        groupMatches,
        cur.settings,
      );
      if (ko.length === 0) return cur;
      return {
        ...cur,
        knockoutStarted: true,
        matches: [...groupMatches, ...ko],
        updatedAt: Date.now(),
      };
    }, true);
    soundEngine.playSuccess();
  }, [commit]);

  const resetScoresOnly = useCallback(() => {
    commit((cur) => {
      const { matches, groups } = buildMatchesForFormat(
        cur.participants,
        cur.settings,
      );
      return {
        ...cur,
        started: false,
        knockoutStarted: false,
        matches,
        groups,
        activityLog: [],
        updatedAt: Date.now(),
      };
    }, true);
    setRoundCompletePrompt(null);
    soundEngine.playTab();
  }, [commit]);

  const resetEverything = useCallback(() => {
    commit((cur) => {
      const fresh = createNewTournament('NEW TOURNAMENT', cur.game, []);
      return { ...fresh, id: cur.id };
    }, true);
    setRoundCompletePrompt(null);
    setPostGeneratePrompt(false);
    soundEngine.playTab();
  }, [commit]);

  // Multi-bracket management
  const selectBracket = useCallback(
    (id: string) => {
      const found = tournaments.find((t) => t.id === id);
      if (!found) return;
      setActiveId(found.id);
      setStack(createUndoStack(found, 60));
      setRoundCompletePrompt(null);
      setPostGeneratePrompt(false);
      soundEngine.playTab();
    },
    [tournaments],
  );

  const createAnotherBracket = useCallback(() => {
    const fresh = createNewTournament(
      `NOVA CUP #${tournaments.length + 1}`,
      'Plato Ocho',
      DEMO_PLAYERS,
    );
    setTournaments((prev) => [fresh, ...prev]);
    setActiveId(fresh.id);
    setStack(createUndoStack(fresh, 60));
    setIsViewerMode(false);
    setRoundCompletePrompt(null);
    soundEngine.playSuccess();
    return fresh;
  }, [tournaments.length]);

  const duplicateActiveBracket = useCallback(() => {
    const copy: TournamentState = {
      ...structuredClone(state),
      id: `nb-br-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      name: `${state.name} (COPY)`,
      createdAt: Date.now(),
      updatedAt: Date.now(),
    };
    setTournaments((prev) => [copy, ...prev]);
    setActiveId(copy.id);
    setStack(createUndoStack(copy, 60));
    setIsViewerMode(false);
    soundEngine.playSuccess();
  }, [state]);

  const deleteBracket = useCallback(
    (id: string) => {
      setTournaments((prev) => {
        const remaining = prev.filter((t) => t.id !== id);
        if (remaining.length === 0) {
          const fresh = createNewTournament();
          setActiveId(fresh.id);
          setStack(createUndoStack(fresh, 60));
          return [fresh];
        }
        if (id === activeId) {
          setActiveId(remaining[0].id);
          setStack(createUndoStack(remaining[0], 60));
        }
        return remaining;
      });
      soundEngine.playTab();
    },
    [activeId],
  );

  const importBracket = useCallback((imported: TournamentState) => {
    setTournaments((prev) => [imported, ...prev]);
    setActiveId(imported.id);
    setStack(createUndoStack(imported, 60));
    setIsViewerMode(false);
    soundEngine.playSuccess();
  }, []);

  const cloneSharedToEditable = useCallback(() => {
    const editable: TournamentState = {
      ...structuredClone(state),
      id: `nb-br-${Date.now()}`,
      updatedAt: Date.now(),
    };
    setTournaments((prev) => [editable, ...prev.filter((t) => t.id !== state.id)]);
    setActiveId(editable.id);
    setStack(createUndoStack(editable, 60));
    setIsViewerMode(false);
    if (typeof window !== 'undefined' && window.location.hash.startsWith('#share=')) {
      window.history.replaceState(null, '', window.location.pathname);
    }
    soundEngine.playSuccess();
  }, [state]);

  const championId = useMemo(() => getChampionId(state), [state]);

  const nextReadyMatch = useMemo(() => {
    return (
      state.matches.find((m) => m.status === 'live' && m.p1 && m.p2) ??
      state.matches.find((m) => m.status === 'ready' && m.p1 && m.p2) ??
      null
    );
  }, [state.matches]);

  return {
    state,
    tournaments,
    activeId,
    isViewerMode,
    championId,
    nextReadyMatch,
    canUndo: canUndo(stack),
    canRedo: canRedo(stack),
    roundCompletePrompt,
    dismissRoundCompletePrompt: () => setRoundCompletePrompt(null),
    postGeneratePrompt,
    dismissPostGeneratePrompt: () => setPostGeneratePrompt(false),
    countAffectedDownstream: (matchId: string) =>
      countAffectedDownstream(state.matches, matchId),
    undo,
    redo,
    setParticipants,
    redraw,
    setDrawMode,
    toggleLockParticipant,
    swapParticipants,
    updateMeta,
    updateSettings,
    startTournament,
    scoreMatch,
    clearMatch,
    toggleLive,
    swapSides,
    replacePlayerName,
    launchKnockoutStage,
    resetScoresOnly,
    resetEverything,
    selectBracket,
    createAnotherBracket,
    duplicateActiveBracket,
    deleteBracket,
    importBracket,
    cloneSharedToEditable,
  };
}
