import { createSeedSnapshot } from '../data/seedData';
import type {
  ArenaSnapshot,
  AvatarFrameConfig,
  ClaimTicket,
  CommunityFormReceipt,
  CommunityFormSubmission,
  ProfileSubmissionInput,
  SpinResult,
  UserRole,
} from '../types/arena';

/**
 * Single service boundary for all Nova Blaze community data and mutations.
 * Phase 2 replaces MockArenaService with an HTTP client talking to Spring Boot
 * without requiring changes to UI components.
 */
export interface ArenaService {
  getSnapshot(): Promise<ArenaSnapshot>;
  registerForEvent(eventId: string): Promise<ArenaSnapshot>;
  joinLeaderboard(): Promise<ArenaSnapshot>;
  claimReward(rewardId: string): Promise<ArenaSnapshot>;
  generateClaimTicket(
    sourceLabel: string,
    amount: number,
    claimRowId?: string,
  ): Promise<{ snapshot: ArenaSnapshot; ticket: ClaimTicket }>;
  spinDailyWheel(forcedIndex?: number): Promise<{ snapshot: ArenaSnapshot; result: SpinResult }>;
  updateSpinEntries(entries: string[]): Promise<ArenaSnapshot>;
  setSpinRepeatMode(allowRepeat: boolean): Promise<ArenaSnapshot>;
  setSpinPrizeLabel(label: string): Promise<ArenaSnapshot>;
  recordSpinWinner(winner: string): Promise<ArenaSnapshot>;
  clearSpinHistory(): Promise<ArenaSnapshot>;
  voteProfileContest(entryId: string): Promise<ArenaSnapshot>;
  enterProfileContest(): Promise<ArenaSnapshot>;
  submitProfileEntry(input: ProfileSubmissionInput): Promise<ArenaSnapshot>;
  applyAvatarFrame(frame: AvatarFrameConfig): Promise<ArenaSnapshot>;
  submitCommunityForm(submission: CommunityFormSubmission): Promise<CommunityFormReceipt>;
  setUserRolePreview?(role: UserRole): Promise<ArenaSnapshot>;
}

function cloneSnapshot(data: ArenaSnapshot): ArenaSnapshot {
  return structuredClone(data);
}

export class MockArenaService implements ArenaService {
  private state: ArenaSnapshot;
  private formCounter = 100;
  private ticketCounter = 400;
  private submissions: Array<CommunityFormSubmission & CommunityFormReceipt> = [];

  constructor(initialState?: ArenaSnapshot) {
    this.state = initialState ? cloneSnapshot(initialState) : createSeedSnapshot();
  }

  async getSnapshot(): Promise<ArenaSnapshot> {
    return cloneSnapshot(this.state);
  }

  async registerForEvent(eventId: string): Promise<ArenaSnapshot> {
    const ev = this.state.events.find((item) => item.id === eventId);
    if (!ev || ev.status === 'OVER' || ev.registered) {
      return cloneSnapshot(this.state);
    }
    ev.registered = true;
    if (ev.slotsLeft !== null && ev.slotsLeft > 0) {
      ev.slotsLeft -= 1;
      ev.statusNote = `${ev.slotsLeft} SLOTS LEFT`;
      ev.slotsFilledRatio = Math.min(
        1,
        (ev.slotsTotal - ev.slotsLeft) / Math.max(1, ev.slotsTotal),
      );
      const slide = this.state.bannerSlides.find((s) => s.eventId === eventId);
      if (slide) {
        slide.statValue = String(ev.slotsLeft);
      }
    }
    return cloneSnapshot(this.state);
  }

  async joinLeaderboard(): Promise<ArenaSnapshot> {
    if (this.state.joinedLeaderboard) {
      return cloneSnapshot(this.state);
    }
    this.state.joinedLeaderboard = true;
    this.state.playersJoined += 1;
    return cloneSnapshot(this.state);
  }

