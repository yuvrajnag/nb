import type { AboutPageData } from '../types/arena';

export function createAboutPageData(): AboutPageData {
  return {
    bannerTag: 'NOVA BLAZE  ·  PLATO GAMING GROUP',
    titlePrimary: 'NOVA BLAZE',
    titleAccent: 'COMMUNITY',
    subtitle: 'REDESIGNING THE ART OF GAMING  ·  POWERED BY ZENO 2.0',
    storyLead:
      'Nova Blaze is one of Plato’s most reputable and active English-speaking communities.',
    highlights: [
      { label: 'PLATFORM', value: 'PLATO' },
      { label: 'AI ENGINE', value: 'ZENO 2.0', accent: true },
      { label: 'STAFF TEAM', value: '20' },
      { label: 'XP RANKS', value: '498' },
    ],
    pillars: [
      {
        code: '01',
        title: 'STAFF & MEMBERS',
        description:
          'Friendly staff, engaging members and top-ranked Plato players. Connecting gamers beyond Plato through Roblox, CodM, MLBB and more.',
      },
      {
        code: '02',
        title: 'SPECIAL FEATURES',
        description:
          'Group chat powered by Zeno (our first-generation advanced AI bot, active 24/7).',
      },
      {
        code: '03',
        title: 'EVENTS & FUN',
        description:
          'Big events mixed with Creative ideas and exclusive Instagram & Discord giveaways.',
      },
    ],
    staffGroups: [
      {
        id: 'FOUNDER',
        title: 'FOUNDER',
        subtitle: 'THE CREATOR OF NOVA BLAZE',
        members: [
          {
            id: 'st-tuhin',
            handle: '@TUHIN',
            initials: 'TU',
            tier: 'FOUNDER',
            roleLabel: 'FOUNDER',
            bio: 'Founder of Nova Blaze who built the community from the ground up into one of Plato’s most reputable and active gaming groups.',
          },
        ],
      },
      {
        id: 'OWNER',
        title: 'OWNERS',
        subtitle: 'LEADERSHIP & EVENT DIRECTION',
        members: [
          {
            id: 'st-dice',
            handle: '@Dice',
            initials: 'DI',
            tier: 'OWNER',
            roleLabel: 'OWNER',
            extraTags: ['TOURNAMENT & EVENT MANAGER'],
            bio: 'Co-Owner and Tournament & Event Manager organizing flagship Plato brackets, prize events, and community competitions.',
          },
          {
            id: 'st-kim',
            handle: '@Kimche3e',
            initials: 'KI',
            tier: 'OWNER',
            roleLabel: 'OWNER',
            bio: 'Co-Owner supporting major Nova Blaze tournaments, seasonal rewards, and flagship community giveaways.',
          },
          {
            id: 'st-goose',
            handle: '@TheOGGoose',
            initials: 'OG',
            tier: 'OWNER',
            roleLabel: 'OWNER',
            bio: 'Co-Owner guiding community culture, competitive prizes, and Nova Blaze’s long-term direction on Plato.',
          },
          {
            id: 'st-zuriah',
            handle: '@zuriah',
            initials: 'ZU',
            tier: 'OWNER',
            roleLabel: 'OWNER',
            extraTags: ['EVENT MANAGER'],
            bio: 'Co-Owner and Event Manager designing community game nights, tournament calendars, and high-energy group events.',
          },
          {
            id: 'st-x1',
            handle: '@X1_i',
            initials: 'X1',
            tier: 'OWNER',
            roleLabel: 'OWNER',
            bio: 'Core Owner overseeing group governance, leadership decisions, and keeping Nova Blaze strong and welcoming for every player.',
          },
        ],
      },
      {
        id: 'ADMIN',
        title: 'ADMINS',
        subtitle: 'COMMUNITY OPERATIONS & PLAYER SUPPORT',
        members: [
          {
            id: 'st-babybee',
            handle: '@BabyBee',
            initials: 'BB',
            tier: 'ADMIN',
            roleLabel: 'ADMIN',
          },
          {
            id: 'st-zeuss',
            handle: '@Zeuss',
            initials: 'ZE',
            tier: 'ADMIN',
            roleLabel: 'ADMIN',
          },
          {
            id: 'st-diviii',
            handle: '@diviii',
            initials: 'DI',
            tier: 'ADMIN',
            roleLabel: 'ADMIN',
          },
          {
            id: 'st-viinay',
            handle: '@Viinay',
            initials: 'VI',
            tier: 'ADMIN',
            roleLabel: 'ADMIN',
          },
          {
            id: 'st-phew',
            handle: '@phew',
            initials: 'PH',
            tier: 'ADMIN',
            roleLabel: 'ADMIN',
          },
        ],
      },
      {
        id: 'MOD',
        title: 'MODERATORS',
        subtitle: 'CHAT PROTECTION, DISCORD & FAIR PLAY',
        members: [
          {
            id: 'st-ad4rshh',
            handle: '@AD4RSHH',
            initials: 'AD',
            tier: 'MOD',
            roleLabel: 'MOD',
            extraTags: ['DISCORD MANAGER'],
          },
          {
            id: 'st-kithv',
            handle: '@kithv',
            initials: 'KI',
            tier: 'MOD',
            roleLabel: 'MOD',
          },
          {
            id: 'st-elevxn',
            handle: '@elevxn',
            initials: 'EL',
            tier: 'MOD',
            roleLabel: 'MOD',
          },
          {
            id: 'st-eyn',
            handle: '@eyn',
            initials: 'EY',
            tier: 'MOD',
            roleLabel: 'MOD',
          },
          {
            id: 'st-zo1r',
            handle: '@ZO1R',
            initials: 'ZO',
            tier: 'MOD',
            roleLabel: 'MOD',
          },
          {
            id: 'st-srzt',
            handle: '@srzt',
            initials: 'SR',
            tier: 'MOD',
            roleLabel: 'MOD',
          },
        ],
      },
      {
        id: 'VOLUNTEER',
        title: 'VOLUNTEERS',
        subtitle: 'COMMUNITY HELPERS & EVENT SUPPORT',
        members: [
          {
            id: 'st-dion',
            handle: '@Dion',
            initials: 'DI',
            tier: 'VOLUNTEER',
            roleLabel: 'VOLUNTEER',
          },
          {
            id: 'st-afrizzle',
            handle: '@Afrizzle',
            initials: 'AF',
            tier: 'VOLUNTEER',
            roleLabel: 'VOLUNTEER',
          },
        ],
      },
      {
        id: 'DEV',
        title: 'TECH & DEVELOPMENT',
        subtitle: 'THE ARCHITECT BEHIND ZENO 2.0 & THE WEBSITE',
        members: [
          {
            id: 'st-hawtshot',
            handle: '@HawtShot',
            initials: 'HS',
            tier: 'DEV',
            roleLabel: 'DEV',
            extraTags: ['ZENO 2.0 CREATOR', 'WEB ARCHITECT'],
            bio: 'The developer behind the tech—engineered the Zeno 2.0 AI Bot, built the Nova Blaze website, and powers the community’s automation, mini-games, and digital platform.',
          },
        ],
      },
    ],
  };
}
