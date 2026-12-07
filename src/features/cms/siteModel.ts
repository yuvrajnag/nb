import { createAboutPageData } from '../../data/aboutData';
import { createArenaEvents } from '../../data/eventsData';
import { createRulesPageData } from '../../data/rulesData';
import { createSeedSnapshot } from '../../data/seedData';
import { createZenoData } from '../../data/zenoData';
import type {
  AboutPageData,
  ArenaEvent,
  ArenaUpdate,
  FaqItem,
  QuickLinkItem,
  RulesPageData,
  ZenoData,
} from '../../types/arena';

export type EditablePageKey =
  | 'home'
  | 'arena'
  | 'events'
  | 'zeno'
  | 'about'
  | 'rules'
  | 'winners'
  | 'contests'
  | 'intro'
  | 'global';

export type SectionVisibility = 'all' | 'desktop' | 'mobile' | 'hidden';
export type SectionLayoutMode = 'default' | 'compact' | 'wide' | 'two-col' | 'three-col' | 'centered' | 'split-left' | 'split-right';

export interface BannerSlideConfig {
  id: string;
  label: string;
  desktopSrc: string;
  mobileSrc: string;
  clickUrl?: string;
  focalX?: number;
  focalY?: number;
  fit?: 'cover' | 'contain';
  hidden?: boolean;
}

export interface ManagedEventItem extends ArenaEvent {
  slug: string;
  previousSlugs?: string[];
  organizer?: string;
  sponsor?: string;
  registrationNote?: string;
  externalLink?: string;
  featured?: boolean;
  hidden?: boolean;
  archived?: boolean;
  displayOrder: number;
  imageFocalX?: number;
  imageFocalY?: number;
  imageFit?: 'cover' | 'contain';
}

export interface ManagedFrameItem {
  id: string;
  name: string;
  src: string;
  category: string;
  featured?: boolean;
  hidden?: boolean;
  sortOrder: number;
}

export interface ManagedContestItem {
  id: string;
  slug: string;
  title: string;
  description: string;
  rules: string;
  eligibility: string;
  prizeLabel: string;
  bannerUrl: string;
  startsLabel: string;
  endsLabel: string;
  judgingMode: 'community_and_judges' | 'judges_only' | 'community_votes';
  isOpen: boolean;
  hidden?: boolean;
}

export interface ManagedSponsorItem {
  id: string;
  name: string;
  subtitle: string;
  tier: 'title' | 'partner';
  logoUrl: string;
  linkUrl: string;
  hidden?: boolean;
}

export interface ManagedFormConfig {
  type: 'staff' | 'sponsor' | 'suggestion' | 'support';
  title: string;
  description: string;
  categoryLabel: string;
  helpText: string;
  enabled: boolean;
  extraQuestions: Array<{
    id: string;
    label: string;
    placeholder: string;
    required: boolean;
    fieldType: 'text' | 'textarea' | 'select';
    options?: string[];
  }>;
}

export type CustomBlockKind =
  | 'custom-banner'
  | 'custom-text'
  | 'custom-image-text'
  | 'custom-cards'
  | 'custom-cta'
  | 'custom-gallery'
  | 'custom-announcement'
  | 'custom-divider'
  | 'custom-spacer';

export interface CustomSectionData {
  eyebrow?: string;
  title?: string;
  body?: string;
  imageUrl?: string;
  imageAlt?: string;
  imageFit?: 'cover' | 'contain';
  buttonLabel?: string;
  buttonUrl?: string;
  secondaryLabel?: string;
  secondaryUrl?: string;
  align?: 'left' | 'center';
  accentColor?: string;
  heightPx?: number;
  cards?: Array<{
    id: string;
    badge?: string;
    title: string;
    description: string;
    imageUrl?: string;
    linkUrl?: string;
  }>;
  images?: Array<{
    id: string;
    url: string;
    caption: string;
  }>;
}

export interface PageSectionConfig {
  id: string;
  type: string;
  label: string;
  visibility: SectionVisibility;
  layout: SectionLayoutMode;
  headingOverride?: string;
  subtitleOverride?: string;
  bgTint?: string;
  custom?: CustomSectionData;
}

export interface SiteBranding {
  siteName: string;
  subtitle: string;
  tagline: string;
  logoUrl: string;
  headerLogoUrl: string;
  introLogoUrl: string;
  mobileLogoUrl: string;
  faviconUrl: string;
  defaultAvatarUrl: string;
  playersJoined: number;
  footerBrandText: string;
  footerTagline: string;
  showFooterGame: boolean;
  navLabels: {
    home: string;
    arena: string;
    zeno: string;
  };
  announcementBar: {
    enabled: boolean;
    text: string;
    linkLabel: string;
    linkUrl: string;
  };
}

export interface SiteThemeTokens {
  primaryAccent: string;
  secondaryAccent: string;
  highlightColor: string;
  mainBg: string;
  outerBg: string;
  cardBg: string;
  secondarySurface: string;
  textColor: string;
  mutedText: string;
  borderColor: string;
  headerBg: string;
  hudSurface: string;
  buttonBg: string;
  buttonText: string;
  glowIntensity: number; // 0 to 100
  headingFont: 'Orbitron' | 'Rajdhani' | 'Space Grotesk' | 'Exo 2' | 'Inter';
  bodyFont: 'Rajdhani' | 'Inter' | 'Space Grotesk' | 'Exo 2' | 'System UI';
  textScale: number; // 85 to 115 (%)
  sectionSpacing: 'compact' | 'normal' | 'spacious';
  cornerStyle: 'chamfer' | 'rounded' | 'sharp';
  borderThickness: 1 | 1.5 | 2;
}

export interface ThemePreset {
  id: string;
  name: string;
  protected?: boolean;
  tokens: SiteThemeTokens;
}

export interface SiteThemeConfig {
  activePresetId: string;
  tokens: SiteThemeTokens;
  customPresets: ThemePreset[];
}