  async claimReward(rewardId: string): Promise<ArenaSnapshot> {
    const reward = this.state.rewards.find((r) => r.id === rewardId);
    if (!reward || reward.claimed) {
      return cloneSnapshot(this.state);
    }
    reward.claimed = true;
    this.state.currentUser.coins += reward.coins;

    if (reward.linkedClaimId) {
      const claimRow = this.state.winners.claims.find(
        (c) => c.id === reward.linkedClaimId,
      );
      if (claimRow) {
        claimRow.status = 'CLAIMED';
      }
    }
    return cloneSnapshot(this.state);
  }

  async generateClaimTicket(
    sourceLabel: string,
    amount: number,
    claimRowId?: string,
  ): Promise<{ snapshot: ArenaSnapshot; ticket: ClaimTicket }> {
    this.ticketCounter += 1;
    const ticketCode = `NB-CLM-${this.ticketCounter}`;

    const ticket: ClaimTicket = {
      id: `tkt-${this.ticketCounter}`,
      ticketCode,
      sourceLabel,
      amount,
      holder: `@${this.state.currentUser.username}`,
      createdAt: new Date().toLocaleTimeString([], {
        hour: '2-digit',
        minute: '2-digit',
      }),
      expiresLabel: '48H CLAIM WINDOW',
      status: 'ACTIVE',
    };

    this.state.wallet.tickets.unshift(ticket);

    if (claimRowId) {
      const row = this.state.winners.claims.find((c) => c.id === claimRowId);
      if (row && row.status !== 'CLAIMED') {
        row.status = 'CLAIMED';
        row.ticketCode = ticketCode;
        this.state.wallet.pendingAmount = Math.max(
          0,
          this.state.wallet.pendingAmount - row.coins,
        );
        this.state.wallet.balance += row.coins;
        this.state.currentUser.coins = this.state.wallet.balance;
      }
    }

    return {
      snapshot: cloneSnapshot(this.state),
      ticket,
    };
  }

  async updateSpinEntries(entries: string[]): Promise<ArenaSnapshot> {
    this.state.spinWheel.entries = entries
      .map((name) => name.trim())
      .filter((name) => name.length > 0);
    return cloneSnapshot(this.state);
  }

  async setSpinRepeatMode(allowRepeat: boolean): Promise<ArenaSnapshot> {
    this.state.spinWheel.allowRepeatWinners = allowRepeat;
    return cloneSnapshot(this.state);
  }

  async setSpinPrizeLabel(label: string): Promise<ArenaSnapshot> {
    this.state.spinWheel.prizeLabel = label;
    return cloneSnapshot(this.state);
  }

