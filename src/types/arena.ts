export type UserRole =
  | 'WATCHER'
  | 'MEMBER'
  | 'VOLUNTEER'
  | 'MODERATOR'
  | 'STAFF'
  | 'ADMIN'
  | 'DEV'
  | 'OWNER'
  | 'FOUNDER';

export type AccountLinkStatus =
  | 'UNLINKED'
  | 'LINKED'
  | 'VERIFIED'
  | 'RESTRICTED'
  | 'SUSPENDED';

export type RewardCurrency = 'PIPS' | 'COINS';

export type ClaimLifecycleStatus =
  | 'ELIGIBLE'
  | 'CLAIM_REQUESTED'
  | 'APPROVED'
  | 'DELIVERED'
  | 'REJECTED'
  | 'EXPIRED'
  | 'CANCELLED';

export type FrameStyleId = 'SOLID' | 'DOUBLE' | 'TECH';

export interface FrameColorOption {
  id: string;
  name: string;
  hex: string;
}

export interface AvatarFrameConfig {
  style: FrameStyleId;
  color: string;
}

export interface UserProfile {
  id: string;
  username: string;
  /** Null for unlinked Watchers (visually rendered as ∞). */
  level: number | null;
  levelProgress: number;
  xpCurrent: number;
  xpNext: number;
  role: UserRole;
  rankTitle: RankTierName | 'Unranked';
  accountStatus: AccountLinkStatus;
  platoHandle?: string;
  avatarAlt: string;
  appliedFrame: AvatarFrameConfig;
  coins: number;
  pips: number;
  isPlaceholder?: boolean;
}

export type EventStatus = 'LIVE' | 'UPCOMING' | 'COMING SOON' | 'OVER';

export type EventCategory = 'bday' | 'themed';

export type EventEmblemType = 'crosshair' | 'diamonds' | 'combo' | 'bolt';

export interface BannerSlide {
  id: string;
  tag: string;
  titlePrimary: string;
  titleAccent: string;
  subtitle: string;
  ctaLabel: string;
  ctaAction: 'tournaments' | 'register' | 'coming_soon';
  eventId?: string;
  statLabel: string;
  statValue: string;
  emblem: EventEmblemType;
}

export interface AboutInfo {
  sectionTitle: string;
  headline: string;
  lineOne: string;
  lineTwo: string;
  ctaLabel: string;
}

export interface ArenaEvent {
  id: string;
  title: string;
  schedule: string;
  date: string;
  timings: string;
  duration: string;
  prizePool: string;
  prizeBreakdown: string[];
  theme?: string;
  requirements: string;
  about: string;
  highlights: string[];
  category: EventCategory;
  status: EventStatus;
  image?: string;
  slotsLeft: number | null;
  slotsTotal: number;
  slotsFilledRatio: number;
  statusNote: string;
  ctaLabel: string;
  emblem: EventEmblemType;
  phoneHomeEmblem?: EventEmblemType;
  registered: boolean;
}

export interface ArenaUpdate {
  id: string;
  badge: string;
  title: string;
  subtitle: string;
  destinationRoute?: string;
}

export type RankTierName =
  | 'APEX'
  | 'COMMANDER'
  | 'SENTINEL'
  | 'VANGUARD'
  | 'OPERATIVE'
  | 'INITIATE'
  | 'RECRUIT';

export interface LeaderboardEntry {
  rank: number;
  rankLabel: string;
  playerName: string;
  level: number;
  points: number;
  rankTitle: RankTierName;
  messages?: number;
  isTopThree: boolean;
  isFirst: boolean;
}

export type QuickLinkIconType =
  | 'plato'
  | 'instagram'
  | 'discord'
  | 'youtube'
  | 'leaderboard'
  | 'rules'
  | 'support';

export interface QuickLinkItem {
  id: string;
  label: string;
  icon: QuickLinkIconType;
  destination:
    | { type: 'route'; path: string }
    | { type: 'external'; url: string }
    | { type: 'anchor'; anchorId: string }
    | { type: 'coming_soon'; featureName: string };
}

export interface CurrentTournament {
  id: string;
  name: string;
  subtitle: string;
  status: EventStatus;
  roundLabel: string;
  prizePool: number;
  squadsCount: number;
  nextMatchSeconds: number;
  progressPercent: number;
  completedSegments: number;
  totalSegments: number;
}

