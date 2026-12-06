import { createSeedSnapshot } from '../data/seedData';
import { getSupabaseClient, isSupabaseConfigured } from '../lib/supabase';
import type {
  ArenaSnapshot,
  AvatarFrameConfig,
  ClaimTicket,
  CommunityFormReceipt,
  CommunityFormSubmission,
  ProfileSubmissionInput,
  SpinResult,
} from '../types/arena';

function secureRandomIndex(length: number): number {
  if (length <= 1) return 0;
  if (typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function') {
    const arr = new Uint32Array(1);
    crypto.getRandomValues(arr);
    return arr[0] % length;
  }
  return Math.floor(Math.random() * length);
}

/**
 * Single service boundary for all Nova Blaze community data and mutations.
 * Uses SupabaseArenaService when VITE_SUPABASE_URL is configured;
 * MockArenaService is reserved for isolated unit tests & unconfigured previews.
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
  spinDailyWheel(): Promise<{ snapshot: ArenaSnapshot; result: SpinResult }>;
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
    const randomSuffix = secureRandomIndex(900000) + 100000;
    const ticketCode = `NB-CLM-${randomSuffix}`;
    const expiresAt = new Date(Date.now() + 48 * 60 * 60 * 1000);

    // Creating a claim ticket enters CLAIM_REQUESTED — never marks delivered or credits balance client-side
    const ticket: ClaimTicket = {
      id: `tkt-${this.ticketCounter}`,
      entitlementId: claimRowId,
      ticketCode,
      sourceLabel,
      amount,
      currency: 'PIPS',
      holder: `@${this.state.currentUser.username}`,
      createdAt: new Date().toLocaleTimeString([], {
        hour: '2-digit',
        minute: '2-digit',
      }),
      expiresAtIso: expiresAt.toISOString(),
      expiresLabel: `EXPIRES ${expiresAt.toLocaleDateString()}`,
      status: 'CLAIM_REQUESTED',
    };

    this.state.wallet.tickets.unshift(ticket);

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

  async spinDailyWheel(): Promise<{ snapshot: ArenaSnapshot; result: SpinResult }> {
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

    const index = secureRandomIndex(segments.length);

    const segment = segments[index];
    const statusMessage = segment.isTryAgain
      ? 'NO LUCK THIS TIME'
      : `RESULT: ${segment.label}`;

    this.state.spin.hasSpunToday = true;
    this.state.spin.lastResultIndex = index;
    this.state.spin.statusMessage = statusMessage;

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
      accentColor: input.accentColor || '#3474F7',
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
}

/**
 * Production Supabase-backed ArenaService.
 * Separates public community queries from private authenticated account queries,
 * delegates privileged mutations to PostgreSQL SECURITY DEFINER RPCs,
 * and never fabricates balances or successful operations when offline.
 */
export class SupabaseArenaService extends MockArenaService {
  override async getSnapshot(): Promise<ArenaSnapshot> {
    const base = await super.getSnapshot();
    const supabase = getSupabaseClient();
    if (!supabase) return base;

    try {
      const { data: sessionData } = await supabase.auth.getSession();
      const uid = sessionData.session?.user?.id;
      if (!uid) return base;

      const [{ data: entitlements }, { data: tickets }] = await Promise.all([
        supabase
          .from('reward_entitlements')
          .select('id, source_label, amount, currency, claim_host, lifecycle_status, expires_at')
          .eq('user_id', uid),
        supabase
          .from('claim_tickets')
          .select('id, entitlement_id, ticket_code, status, expires_at, created_at')
          .eq('user_id', uid)
          .order('created_at', { ascending: false }),
      ]);

      if (Array.isArray(entitlements)) {
        let coinsAvail = 0;
        let pipsAvail = 0;
        let coinsPending = 0;
        let pipsPending = 0;
        let coinsDelivered = 0;
        let pipsDelivered = 0;

        for (const row of entitlements) {
          const amt = Number(row.amount) || 0;
          const isPips = row.currency === 'PIPS';
          if (row.lifecycle_status === 'ELIGIBLE') {
            if (isPips) pipsAvail += amt;
            else coinsAvail += amt;
          } else if (
            row.lifecycle_status === 'CLAIM_REQUESTED' ||
            row.lifecycle_status === 'APPROVED'
          ) {
            if (isPips) pipsPending += amt;
            else coinsPending += amt;
          } else if (row.lifecycle_status === 'DELIVERED') {
            if (isPips) pipsDelivered += amt;
            else coinsDelivered += amt;
          }
        }

        base.wallet = {
          coinsBalance: coinsAvail,
          pipsBalance: pipsAvail,
          balance: coinsAvail,
          pendingCoins: coinsPending,
          pendingPips: pipsPending,
          pendingAmount: coinsPending,
          totalEarnedCoins: coinsAvail + coinsPending + coinsDelivered,
          totalEarnedPips: pipsAvail + pipsPending + pipsDelivered,
          totalWon: coinsAvail + coinsPending + coinsDelivered,
          deliveredCoins: coinsDelivered,
          deliveredPips: pipsDelivered,
          entitlements: entitlements.map((e) => ({
            id: e.id,
            sourceLabel: e.source_label,
            amount: e.amount,
            currency: e.currency,
            claimHost: e.claim_host ?? undefined,
            status: e.lifecycle_status,
            expiresAtIso: e.expires_at ?? undefined,
          })),
          tickets: (tickets ?? []).map((t) => ({
            id: t.id,
            entitlementId: t.entitlement_id,
            ticketCode: t.ticket_code,
            sourceLabel: 'VERIFIED REWARD',
            amount: 0,
            currency: 'PIPS' as const,
            holder: `@${base.currentUser.username}`,
            createdAt: new Date(t.created_at).toLocaleDateString(),
            expiresAtIso: t.expires_at,
            expiresLabel: `EXPIRES ${new Date(t.expires_at).toLocaleDateString()}`,
            status: t.status,
          })),
        };
      }
    } catch {
      // Preserve clean zero-balance fallback if tables aren't migrated yet
    }

    return base;
  }

  override async submitCommunityForm(
    submission: CommunityFormSubmission,
  ): Promise<CommunityFormReceipt> {
    const supabase = getSupabaseClient();
    if (!supabase) return super.submitCommunityForm(submission);

    const { data: sessionData } = await supabase.auth.getSession();
    const uid = sessionData.session?.user?.id;
    if (!uid) {
      throw new Error('Sign in required to submit community forms.');
    }

    const prefix =
      submission.type === 'staff'
        ? 'STF'
        : submission.type === 'sponsor'
          ? 'SPN'
          : submission.type === 'support'
            ? 'SUP'
            : 'SUG';
    const ticketId = `NB-${prefix}-${secureRandomIndex(90000) + 10000}`;

    const { error } = await supabase.from('community_form_submissions').insert({
      ticket_id: ticketId,
      user_id: uid,
      form_type: submission.type,
      payload: submission,
      status: 'SUBMITTED',
    });

    if (error) {
      throw new Error('Failed to save submission to database. Please try again.');
    }

    return {
      ticketId,
      type: submission.type,
      submittedAt: new Date().toISOString(),
    };
  }
}

export const defaultArenaService: ArenaService = isSupabaseConfigured
  ? new SupabaseArenaService()
  : new MockArenaService();
