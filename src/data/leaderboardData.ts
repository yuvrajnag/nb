import type { LeaderboardEntry, RankTierName } from '../types/arena';

interface RawZenoPlayer {
  handle: string;
  level: number;
  rankTitle: RankTierName;
  xp: number;
  messages: number;
}

/**
 * Real Top active Nova Blaze players exported directly from Zeno 2.0 (plato-bot/bot.db).
 * Formula: level = floor(xp / 250) + 1. Refreshes every month.
 */
const ZENO_TOP_PLAYERS: RawZenoPlayer[] = [
  { handle: '@Sarlix', level: 87, rankTitle: 'APEX', xp: 21608, messages: 919 },
  { handle: '@zuriah', level: 66, rankTitle: 'APEX', xp: 16376, messages: 2249 },
  { handle: '@kithv', level: 64, rankTitle: 'APEX', xp: 15795, messages: 1071 },
  { handle: '@Zeux_', level: 51, rankTitle: 'APEX', xp: 12565, messages: 1453 },
  { handle: '@bluberryyess', level: 35, rankTitle: 'APEX', xp: 8590, messages: 787 },
  { handle: '@M_a_h_e', level: 33, rankTitle: 'APEX', xp: 8043, messages: 787 },
  { handle: '@Dice', level: 28, rankTitle: 'APEX', xp: 6752, messages: 1057 },
  { handle: '@diviii', level: 25, rankTitle: 'APEX', xp: 6201, messages: 675 },
  { handle: '@Viinay', level: 24, rankTitle: 'APEX', xp: 5867, messages: 311 },
  { handle: '@elevxn', level: 23, rankTitle: 'APEX', xp: 5691, messages: 511 },
  { handle: '@ViNaY___', level: 21, rankTitle: 'APEX', xp: 5080, messages: 293 },
  { handle: '@Isru', level: 19, rankTitle: 'COMMANDER', xp: 4578, messages: 301 },
  { handle: '@J_Baozi', level: 18, rankTitle: 'COMMANDER', xp: 4412, messages: 564 },
  { handle: '@wifelength13', level: 18, rankTitle: 'COMMANDER', xp: 4307, messages: 675 },
  { handle: '@ZO1R', level: 17, rankTitle: 'COMMANDER', xp: 4190, messages: 401 },
  { handle: '@evrena', level: 16, rankTitle: 'COMMANDER', xp: 3857, messages: 563 },
  { handle: '@Mistlune', level: 15, rankTitle: 'SENTINEL', xp: 3728, messages: 384 },
  { handle: '@TUHIN', level: 15, rankTitle: 'SENTINEL', xp: 3618, messages: 745 },
  { handle: '@X1_i', level: 15, rankTitle: 'SENTINEL', xp: 3573, messages: 802 },
  { handle: '@Insaan_19', level: 14, rankTitle: 'SENTINEL', xp: 3402, messages: 585 },
  { handle: '@ezxi', level: 13, rankTitle: 'SENTINEL', xp: 3233, messages: 285 },
  { handle: '@Vengeance_xx', level: 13, rankTitle: 'SENTINEL', xp: 3185, messages: 287 },
  { handle: '@Aceith', level: 12, rankTitle: 'SENTINEL', xp: 2860, messages: 96 },
  { handle: '@SingIsBack67', level: 12, rankTitle: 'SENTINEL', xp: 2857, messages: 225 },
  { handle: '@HawtShot', level: 12, rankTitle: 'SENTINEL', xp: 2848, messages: 728 },
  { handle: '@Hideo_', level: 12, rankTitle: 'SENTINEL', xp: 2802, messages: 229 },
  { handle: '@eyn', level: 10, rankTitle: 'VANGUARD', xp: 2442, messages: 230 },
  { handle: '@Sohow', level: 10, rankTitle: 'VANGUARD', xp: 2395, messages: 198 },
  { handle: '@Romeo', level: 10, rankTitle: 'VANGUARD', xp: 2310, messages: 120 },
];

export function createZenoLeaderboard(): LeaderboardEntry[] {
  return ZENO_TOP_PLAYERS.map((player, index) => {
    const rank = index + 1;
    return {
      rank,
      rankLabel: String(rank).padStart(2, '0'),
      playerName: player.handle,
      level: player.level,
      points: player.xp,
      rankTitle: player.rankTitle,
      messages: player.messages,
      isTopThree: rank <= 3,
      isFirst: rank === 1,
    };
  });
}