export interface BracketData {
  provider: string;
  description: string;
  statusText: string;
  ctaLabel: string;
  round1: [string, string, string, string];
  semifinals: [string, string];
  championLabel: string;
}

export interface RewardItem {
  id: string;
  kind: 'bonus' | 'placement';
  eyebrow: string;
  amountLabel: string;
  coins: number;
  description: string;
  expiryText?: string;
  rankBadge?: string;
  claimed: boolean;
  linkedClaimId?: string;
}

export interface PodiumWinner {
  place: 1 | 2 | 3;
  placeLabel: string;
  initial: string;
  teamName: string;
  prizeLabel: string;
  accentColor: string;
}

export type ClaimStatus = 'CLAIMED' | 'PENDING';

export interface ClaimRecord {
  id: string;
  placeLabel: string;
  teamName: string;
  coins: number;
  status: ClaimStatus;
  claimableByUser?: boolean;
  ticketCode?: string;
}

export interface ClaimTicket {
  id: string;
  entitlementId?: string;
  ticketCode: string;
  sourceLabel: string;
  amount: number;
  currency: RewardCurrency;
  holder: string;
  createdAt: string;
  expiresAtIso?: string;
  expiresLabel: string;
  status: ClaimLifecycleStatus;
}

export interface RewardEntitlement {
  id: string;
  sourceLabel: string;
  amount: number;
  currency: RewardCurrency;
  claimHost?: string;
  status: ClaimLifecycleStatus;
  expiresAtIso?: string;
  ticketCode?: string;
}

export interface WalletState {
  coinsBalance: number;
  pipsBalance: number;
  /** Backwards-compatible alias for coinsBalance */
  balance: number;
  pendingCoins: number;
  pendingPips: number;
  pendingAmount: number;
  totalEarnedCoins: number;
  totalEarnedPips: number;
  totalWon: number;
  deliveredCoins: number;
  deliveredPips: number;
  entitlements: RewardEntitlement[];
  tickets: ClaimTicket[];
}

export interface WinnersData {
  subtitle: string;
  podium: PodiumWinner[];
  claims: ClaimRecord[];
}

export interface SpinSegment {
  index: number;
  label: string;
  coins: number;
  isTryAgain: boolean;
  fill: string;
  textColor: string;
}

export interface SpinState {
  segments: SpinSegment[];
  hasSpunToday: boolean;
  lastResultIndex: number | null;
  statusMessage: string;
}

export interface SpinWinRecord {
  id: string;
  winner: string;
  prizeLabel: string;
  timestamp: string;
}

export interface SpinWheelState {
  entries: string[];
  allowRepeatWinners: boolean;
  prizeLabel: string;
  history: SpinWinRecord[];
}

export interface ContestEntry {
  id: string;
  playerName: string;
  caption?: string;
  votes: number;
  accentColor: string;
  avatarAlt: string;
  imageUrl?: string;
  isJudgePick?: boolean;
  isUserSubmission?: boolean;
  submittedAt?: string;
}

export interface ProfileSubmissionInput {
  playerName: string;
  caption: string;
  imageUrl: string;
  accentColor: string;
}

export interface ProfileContestData {
  description: string;
  prizeLabel: string;
  /** Uploads & likes are only open while a community contest is live. */
  isOpen: boolean;
  entries: ContestEntry[];
  votedEntryId: string | null;
  userEntered: boolean;
}

export interface SponsorItem {
  id: string;
  name: string;
  subtitle?: string;
  tier: 'title' | 'partner';
}

export type ZenoCommandCategory =
  | 'CORE'
  | 'ROMANCE'
  | 'FUN'
  | 'GAMES'
  | 'STICKERS'
  | 'STAFF'
  | 'HOLD';

export type ZenoCommandStatus = 'LIVE' | 'NEW' | 'STAFF' | 'HOLD';

export type ZenoHoldGroup = 'REWORK' | 'SOCIAL' | 'TOURNEY';

export interface ZenoCommandItem {
  id: string;
  command: string;
  aliases?: string[];
  category: ZenoCommandCategory;
  status: ZenoCommandStatus;
  scope: string;
  description: string;
  holdGroup?: ZenoHoldGroup;
}