export interface HomePageContent {
  banners: BannerSlideConfig[];
  carouselAutoplay: boolean;
  carouselIntervalMs: number;
  aboutSectionTitle: string;
  aboutHeadline: string;
  aboutLineOne: string;
  aboutLineTwo: string;
  aboutCtaLabel: string;
  aboutCtaUrl: string;
  aboutSecondaryLabel: string;
  aboutSecondaryUrl: string;
  eventsSectionTitle: string;
  eventsViewAllLabel: string;
  featuredEventId: string;
  themeSectionTitle: string;
  themeEyebrow: string;
  themeHeadline: string;
  themeDescription: string;
  themeBioTag: string;
  themeCopyBtnLabel: string;
  themeFrameBtnLabel: string;
  themeFrameBtnUrl: string;
  updatesSectionTitle: string;
  updates: ArenaUpdate[];
  leaderboardTitle: string;
  faqTitle: string;
  faqs: FaqItem[];
}

export interface ArenaPageContent {
  currentTitle: string;
  currentTournamentName: string;
  currentTournamentGame: string;
  currentTournamentPrize: string;
  currentTournamentNote: string;
  eventsTitle: string;
  bracketTitle: string;
  walletTitle: string;
  winnersTitle: string;
  spinTitle: string;
  contestTitle: string;
  framesTitle: string;
  framesSubtitle: string;
}

export interface EventsDirectoryContent {
  heroTag: string;
  heroTitle: string;
  heroSub: string;
  bdayTitle: string;
  bdaySubtitle: string;
  themedTitle: string;
  themedSubtitle: string;
}

export interface WinnersPageContent {
  heroTag: string;
  heroTitle: string;
  heroSub: string;
  claimInstructions: string;
  bannerUrl: string;
}

export interface IntroPageContent {
  titleFirst: string;
  titleSecond: string;
  tagline: string;
  subtitle: string;
  gateHint: string;
  signInLabel: string;
  footerText: string;
  artworkUrl: string;
  showPlanet: boolean;
}

export interface VisualSiteState {
  schemaVersion: 1;
  branding: SiteBranding;
  theme: SiteThemeConfig;
  pageSections: Record<EditablePageKey, PageSectionConfig[]>;
  home: HomePageContent;
  arena: ArenaPageContent;
  eventsPage: EventsDirectoryContent;
  events: ManagedEventItem[];
  zeno: ZenoData & { bannerUrl: string; introTitle: string };
  about: AboutPageData;
  sponsors: ManagedSponsorItem[];
  forms: ManagedFormConfig[];
  rules: RulesPageData;
  winners: WinnersPageContent;
  contests: ManagedContestItem[];
  frames: ManagedFrameItem[];
  intro: IntroPageContent;
  quickLinks: QuickLinkItem[];
}

export const ORIGINAL_NOVA_BLAZE_TOKENS: SiteThemeTokens = {
  primaryAccent: '#3474F7',
  secondaryAccent: '#4E4BDD',
  highlightColor: '#74AEF8',
  mainBg: '#010615',
  outerBg: '#010511',
  cardBg: '#060C37',
  secondarySurface: '#09124D',
  textColor: '#F4F6FF',
  mutedText: '#9BA9D8',
  borderColor: '#1B2866',
  headerBg: '#010615',
  hudSurface: '#050B2F',
  buttonBg: '#3474F7',
  buttonText: '#010615',
  glowIntensity: 65,
  headingFont: 'Orbitron',
  bodyFont: 'Rajdhani',
  textScale: 100,
  sectionSpacing: 'normal',
  cornerStyle: 'chamfer',
  borderThickness: 1.5,
};

export const BUILTIN_THEME_PRESETS: ThemePreset[] = [
  {
    id: 'original-nova-blaze',
    name: 'Original NOVA BLAZE',
    protected: true,
    tokens: { ...ORIGINAL_NOVA_BLAZE_TOKENS },
  },
  {
    id: 'crimson-blaze',
    name: 'Crimson',
    tokens: {
      ...ORIGINAL_NOVA_BLAZE_TOKENS,
      primaryAccent: '#EF4444',
      secondaryAccent: '#B91C1C',
      highlightColor: '#FCA5A5',
      mainBg: '#110306',
      outerBg: '#090103',
      cardBg: '#27070E',
      secondarySurface: '#3A0A15',
      textColor: '#FFF5F5',
      mutedText: '#E2A8B0',
      borderColor: '#5B1626',
      headerBg: '#120307',
      hudSurface: '#21060C',
      buttonBg: '#EF4444',
      buttonText: '#140305',
    },
  },
  {
    id: 'emerald-cyber',
    name: 'Emerald',
    tokens: {
      ...ORIGINAL_NOVA_BLAZE_TOKENS,
      primaryAccent: '#10B981',
      secondaryAccent: '#059669',
      highlightColor: '#6EE7B7',
      mainBg: '#02120E',
      outerBg: '#010B08',
      cardBg: '#06261E',
      secondarySurface: '#0B3A2E',
      textColor: '#ECFDF5',
      mutedText: '#9CD4BE',
      borderColor: '#145341',
      headerBg: '#02120E',
      hudSurface: '#052019',
      buttonBg: '#10B981',
      buttonText: '#02120D',
    },
  },
  {
    id: 'royal-purple',
    name: 'Royal Purple',
    tokens: {
      ...ORIGINAL_NOVA_BLAZE_TOKENS,
      primaryAccent: '#9333EA',
      secondaryAccent: '#6D28D9',
      highlightColor: '#D8B4FE',
      mainBg: '#0B0418',
      outerBg: '#06020F',
      cardBg: '#1B0B3B',
      secondarySurface: '#2B1359',
      textColor: '#FAF5FF',
      mutedText: '#C4B5FD',
      borderColor: '#4C1D95',
      headerBg: '#0C051B',
      hudSurface: '#170930',
      buttonBg: '#9333EA',
      buttonText: '#FFFFFF',
    },
  },
  {
    id: 'monochrome',
    name: 'Monochrome',
    tokens: {
      ...ORIGINAL_NOVA_BLAZE_TOKENS,
      primaryAccent: '#E2E8F0',
      secondaryAccent: '#94A3B8',
      highlightColor: '#FFFFFF',
      mainBg: '#07080A',
      outerBg: '#030406',
      cardBg: '#12151B',
      secondarySurface: '#1C2029',
      textColor: '#F8FAFC',
      mutedText: '#94A3B8',
      borderColor: '#334155',
      headerBg: '#08090C',
      hudSurface: '#101319',
      buttonBg: '#E2E8F0',
      buttonText: '#090B0E',
    },
  },
  {
    id: 'ice-blue',
    name: 'Ice Blue',
    tokens: {
      ...ORIGINAL_NOVA_BLAZE_TOKENS,
      primaryAccent: '#38BDF8',
      secondaryAccent: '#0284C7',
      highlightColor: '#BAE6FD',
      mainBg: '#020B16',
      outerBg: '#01070F',
      cardBg: '#061B33',
      secondarySurface: '#0B2B4F',
      textColor: '#F0F9FF',
      mutedText: '#93C5FD',
      borderColor: '#164E7A',
      headerBg: '#020C18',
      hudSurface: '#05172C',
      buttonBg: '#38BDF8',
      buttonText: '#02101F',
    },
  },
];