  async recordSpinWinner(winner: string): Promise<ArenaSnapshot> {
    const clean = winner.trim();
    if (!clean) return cloneSnapshot(this.state);
    this.state.spinWheel.history.unshift({
      id: `win-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      winner: clean,
      prizeLabel: this.state.spinWheel.prizeLabel.trim() || 'LUCKY DRAW',
      timestamp: new Date().toLocaleTimeString([], {
        hour: '2-digit',
        minute: '2-digit',
      }),
    });
    if (!this.state.spinWheel.allowRepeatWinners) {
      const idx = this.state.spinWheel.entries.findIndex(
        (n) => n.toLowerCase() === clean.toLowerCase(),
      );
      if (idx !== -1) {
        this.state.spinWheel.entries.splice(idx, 1);
      }
    }
    return cloneSnapshot(this.state);
  }

  async clearSpinHistory(): Promise<ArenaSnapshot> {
    this.state.spinWheel.history = [];
    return cloneSnapshot(this.state);
  }

  async spinDailyWheel(
    forcedIndex?: number,
  ): Promise<{ snapshot: ArenaSnapshot; result: SpinResult }> {
    const segments = this.state.spin.segments;
    if (this.state.spin.hasSpunToday && this.state.spin.lastResultIndex !== null) {
      const prev = segments[this.state.spin.lastResultIndex];
      return {
        snapshot: cloneSnapshot(this.state),
        result: {
          segmentIndex: prev.index,
          segment: prev,
          statusMessage: this.state.spin.statusMessage,
        },
      };
    }

    const index =
      typeof forcedIndex === 'number' && forcedIndex >= 0 && forcedIndex < segments.length
        ? forcedIndex
        : Math.floor(Math.random() * segments.length);

    const segment = segments[index];
    const statusMessage = segment.isTryAgain
      ? 'NO LUCK THIS TIME'
      : `YOU WON ${segment.label} COINS`;

    this.state.spin.hasSpunToday = true;
    this.state.spin.lastResultIndex = index;
    this.state.spin.statusMessage = statusMessage;
    if (!segment.isTryAgain) {
      this.state.currentUser.coins += segment.coins;
    }

    return {
      snapshot: cloneSnapshot(this.state),
      result: { segmentIndex: index, segment, statusMessage },
    };
  }

  async voteProfileContest(entryId: string): Promise<ArenaSnapshot> {
    if (this.state.profileContest.votedEntryId !== null) {
      return cloneSnapshot(this.state);
    }
    const entry = this.state.profileContest.entries.find((e) => e.id === entryId);
    if (!entry) {
      return cloneSnapshot(this.state);
    }
    entry.votes += 1;
    this.state.profileContest.votedEntryId = entryId;
    return cloneSnapshot(this.state);
  }

  async enterProfileContest(): Promise<ArenaSnapshot> {
    this.state.profileContest.userEntered = true;
    return cloneSnapshot(this.state);
  }

  async submitProfileEntry(input: ProfileSubmissionInput): Promise<ArenaSnapshot> {
    const cleanHandle = input.playerName.trim();
    const formatted = cleanHandle.startsWith('@')
      ? cleanHandle
      : `@${cleanHandle || this.state.currentUser.username}`;

    // Replace existing user submission if updating, otherwise prepend
    const existingIdx = this.state.profileContest.entries.findIndex(
      (e) => e.isUserSubmission,
    );
    const entry = {
      id: existingIdx >= 0 ? this.state.profileContest.entries[existingIdx].id : `cnt-usr-${Date.now()}`,
      playerName: formatted,
      caption: input.caption.trim() || 'My Nova Blaze Plato profile entry',
      votes: existingIdx >= 0 ? this.state.profileContest.entries[existingIdx].votes : 1,
      accentColor: input.accentColor || '#2BFF99',
      avatarAlt: `${formatted} submitted Plato profile`,
      imageUrl: input.imageUrl,
      isUserSubmission: true,
      submittedAt: 'JUST NOW',
    };

    if (existingIdx >= 0) {
      this.state.profileContest.entries[existingIdx] = entry;
    } else {
      this.state.profileContest.entries.unshift(entry);
    }
    this.state.profileContest.userEntered = true;
    return cloneSnapshot(this.state);
  }

  async applyAvatarFrame(frame: AvatarFrameConfig): Promise<ArenaSnapshot> {
    this.state.currentUser.appliedFrame = { ...frame };
    return cloneSnapshot(this.state);
  }

  async submitCommunityForm(
    submission: CommunityFormSubmission,
  ): Promise<CommunityFormReceipt> {
    this.formCounter += 1;
    const prefix =
      submission.type === 'staff'
        ? 'STF'
        : submission.type === 'sponsor'
          ? 'SPN'
          : submission.type === 'support'
            ? 'SUP'
            : 'SUG';
    const receipt: CommunityFormReceipt = {
      ticketId: `NB-${prefix}-${this.formCounter}`,
      type: submission.type,
      submittedAt: new Date().toISOString(),
    };
    this.submissions.push({ ...submission, ...receipt });
    return receipt;
  }

  async setUserRolePreview(role: UserRole): Promise<ArenaSnapshot> {
    this.state.currentUser.role = role;
    return cloneSnapshot(this.state);
  }
}

export const defaultArenaService: ArenaService = new MockArenaService();
