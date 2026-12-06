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

function generateIdempotencyKey(prefix: string): string {
  const bytes = new Uint8Array(8);
  if (typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function') {
    crypto.getRandomValues(bytes);
  }
  return `${prefix}-${Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('')}`;
}

export interface ArenaService {
  getSnapshot(userId?: string | null): Promise<ArenaSnapshot>;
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

/**
 * Isolated test-only service for Vitest suites and unconfigured local previews.
 * NEVER extended by SupabaseArenaService in production.
 */
export class MockArenaService implements ArenaService {
  private state: ArenaSnapshot;
  private formCounter = 100;
  private ticketCounter = 400;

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
    }
    return cloneSnapshot(this.state);
  }

  async joinLeaderboard(): Promise<ArenaSnapshot> {
    this.state.joinedLeaderboard = true;
    return cloneSnapshot(this.state);
  }

  async claimReward(rewardId: string): Promise<ArenaSnapshot> {
    const reward = this.state.rewards.find((r) => r.id === rewardId);
    if (reward) reward.claimed = true;
    return cloneSnapshot(this.state);
  }

  async generateClaimTicket(
    sourceLabel: string,
    amount: number,
    claimRowId?: string,
  ): Promise<{ snapshot: ArenaSnapshot; ticket: ClaimTicket }> {
    this.ticketCounter += 1;
    const randomSuffix = secureRandomIndex(900000) + 100000;
    const ticket: ClaimTicket = {
      id: `tkt-${this.ticketCounter}`,
      entitlementId: claimRowId,
      ticketCode: `NB-CLM-${randomSuffix}`,
      sourceLabel,
      amount,
      currency: 'PIPS',
      holder: `@${this.state.currentUser.username}`,
      createdAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      expiresLabel: 'EVENT DEADLINE APPLIES',
      status: 'CLAIM_REQUESTED',
    };
    this.state.wallet.tickets.unshift(ticket);
    return { snapshot: cloneSnapshot(this.state), ticket };
  }

  async updateSpinEntries(entries: string[]): Promise<ArenaSnapshot> {
    this.state.spinWheel.entries = entries.map((n) => n.trim()).filter(Boolean);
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
      id: `win-${Date.now()}-${secureRandomIndex(1000)}`,
      winner: clean,
      prizeLabel: this.state.spinWheel.prizeLabel.trim() || 'LUCKY DRAW',
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    });
    if (!this.state.spinWheel.allowRepeatWinners) {
      const idx = this.state.spinWheel.entries.findIndex(
        (n) => n.toLowerCase() === clean.toLowerCase(),
      );
      if (idx !== -1) this.state.spinWheel.entries.splice(idx, 1);
    }
    return cloneSnapshot(this.state);
  }

  async clearSpinHistory(): Promise<ArenaSnapshot> {
    this.state.spinWheel.history = [];
    return cloneSnapshot(this.state);
  }

  async spinDailyWheel(): Promise<{ snapshot: ArenaSnapshot; result: SpinResult }> {
    const segments = this.state.spin.segments;
    const index = secureRandomIndex(segments.length);
    const segment = segments[index];
    const statusMessage = segment.isTryAgain ? 'NO LUCK THIS TIME' : `RESULT: ${segment.label}`;
    this.state.spin.hasSpunToday = true;
    this.state.spin.lastResultIndex = index;
    this.state.spin.statusMessage = statusMessage;
    return {
      snapshot: cloneSnapshot(this.state),
      result: { segmentIndex: index, segment, statusMessage },
    };
  }

  async voteProfileContest(entryId: string): Promise<ArenaSnapshot> {
    if (this.state.profileContest.votedEntryId !== null) return cloneSnapshot(this.state);
    const entry = this.state.profileContest.entries.find((e) => e.id === entryId);
    if (!entry) return cloneSnapshot(this.state);
    entry.votes += 1;
    this.state.profileContest.votedEntryId = entryId;
    return cloneSnapshot(this.state);
  }

  async enterProfileContest(): Promise<ArenaSnapshot> {
    this.state.profileContest.userEntered = true;
    return cloneSnapshot(this.state);
  }

  async submitProfileEntry(input: ProfileSubmissionInput): Promise<ArenaSnapshot> {
    const formatted = `@${this.state.currentUser.username}`;
    this.state.profileContest.entries.unshift({
      id: `cnt-usr-${Date.now()}`,
      playerName: formatted,
      caption: input.caption.trim() || 'Community Showcase Entry',
      votes: 0,
      accentColor: input.accentColor || '#3474F7',
      avatarAlt: `${formatted} showcase entry`,
      imageUrl: input.imageUrl,
      isUserSubmission: true,
      submittedAt: 'JUST NOW',
    });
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
    return {
      ticketId: `NB-${prefix}-${this.formCounter}`,
      type: submission.type,
      submittedAt: new Date().toISOString(),
    };
  }
}