export const INITIAL_HOME_BANNERS: BannerSlideConfig[] = [
  {
    id: 'banner-novablaze',
    label: 'Nova Blaze Community — Play. Compete. Rise Above.',
    desktopSrc: '/banners/banner-novablaze.webp',
    mobileSrc: '/banners/banner-novablaze-sm.webp',
    fit: 'cover',
  },
  {
    id: 'banner-zeno',
    label: 'Nova Blaze Zeno 2.0 — Bigger. Bolder. Back.',
    desktopSrc: '/banners/banner-zeno.webp',
    mobileSrc: '/banners/banner-zeno-sm.webp',
    fit: 'cover',
  },
  {
    id: 'banner-events',
    label: 'Nova Blaze Community — Play. Win. Rise Together. Tournaments, Giveaways & Contests',
    desktopSrc: '/banners/banner-events.webp',
    mobileSrc: '/banners/banner-events-sm.webp',
    fit: 'cover',
  },
];

export const INITIAL_FRAMES: ManagedFrameItem[] = [
  { id: 'nova-blue', name: 'NOVA BLUE', src: '/frames/nova-blue.webp', category: 'Official', featured: true, sortOrder: 1 },
  { id: 'nova-silver', name: 'NOVA SILVER', src: '/frames/nova-silver.webp', category: 'Official', sortOrder: 2 },
  { id: 'nova-purple', name: 'NOVA PURPLE', src: '/frames/nova-purple.webp', category: 'Official', sortOrder: 3 },
  { id: 'nova-crimson', name: 'NOVA CRIMSON', src: '/frames/nova-crimson.webp', category: 'Official', sortOrder: 4 },
];

export const INITIAL_FORMS: ManagedFormConfig[] = [
  {
    type: 'staff',
    title: 'STAFF APPLICATION',
    description: 'Apply to help host events, moderate Plato GC, and grow NOVA BLAZE.',
    categoryLabel: 'Staff Team',
    helpText: 'Tell us your Plato experience, timezone, and why you want to join staff.',
    enabled: true,
    extraQuestions: [],
  },
  {
    type: 'sponsor',
    title: 'SPONSOR AN EVENT',
    description: 'Partner with NOVA BLAZE to sponsor Coins, Pips, or special themed tournaments.',
    categoryLabel: 'Sponsorship',
    helpText: 'Share your proposed prize pool and preferred event type.',
    enabled: true,
    extraQuestions: [],
  },
  {
    type: 'suggestion',
    title: 'SUGGESTIONS & IDEAS',
    description: 'Suggest new games, tournament formats, themes, or website improvements.',
    categoryLabel: 'Feedback',
    helpText: 'Every community suggestion is reviewed by our leads.',
    enabled: true,
    extraQuestions: [],
  },
  {
    type: 'support',
    title: 'SUPPORT & REPORTS',
    description: 'Need help with a prize claim, bug, or fair-play report? Reach staff directly.',
    categoryLabel: 'Support',
    helpText: 'Include clear details so staff can resolve your request quickly.',
    enabled: true,
    extraQuestions: [],
  },
];

