import { useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import type {
  BestOfValue,
  Match,
  TournamentSettings,
  TournamentState,
} from '../engine/types';
import { soundEngine } from '../../../utils/soundEngine';
import {
  IconClose,
  IconHistory,
  IconList,
  IconRedo,
  IconSliders,
  IconTable,
  IconTrophy,
  IconUndo,
  IconUsers,
  IconVolumeOff,
  IconVolumeOn,
} from './BracketIcons';
import { StandingsTable } from './StandingsTable';
import styles from './ManageDrawer.module.css';

type DrawerTab = 'matches' | 'players' | 'standings' | 'settings' | 'history';

interface ManageDrawerProps {
  state: TournamentState;
  tournaments: TournamentState[];
  isViewerMode: boolean;
  canUndo: boolean;
  canRedo: boolean;
  championId: string | null;
  onClose: () => void;
  onSelectMatch: (match: Match) => void;
  onReplacePlayerName: (participantId: string, newName: string) => void;
  onUpdateSettings: (patch: Partial<TournamentSettings>, rebuild?: boolean) => void;
  onResetScoresOnly: () => void;
  onResetEverything: () => void;
  onLaunchKnockout: () => void;
  onUndo: () => void;
  onRedo: () => void;
  onSelectBracket: (id: string) => void;
  onCreateBracket: () => void;
  onDuplicateBracket: () => void;
  onDeleteBracket: (id: string) => void;
}

export function ManageDrawer({
  state,
  tournaments,
  isViewerMode,
  canUndo,
  canRedo,
  championId,
  onClose,
  onSelectMatch,
  onReplacePlayerName,
  onUpdateSettings,
  onResetScoresOnly,
  onResetEverything,
  onLaunchKnockout,
  onUndo,
  onRedo,
  onSelectBracket,
  onCreateBracket,
  onDuplicateBracket,
  onDeleteBracket,
}: ManageDrawerProps) {
  const [tab, setTab] = useState<DrawerTab>('matches');
  const [matchFilter, setMatchFilter] = useState<'all' | 'ready' | 'live' | 'done'>('all');
  const [search, setSearch] = useState('');
  const [editingPlayerId, setEditingPlayerId] = useState<string | null>(null);
  const [editDraft, setEditDraft] = useState('');
  const [confirmReset, setConfirmReset] = useState<'scores' | 'all' | null>(null);
  const [muted, setMuted] = useState(() => soundEngine.isMuted());

  const participantsById = useMemo(
    () => new Map(state.participants.map((p) => [p.id, p])),
    [state.participants],
  );

  const eliminatedIds = useMemo(() => {
    const out = new Set<string>();
    const fmt = state.settings.format;
    for (const m of state.matches) {
      if (m.status !== 'done' || !m.loserId) continue;
      if (fmt === 'single_elim' && m.lane === 'winners') out.add(m.loserId);
      if (fmt === 'double_elim' && (m.lane === 'losers' || m.lane === 'grand_final')) {
        if (!m.isGrandFinalReset && m.lane === 'grand_final') {
          const gf2 = state.matches.find((x) => x.isGrandFinalReset);
          if (!gf2 || !gf2.p1 || !gf2.p2) out.add(m.loserId);
        } else {
          out.add(m.loserId);
        }
      }
      if (fmt === 'groups' && m.lane === 'winners') out.add(m.loserId);
    }
    return out;
  }, [state.matches, state.settings.format]);

  const playableMatches = useMemo(
    () => state.matches.filter((m) => m.status !== 'bye'),
    [state.matches],
  );
  const doneMatchesCount = playableMatches.filter((m) => m.status === 'done').length;

  const filteredMatches = useMemo(() => {
    const q = search.trim().toLowerCase();
    return playableMatches.filter((m) => {
      if (matchFilter !== 'all' && m.status !== matchFilter) return false;
      if (!q) return true;
      const p1 = m.p1 ? participantsById.get(m.p1)?.name.toLowerCase() ?? '' : '';
      const p2 = m.p2 ? participantsById.get(m.p2)?.name.toLowerCase() ?? '' : '';
      return p1.includes(q) || p2.includes(q) || `m${m.matchNumber}`.includes(q);
    });
  }, [playableMatches, matchFilter, search, participantsById]);

  const finalsBo = state.settings.bestOfPerRound.finals ?? state.settings.bestOfDefault;

  const tabs: Array<{ id: DrawerTab; label: string; icon: JSX.Element }> = [
    { id: 'matches', label: 'MATCHES', icon: <IconList size={13} /> },
    { id: 'players', label: 'PLAYERS', icon: <IconUsers size={13} /> },
    { id: 'standings', label: 'TABLE', icon: <IconTable size={13} /> },
    { id: 'settings', label: 'CONFIG', icon: <IconSliders size={13} /> },
    { id: 'history', label: 'LOG', icon: <IconHistory size={13} /> },
  ];

  const content = (
    <div className={styles.backdrop} role="presentation" onClick={onClose}>
      <aside
        className={styles.drawer}
        role="dialog"
        aria-modal="true"
        aria-label="Manage tournament"
        onClick={(e) => e.stopPropagation()}
      >
        <div className={styles.header}>
          <div className={styles.headerText}>
            <span className={styles.eyebrow}>TOURNAMENT CONTROL</span>
            <h2 className={styles.title}>{state.name}</h2>
            <div className={styles.statsStrip}>
              <span>{state.participants.length} PLAYERS</span>
              <span>
                {doneMatchesCount}/{playableMatches.length} MATCHES DONE
              </span>
              <span>{state.drawSeedCode}</span>
            </div>
          </div>
          <button
            type="button"
            className={styles.closeBtn}
            aria-label="Close manage drawer"
            onClick={onClose}
          >
            <IconClose size={15} />
          </button>
        </div>

        {/* 5-column equal grid — NEVER clips or overflows on phone */}
        <div className={styles.tabGrid} role="tablist" aria-label="Manage sections">
          {tabs.map((t) => (
            <button
              key={t.id}
              type="button"
              role="tab"
              aria-selected={tab === t.id}
              className={`${styles.tabBtn} ${tab === t.id ? styles.tabActive : ''}`}
              onClick={() => setTab(t.id)}
            >
              {t.icon}
              <span>{t.label}</span>
            </button>
          ))}
        </div>

        <div className={styles.body}>
          {/* MATCHES TAB */}
          {tab === 'matches' && (
            <div className={styles.section}>
              <div className={styles.filterGrid}>
                {(['all', 'ready', 'live', 'done'] as const).map((f) => (
                  <button
                    key={f}
                    type="button"
                    className={`${styles.chipBtn} ${
                      matchFilter === f ? styles.chipActive : ''
                    }`}
                    onClick={() => setMatchFilter(f)}
                  >
                    {f.toUpperCase()}
                  </button>
                ))}
              </div>

              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search match or player..."
                className={styles.input}
                aria-label="Search matches"
              />

              <div className={styles.list}>
                {filteredMatches.map((m) => {
                  const p1 = m.p1 ? participantsById.get(m.p1) : null;
                  const p2 = m.p2 ? participantsById.get(m.p2) : null;
                  return (
                    <button
                      key={m.id}
                      type="button"
                      className={`${styles.matchRow} ${
                        m.status === 'ready'
                          ? styles.matchRowReady
                          : m.status === 'done'
                            ? styles.matchRowDone
                            : ''
                      }`}
                      onClick={() => onSelectMatch(m)}
                    >
                      <span className={styles.matchId}>M{m.matchNumber}</span>
                      <span className={styles.matchLabel}>
                        <strong className={m.winnerId === m.p1 ? styles.winText : ''}>
                          {p1?.name ?? 'TBD'}
                        </strong>
                        <span className={styles.vsSep}>vs</span>
                        <strong className={m.winnerId === m.p2 ? styles.winText : ''}>
                          {p2?.name ?? 'TBD'}
                        </strong>
                      </span>
                      <span
                        className={`${styles.statusBadge} ${
                          styles[`st_${m.status}`] ?? ''
                        }`}
                      >
                        {m.status.toUpperCase()}
                      </span>
                    </button>
                  );
                })}
                {filteredMatches.length === 0 && (
                  <p className={styles.emptyText}>No matches match this filter.</p>
                )}
              </div>
            </div>
          )}

          {/* PLAYERS & MY BRACKETS TAB */}
          {tab === 'players' && (
            <div className={styles.section}>
              <div className={styles.subTitle}>
                PARTICIPANTS ({state.participants.length}) — RENAME SAFE POST-START
              </div>
              <div className={styles.list}>
                {state.participants.map((p) => {
                  const status =
                    championId === p.id
                      ? 'CHAMP'
                      : eliminatedIds.has(p.id)
                        ? 'OUT'
                        : 'IN';
                  const isEditing = editingPlayerId === p.id;
                  return (
                    <div key={p.id} className={styles.playerRow}>
                      <span className={styles.seedCol}>#{p.seed}</span>
                      {isEditing ? (
                        <input
                          type="text"
                          value={editDraft}
                          autoFocus
                          className={styles.inlineEdit}
                          onChange={(e) => setEditDraft(e.target.value)}
                          onBlur={() => {
                            if (editDraft.trim()) onReplacePlayerName(p.id, editDraft);
                            setEditingPlayerId(null);
                          }}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') {
                              if (editDraft.trim()) onReplacePlayerName(p.id, editDraft);
                              setEditingPlayerId(null);
                            } else if (e.key === 'Escape') {
                              setEditingPlayerId(null);
                            }
                          }}
                        />
                      ) : (
                        <span className={styles.playerNameCol}>{p.name}</span>
                      )}

                      <span
                        className={`${styles.pStatus} ${
                          status === 'CHAMP'
                            ? styles.pChamp
                            : status === 'OUT'
                              ? styles.pOut
                              : styles.pActive
                        }`}
                      >
                        {status}
                      </span>

                      {!isViewerMode && !isEditing && (
                        <button
                          type="button"
                          className={styles.miniBtn}
                          onClick={() => {
                            setEditingPlayerId(p.id);
                            setEditDraft(p.name);
                          }}
                        >
                          Edit
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>

              <div className={styles.subTitle}>SAVED BRACKETS ({tournaments.length})</div>
              <div className={styles.bracketActions}>
                <button
                  type="button"
                  className={styles.primaryBtn}
                  onClick={onCreateBracket}
                >
                  + New Bracket
                </button>
                <button
                  type="button"
                  className={styles.secondaryBtn}
                  onClick={onDuplicateBracket}
                >
                  Duplicate
                </button>
              </div>
              <div className={styles.list}>
                {tournaments.map((t) => (
                  <div
                    key={t.id}
                    className={`${styles.bracketItem} ${
                      t.id === state.id ? styles.bracketItemActive : ''
                    }`}
                  >
                    <button
                      type="button"
                      className={styles.bracketSelectBtn}
                      onClick={() => onSelectBracket(t.id)}
                    >
                      <strong>{t.name}</strong>
                      <span>
                        {t.participants.length} players · {t.settings.format.replace('_', ' ')}
                      </span>
                    </button>
                    {tournaments.length > 1 && (
                      <button
                        type="button"
                        className={styles.dangerMiniBtn}
                        aria-label={`Delete ${t.name}`}
                        onClick={() => onDeleteBracket(t.id)}
                      >
                        <IconClose size={12} />
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* STANDINGS / TABLE TAB */}
          {tab === 'standings' && (
            <div className={styles.section}>
              {state.settings.format === 'round_robin' ||
              state.settings.format === 'groups' ? (
                <StandingsTable
                  state={state}
                  isViewerMode={isViewerMode}
                  onSelectMatch={onSelectMatch}
                  onLaunchKnockout={onLaunchKnockout}
                />
              ) : (
                <div className={styles.podiumBox}>
                  <div className={styles.subTitle}>TOURNAMENT STANDING</div>
                  <div className={styles.podiumRow}>
                    <span className={styles.podiumLabel}>
                      <IconTrophy size={14} /> 1ST PLACE
                    </span>
                    <strong>
                      {championId
                        ? participantsById.get(championId)?.name ?? 'TBD'
                        : 'In progress'}
                    </strong>
                  </div>
                  <p className={styles.emptyText}>
                    Active players remaining:{' '}
                    <strong>{state.participants.length - eliminatedIds.size}</strong> of{' '}
                    {state.participants.length}
                  </p>
                </div>
              )}
            </div>
          )}

          {/* CONFIG / SETTINGS TAB */}
          {tab === 'settings' && (
            <div className={styles.section}>
              <div className={styles.settingBlock}>
                <span className={styles.subTitle}>SCORING MODE</span>
                <div className={styles.filterRow}>
                  <button
                    type="button"
                    className={`${styles.chipBtn} ${
                      state.settings.scoringMode === 'quick' ? styles.chipActive : ''
                    }`}
                    onClick={() => onUpdateSettings({ scoringMode: 'quick' })}
                  >
                    Quick Win (1-tap)
                  </button>
                  <button
                    type="button"
                    className={`${styles.chipBtn} ${
                      state.settings.scoringMode === 'scores' ? styles.chipActive : ''
                    }`}
                    onClick={() => onUpdateSettings({ scoringMode: 'scores' })}
                  >
                    Enter Scores
                  </button>
                </div>
              </div>

              <div className={styles.settingBlock}>
                <span className={styles.subTitle}>FINALS BEST-OF OVERRIDE</span>
                <div className={styles.filterRow}>
                  {([1, 3, 5, 7] as BestOfValue[]).map((bo) => (
                    <button
                      key={bo}
                      type="button"
                      className={`${styles.chipBtn} ${
                        finalsBo === bo ? styles.chipActive : ''
                      }`}
                      onClick={() =>
                        onUpdateSettings(
                          {
                            bestOfPerRound: {
                              ...state.settings.bestOfPerRound,
                              finals: bo,
                            },
                          },
                          !state.started,
                        )
                      }
                    >
                      Bo{bo}
                    </button>
                  ))}
                </div>
              </div>

              <div className={styles.settingBlock}>
                <span className={styles.subTitle}>AUDIO FEEDBACK</span>
                <button
                  type="button"
                  className={styles.secondaryBtn}
                  onClick={() => {
                    const nextMuted = soundEngine.toggleMute();
                    setMuted(nextMuted);
                  }}
                >
                  {muted ? <IconVolumeOff size={14} /> : <IconVolumeOn size={14} />}
                  <span>{muted ? 'Sound FX: OFF' : 'Sound FX: ON'}</span>
                </button>
              </div>

              <div className={styles.settingBlock}>
                <span className={styles.subTitle}>ANNOUNCEMENT HEADER / FOOTER</span>
                <input
                  type="text"
                  value={state.settings.announcementHeader}
                  placeholder="Optional top banner (e.g. NOVA BLAZE WEEKLY)"
                  className={styles.input}
                  onChange={(e) =>
                    onUpdateSettings({ announcementHeader: e.target.value })
                  }
                />
                <input
                  type="text"
                  value={state.settings.announcementFooter}
                  placeholder="Optional footer (e.g. Report scores to @Dice)"
                  className={styles.input}
                  onChange={(e) =>
                    onUpdateSettings({ announcementFooter: e.target.value })
                  }
                />
              </div>

              {!isViewerMode && (
                <div className={styles.dangerZone}>
                  <span className={styles.subTitle}>RESET CONTROLS</span>
                  {confirmReset ? (
                    <div className={styles.confirmBox}>
                      <span>
                        {confirmReset === 'scores'
                          ? 'Clear all match results and unlock draw? Players are kept.'
                          : 'Wipe all players and scores to start fresh?'}
                      </span>
                      <div className={styles.filterRow}>
                        <button
                          type="button"
                          className={styles.dangerBtn}
                          onClick={() => {
                            if (confirmReset === 'scores') onResetScoresOnly();
                            else onResetEverything();
                            setConfirmReset(null);
                          }}
                        >
                          Yes, confirm
                        </button>
                        <button
                          type="button"
                          className={styles.secondaryBtn}
                          onClick={() => setConfirmReset(null)}
                        >
                          Cancel
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className={styles.filterRow}>
                      <button
                        type="button"
                        className={styles.secondaryBtn}
                        onClick={() => setConfirmReset('scores')}
                      >
                        Reset Scores
                      </button>
                      <button
                        type="button"
                        className={styles.dangerBtn}
                        onClick={() => setConfirmReset('all')}
                      >
                        Reset All
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {/* LOG / HISTORY TAB */}
          {tab === 'history' && (
            <div className={styles.section}>
              {!isViewerMode && (
                <div className={styles.filterRow}>
                  <button
                    type="button"
                    className={styles.secondaryBtn}
                    disabled={!canUndo}
                    onClick={onUndo}
                  >
                    <IconUndo size={13} />
                    <span>Undo</span>
                  </button>
                  <button
                    type="button"
                    className={styles.secondaryBtn}
                    disabled={!canRedo}
                    onClick={onRedo}
                  >
                    <IconRedo size={13} />
                    <span>Redo</span>
                  </button>
                </div>
              )}

              <div className={styles.list}>
                {state.activityLog.map((entry) => (
                  <div key={entry.id} className={styles.historyRow}>
                    <span className={styles.historyLabel}>{entry.label}</span>
                    <span className={styles.historyTime}>
                      {new Date(entry.timestamp).toLocaleTimeString([], {
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </span>
                  </div>
                ))}
                {state.activityLog.length === 0 && (
                  <p className={styles.emptyText}>
                    No scored matches yet. Every winner update appears here with Undo support.
                  </p>
                )}
              </div>
            </div>
          )}
        </div>
      </aside>
    </div>
  );

  return typeof document !== 'undefined' ? createPortal(content, document.body) : content;
}