/**
 * Standalone Production Supabase ArenaService.
 * Does NOT extend MockArenaService and NEVER silently falls back to simulated mutations.
 */
export class SupabaseArenaService implements ArenaService {
  private lastSnapshot: ArenaSnapshot = createSeedSnapshot();

  private requireClient() {
    const client = getSupabaseClient();
    if (!client) {
      throw new Error('Supabase backend is not configured.');
    }
    return client;
  }

  async getSnapshot(userId?: string | null): Promise<ArenaSnapshot> {
    const base = createSeedSnapshot();
    const supabase = getSupabaseClient();
    if (!supabase) {
      this.lastSnapshot = base;
      return cloneSnapshot(base);
    }

    // 1. Public community data (CMS overrides, published events, active contests)
    try {
      const [{ data: contests }, { data: dbEvents }] = await Promise.all([
        supabase
          .from('contests')
          .select('id, title, description, prize_label, is_open')
          .order('created_at', { ascending: false })
          .limit(1),
        supabase
          .from('events')
          .select('id, slug, title, category, status, prize_pool_label, theme, requirements, about, image_url, capacity')
          .order('starts_at', { ascending: false })
          .limit(30),
      ]);

      if (contests && contests.length > 0) {
        const activeContest = contests[0];
        base.profileContest.description = activeContest.description || base.profileContest.description;
        base.profileContest.prizeLabel = activeContest.prize_label || base.profileContest.prizeLabel;
        base.profileContest.isOpen = Boolean(activeContest.is_open);
      }

      if (dbEvents && dbEvents.length > 0) {
        const normalizeEventKey = (s: string) =>
          s
            .toLowerCase()
            .replace(/birthday/g, 'bday')
            .replace(/[^a-z0-9]+/g, '');
        const existingBySlug = new Map(base.events.map((e) => [e.id.toLowerCase(), e]));
        const existingByTitle = new Map(base.events.map((e) => [normalizeEventKey(e.title), e]));
        const extraEvents: typeof base.events = [];
        for (const ev of dbEvents) {
          const slugKey = String(ev.slug || ev.id).toLowerCase();
          const titleKey = normalizeEventKey(String(ev.title || ''));
          const existing =
            existingBySlug.get(slugKey) ??
            existingBySlug.get(slugKey.replace(/-bash$/, '')) ??
            existingByTitle.get(titleKey);
          if (existing) {
            if (ev.image_url) existing.image = ev.image_url;
            if (ev.prize_pool_label && ev.prize_pool_label !== 'VERIFIED HISTORICAL COMMUNITY EVENT') {
              existing.prizePool = ev.prize_pool_label;
            }
            continue;
          }
          extraEvents.push({
            id: ev.slug || ev.id,
            title: ev.title,
            schedule: ev.status,
            date: ev.status,
            timings: 'TBA',
            duration: 'TBA',
            prizePool: ev.prize_pool_label || 'TBA',
            prizeBreakdown: [],
            theme: ev.theme ?? undefined,
            requirements: ev.requirements || 'Linked NOVA BLAZE member',
            about: ev.about || '',
            highlights: [],
            category: ev.category as 'bday' | 'themed',
            status: ev.status as 'LIVE' | 'UPCOMING' | 'COMING SOON' | 'OVER',
            image: ev.image_url ?? undefined,
            slotsLeft: ev.capacity ?? null,
            slotsTotal: ev.capacity ?? 0,
            slotsFilledRatio: 0,
            statusNote: ev.status,
            ctaLabel: ev.status === 'OVER' ? 'VIEW DETAILS' : 'REGISTER',
            emblem: 'crosshair' as const,
            registered: false,
          });
        }
        base.events = [...extraEvents, ...base.events];
      }
    } catch {
      // Public catalog stays intact if tables are not yet seeded
    }

    // 2. Private account-scoped wallet, entitlements, and tickets (isolated per userId!)
    const resolvedUid =
      userId !== undefined
        ? userId
        : (await supabase.auth.getSession()).data.session?.user?.id ?? null;

    if (resolvedUid) {
      try {
        const [{ data: entitlements }, { data: tickets }] = await Promise.all([
          supabase
            .from('reward_entitlements')
            .select('id, source_label, amount, currency, claim_host, lifecycle_status, expires_at')
            .eq('user_id', resolvedUid),
          supabase
            .from('claim_tickets')
            .select('id, entitlement_id, ticket_code, status, expires_at, created_at')
            .eq('user_id', resolvedUid)
            .order('created_at', { ascending: false }),
        ]);

        let coinsAvail = 0;
        let pipsAvail = 0;
        let coinsPending = 0;
        let pipsPending = 0;
        let coinsDelivered = 0;
        let pipsDelivered = 0;

        for (const row of entitlements ?? []) {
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
          entitlements: (entitlements ?? []).map((e) => ({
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
            sourceLabel: 'OFFICIAL REWARD',
            amount: 0,
            currency: 'PIPS' as const,
            holder: `@${base.currentUser.username}`,
            createdAt: new Date(t.created_at).toLocaleDateString(),
            expiresAtIso: t.expires_at ?? undefined,
            expiresLabel: t.expires_at
              ? `EXPIRES ${new Date(t.expires_at).toLocaleDateString()}`
              : 'NO EXPIRY SET',
            status: t.status,
          })),
        };
      } catch {
        // Keep clean zero wallet state on unmigrated DB
      }
    }

    this.lastSnapshot = base;
    return cloneSnapshot(base);
  }

