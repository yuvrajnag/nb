import type { ArenaSnapshot } from '../types/arena';
import { createAboutPageData } from './aboutData';
import { createArenaEvents } from './eventsData';
import { createZenoLeaderboard } from './leaderboardData';
import { createRulesPageData } from './rulesData';
import { createZenoData } from './zenoData';

/**
 * Seed data for Nova Blaze Plato Gaming Community.
 * Sample tournament placeholders & mock user coins are Phase 1 seed data;
 * Nova Blaze community info, staff roster, leaderboard rankings, rules,
 * and Zeno 2.0 catalog reflect the live Plato group.
 */
export function createSeedSnapshot(): ArenaSnapshot {
  const fullLeaderboard = createZenoLeaderboard();

  return {
    brandName: 'NOVA BLAZE',
    brandSubtitle: 'PLATO GAMING GROUP',
    playersJoined: 813,
    currentUser: {
      id: 'usr-yuv',
      username: 'YUV',
      level: 24,
      levelProgress: 72,
      xpCurrent: 2480,
      xpNext: 3400,
      role: 'OWNER',
      avatarAlt: 'YUV player avatar',
      appliedFrame: {
        style: 'SOLID',
        color: '#3474F7',
      },
      coins: 1500,
      isPlaceholder: true,
    },
    bannerSlides: [
      {
        id: 'slide-blaze-championship',
        tag: 'FEATURED EVENT',
        titlePrimary: 'BLAZE',
        titleAccent: 'CHAMPIONSHIP',
        subtitle: 'SQUAD BATTLE  ·  SEASON 01',
        ctaLabel: 'JOIN NOW',
        ctaAction: 'tournaments',
        statLabel: 'PRIZE POOL',
        statValue: '50,000',
        emblem: 'bolt',
      },
      {
        id: 'slide-solo-rush',
        tag: 'LIVE EVENT',
        titlePrimary: 'SOLO',
        titleAccent: 'RUSH',
        subtitle: 'SAT  ·  6:00 PM',
        ctaLabel: 'ENTER',
        ctaAction: 'register',
        eventId: 'ev-solo-rush',
        statLabel: 'SLOTS LEFT',
        statValue: '50',
        emblem: 'crosshair',
      },
      {
        id: 'slide-duo-clash',
        tag: 'UPCOMING EVENT',
        titlePrimary: 'DUO',
        titleAccent: 'CLASH',
        subtitle: 'SUN  ·  8:00 PM',
        ctaLabel: 'REGISTER',
        ctaAction: 'register',
        eventId: 'ev-duo-clash',
        statLabel: 'SLOTS LEFT',
        statValue: '18',
        emblem: 'diamonds',
      },
    ],
    about: {
      sectionTitle: 'ABOUT US',
      headline: 'REDESIGNING THE ART OF GAMING',
      lineOne: 'A leading Plato community powered by Zeno 2.0 AI.',
      lineTwo: 'Home to top players, epic tournaments and a community that goes beyond Plato.',
      ctaLabel: 'LEARN MORE',
    },
    events: createArenaEvents(),
    updates: [
      {
        id: 'upd-zeno-20',
        badge: 'ZENO 2.0',
        title: 'Zeno 2.0 is live in Nova Blaze',
        subtitle: 'More games, fun commands, sharper @zeno AI replies & /bail — explore now',
        destinationRoute: '/zeno',
      },
      {
        id: 'upd-leaderboard-rank',
        badge: 'RANK',
        title: 'Monthly Leaderboard & XP Ranks',
        subtitle: 'Ranks and XP updated live by Zeno 2.0 — leaderboard refreshes every month',
        destinationRoute: '/leaderboard',
      },
    ],
    leaderboard: fullLeaderboard.slice(0, 5),
    fullLeaderboard,
    joinedLeaderboard: false,
    faqs: [
      {
        id: 'faq-ranks-xp',
        tag: 'RANKS & XP',
        question: 'How are Ranks and XP updated?',
        answer:
          'Your Rank and XP are automatically tracked and updated by Zeno 2.0 based on your active involvement in the Nova Blaze Plato group chat. Eligible chat messages award XP (250 XP per level across 7 Rank Tiers from Recruit to Apex, with a 45s anti-spam cooldown and a +10% XP boost for married couples). Check your standing anytime using /rank or /profile.',
      },
      {
        id: 'faq-claims',
        tag: 'CLAIMS',
        question: 'How do prize claims and the winning list work?',
        answer:
          'After tournaments or group events finish, check the Winners & Claims list on the Tournaments page to find your name and prize money. From there, generate your claim ticket and claim your prize within the active claim window so staff can verify and release your reward.',
      },
      {
        id: 'faq-leaderboard-reset',
        tag: 'LEADERBOARD',
        question: 'How often does the Leaderboard refresh?',
        answer:
          'The Nova Blaze XP Leaderboard refreshes every month. Top monthly leaders are recorded at reset before a brand-new monthly climb begins across the Plato group chat.',
      },
      {
        id: 'faq-zeno-ai',
        tag: 'ZENO AI',
        question: 'How do I talk to @Zeno AI and play chat games?',
        answer:
          'Tag @zeno <your question?> (ending with a "?") or run /ai <question?> inside the Plato group chat for smart AI replies. Use /help to browse all 51 active commands, 7 live in-chat mini-games (/trivia, /hangman, /scramble, /decode, /wordchain), 15 native Plato stickers, and fun social commands.',
      },
      {
        id: 'faq-staff-sponsor',
        tag: 'COMMUNITY',
        question: 'How can I apply for Staff, Sponsor an event, or send Suggestions?',
        answer:
          'Click LEARN MORE in the About Us card on this page to view the full Nova Blaze staff hierarchy and submit Staff Applications, Sponsor Inquiries, or Community Suggestions directly through our forms.',
      },
    ],
    quickLinks: [
      {
        id: 'ql-plato',
        label: 'PLATO GC',
        icon: 'plato',
        destination: { type: 'external', url: 'https://platoapp.com/link/25hurg2omgs2y' },
      },
      {
        id: 'ql-instagram',
        label: 'INSTAGRAM',
        icon: 'instagram',
        destination: { type: 'external', url: 'https://www.instagram.com/novablaze01' },
      },
      {
        id: 'ql-discord',
        label: 'DISCORD',
        icon: 'discord',
        destination: { type: 'external', url: 'https://discord.gg/Bw8byxRn4R' },
      },
      {
        id: 'ql-youtube',
        label: 'YOUTUBE',
        icon: 'youtube',
        destination: { type: 'external', url: 'https://youtube.com/@blazovas' },
      },
      {
        id: 'ql-leaderboard',
        label: 'LEADERBOARD',
        icon: 'leaderboard',
        destination: { type: 'route', path: '/leaderboard' },
      },
      {
        id: 'ql-rules',
        label: 'RULES',
        icon: 'rules',
        destination: { type: 'route', path: '/rules' },
      },
      {
        id: 'ql-support',
        label: 'SUPPORT',
        icon: 'support',
        destination: { type: 'route', path: '/about?form=support#forms' },
      },
    ],
    currentTournament: {
      id: 'tour-blaze-s1',
      name: 'BLAZE CHAMPIONSHIP',
      subtitle: 'SQUAD BATTLE  ·  SEASON 01',
      status: 'LIVE',
      roundLabel: 'ROUND 2 OF 4',
      prizePool: 50000,
      squadsCount: 32,
      nextMatchSeconds: 8076, // 02:14:36
      progressPercent: 50,
      completedSegments: 2,
      totalSegments: 4,
    },
    bracket: {
      provider: 'CHALLONGE',
      description: 'Live brackets, matchups and results',
      statusText: 'Round 2 in progress',
      ctaLabel: 'OPEN BRACKET',
      round1: ['DEMO 1', 'DEMO 2', 'DEMO 3', 'DEMO 4'],
      semifinals: ['TBD', 'TBD'],
      championLabel: 'CHAMPION',
    },
    rewards: [
      {
        id: 'rew-weekly-bonus',
        kind: 'bonus',
        eyebrow: 'REWARD READY',
        amountLabel: '500 COINS',
        coins: 500,
        description: 'Weekly match bonus',
        expiryText: 'EXPIRES IN 2 DAYS',
        claimed: false,
      },
      {
        id: 'rew-squad-siege-3rd',
        kind: 'placement',
        eyebrow: 'YOU PLACED 3RD  ·  SQUAD SIEGE',
        amountLabel: '1,000 COINS',
        coins: 1000,
        description: 'Prize based on your final rank',
        rankBadge: '3',
        claimed: false,
        linkedClaimId: 'clm-3',
      },
    ],
    wallet: {
      balance: 1500,
      pendingAmount: 1000,
      totalWon: 2500,
      tickets: [],
    },
    winners: {
      subtitle: 'SQUAD SIEGE  ·  FINAL RESULTS',
      podium: [
        {
          place: 2,
          placeLabel: '2ND',
          initial: 'Z',
          teamName: '@zuriah',
          prizeLabel: '2,500 COINS',
          accentColor: '#C4C9FB',
        },
        {
          place: 1,
          placeLabel: '1ST',
          initial: 'S',
          teamName: '@Sarlix',
          prizeLabel: '5,000 COINS',
          accentColor: '#FFD166',
        },
        {
          place: 3,
          placeLabel: '3RD',
          initial: 'Y',
          teamName: '@YUV',
          prizeLabel: '1,000 COINS',
          accentColor: '#E39A62',
        },
      ],
      claims: [
        {
          id: 'clm-1',
          placeLabel: '1ST',
          teamName: '@Sarlix',
          coins: 5000,
          status: 'CLAIMED',
          ticketCode: 'NB-CLM-391',
        },
        {
          id: 'clm-2',
          placeLabel: '2ND',
          teamName: '@zuriah',
          coins: 2500,
          status: 'CLAIMED',
          ticketCode: 'NB-CLM-394',
        },
        {
          id: 'clm-3',
          placeLabel: '3RD',
          teamName: '@YUV',
          coins: 1000,
          status: 'PENDING',
          claimableByUser: true,
        },
        {
          id: 'clm-4',
          placeLabel: '4TH',
          teamName: '@kithv',
          coins: 500,
          status: 'PENDING',
        },
        {
          id: 'clm-5',
          placeLabel: '5TH',
          teamName: '@Dice',
          coins: 250,
          status: 'CLAIMED',
          ticketCode: 'NB-CLM-398',
        },
      ],
    },
    spin: {
      segments: [
        { index: 0, label: '50', coins: 50, isTryAgain: false, fill: '#3474F7', textColor: '#010615' },
        { index: 1, label: '100', coins: 100, isTryAgain: false, fill: '#151B6D', textColor: '#F4F6FF' },
        { index: 2, label: 'TRY AGAIN', coins: 0, isTryAgain: true, fill: '#3474F7', textColor: '#010615' },
        { index: 3, label: '200', coins: 200, isTryAgain: false, fill: '#151B6D', textColor: '#F4F6FF' },
        { index: 4, label: '25', coins: 25, isTryAgain: false, fill: '#3474F7', textColor: '#010615' },
        { index: 5, label: '500', coins: 500, isTryAgain: false, fill: '#151B6D', textColor: '#F4F6FF' },
        { index: 6, label: 'TRY AGAIN', coins: 0, isTryAgain: true, fill: '#3474F7', textColor: '#010615' },
        { index: 7, label: '75', coins: 75, isTryAgain: false, fill: '#151B6D', textColor: '#F4F6FF' },
      ],
      hasSpunToday: false,
      lastResultIndex: null,
      statusMessage: '1 FREE SPIN TODAY',
    },
    spinWheel: {
      entries: [
        'Demo 1',
        'Demo 2',
        'Demo 3',
        'Demo 4',
        'Demo 5',
        'Demo 6',
        'Demo 7',
        'Demo 8',
      ],
      allowRepeatWinners: false,
      prizeLabel: '500 COINS GIVEAWAY',
      history: [],
    },
    profileContest: {
      description:
        'Image uploads open only when a community contest is live. Once one starts, members upload an entry, everyone can view and like it, and the winner is picked from the top entries.',
      prizeLabel: '750 COINS EACH',
      isOpen: false,
      entries: [],
      votedEntryId: null,
      userEntered: false,
    },
    frameStyles: ['SOLID', 'DOUBLE', 'TECH'],
    frameColors: [
      { id: 'green', name: 'Royal Amethyst', hex: '#3474F7' },
      { id: 'white', name: 'Frost White', hex: '#F4F6FF' },
      { id: 'gold', name: 'Champion Gold', hex: '#FFD166' },
      { id: 'purple', name: 'Cyber Purple', hex: '#B69CFF' },
      { id: 'coral', name: 'Crimson Coral', hex: '#FF7A7A' },
    ],
    sponsors: [
      {
        id: 'sp-title',
        name: 'TITLE SPONSOR',
        subtitle: 'YOUR LOGO HERE',
        tier: 'title',
      },
      { id: 'sp-1', name: 'SPONSOR 1', tier: 'partner' },
      { id: 'sp-2', name: 'SPONSOR 2', tier: 'partner' },
      { id: 'sp-3', name: 'SPONSOR 3', tier: 'partner' },
    ],
    zeno: createZenoData(),
    aboutPage: createAboutPageData(),
    rulesPage: createRulesPageData(),
  };
}