export function createDefaultPageSections(): Record<EditablePageKey, PageSectionConfig[]> {
  return {
    home: [
      { id: 'home-banners', type: 'home-banners', label: 'Banner Carousel', visibility: 'all', layout: 'default' },
      { id: 'home-about', type: 'home-about', label: 'About NOVA BLAZE', visibility: 'all', layout: 'default' },
      { id: 'home-events', type: 'home-events', label: 'Events Showcase', visibility: 'all', layout: 'default' },
      { id: 'home-theme-kit', type: 'home-theme-kit', label: 'Community Theme Kit', visibility: 'all', layout: 'default' },
      { id: 'home-updates', type: 'home-updates', label: 'Latest Updates', visibility: 'all', layout: 'default' },
      { id: 'home-leaderboard', type: 'home-leaderboard', label: 'Leaderboard Preview', visibility: 'all', layout: 'default' },
      { id: 'home-faq', type: 'home-faq', label: 'FAQ', visibility: 'all', layout: 'default' },
    ],
    arena: [
      { id: 'arena-current', type: 'arena-current', label: 'Current Tournament', visibility: 'all', layout: 'default' },
      { id: 'arena-events', type: 'arena-events', label: 'Tournament Events', visibility: 'all', layout: 'default' },
      { id: 'arena-bracket', type: 'arena-bracket', label: 'Tournament Bracket', visibility: 'all', layout: 'default' },
      { id: 'arena-wallet', type: 'arena-wallet', label: 'Rewards Wallet', visibility: 'all', layout: 'default' },
      { id: 'arena-winners', type: 'arena-winners', label: 'Winners & Claims', visibility: 'all', layout: 'default' },
      { id: 'arena-spin-contest', type: 'arena-spin-contest', label: 'Spin Wheel & Creative Contest', visibility: 'all', layout: 'two-col' },
      { id: 'arena-frames', type: 'arena-frames', label: 'Frame Studio', visibility: 'all', layout: 'default' },
    ],
    events: [
      { id: 'events-hero', type: 'events-hero', label: 'Events Header Banner', visibility: 'all', layout: 'default' },
      { id: 'events-grid', type: 'events-grid', label: 'All Event Cards', visibility: 'all', layout: 'default' },
    ],
    zeno: [
      { id: 'zeno-banner', type: 'zeno-banner', label: 'Zeno Hero Banner', visibility: 'all', layout: 'default' },
      { id: 'zeno-about', type: 'zeno-about', label: 'About Zeno 2.0', visibility: 'all', layout: 'default' },
      { id: 'zeno-commands', type: 'zeno-commands', label: 'Bot Commands', visibility: 'all', layout: 'default' },
      { id: 'zeno-games', type: 'zeno-games', label: 'Chat Games', visibility: 'all', layout: 'default' },
      { id: 'zeno-stickers', type: 'zeno-stickers', label: 'Sticker Packs', visibility: 'all', layout: 'default' },
      { id: 'zeno-features', type: 'zeno-features', label: 'Feature Highlights', visibility: 'all', layout: 'default' },
    ],
    about: [
      { id: 'about-hero', type: 'about-hero', label: 'Community Intro & Story', visibility: 'all', layout: 'default' },
      { id: 'about-staff', type: 'about-staff', label: 'Staff Directory', visibility: 'all', layout: 'default' },
      { id: 'about-sponsors', type: 'about-sponsors', label: 'Sponsors & Partners', visibility: 'all', layout: 'default' },
      { id: 'about-forms', type: 'about-forms', label: 'Community Forms', visibility: 'all', layout: 'default' },
    ],
    rules: [
      { id: 'rules-hero', type: 'rules-hero', label: 'Rules Banner', visibility: 'all', layout: 'default' },
      { id: 'rules-list', type: 'rules-list', label: 'Rule Categories', visibility: 'all', layout: 'default' },
    ],
    winners: [
      { id: 'winners-hero', type: 'winners-hero', label: 'Winners Hall Header', visibility: 'all', layout: 'default' },
      { id: 'winners-board', type: 'winners-board', label: 'Winners Table & Podium', visibility: 'all', layout: 'default' },
    ],
    contests: [
      { id: 'contests-hero', type: 'contests-hero', label: 'Contest Header & Rules', visibility: 'all', layout: 'default' },
      { id: 'contests-entries', type: 'contests-entries', label: 'Entries & Voting', visibility: 'all', layout: 'default' },
    ],
    intro: [
      { id: 'intro-hero', type: 'intro-hero', label: 'Welcome Sign-In Gate', visibility: 'all', layout: 'default' },
    ],
    global: [
      { id: 'global-quicklinks', type: 'global-quicklinks', label: 'Quick Links Bar', visibility: 'all', layout: 'default' },
      { id: 'global-footer', type: 'global-footer', label: 'Footer & Mini-Game', visibility: 'all', layout: 'default' },
    ],
  };
}

/**
 * Protected Original NOVA BLAZE Baseline:
 * Imports 100% of existing real website copy, banners, events, staff, rules,
 * Zeno catalog, FAQs, frames, and colors so admins edit actual existing content.
 */
