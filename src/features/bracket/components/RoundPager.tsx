import { useMemo, useRef, useState } from 'react';
import type { AnnouncementKind, AnnouncementOptions } from '../engine/announcements';
import { getElimRoundLabel } from '../engine/singleElim';
import { truncateDisplayName } from '../engine/parseParticipants';
import type { Match, MatchLane, Participant, TournamentState } from '../engine/types';
import { IconCopy, IconExpand, IconSwords } from './BracketIcons';
import styles from './PhoneBracket.module.css';

interface RoundGroup {
  key: string;
  lane: MatchLane;
  round: number;
  shortLabel: string;
  fullLabel: string;
  matches: Match[];
  hasReady: boolean;
  doneCount: number;
  playableCount: number;
}

interface RoundPagerProps {
  state: TournamentState;
  onSelectMatch: (match: Match) => void;
  onCopy: (kind: AnnouncementKind, options?: AnnouncementOptions) => void;
  onOpenFullBracket: () => void;
}

function shortPillLabel(lane: MatchLane, round: number, totalW: number, totalL: number): string {
  if (lane === 'grand_final') return round === 1 ? 'GF2' : 'GF';
  if (lane === 'third_place') return '3RD';
  if (lane === 'group') return `R${round + 1}`;
  if (lane === 'losers') return round === totalL - 1 ? 'LF' : `L${round + 1}`;
  const rem = totalW - 1 - round;
  if (rem === 0) return 'F';
  if (rem === 1) return 'SF';
  if (rem === 2) return 'QF';
  return `R${round + 1}`;
}

