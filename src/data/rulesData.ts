import type { RulesPageData } from '../types/arena';

export function createRulesPageData(): RulesPageData {
  return {
    bannerTag: 'NOVA BLAZE  ·  COMMUNITY GUIDELINES',
    titlePrimary: 'GROUP',
    titleAccent: 'RULES',
    subtitle: 'PLATO GC ETIQUETTE  ·  ZENO 2.0 SENTINEL  ·  TOURNAMENTS & PRIZE CLAIMS',
    highlights: [
      { label: 'LANGUAGE', value: 'ENGLISH' },
      { label: 'WARN LIMIT', value: '5 / 5', accent: true },
      { label: 'CHAT JAIL', value: '30 MIN' },
      { label: 'BAIL COST', value: '5 LVLS' },
    ],
    sections: [
      {
        id: 'rules-gc',
        eyebrow: 'MAIN GROUP CHAT',
        title: 'PLATO COMMUNITY RULES',
        accent: 'green',
        rules: [
          {
            code: '01',
            title: 'RESPECT ALL MEMBERS & STAFF',
            description:
              'Keep banter fun and friendly. Harassment, personal attacks, bullying, or toxic drama toward players or staff will not be tolerated.',
            penalty: 'WARNING / REMOVAL',
          },
          {
            code: '02',
            title: 'ENGLISH-ONLY MAIN CHAT',
            description:
              'Nova Blaze is an English-speaking Plato community. Keep Main GC conversations in English so every member and Zeno 2.0 can follow along.',
            penalty: 'AUTO-WARNING',
          },
          {
            code: '03',
            title: 'NO PROFANITY, SLURS OR BYPASSES',
            description:
              'Cursing, slurs, or disguised leetspeak bypasses (e.g., substituting numbers or symbols) are detected automatically by Zeno Sentinel.',
            penalty: 'INSTANT WARNING',
          },
          {
            code: '04',
            title: 'NO SPAM, FLOODING OR UNAUTHORIZED LINKS',
            description:
              'Do not flood messages, spam bot commands, or drop external group invites/links without prior Owner or Admin approval.',
            penalty: 'WARNING / MUTE',
          },
          {
            code: '05',
            title: 'NO NSFW OR SCAM CONTENT',
            description:
              'Zero tolerance for NSFW media, account-trading scams, impersonation, or phishing links across Plato, Discord, or Instagram.',
            penalty: 'PERMANENT BAN',
          },
        ],
      },
      {
        id: 'rules-zeno',
        eyebrow: 'ZENO 2.0 SENTINEL',
        title: 'WARNINGS, CHAT JAIL & XP RULES',
        accent: 'purple',
        rules: [
          {
            code: '06',
            title: '5-WARNING CHAT JAIL SYSTEM',
            description:
              'Reaching 5/5 warnings automatically places you in Chat Jail for 30 minutes—pausing Zeno commands and XP gains until your timer clears.',
            penalty: '30M CMD & XP BLOCK',
          },
          {
            code: '07',
            title: 'POSTING BAIL WITH /BAIL',
            description:
              'Need out early? Use /bail or /bail @friend to sacrifice 5 XP Levels, immediately clearing warnings (0/5) and releasing the player from Chat Jail.',
            penalty: '-5 XP LEVELS',
          },
          {
            code: '08',
            title: 'FAIR XP & MONTHLY LEADERBOARD',
            description:
              'XP is earned naturally through active group involvement (45s anti-spam cooldown, 250 XP/level). XP farming, alt boosting, or spam bursts result in XP revokes. Leaderboard refreshes monthly.',
            penalty: 'XP REVOKE',
          },
        ],
      },
      {
        id: 'rules-tourney',
        eyebrow: 'EVENTS & REWARDS',
        title: 'TOURNAMENTS & PRIZE CLAIM RULES',
        accent: 'gold',
        rules: [
          {
            code: '09',
            title: 'ON-TIME CHECK-IN & FAIR PLAY',
            description:
              'Join your scheduled Plato tournament matches on time with your registered handle. Cheating, teaming, or stalling rounds results in disqualification.',
            penalty: 'DISQUALIFICATION',
          },
          {
            code: '10',
            title: 'SUBMIT CLEAR MATCH PROOF',
            description:
              'Report match wins promptly with clear Plato victory screenshots as directed by Tournament & Event Managers (@Dice & @zuriah).',
            penalty: 'ROUND FORFEIT',
          },
          {
            code: '11',
            title: 'CLAIM PRIZES WITHIN THE WINDOW',
            description:
              'Once results post in Winners & Claims, confirm your name and prize money, generate your claim ticket, and claim within the active window. Unclaimed prizes expire after the deadline.',
            penalty: 'PRIZE EXPIRY',
          },
        ],
      },
    ],
  };
}