export interface ZenoGameItem {
  id: string;
  code: string;
  name: string;
  command: string;
  status: 'LIVE' | 'HOLD';
  bankTag: string;
  mode: 'SOLO / GROUP' | 'GROUP' | 'REWORK';
  description: string;
}

export interface ZenoFeatureCard {
  id: string;
  eyebrow: string;
  title: string;
  description: string;
  highlights: string[];
  accent: 'green' | 'gold' | 'purple';
}

export interface ZenoRankTier {
  minLevel: number;
  title: string;
}

export interface ZenoRoadmapItem {
  phase: string;
  module: string;
  status: 'LIVE' | 'ROLLING OUT' | 'ON HOLD';
  scope: string;
}

export interface ZenoData {
  version: string;
  codename: string;
  architect: string;
  bannerTag: string;
  bannerTitlePrimary: string;
  bannerTitleAccent: string;
  bannerSubtitle: string;
  aboutHeadline: string;
  aboutLineOne: string;
  aboutLineTwo: string;
  stats: Array<{ label: string; value: string; accent?: boolean }>;
  patchHighlights: string[];
  commands: ZenoCommandItem[];
  games: ZenoGameItem[];
  stickerNative: string[];
  stickerLegacy: string[];
  features: ZenoFeatureCard[];
  rankTiers: ZenoRankTier[];
  roadmap: ZenoRoadmapItem[];
}

export type StaffTierId =
  | 'FOUNDER'
  | 'OWNER'
  | 'ADMIN'
  | 'MOD'
  | 'VOLUNTEER'
  | 'DEV';

export interface StaffMember {
  id: string;
  handle: string;
  initials: string;
  tier: StaffTierId;
  roleLabel: string;
  extraTags?: string[];
  bio?: string;
}

export interface StaffTierGroup {
  id: StaffTierId;
  title: string;
  subtitle: string;
  members: StaffMember[];
}

export type CommunityFormType = 'staff' | 'sponsor' | 'suggestion' | 'support';

export interface CommunityFormSubmission {
  type: CommunityFormType;
  platoUsername: string;
  contact: string;
  selection: string;
  details: string;
}

export interface CommunityFormReceipt {
  ticketId: string;
  type: CommunityFormType;
  submittedAt: string;
}

export interface AboutPageData {
  bannerTag: string;
  titlePrimary: string;
  titleAccent: string;
  subtitle: string;
  storyLead: string;
  storyBody?: string;
  highlights: Array<{ label: string; value: string; accent?: boolean }>;
  pillars: Array<{ code: string; title: string; description: string }>;
  staffGroups: StaffTierGroup[];
}

export interface RuleItem {
  code: string;
  title: string;
  description: string;
  penalty?: string;
}

export interface RuleSection {
  id: string;
  eyebrow: string;
  title: string;
  accent: 'green' | 'gold' | 'purple';
  rules: RuleItem[];
}

export interface RulesPageData {
  bannerTag: string;
  titlePrimary: string;
  titleAccent: string;
  subtitle: string;
  highlights: Array<{ label: string; value: string; accent?: boolean }>;
  sections: RuleSection[];
}

export interface FaqItem {
  id: string;
  tag: string;
  question: string;
  answer: string;
}

export interface ArenaSnapshot {
  brandName: string;
  brandSubtitle: string;
  playersJoined: number;
  currentUser: UserProfile;
  bannerSlides: BannerSlide[];
  about: AboutInfo;
  events: ArenaEvent[];
  updates: ArenaUpdate[];
  leaderboard: LeaderboardEntry[];
  fullLeaderboard: LeaderboardEntry[];
  joinedLeaderboard: boolean;
  faqs: FaqItem[];
  quickLinks: QuickLinkItem[];
  currentTournament: CurrentTournament;
  bracket: BracketData;
  rewards: RewardItem[];
  wallet: WalletState;
  winners: WinnersData;
  spin: SpinState;
  spinWheel: SpinWheelState;
  profileContest: ProfileContestData;
  frameStyles: FrameStyleId[];
  frameColors: FrameColorOption[];
  sponsors: SponsorItem[];
  zeno: ZenoData;
  aboutPage: AboutPageData;
  rulesPage: RulesPageData;
}

export interface SpinResult {
  segmentIndex: number;
  segment: SpinSegment;
  statusMessage: string;
}