export function createOriginalSiteBaseline(): VisualSiteState {
  const seed = createSeedSnapshot();
  const realEvents = createArenaEvents();
  const realAbout = createAboutPageData();
  const realRules = createRulesPageData();
  const realZeno = createZenoData();

  return {
    schemaVersion: 1,
    branding: {
      siteName: seed.brandName,
      subtitle: seed.brandSubtitle,
      tagline: 'REDEFINING THE ART OF GAMING',
      logoUrl: '',
      headerLogoUrl: '',
      introLogoUrl: '',
      mobileLogoUrl: '',
      faviconUrl: '',
      defaultAvatarUrl: '',
      playersJoined: seed.playersJoined,
      footerBrandText: 'NOVA BLAZE',
      footerTagline: 'BUILT FOR PLAYERS. POWERED BY ZENO.',
      showFooterGame: true,
      navLabels: {
        home: 'HOME',
        arena: 'ARENA',
        zeno: 'ZENO',
      },
      announcementBar: {
        enabled: false,
        text: 'Welcome to NOVA BLAZE — check out upcoming Plato events and tournaments!',
        linkLabel: 'VIEW EVENTS',
        linkUrl: '/events',
      },
    },
    theme: {
      activePresetId: 'original-nova-blaze',
      tokens: { ...ORIGINAL_NOVA_BLAZE_TOKENS },
      customPresets: [],
    },
    pageSections: createDefaultPageSections(),
    home: {
      banners: structuredClone(INITIAL_HOME_BANNERS),
      carouselAutoplay: true,
      carouselIntervalMs: 5000,
      aboutSectionTitle: seed.about.sectionTitle,
      aboutHeadline: seed.about.headline,
      aboutLineOne: seed.about.lineOne,
      aboutLineTwo: seed.about.lineTwo,
      aboutCtaLabel: seed.about.ctaLabel,
      aboutCtaUrl: '/about',
      aboutSecondaryLabel: 'RULES',
      aboutSecondaryUrl: '/rules',
      eventsSectionTitle: 'EVENTS',
      eventsViewAllLabel: 'VIEW ALL >',
      featuredEventId: realEvents[0]?.id ?? '',
      themeSectionTitle: 'REP NOVA BLAZE',
      themeEyebrow: 'OFFICIAL PLATO IDENTITY · COMMUNITY THEME',
      themeHeadline: 'GET INTO THE NOVA BLAZE THEME',
      themeDescription:
        'Stand out across Plato — copy our official community bio tag and customize your matching Nova Blaze avatar frame.',
      themeBioTag: '» NOVΛ ✧ BLAZΞ «',
      themeCopyBtnLabel: 'COPY BIO',
      themeFrameBtnLabel: 'GET FRAME',
      themeFrameBtnUrl: '/tournaments#frame-creation',
      updatesSectionTitle: 'LATEST UPDATES',
      updates: structuredClone(seed.updates),
      leaderboardTitle: 'LEADERBOARD',
      faqTitle: 'FAQ',
      faqs: structuredClone(seed.faqs),
    },
    arena: {
      currentTitle: 'CURRENT TOURNAMENT',
      currentTournamentName: seed.currentTournament.name,
      currentTournamentGame: seed.currentTournament.roundLabel,
      currentTournamentPrize: `${seed.currentTournament.prizePool.toLocaleString()} COINS`,
      currentTournamentNote: seed.currentTournament.subtitle,
      eventsTitle: 'EVENTS',
      bracketTitle: 'BRACKET',
      walletTitle: 'WALLET',
      winnersTitle: 'WINNERS & CLAIMS',
      spinTitle: 'SPIN WHEEL',
      contestTitle: 'PROFILE CONTEST',
      framesTitle: 'FRAME STUDIO',
      framesSubtitle: 'Upload your avatar, align it cleanly, and export a 1254 × 1254 PNG with official NOVA BLAZE frames.',
    },
    eventsPage: {
      heroTag: 'NOVA BLAZE · EVENTS DIRECTORY',
      heroTitle: 'ALL EVENTS',
      heroSub: 'BROWSE EVERY NOVA BLAZE BIRTHDAY CELEBRATION & THEMED EVENT',
      bdayTitle: 'BIRTHDAY EVENTS',
      bdaySubtitle: 'Community birthday bashes, themed celebrations & special giveaways.',
      themedTitle: 'THEMED EVENTS',
      themedSubtitle: 'Signature Nova Blaze themed events, faction battles & marathon showdowns.',
    },
    events: realEvents.map((ev, idx) => ({
      ...structuredClone(ev),
      slug: ev.id,
      previousSlugs: [],
      organizer: 'NOVA BLAZE Staff',
      sponsor: '',
      registrationNote: ev.requirements,
      externalLink: '',
      featured: idx === 0,
      hidden: false,
      archived: false,
      displayOrder: idx,
      imageFocalX: 50,
      imageFocalY: 50,
      imageFit: 'cover',
    })),
    zeno: {
      ...structuredClone(realZeno),
      bannerUrl: '/banners/banner-zeno.webp',
      introTitle: 'ABOUT ZENO 2.0',
    },
    about: structuredClone(realAbout),
    sponsors: [],
    forms: structuredClone(INITIAL_FORMS),
    rules: structuredClone(realRules),
    winners: {
      heroTag: 'NOVA BLAZE · HALL OF WINNERS',
      heroTitle: 'DICE BDAY BASH — ALL WINNERS',
      heroSub: 'Verified prize distributions across Mixed Tour, Ocho, Ludo, Black Star & Bingo.',
      claimInstructions: 'Verified winners can claim eligible prizes through their Ticket Center before the event deadline.',
      bannerUrl: '/events/dice-bday.webp',
    },
    contests: [
      {
        id: 'profile-showcase',
        slug: 'profile-showcase',
        title: 'PROFILE DESIGN CONTEST',
        description: seed.profileContest.description,
        rules: 'Submit one original Plato profile design. Top community votes + official staff judge pick win.',
        eligibility: 'Open to all linked NOVA BLAZE members',
        prizeLabel: seed.profileContest.prizeLabel,
        bannerUrl: '',
        startsLabel: 'Active Season',
        endsLabel: 'Announced in Plato GC',
        judgingMode: 'community_and_judges',
        isOpen: seed.profileContest.isOpen,
        hidden: false,
      },
    ],
    frames: structuredClone(INITIAL_FRAMES),
    intro: {
      titleFirst: 'NOVA',
      titleSecond: 'BLAZE',
      tagline: 'REDEFINING THE ART OF GAMING',
      subtitle: 'Your arena. Your community. Your legacy.',
      gateHint: 'Discover tournaments, explore rankings and connect with the community.',
      signInLabel: 'SIGN IN WITH GOOGLE',
      footerText: 'BUILT FOR PLAYERS. POWERED BY ZENO.',
      artworkUrl: '',
      showPlanet: true,
    },
    quickLinks: structuredClone(seed.quickLinks),
  };
}

/**
 * Safely merges stored remote JSON with the baseline structure WITHOUT resurrecting
 * intentionally removed/emptied arrays (banners, events, frames, staff, faqs, etc.).
 */
export function hydrateVisualSiteState(raw: unknown): VisualSiteState {
  const baseline = createOriginalSiteBaseline();
  if (!raw || typeof raw !== 'object') return baseline;
  const src = raw as Partial<VisualSiteState>;

  return {
    schemaVersion: 1,
    branding: {
      ...baseline.branding,
      ...(src.branding ?? {}),
      navLabels: {
        ...baseline.branding.navLabels,
        ...(src.branding?.navLabels ?? {}),
      },
      announcementBar: {
        ...baseline.branding.announcementBar,
        ...(src.branding?.announcementBar ?? {}),
      },
    },
    theme: {
      activePresetId: src.theme?.activePresetId ?? baseline.theme.activePresetId,
      tokens: {
        ...baseline.theme.tokens,
        ...(src.theme?.tokens ?? {}),
      },
      customPresets: Array.isArray(src.theme?.customPresets) ? src.theme.customPresets : [],
    },
    pageSections: {
      ...baseline.pageSections,
      ...(src.pageSections ?? {}),
    },
    home: {
      ...baseline.home,
      ...(src.home ?? {}),
      banners: Array.isArray(src.home?.banners) ? src.home.banners : baseline.home.banners,
      updates: Array.isArray(src.home?.updates) ? src.home.updates : baseline.home.updates,
      faqs: Array.isArray(src.home?.faqs) ? src.home.faqs : baseline.home.faqs,
    },
    arena: {
      ...baseline.arena,
      ...(src.arena ?? {}),
    },
    eventsPage: {
      ...baseline.eventsPage,
      ...(src.eventsPage ?? {}),
    },
    // Respect intentionally empty events array if already published!
    events: Array.isArray(src.events) ? src.events : baseline.events,
    zeno: {
      ...baseline.zeno,
      ...(src.zeno ?? {}),
    },
    about: {
      ...baseline.about,
      ...(src.about ?? {}),
      staffGroups: Array.isArray(src.about?.staffGroups) ? src.about.staffGroups : baseline.about.staffGroups,
      pillars: Array.isArray(src.about?.pillars) ? src.about.pillars : baseline.about.pillars,
      highlights: Array.isArray(src.about?.highlights) ? src.about.highlights : baseline.about.highlights,
    },
    sponsors: Array.isArray(src.sponsors) ? src.sponsors : baseline.sponsors,
    forms: Array.isArray(src.forms) ? src.forms : baseline.forms,
    rules: {
      ...baseline.rules,
      ...(src.rules ?? {}),
      sections: Array.isArray(src.rules?.sections) ? src.rules.sections : baseline.rules.sections,
    },
    winners: {
      ...baseline.winners,
      ...(src.winners ?? {}),
    },
    contests: Array.isArray(src.contests) ? src.contests : baseline.contests,
    // Respect intentionally empty frames list if admin disabled/removed all frames!
    frames: Array.isArray(src.frames) ? src.frames : baseline.frames,
    intro: {
      ...baseline.intro,
      ...(src.intro ?? {}),
    },
    quickLinks: Array.isArray(src.quickLinks) ? src.quickLinks : baseline.quickLinks,
  };
}

