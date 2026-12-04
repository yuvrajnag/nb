export type DiceEventCategory =
  | 'all'
  | 'bingo'
  | 'mixed'
  | 'ocho'
  | 'ludo'
  | 'black_star';

export type ClaimHost = '@Dice' | '@Zuriah' | '@Lucifer' | '@F2' | 'Staff';

export interface DiceWinnerEntry {
  id: string;
  category: Exclude<DiceEventCategory, 'all'>;
  eventLabel: string;
  winner: string;
  wins: number;
  winsLabel: string;
  coins: number;
  pips?: number;
  prizeDisplay: string;
  claimFrom: ClaimHost;
}

export interface DicePodiumSpot {
  place: 1 | 2 | 3;
  placeLabel: string;
  initial: string;
  winner: string;
  pips: number;
  coins: number;
  prizeLabel: string;
  claimFrom: ClaimHost;
  accentColor: string;
}

export const PIP_TO_COINS = 100;

/** Podium displays 2nd (left), 1st (center), 3rd (right) from Mixed Tour */
export const DICE_BDAY_PODIUM: DicePodiumSpot[] = [
  {
    place: 2,
    placeLabel: '2ND',
    initial: 'L',
    winner: '@Lisichka',
    pips: 30,
    coins: 3000,
    prizeLabel: '30 PIPS · 3,000 COINS',
    claimFrom: '@Dice',
    accentColor: '#BBEDFE',
  },
  {
    place: 1,
    placeLabel: '1ST',
    initial: 'R',
    winner: '@Rose786',
    pips: 40,
    coins: 4000,
    prizeLabel: '40 PIPS · 4,000 COINS',
    claimFrom: '@Zuriah',
    accentColor: '#77E8FE',
  },
  {
    place: 3,
    placeLabel: '3RD',
    initial: 'Z',
    winner: '@Ziuc',
    pips: 20,
    coins: 2000,
    prizeLabel: '20 PIPS · 2,000 COINS',
    claimFrom: '@Dice',
    accentColor: '#9B84F6',
  },
];

const MIXED_WINNERS: DiceWinnerEntry[] = [
  {
    id: 'mixed-1-rose786',
    category: 'mixed',
    eventLabel: 'MIXED TOUR',
    winner: '@Rose786',
    wins: 1,
    winsLabel: '1ST PLACE',
    pips: 40,
    coins: 4000,
    prizeDisplay: '40 PIPS (4,000 COINS)',
    claimFrom: '@Zuriah',
  },
  {
    id: 'mixed-2-lisichka',
    category: 'mixed',
    eventLabel: 'MIXED TOUR',
    winner: '@Lisichka',
    wins: 1,
    winsLabel: '2ND PLACE',
    pips: 30,
    coins: 3000,
    prizeDisplay: '30 PIPS (3,000 COINS)',
    claimFrom: '@Dice',
  },
  {
    id: 'mixed-3-ziuc',
    category: 'mixed',
    eventLabel: 'MIXED TOUR',
    winner: '@Ziuc',
    wins: 1,
    winsLabel: '3RD PLACE',
    pips: 20,
    coins: 2000,
    prizeDisplay: '20 PIPS (2,000 COINS)',
    claimFrom: '@Dice',
  },
];

const OCHO_WINNERS: DiceWinnerEntry[] = [
  {
    id: 'ocho-1-blusshhy',
    category: 'ocho',
    eventLabel: 'OCHO',
    winner: '@Blusshhy',
    wins: 1,
    winsLabel: '1ST PLACE',
    pips: 40,
    coins: 4000,
    prizeDisplay: '40 PIPS (4,000 COINS)',
    claimFrom: '@Dice',
  },
  {
    id: 'ocho-2-selyra',
    category: 'ocho',
    eventLabel: 'OCHO',
    winner: '@Selyra',
    wins: 1,
    winsLabel: '2ND PLACE',
    pips: 30,
    coins: 3000,
    prizeDisplay: '30 PIPS (3,000 COINS)',
    claimFrom: '@Dice',
  },
  {
    id: 'ocho-3-zivu',
    category: 'ocho',
    eventLabel: 'OCHO',
    winner: '@Zivu',
    wins: 1,
    winsLabel: '3RD PLACE',
    coins: 4000,
    prizeDisplay: '4,000 COINS',
    claimFrom: '@Zuriah',
  },
];

