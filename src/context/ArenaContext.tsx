import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { createSeedSnapshot } from '../data/seedData';
import { defaultArenaService, type ArenaService } from '../services/arenaService';
import { useAuth } from './AuthContext';
import { useVisualCms } from './VisualCmsContext';
import { soundEngine } from '../utils/soundEngine';
import type {
  ArenaSnapshot,
  AvatarFrameConfig,
  ClaimTicket,
  CommunityFormReceipt,
  CommunityFormSubmission,
  ProfileSubmissionInput,
  SpinResult,
} from '../types/arena';

export interface ComingSoonInfo {
  title: string;
  description?: string;
}

interface ArenaContextValue {
  data: ArenaSnapshot;
  loading: boolean;
  comingSoon: ComingSoonInfo | null;
  openComingSoon: (title: string, description?: string) => void;
  closeComingSoon: () => void;
  registerForEvent: (eventId: string) => Promise<void>;
  joinLeaderboard: () => Promise<void>;
  claimReward: (rewardId: string) => Promise<void>;
  generateClaimTicket: (
    sourceLabel: string,
    amount: number,
    claimRowId?: string,
  ) => Promise<ClaimTicket>;
  spinDailyWheel: () => Promise<SpinResult>;
  updateSpinEntries: (entries: string[]) => Promise<void>;
  setSpinRepeatMode: (allowRepeat: boolean) => Promise<void>;
  setSpinPrizeLabel: (label: string) => Promise<void>;
  recordSpinWinner: (winner: string) => Promise<void>;
  clearSpinHistory: () => Promise<void>;
  voteProfileContest: (entryId: string) => Promise<void>;
  enterProfileContest: () => Promise<void>;
  submitProfileEntry: (input: ProfileSubmissionInput) => Promise<void>;
  applyAvatarFrame: (frame: AvatarFrameConfig) => Promise<void>;
  submitCommunityForm: (
    submission: CommunityFormSubmission,
  ) => Promise<CommunityFormReceipt>;
}

const ArenaContext = createContext<ArenaContextValue | null>(null);

interface ArenaProviderProps {
  service?: ArenaService;
  children: ReactNode;
}