// ─────────────────────────── SECURITY VALIDATION HELPERS ───────────────────────────

const HEX_COLOR_RE = /^#[0-9a-fA-F]{6}$/;

export function sanitizeHexColor(value: string, fallback: string): string {
  const trimmed = (value || '').trim();
  return HEX_COLOR_RE.test(trimmed) ? trimmed.toUpperCase() : fallback;
}

export function sanitizeSafeUrl(raw: string): { valid: boolean; value: string; reason?: string } {
  const trimmed = (raw || '').trim();
  if (!trimmed) return { valid: true, value: '' };
  if (trimmed.startsWith('/') || trimmed.startsWith('#')) {
    if (trimmed.startsWith('//')) {
      return { valid: false, value: '', reason: 'Protocol-relative URLs are not allowed.' };
    }
    return { valid: true, value: trimmed };
  }
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return { valid: true, value: parsed.toString() };
    }
    return { valid: false, value: '', reason: 'Only https:// links or site pages are allowed.' };
  } catch {
    return { valid: false, value: '', reason: 'Please choose a page or enter a valid https:// link.' };
  }
}

export function sanitizePlainOrRichText(raw: string): string {
  return String(raw ?? '')
    .replace(/<\s*script[^>]*>[\s\S]*?<\s*\/\s*script>/gi, '')
    .replace(/<[^>]+>/g, '');
}

function hexToRgb(hex: string): string {
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return '52, 116, 247';
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  return `${r}, ${g}, ${b}`;
}

function fontStack(name: SiteThemeTokens['headingFont'] | SiteThemeTokens['bodyFont']): string {
  switch (name) {
    case 'Orbitron':
      return "'Orbitron', sans-serif";
    case 'Rajdhani':
      return "'Rajdhani', sans-serif";
    case 'Space Grotesk':
      return "'Space Grotesk', 'Rajdhani', sans-serif";
    case 'Exo 2':
      return "'Exo 2', 'Orbitron', sans-serif";
    case 'Inter':
      return "'Inter', system-ui, -apple-system, sans-serif";
    default:
      return "system-ui, -apple-system, 'Segoe UI', sans-serif";
  }
}