const LUDO_WINNERS: DiceWinnerEntry[] = [
  {
    id: 'ludo-1-karlamel',
    category: 'ludo',
    eventLabel: 'LUDO',
    winner: '@Karlamel',
    wins: 1,
    winsLabel: '1ST PLACE',
    pips: 40,
    coins: 4000,
    prizeDisplay: '40 PIPS (4,000 COINS)',
    claimFrom: '@Dice',
  },
  {
    id: 'ludo-2-cyzn',
    category: 'ludo',
    eventLabel: 'LUDO',
    winner: '@Cyzn',
    wins: 1,
    winsLabel: '2ND PLACE',
    pips: 30,
    coins: 3000,
    prizeDisplay: '30 PIPS (3,000 COINS)',
    claimFrom: '@Dice',
  },
  {
    id: 'ludo-3-kithv',
    category: 'ludo',
    eventLabel: 'LUDO',
    winner: '@Kithv',
    wins: 1,
    winsLabel: '3RD PLACE',
    coins: 4000,
    prizeDisplay: '4,000 COINS',
    claimFrom: '@Zuriah',
  },
];

const BLACK_STAR_WINNERS: DiceWinnerEntry[] = [
  {
    id: 'bs-1-wonderfurrday',
    category: 'black_star',
    eventLabel: 'BLACK STAR SKIN',
    winner: '@wonderfurrday',
    wins: 1,
    winsLabel: '1ST SKIN',
    coins: 100000,
    prizeDisplay: '100,000 COINS (BLACK STAR)',
    claimFrom: '@Dice',
  },
  {
    id: 'bs-2-xfszno',
    category: 'black_star',
    eventLabel: 'BLACK STAR SKIN',
    winner: '@xfszno',
    wins: 1,
    winsLabel: '2ND SKIN',
    coins: 100000,
    prizeDisplay: '100,000 COINS (BLACK STAR)',
    claimFrom: '@Lucifer',
  },
  {
    id: 'bs-3-vaella',
    category: 'black_star',
    eventLabel: 'BLACK STAR SKIN',
    winner: '@vaella_',
    wins: 1,
    winsLabel: '3RD SKIN',
    coins: 100000,
    prizeDisplay: '100,000 COINS (BLACK STAR)',
    claimFrom: '@F2',
  },
  {
    id: 'bs-4-jod7',
    category: 'black_star',
    eventLabel: 'BLACK STAR SKIN',
    winner: '@jod7',
    wins: 1,
    winsLabel: '4TH SKIN',
    coins: 100000,
    prizeDisplay: '100,000 COINS (BLACK STAR)',
    claimFrom: '@Dice',
  },
  {
    id: 'bs-5-jenny1807',
    category: 'black_star',
    eventLabel: 'BLACK STAR SKIN',
    winner: '@jenny1807',
    wins: 1,
    winsLabel: '5TH SKIN',
    coins: 100000,
    prizeDisplay: '100,000 COINS (BLACK STAR)',
    claimFrom: '@Dice',
  },
];