export function RoundPager({
  state,
  onSelectMatch,
  onCopy,
  onOpenFullBracket,
}: RoundPagerProps) {
  const scrollerRef = useRef<HTMLDivElement | null>(null);
  const [activeIdx, setActiveIdx] = useState(0);

  const participantsById = useMemo(
    () => new Map(state.participants.map((p) => [p.id, p])),
    [state.participants],
  );

  const matchesById = useMemo(
    () => new Map(state.matches.map((m) => [m.id, m])),
    [state.matches],
  );

  const rounds: RoundGroup[] = useMemo(() => {
    const groups: RoundGroup[] = [];
    const wMatches = state.matches.filter((m) => m.lane === 'winners');
    const lMatches = state.matches.filter((m) => m.lane === 'losers');
    const gfMatches = state.matches.filter((m) => m.lane === 'grand_final');
    const thirdMatches = state.matches.filter((m) => m.lane === 'third_place');
    const gMatches = state.matches.filter((m) => m.lane === 'group');

    const totalW =
      wMatches.length > 0 ? Math.max(...wMatches.map((m) => m.round)) + 1 : 0;
    const totalL =
      lMatches.length > 0 ? Math.max(...lMatches.map((m) => m.round)) + 1 : 0;

    const pushLane = (lane: MatchLane, list: Match[]) => {
      const roundNums = Array.from(new Set(list.map((m) => m.round))).sort(
        (a, b) => a - b,
      );
      for (const r of roundNums) {
        const ms = list
          .filter((m) => m.round === r)
          .sort((a, b) => a.index - b.index);
        const playable = ms.filter((m) => m.status !== 'bye');
        const done = playable.filter((m) => m.status === 'done').length;
        const hasReady = ms.some((m) => m.status === 'ready' || m.status === 'live');
        const fullLabel =
          lane === 'grand_final'
            ? r === 1
              ? 'GRAND FINAL RESET'
              : 'GRAND FINAL'
            : lane === 'third_place'
              ? '3RD PLACE MATCH'
              : lane === 'losers'
                ? r === totalL - 1
                  ? 'LOSERS FINAL'
                  : `LOSERS ROUND ${r + 1}`
                : lane === 'group'
                  ? `ROUND ${r + 1}`
                  : state.settings.format === 'double_elim'
                    ? r === totalW - 1
                      ? 'WINNERS FINAL'
                      : `WINNERS ROUND ${r + 1}`
                    : getElimRoundLabel(r, totalW);

        groups.push({
          key: `${lane}-${r}`,
          lane,
          round: r,
          shortLabel: shortPillLabel(lane, r, totalW, totalL),
          fullLabel,
          matches: ms,
          hasReady,
          doneCount: done,
          playableCount: playable.length,
        });
      }
    };

    if (wMatches.length > 0) pushLane('winners', wMatches);
    if (thirdMatches.length > 0) pushLane('third_place', thirdMatches);
    if (lMatches.length > 0) pushLane('losers', lMatches);
    if (gfMatches.length > 0) pushLane('grand_final', gfMatches);
    if (wMatches.length === 0 && gMatches.length > 0) pushLane('group', gMatches);

    return groups;
  }, [state.matches, state.settings.format]);

  const safeIdx = Math.min(activeIdx, Math.max(0, rounds.length - 1));

  const scrollToRound = (idx: number) => {
    setActiveIdx(idx);
    const el = scrollerRef.current;
    if (!el) return;
    const child = el.children[idx] as HTMLElement | undefined;
    if (child && typeof child.scrollIntoView === 'function') {
      child.scrollIntoView({ behavior: 'smooth', inline: 'start', block: 'nearest' });
    }
  };

  const handleScroll = () => {
    const el = scrollerRef.current;
    if (!el || el.clientWidth <= 0) return;
    const idx = Math.round(el.scrollLeft / el.clientWidth);
    if (idx !== activeIdx && idx >= 0 && idx < rounds.length) {
      setActiveIdx(idx);
    }
  };

  const getNextHint = (m: Match): string => {
    if (!m.feedsInto) {
      if (m.lane === 'third_place') return 'Winner takes 3rd place';
      return 'Winner claims the championship';
    }
    const target = matchesById.get(m.feedsInto.matchId);
    if (!target) return '';
    return `Winner advances to Match ${target.matchNumber}`;
  };

  return (
    <div className={styles.pagerWrap}>
      <div className={styles.pagerTopBar}>
        <div className={styles.pillRow} role="tablist" aria-label="Tournament rounds">
          {rounds.map((rg, idx) => (
            <button
              key={rg.key}
              type="button"
              role="tab"
              aria-selected={safeIdx === idx}
              className={`${styles.roundPill} ${
                safeIdx === idx ? styles.roundPillActive : ''
              }`}
              onClick={() => scrollToRound(idx)}
            >
              <span>{rg.shortLabel}</span>
              {rg.hasReady && <span className={styles.readyDot} aria-hidden="true" />}
            </button>
          ))}
        </div>

        <button
          type="button"
          className={styles.fullBracketBtn}
          onClick={onOpenFullBracket}
        >
          <IconExpand size={13} />
          <span>See full bracket</span>
        </button>
      </div>

      <div
        ref={scrollerRef}
        className={styles.swipeTrack}
        onScroll={handleScroll}
      >
        {rounds.map((rg) => (
          <section
            key={rg.key}
            className={styles.roundSlide}
            aria-label={rg.fullLabel}
          >
            <div className={styles.slideHeader}>
              <div>
                <h2 className={styles.slideTitle}>{rg.fullLabel}</h2>
                <span className={styles.slideCount}>
                  {rg.doneCount} of {rg.playableCount} completed
                </span>
              </div>
              <button
                type="button"
                className={styles.copyRoundBtn}
                onClick={() =>
                  onCopy('round_matchups', { lane: rg.lane, round: rg.round })
                }
              >
                <IconCopy size={12} />
                <span>Copy round</span>
              </button>
            </div>

            <div className={styles.cardList}>
              {rg.matches.map((m) => {
                const p1: Participant | null = m.p1
                  ? participantsById.get(m.p1) ?? null
                  : null;
                const p2: Participant | null = m.p2
                  ? participantsById.get(m.p2) ?? null
                  : null;

                if (m.status === 'bye') {
                  const adv = p1 ?? p2;
                  return (
                    <div key={m.id} className={styles.phoneByeCard}>
                      <span className={styles.phoneMatchNum}>M{m.matchNumber}</span>
                      <span className={styles.phoneByeText}>
                        <strong>{adv?.name ?? 'TBD'}</strong> advances (BYE)
                      </span>
                    </div>
                  );
                }

                const p1Won = m.status === 'done' && m.winnerId === m.p1;
                const p2Won = m.status === 'done' && m.winnerId === m.p2;
                const p1Lost = m.status === 'done' && m.loserId === m.p1;
                const p2Lost = m.status === 'done' && m.loserId === m.p2;

                return (
                  <div
                    key={m.id}
                    className={`${styles.phoneCard} ${
                      m.status === 'live'
                        ? styles.phoneCardLive
                        : m.status === 'ready'
                          ? styles.phoneCardReady
                          : ''
                    }`}
                  >
                    <button
                      type="button"
                      className={styles.phoneCardBtn}
                      onClick={() => onSelectMatch(m)}
                    >
                      <div className={styles.phoneCardMeta}>
                        <span className={styles.phoneMatchNum}>
                          M{m.matchNumber}
                          {m.bestOf > 1 ? ` · Bo${m.bestOf}` : ''}
                        </span>
                        <span className={styles.phoneStatus}>
                          {m.status === 'live'
                            ? 'LIVE'
                            : m.status === 'ready'
                              ? 'TAP TO SCORE'
                              : m.status === 'done'
                                ? 'DONE'
                                : 'WAITING'}
                        </span>
                      </div>

                      <div className={styles.phoneRow}>
                        <span
                          className={`${styles.phoneName} ${
                            p1Won ? styles.phoneWinner : p1Lost ? styles.phoneLoser : ''
                          }`}
                        >
                          {p1 ? `#${p1.seed} ${truncateDisplayName(p1.name, 22)}` : 'TBD'}
                        </span>
                        <span className={styles.phoneScore}>
                          {m.status === 'done' || m.status === 'live' ? m.score1 : ''}
                        </span>
                      </div>

                      <div className={styles.phoneRow}>
                        <span
                          className={`${styles.phoneName} ${
                            p2Won ? styles.phoneWinner : p2Lost ? styles.phoneLoser : ''
                          }`}
                        >
                          {p2 ? `#${p2.seed} ${truncateDisplayName(p2.name, 22)}` : 'TBD'}
                        </span>
                        <span className={styles.phoneScore}>
                          {m.status === 'done' || m.status === 'live' ? m.score2 : ''}
                        </span>
                      </div>
                    </button>

                    <div className={styles.phoneCardFoot}>
                      <span className={styles.flowHint}>{getNextHint(m)}</span>
                      {m.p1 && m.p2 && (
                        <button
                          type="button"
                          className={styles.phonePingBtn}
                          aria-label={`Copy match ${m.matchNumber} ping`}
                          onClick={() => onCopy('single_match', { matchId: m.id })}
                        >
                          <IconSwords size={11} />
                          <span>Ping</span>
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        ))}
      </div>
    </div>
  );
}