export function computeThemeCssVars(tokens: SiteThemeTokens): Record<string, string> {
  const p = sanitizeHexColor(tokens.primaryAccent, ORIGINAL_NOVA_BLAZE_TOKENS.primaryAccent);
  const s = sanitizeHexColor(tokens.secondaryAccent, ORIGINAL_NOVA_BLAZE_TOKENS.secondaryAccent);
  const h = sanitizeHexColor(tokens.highlightColor, ORIGINAL_NOVA_BLAZE_TOKENS.highlightColor);
  const bg = sanitizeHexColor(tokens.mainBg, ORIGINAL_NOVA_BLAZE_TOKENS.mainBg);
  const outer = sanitizeHexColor(tokens.outerBg, ORIGINAL_NOVA_BLAZE_TOKENS.outerBg);
  const card = sanitizeHexColor(tokens.cardBg, ORIGINAL_NOVA_BLAZE_TOKENS.cardBg);
  const surface = sanitizeHexColor(tokens.secondarySurface, ORIGINAL_NOVA_BLAZE_TOKENS.secondarySurface);
  const text = sanitizeHexColor(tokens.textColor, ORIGINAL_NOVA_BLAZE_TOKENS.textColor);
  const muted = sanitizeHexColor(tokens.mutedText, ORIGINAL_NOVA_BLAZE_TOKENS.mutedText);
  const line = sanitizeHexColor(tokens.borderColor, ORIGINAL_NOVA_BLAZE_TOKENS.borderColor);
  const hud = sanitizeHexColor(tokens.hudSurface, ORIGINAL_NOVA_BLAZE_TOKENS.hudSurface);
  const btnBg = sanitizeHexColor(tokens.buttonBg, p);
  const btnText = sanitizeHexColor(tokens.buttonText, ORIGINAL_NOVA_BLAZE_TOKENS.buttonText);

  const glowAlpha = Math.max(0, Math.min(100, Number(tokens.glowIntensity ?? 65))) / 100;
  const pRgb = hexToRgb(p);
  const sRgb = hexToRgb(s);
  const hRgb = hexToRgb(h);
  const bgRgb = hexToRgb(bg);
  const cardRgb = hexToRgb(card);
  const hudRgb = hexToRgb(hud);
  const lineRgb = hexToRgb(line);
  const textRgb = hexToRgb(text);

  const spacingScale =
    tokens.sectionSpacing === 'compact' ? '0.78' : tokens.sectionSpacing === 'spacious' ? '1.24' : '1';
  const radiusVal =
    tokens.cornerStyle === 'rounded' ? '14px' : tokens.cornerStyle === 'sharp' ? '0px' : '0px';

  return {
    '--green': btnBg,
    '--accent': p,
    '--accent-hover': h,
    '--accent-bright': h,
    '--accent-rgb': pRgb,
    '--secondary-rgb': sRgb,
    '--highlight-rgb': hRgb,
    '--bg-rgb': bgRgb,
    '--card-rgb': cardRgb,
    '--hud-rgb': hudRgb,
    '--line-rgb': lineRgb,
    '--text-rgb': textRgb,
    '--text': text,
    '--muted': muted,
    '--card': card,
    '--line': line,
    '--bg': bg,
    '--outer': outer,
    '--gold': h,
    '--ink-dark': btnText,
    '--green-bolt-dark': s,
    '--green-edge-mid': s,
    '--frame-stroke': s,
    '--bracket-stroke': p,
    '--card-row': surface,
    '--card-tile': surface,
    '--card-art': card,
    '--card-top1': surface,
    '--card-ready': surface,
    '--card-hex': s,
    '--card-upcoming': hud,
    '--card-over': outer,
    '--card-pill': card,
    '--hud-outer': outer,
    '--hud-inner': hud,
    '--wheel-bg': bg,
    '--sheet-bg': hud,
    '--gold-bg': surface,
    '--cyan': h,
    '--purple': s,
    '--bracket-glow': `rgba(${pRgb}, ${(0.55 * glowAlpha).toFixed(2)})`,
    '--glow-blue': `rgba(${pRgb}, ${(0.45 * glowAlpha).toFixed(2)})`,
    '--glow-violet': `rgba(${sRgb}, ${(0.38 * glowAlpha).toFixed(2)})`,
    '--glow-cyan': `rgba(${hRgb}, ${(0.34 * glowAlpha).toFixed(2)})`,
    '--grad-hero': `radial-gradient(78% 120% at 88% 12%, rgba(${pRgb}, ${(0.24 * glowAlpha).toFixed(2)}) 0%, transparent 58%), radial-gradient(65% 95% at 12% 100%, rgba(${sRgb}, ${(0.18 * glowAlpha).toFixed(2)}) 0%, transparent 56%), linear-gradient(145deg, ${card} 0%, ${hud} 52%, ${bg} 100%)`,
    '--grad-ban': `radial-gradient(90% 80% at 92% 8%, rgba(${pRgb}, ${(0.2 * glowAlpha).toFixed(2)}) 0%, transparent 56%), linear-gradient(175deg, ${card} 0%, ${hud} 58%, ${bg} 100%)`,
    '--wallet-gradient': `linear-gradient(140deg, ${surface} 0%, ${card} 46%, ${bg} 74%, ${hud} 100%)`,
    '--font-display': fontStack(tokens.headingFont),
    '--font-body': fontStack(tokens.bodyFont),
    '--cms-text-scale': `${Math.max(85, Math.min(115, Number(tokens.textScale || 100))) / 100}`,
    '--cms-section-scale': spacingScale,
    '--cms-radius': radiusVal,
    '--cms-border-w': `${tokens.borderThickness || 1.5}px`,
  };
}

export function applyThemeToElement(el: HTMLElement | null, tokens: SiteThemeTokens): void {
  if (!el) return;
  const vars = computeThemeCssVars(tokens);
  for (const [key, val] of Object.entries(vars)) {
    el.style.setProperty(key, val);
  }
}

export function clearThemeFromElement(el: HTMLElement | null): void {
  if (!el) return;
  const vars = computeThemeCssVars(ORIGINAL_NOVA_BLAZE_TOKENS);
  for (const key of Object.keys(vars)) {
    el.style.removeProperty(key);
  }
}

export function applyBrandingToDocument(branding: SiteBranding): void {
  if (typeof document === 'undefined') return;
  if (branding.siteName) {
    document.title = `${branding.siteName} — ${branding.subtitle || 'Plato Gaming Community'}`;
  }
  if (branding.faviconUrl) {
    let link = document.querySelector<HTMLLinkElement>("link[rel~='icon']");
    if (!link) {
      link = document.createElement('link');
      link.rel = 'icon';
      document.head.appendChild(link);
    }
    link.href = branding.faviconUrl;
  }
}

export interface ChangeSummaryItem {
  area: EditablePageKey | 'branding' | 'theme';
  label: string;
  detail: string;
}

export function computeChangeSummary(
  published: VisualSiteState,
  draft: VisualSiteState,
): ChangeSummaryItem[] {
  const changes: ChangeSummaryItem[] = [];
  const eq = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);

  if (!eq(published.branding, draft.branding)) {
    const parts: string[] = [];
    if (published.branding.siteName !== draft.branding.siteName) parts.push('website name');
    if (published.branding.logoUrl !== draft.branding.logoUrl) parts.push('logo');
    if (published.branding.playersJoined !== draft.branding.playersJoined) parts.push('member count');
    if (!eq(published.branding.announcementBar, draft.branding.announcementBar)) parts.push('announcement bar');
    changes.push({
      area: 'branding',
      label: 'Branding & Logo',
      detail: parts.length ? `Updated ${parts.join(', ')}` : 'Updated global branding',
    });
  }

  if (!eq(published.theme, draft.theme)) {
    changes.push({
      area: 'theme',
      label: 'Colors & Theme',
      detail: 'Updated website design & colors',
    });
  }

  if (!eq(published.home, draft.home) || !eq(published.pageSections.home, draft.pageSections.home)) {
    changes.push({ area: 'home', label: 'Home Page', detail: 'Updated banners, text, or section layout' });
  }
  if (!eq(published.events, draft.events) || !eq(published.eventsPage, draft.eventsPage)) {
    changes.push({ area: 'events', label: 'Events', detail: 'Updated event cards or schedule details' });
  }
  if (
    !eq(published.arena, draft.arena) ||
    !eq(published.frames, draft.frames) ||
    !eq(published.pageSections.arena, draft.pageSections.arena)
  ) {
    changes.push({ area: 'arena', label: 'Arena & Frames', detail: 'Updated Arena sections or frames' });
  }
  if (!eq(published.contests, draft.contests)) {
    changes.push({ area: 'contests', label: 'Creative Contests', detail: 'Updated contest settings' });
  }
  if (!eq(published.zeno, draft.zeno) || !eq(published.pageSections.zeno, draft.pageSections.zeno)) {
    changes.push({ area: 'zeno', label: 'Zeno Page', detail: 'Updated Zeno bot info or sections' });
  }
  if (
    !eq(published.about, draft.about) ||
    !eq(published.sponsors, draft.sponsors) ||
    !eq(published.forms, draft.forms) ||
    !eq(published.pageSections.about, draft.pageSections.about)
  ) {
    changes.push({ area: 'about', label: 'About, Staff & Forms', detail: 'Updated community info, staff, or forms' });
  }
  if (!eq(published.rules, draft.rules) || !eq(published.pageSections.rules, draft.pageSections.rules)) {
    changes.push({ area: 'rules', label: 'Rules Page', detail: 'Updated community rules' });
  }
  if (!eq(published.winners, draft.winners)) {
    changes.push({ area: 'winners', label: 'Winners Page', detail: 'Updated winners presentation' });
  }
  if (!eq(published.intro, draft.intro)) {
    changes.push({ area: 'intro', label: 'Intro Sign-In Page', detail: 'Updated intro presentation' });
  }
  if (!eq(published.quickLinks, draft.quickLinks) || !eq(published.pageSections.global, draft.pageSections.global)) {
    changes.push({ area: 'global', label: 'Navigation & Footer', detail: 'Updated quick links or footer' });
  }

  return changes;
}