/** Exact 131 Bingo winners (231 total wins · 693,000 total coins) from Dice's Birthday Bash PDF */
const BINGO_RAW: ReadonlyArray<readonly [string, number]> = [
  // Page 1 (42)
  ['_sco', 1],
  ['aaronica', 3],
  ['aasila', 2],
  ['abhisach', 1],
  ['aditihehe', 1],
  ['alpha__', 4],
  ['amysybau', 4],
  ['angel_sha26', 1],
  ['arkx', 4],
  ['aryn', 3],
  ['aureuslatte', 1],
  ['avex', 1],
  ['avlc', 1],
  ['ax83', 1],
  ['ayu', 1],
  ['azyei', 1],
  ['bella', 1],
  ['blushyy', 1],
  ['bossingg', 1],
  ['bvvn', 2],
  ['c7ak', 4],
  ['chaituvibes', 2],
  ['chuwe', 1],
  ['clair', 1],
  ['club', 2],
  ['cube', 1],
  ['cuw', 6],
  ['cwx_', 1],
  ['cyzn', 2],
  ['d4rcyy', 1],
  ['dice', 1],
  ['divii', 1],
  ['drel', 2],
  ['duetletters', 1],
  ['elj', 1],
  ['eris', 3],
  ['ever_winner', 1],
  ['everstill_', 3],
  ['eyze', 4],
  ['freyakelp', 1],
  ['ghtz', 1],
  ['gif_', 2],
  // Page 2 (57)
  ['gireu', 2],
  ['henase07', 1],
  ['Himanshu', 2],
  ['honeynaidu', 3],
  ['ibrahim', 2],
  ['igna', 3],
  ['ihazel', 1],
  ['isru', 1],
  ['ivy', 4],
  ['ivynne', 1],
  ['jasmine', 3],
  ['jenny1807', 1],
  ['joice', 1],
  ['kalnayak', 1],
  ['KAO5', 2],
  ['karlamel', 3],
  ['kern', 1],
  ['kithv', 2],
  ['kjg', 1],
  ['kush71', 3],
  ['kushal', 5],
  ['lioraee', 1],
  ['lucky077', 1],
  ['lumpiasora', 2],
  ['luvn', 3],
  ['luxey', 1],
  ['lxen', 1],
  ['lyra', 1],
  ['Lyras', 1],
  ['m4g', 1],
  ['manan', 3],
  ['match', 1],
  ['maverick', 2],
  ['may_chan', 2],
  ['misox_x', 1],
  ['mrperfect', 2],
  ['mslei', 1],
  ['n5l_', 2],
  ['naruka', 1],
  ['nehu', 3],
  ['nezuy', 1],
  ['nnourryy', 2],
  ['nzyl', 1],
  ['oldbrownshoe', 3],
  ['oves', 1],
  ['pengux', 2],
  ['pertia', 1],
  ['phenix', 2],
  ['pikkuu', 2],
  ['prakritii', 1],
  ['qaidar', 1],
  ['qyro', 1],
  ['r6za', 1],
  ['re1s', 2],
  ['residency', 1],
  ['rezee', 2],
  ['rigido', 1],
  // Page 3 (32)
  ['rites_', 1],
  ['rosabel', 1],
  ['rye', 1],
  ['sace', 3],
  ['sadeup', 3],
  ['seclusion', 1],
  ['sk__x', 2],
  ['skyei', 3],
  ['snos', 1],
  ['sree_psycho', 1],
  ['staphylonice', 1],
  ['starsighted', 2],
  ['sumx', 2],
  ['swesara', 1],
  ['timorra', 1],
  ['toshal', 3],
  ['unlocked', 2],
  ['vaella', 1],
  ['vocc', 2],
  ['winphat', 2],
  ['wnez', 2],
  ['wren', 1],
  ['xaiu', 1],
  ['xanx', 2],
  ['xocc', 1],
  ['yeriz', 3],
  ['yloria', 2],
  ['zeci', 3],
  ['zeus', 1],
  ['zivu', 4],
  ['zobel', 1],
  ['zoir', 1],
];

const BINGO_WINNERS: DiceWinnerEntry[] = BINGO_RAW.map(([name, wins], idx) => {
  const coins = wins * 3000;
  return {
    id: `bingo-${idx + 1}-${name.toLowerCase()}`,
    category: 'bingo',
    eventLabel: 'BINGO TOUR',
    winner: `@${name}`,
    wins,
    winsLabel: `${wins} ${wins === 1 ? 'WIN' : 'WINS'}`,
    coins,
    prizeDisplay: `${coins.toLocaleString('en-US')} COINS`,
    claimFrom: '@Dice',
  };
});

export const DICE_BDAY_WINNERS: DiceWinnerEntry[] = [
  ...MIXED_WINNERS,
  ...OCHO_WINNERS,
  ...LUDO_WINNERS,
  ...BLACK_STAR_WINNERS,
  ...BINGO_WINNERS,
];

export const DICE_CATEGORY_META: Array<{
  id: DiceEventCategory;
  label: string;
  count: number;
  subtitle: string;
}> = [
  {
    id: 'all',
    label: 'ALL EVENTS',
    count: DICE_BDAY_WINNERS.length,
    subtitle: 'Combined payouts across Mixed Tour, Ocho, Ludo, Black Star & Bingo.',
  },
  {
    id: 'bingo',
    label: 'BINGO TOUR',
    count: BINGO_WINNERS.length,
    subtitle: '131 Winners · 231 Total Wins · 693,000 Total Coins (3,000 per win).',
  },
  {
    id: 'mixed',
    label: 'MIXED TOUR',
    count: MIXED_WINNERS.length,
    subtitle: 'Main event podium winners · 1 Pip = 100 Coins.',
  },
  {
    id: 'ocho',
    label: 'OCHO',
    count: OCHO_WINNERS.length,
    subtitle: 'Ocho tournament podium · 1 Pip = 100 Coins.',
  },
  {
    id: 'ludo',
    label: 'LUDO',
    count: LUDO_WINNERS.length,
    subtitle: 'Ludo tournament podium · 1 Pip = 100 Coins.',
  },
  {
    id: 'black_star',
    label: 'BLACK STAR',
    count: BLACK_STAR_WINNERS.length,
    subtitle: '100,000 Coins each · Claim: 1st @Dice · 2nd @Lucifer · 3rd @F2.',
  },
];