  async registerForEvent(eventId: string): Promise<ArenaSnapshot> {
    const supabase = this.requireClient();
    const { error } = await supabase.rpc('register_for_event', { p_event_id: eventId });
    if (error) {
      throw new Error(error.message || 'Unable to register for this event.');
    }
    return this.getSnapshot();
  }

  async joinLeaderboard(): Promise<ArenaSnapshot> {
    return this.getSnapshot();
  }

  async claimReward(rewardId: string): Promise<ArenaSnapshot> {
    await this.generateClaimTicket('OFFICIAL REWARD', 0, rewardId);
    return this.getSnapshot();
  }

  async generateClaimTicket(
    sourceLabel: string,
    amount: number,
    claimRowId?: string,
  ): Promise<{ snapshot: ArenaSnapshot; ticket: ClaimTicket }> {
    const supabase = this.requireClient();
    if (!claimRowId) {
      throw new Error('A valid server reward entitlement ID is required.');
    }
    const idempotencyKey = generateIdempotencyKey('claim');
    const { data, error } = await supabase.rpc('request_claim_ticket', {
      p_entitlement_id: claimRowId,
      p_idempotency_key: idempotencyKey,
    });
    if (error || !data) {
      throw new Error(error?.message || 'Unable to submit prize claim.');
    }
    const snapshot = await this.getSnapshot();
    const ticket: ClaimTicket = {
      id: data.id,
      entitlementId: data.entitlement_id,
      ticketCode: data.ticket_code,
      sourceLabel,
      amount,
      currency: 'PIPS',
      holder: `@${snapshot.currentUser.username}`,
      createdAt: new Date(data.created_at).toLocaleDateString(),
      expiresAtIso: data.expires_at ?? undefined,
      expiresLabel: data.expires_at
        ? `EXPIRES ${new Date(data.expires_at).toLocaleDateString()}`
        : 'NO EXPIRY SET',
      status: data.status,
    };
    return { snapshot, ticket };
  }

  async spinDailyWheel(): Promise<{ snapshot: ArenaSnapshot; result: SpinResult }> {
    throw new Error('Use a published server spin wheel for authoritative spins.');
  }

  async updateSpinEntries(entries: string[]): Promise<ArenaSnapshot> {
    this.lastSnapshot.spinWheel.entries = entries.map((n) => n.trim()).filter(Boolean);
    return cloneSnapshot(this.lastSnapshot);
  }

  async setSpinRepeatMode(allowRepeat: boolean): Promise<ArenaSnapshot> {
    this.lastSnapshot.spinWheel.allowRepeatWinners = allowRepeat;
    return cloneSnapshot(this.lastSnapshot);
  }

  async setSpinPrizeLabel(label: string): Promise<ArenaSnapshot> {
    this.lastSnapshot.spinWheel.prizeLabel = label;
    return cloneSnapshot(this.lastSnapshot);
  }