/**
 * Replaces an image URL across every image reference in the VisualSiteState
 * when an administrator chooses "Replace everywhere this asset is used".
 */
export function replaceMediaUrlEverywhere(
  state: VisualSiteState,
  oldUrl: string,
  newUrl: string,
): VisualSiteState {
  if (!oldUrl || !newUrl || oldUrl === newUrl) return state;
  const clone = structuredClone(state);
  const walk = (node: unknown): unknown => {
    if (typeof node === 'string') {
      return node === oldUrl ? newUrl : node;
    }
    if (Array.isArray(node)) {
      return node.map(walk);
    }
    if (node && typeof node === 'object') {
      const rec = node as Record<string, unknown>;
      for (const k of Object.keys(rec)) {
        rec[k] = walk(rec[k]);
      }
      return rec;
    }
    return node;
  };
  return walk(clone) as VisualSiteState;
}

export function isSectionVisibleForDevice(
  vis: SectionVisibility,
  isDesktop: boolean,
): boolean {
  if (vis === 'hidden') return false;
  if (vis === 'desktop') return isDesktop;
  if (vis === 'mobile') return !isDesktop;
  return true;
}

export function createCustomSection(kind: CustomBlockKind, index: number): PageSectionConfig {
  const id = `${kind}-${Date.now().toString(36)}-${index}`;
  const map: Record<CustomBlockKind, { label: string; custom: CustomSectionData }> = {
    'custom-banner': {
      label: 'Banner Block',
      custom: {
        eyebrow: 'FEATURED ANNOUNCEMENT',
        title: 'NEW SEASON HIGHLIGHTS',
        body: 'Tap the pencil to customize this banner text, button, or upload a WebP background image.',
        buttonLabel: 'EXPLORE',
        buttonUrl: '/events',
        align: 'left',
      },
    },
    'custom-text': {
      label: 'Text Section',
      custom: {
        eyebrow: 'COMMUNITY UPDATE',
        title: 'SECTION HEADING',
        body: 'Write your message here. Use **bold** or bullet points to keep announcements crisp and easy to read.',
        align: 'left',
      },
    },
    'custom-image-text': {
      label: 'Image + Text',
      custom: {
        eyebrow: 'SPOTLIGHT',
        title: 'COMMUNITY SPOTLIGHT',
        body: 'Pair artwork or an event poster beside a short story and call-to-action button.',
        imageUrl: '/banners/banner-novablaze.webp',
        imageAlt: 'Community highlight',
        imageFit: 'cover',
        buttonLabel: 'LEARN MORE',
        buttonUrl: '/about',
      },
    },
    'custom-cards': {
      label: 'Feature Cards',
      custom: {
        title: 'HIGHLIGHTS',
        cards: [
          { id: 'c1', badge: '01', title: 'WEEKLY EVENTS', description: 'Join curated Plato events every week.' },
          { id: 'c2', badge: '02', title: 'FAIR PLAY', description: 'Verified winners and transparent prize claims.' },
          { id: 'c3', badge: '03', title: 'COMMUNITY', description: 'Active squad chats powered by Zeno 2.0.' },
        ],
      },
    },
    'custom-cta': {
      label: 'Button Group',
      custom: {
        title: 'READY TO COMPETE?',
        body: 'Jump straight into the Arena or check community guidelines.',
        buttonLabel: 'OPEN ARENA',
        buttonUrl: '/tournaments',
        secondaryLabel: 'VIEW RULES',
        secondaryUrl: '/rules',
        align: 'center',
      },
    },
    'custom-gallery': {
      label: 'Image Gallery',
      custom: {
        title: 'COMMUNITY GALLERY',
        images: [
          { id: 'g1', url: '/banners/banner-novablaze.webp', caption: 'Nova Blaze Arena' },
          { id: 'g2', url: '/banners/banner-zeno.webp', caption: 'Zeno 2.0' },
        ],
      },
    },
    'custom-announcement': {
      label: 'Notice Strip',
      custom: {
        eyebrow: 'NOTICE',
        title: 'IMPORTANT COMMUNITY UPDATE',
        body: 'Share a quick update, giveaway reminder, or maintenance note right on the page.',
        buttonLabel: 'DETAILS',
        buttonUrl: '/events',
      },
    },
    'custom-divider': {
      label: 'Divider Line',
      custom: { title: '' },
    },
    'custom-spacer': {
      label: 'Spacer',
      custom: { heightPx: 32 },
    },
  };

  return {
    id,
    type: kind,
    label: map[kind].label,
    visibility: 'all',
    layout: 'default',
    custom: map[kind].custom,
  };
}