export function ArenaProvider({
  service = defaultArenaService,
  children,
}: ArenaProviderProps) {
  const { user: authUser } = useAuth();
  const { site, isEditMode, isPreviewMode, notify } = useVisualCms();
  const [rawData, setData] = useState<ArenaSnapshot>(() => createSeedSnapshot());
  const [loading, setLoading] = useState<boolean>(true);
  const [comingSoon, setComingSoon] = useState<ComingSoonInfo | null>(null);

  // Merge authoritative Visual CMS presentation & managed content onto live operational state
  const data = useMemo<ArenaSnapshot>(() => {
    const visibleEvents = site.events
      .filter((ev) => !ev.archived && (isEditMode && !isPreviewMode ? true : !ev.hidden))
      .sort((a, b) => (a.displayOrder ?? 0) - (b.displayOrder ?? 0));

    const primaryContest = site.contests.find((c) => !c.hidden) ?? site.contests[0];

    return {
      ...rawData,
      brandName: site.branding.siteName,
      brandSubtitle: site.branding.subtitle,
      playersJoined: site.branding.playersJoined,
      about: {
        sectionTitle: site.home.aboutSectionTitle,
        headline: site.home.aboutHeadline,
        lineOne: site.home.aboutLineOne,
        lineTwo: site.home.aboutLineTwo,
        ctaLabel: site.home.aboutCtaLabel,
      },
      events: visibleEvents,
      updates: site.home.updates,
      faqs: site.home.faqs,
      quickLinks: site.quickLinks,
      aboutPage: site.about,
      rulesPage: site.rules,
      zeno: site.zeno,
      currentTournament: {
        ...rawData.currentTournament,
        name: site.arena.currentTournamentName,
        subtitle: site.arena.currentTournamentNote,
      },
      profileContest: primaryContest
        ? {
            ...rawData.profileContest,
            description: primaryContest.description,
            prizeLabel: primaryContest.prizeLabel,
            isOpen: primaryContest.isOpen,
          }
        : rawData.profileContest,
    };
  }, [rawData, site, isEditMode, isPreviewMode]);

  // Isolate and refresh account-specific data whenever authenticated user changes or signs out
  useEffect(() => {
    let active = true;
    setLoading(true);
    if (!authUser) {
      setData(createSeedSnapshot());
      setLoading(false);
      return;
    }
    service.getSnapshot(authUser.id).then((snapshot) => {
      if (active) {
        setData(snapshot);
        setLoading(false);
      }
    });
    return () => {
      active = false;
    };
  }, [service, authUser?.id]);

  const openComingSoon = useCallback((title: string, description?: string) => {
    setComingSoon({ title, description });
  }, []);

  const closeComingSoon = useCallback(() => {
    setComingSoon(null);
  }, []);

  const registerForEvent = useCallback(
    async (eventId: string) => {
      if (isPreviewMode) {
        notify('Preview Mode — registrations are paused while previewing.');
        return;
      }
      const updated = await service.registerForEvent(eventId);
      setData(updated);
      soundEngine.playSuccess();
    },
    [service, isPreviewMode, notify],
  );

  const joinLeaderboard = useCallback(async () => {
    const updated = await service.joinLeaderboard();
    setData(updated);
    soundEngine.playSuccess();
  }, [service]);

  const claimReward = useCallback(
    async (rewardId: string) => {
      const updated = await service.claimReward(rewardId);
      setData(updated);
      soundEngine.playSuccess();
    },
    [service],
  );

  const generateClaimTicket = useCallback(
    async (sourceLabel: string, amount: number, claimRowId?: string) => {
      if (isPreviewMode) {
        notify('Preview Mode — prize claims are paused while previewing.');
        throw new Error('Preview Mode is active.');
      }
      const { snapshot, ticket } = await service.generateClaimTicket(
        sourceLabel,
        amount,
        claimRowId,
      );
      setData(snapshot);
      soundEngine.playTicket();
      return ticket;
    },
    [service, isPreviewMode, notify],
  );

  const spinDailyWheel = useCallback(async () => {
    const { snapshot, result } = await service.spinDailyWheel();
    setData(snapshot);
    return result;
  }, [service]);

  const updateSpinEntries = useCallback(
    async (entries: string[]) => {
      const updated = await service.updateSpinEntries(entries);
      setData(updated);
    },
    [service],
  );

  const setSpinRepeatMode = useCallback(
    async (allowRepeat: boolean) => {
      const updated = await service.setSpinRepeatMode(allowRepeat);
      setData(updated);
    },
    [service],
  );

  const setSpinPrizeLabel = useCallback(
    async (label: string) => {
      const updated = await service.setSpinPrizeLabel(label);
      setData(updated);
    },
    [service],
  );

  const recordSpinWinner = useCallback(
    async (winner: string) => {
      const updated = await service.recordSpinWinner(winner);
      setData(updated);
    },
    [service],
  );

  const clearSpinHistory = useCallback(async () => {
    const updated = await service.clearSpinHistory();
    setData(updated);
  }, [service]);

  const voteProfileContest = useCallback(
    async (entryId: string) => {
      const updated = await service.voteProfileContest(entryId);
      setData(updated);
      soundEngine.playSuccess();
    },
    [service],
  );

  const enterProfileContest = useCallback(async () => {
    const updated = await service.enterProfileContest();
    setData(updated);
    soundEngine.playSuccess();
  }, [service]);

  const submitProfileEntry = useCallback(
    async (input: ProfileSubmissionInput) => {
      const updated = await service.submitProfileEntry(input);
      setData(updated);
      soundEngine.playSuccess();
    },
    [service],
  );

  const applyAvatarFrame = useCallback(
    async (frame: AvatarFrameConfig) => {
      const updated = await service.applyAvatarFrame(frame);
      setData(updated);
      soundEngine.playSuccess();
    },
    [service],
  );

  const submitCommunityForm = useCallback(
    async (submission: CommunityFormSubmission) => {
      if (isPreviewMode) {
        notify('Preview Mode — form submissions are paused while previewing.');
        return {
          ticketId: 'PREVIEW-MODE',
          type: submission.type,
          submittedAt: new Date().toLocaleTimeString(),
        };
      }
      const receipt = await service.submitCommunityForm(submission);
      soundEngine.playSuccess();
      return receipt;
    },
    [service, isPreviewMode, notify],
  );

  const value = useMemo<ArenaContextValue>(
    () => ({
      data,
      loading,
      comingSoon,
      openComingSoon,
      closeComingSoon,
      registerForEvent,
      joinLeaderboard,
      claimReward,
      generateClaimTicket,
      spinDailyWheel,
      updateSpinEntries,
      setSpinRepeatMode,
      setSpinPrizeLabel,
      recordSpinWinner,
      clearSpinHistory,
      voteProfileContest,
      enterProfileContest,
      submitProfileEntry,
      applyAvatarFrame,
      submitCommunityForm,
    }),
    [
      data,
      loading,
      comingSoon,
      openComingSoon,
      closeComingSoon,
      registerForEvent,
      joinLeaderboard,
      claimReward,
      generateClaimTicket,
      spinDailyWheel,
      updateSpinEntries,
      setSpinRepeatMode,
      setSpinPrizeLabel,
      recordSpinWinner,
      clearSpinHistory,
      voteProfileContest,
      enterProfileContest,
      submitProfileEntry,
      applyAvatarFrame,
      submitCommunityForm,
    ],
  );

  return <ArenaContext.Provider value={value}>{children}</ArenaContext.Provider>;
}

export function useArena(): ArenaContextValue {
  const ctx = useContext(ArenaContext);
  if (!ctx) {
    throw new Error('useArena must be used within an ArenaProvider');
  }
  return ctx;
}