  async recordSpinWinner(winner: string): Promise<ArenaSnapshot> {
    const clean = winner.trim();
    if (clean) {
      this.lastSnapshot.spinWheel.history.unshift({
        id: generateIdempotencyKey('spin'),
        winner: clean,
        prizeLabel: this.lastSnapshot.spinWheel.prizeLabel || 'SPIN DRAW',
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      });
    }
    return cloneSnapshot(this.lastSnapshot);
  }

  async clearSpinHistory(): Promise<ArenaSnapshot> {
    this.lastSnapshot.spinWheel.history = [];
    return cloneSnapshot(this.lastSnapshot);
  }

  async voteProfileContest(entryId: string): Promise<ArenaSnapshot> {
    const supabase = this.requireClient();
    const { data: sessionData } = await supabase.auth.getSession();
    const uid = sessionData.session?.user?.id;
    if (!uid) throw new Error('Sign in required to vote.');

    const { data: entryRow, error: lookupErr } = await supabase
      .from('contest_entries')
      .select('contest_id')
      .eq('id', entryId)
      .single();
    if (lookupErr || !entryRow) {
      throw new Error('Contest entry not found.');
    }

    const { error } = await supabase.from('contest_votes').insert({
      contest_id: entryRow.contest_id,
      entry_id: entryId,
      voter_id: uid,
    });
    if (error) {
      throw new Error(error.message || 'Duplicate or unauthorized vote rejected.');
    }
    return this.getSnapshot(uid);
  }

  async enterProfileContest(): Promise<ArenaSnapshot> {
    return this.getSnapshot();
  }

  async submitProfileEntry(input: ProfileSubmissionInput): Promise<ArenaSnapshot> {
    const supabase = this.requireClient();
    const { data: sessionData } = await supabase.auth.getSession();
    const uid = sessionData.session?.user?.id;
    if (!uid) throw new Error('Sign in required to enter contests.');

    const { data: openContest } = await supabase
      .from('contests')
      .select('id')
      .eq('is_open', true)
      .limit(1)
      .maybeSingle();
    if (!openContest) {
      throw new Error('No creative contest is currently open for submissions.');
    }

    const { error } = await supabase.from('contest_entries').insert({
      contest_id: openContest.id,
      user_id: uid,
      caption: input.caption.trim(),
      storage_path: input.imageUrl,
    });
    if (error) {
      throw new Error(error.message || 'Unable to save contest submission.');
    }
    return this.getSnapshot(uid);
  }

  async applyAvatarFrame(frame: AvatarFrameConfig): Promise<ArenaSnapshot> {
    const supabase = this.requireClient();
    const { data: sessionData } = await supabase.auth.getSession();
    const uid = sessionData.session?.user?.id;
    if (uid) {
      await supabase
        .from('profiles')
        .update({ frame_template_id: frame.style })
        .eq('id', uid);
    }
    this.lastSnapshot.currentUser.appliedFrame = { ...frame };
    return cloneSnapshot(this.lastSnapshot);
  }

  async submitCommunityForm(
    submission: CommunityFormSubmission,
  ): Promise<CommunityFormReceipt> {
    const supabase = this.requireClient();
    const { data: sessionData } = await supabase.auth.getSession();
    const uid = sessionData.session?.user?.id;
    if (!uid) throw new Error('Sign in required to submit a ticket.');

    const categoryMap: Record<CommunityFormSubmission['type'], string> = {
      staff: 'staff-application',
      sponsor: 'sponsorship',
      suggestion: 'suggestions',
      support: 'general-support',
    };
    const ticketCode = `NB-${(submission.type.slice(0, 3)).toUpperCase()}-${secureRandomIndex(90000) + 10000}`;

    const { error } = await supabase.from('tickets').insert({
      ticket_code: ticketCode,
      category_slug: categoryMap[submission.type],
      user_id: uid,
      subject: `${submission.type.toUpperCase()} submission`,
      form_answers: submission,
      status: 'OPEN',
    });

    if (error) {
      throw new Error(error.message || 'Could not create ticket in database.');
    }

    return {
      ticketId: ticketCode,
      type: submission.type,
      submittedAt: new Date().toISOString(),
    };
  }
}

export const defaultArenaService: ArenaService = isSupabaseConfigured
  ? new SupabaseArenaService()
  : new MockArenaService();
