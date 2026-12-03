export type TournamentFormat =
  | 'single_elim'
  | 'double_elim'
  | 'round_robin'
  | 'groups';
// TODO: Swiss format (stretch goal) — add 'swiss' pairing engine in a follow-up iteration.

export type DrawMode = 'random' | 'as_entered' | 'manual';
export type ScoringMode = 'quick' | 'scores';
export type DensityMode = 'comfortable' | 'compact';
export type BestOfValue = 1 | 3 | 5 | 7;
export type CopyFormat = 'chat' | 'plain' | 'markdown' | 'csv';

export type MatchLane = 'winners' | 'losers' | 'grand_final' | 'third_place' | 'group';

export type MatchStatus = 'pending' | 'ready' | 'live' | 'done' | 'bye';
export type MatchOutcomeNote = 'normal' | 'forfeit' | 'walkover' | 'dq';

export interface Participant {
  id: string;
  name: string;
  seed: number;
  pinnedSeed?: number;
  groupTag?: string;
  locked?: boolean;
  isDuplicate?: boolean;
  overLimit?: boolean;
}

export interface DuplicateInfo {
  normalizedKey: string;
  indices: number[];
  sampleName: string;
}

export interface ParseResult {
  names: Participant[];
  duplicates: DuplicateInfo[];
  overLimit: Participant[];
  warnings: string[];
  canSplitOnSpaces: boolean;
}

export interface FeederTarget {
  matchId: string;
  slot: 1 | 2;
}

export interface Match {
  id: string;
  lane: MatchLane;
  groupId?: string;
  round: number; // 0-based within lane
  index: number; // 0-based within round
  matchNumber: number; // 1-based global human-friendly match #
  p1: string | null; // Participant.id
  p2: string | null; // Participant.id
  score1: number;
  score2: number;
  bestOf: BestOfValue;
  winnerId: string | null;
  loserId: string | null;
  status: MatchStatus;
  outcomeNote?: MatchOutcomeNote;
  feedsInto?: FeederTarget;
  loserFeedsInto?: FeederTarget;
  isGrandFinalReset?: boolean;
  locked?: boolean;
}

export interface GroupDefinition {
  id: string;
  name: string;
  participantIds: string[];
}

export interface StandingRow {
  participantId: string;
  name: string;
  seed: number;
  groupId?: string;
  played: number;
  wins: number;
  losses: number;
  scoreFor: number;
  scoreAgainst: number;
  scoreDiff: number;
  tied: boolean;
  rank: number;
}

export interface HistoryEntry {
  id: string;
  timestamp: number;
  label: string;
}

export interface TournamentSettings {
  format: TournamentFormat;
  bestOfDefault: BestOfValue;
  bestOfPerRound: Record<string, BestOfValue>; // e.g. "winners:0", "finals"
  thirdPlaceMatch: boolean;
  grandFinalReset: boolean;
  drawMode: DrawMode;
  scoringMode: ScoringMode;
  density: DensityMode;
  copyFormat: CopyFormat;
  groupSize: number; // 4..6
  groupAdvanceCount: 1 | 2;
  announcementHeader: string;
  announcementFooter: string;
}

export interface TournamentState {
  id: string;
  name: string;
  game: string;
  createdAt: number;
  updatedAt: number;
  started: boolean;
  drawSeedCode: string;
  participants: Participant[];
  groups: GroupDefinition[];
  knockoutStarted: boolean; // for two-stage groups -> knockout
  matches: Match[];
  settings: TournamentSettings;
  activityLog: HistoryEntry[];
}

export interface MatchRect {
  matchId: string;
  lane: MatchLane;
  round: number;
  index: number;
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface ConnectorLine {
  id: string;
  fromMatchId: string;
  toMatchId: string;
  lane: MatchLane;
  path: string;
  active: boolean; // winner has advanced along this connector
  winnerId: string | null;
}

export interface RoundHeaderLayout {
  key: string;
  lane: MatchLane;
  round: number;
  label: string;
  x: number;
  y: number;
  w: number;
  total: number;
  done: number;
}

export interface LaneHeaderLayout {
  lane: MatchLane;
  label: string;
  x: number;
  y: number;
}

export interface ChampionNodeLayout {
  x: number;
  y: number;
  w: number;
  h: number;
  championId: string | null;
  connectorPath?: string;
}

export interface BracketLayout {
  width: number;
  height: number;
  rects: MatchRect[];
  rectById: Record<string, MatchRect>;
  connectors: ConnectorLine[];
  roundHeaders: RoundHeaderLayout[];
  laneHeaders: LaneHeaderLayout[];
  championNode: ChampionNodeLayout | null;
}
