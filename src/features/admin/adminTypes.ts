import { getSupabaseClient } from '../../lib/supabase';

export type AdminModuleId =
  | 'overview'
  | 'editor'
  | 'events'
  | 'contests'
  | 'winners'
  | 'tickets'
  | 'members'
  | 'brackets'
  | 'spins'
  | 'media'
  | 'frames'
  | 'zeno'
  | 'staff'
  | 'announcements'
  | 'appearance'
  | 'settings'
  | 'analytics'
  | 'audit'
  | 'security';

export interface AdminModuleMeta {
  id: AdminModuleId;
  label: string;
  shortLabel: string;
  icon: string;
  group: 'CORE' | 'COMPETITION' | 'COMMUNITY' | 'STUDIO & CONTENT' | 'PLATFORM';
  groupTitle: string;
  description: string;
  keywords: string;
}

export const ADMIN_MODULES: AdminModuleMeta[] = [
  {
    id: 'overview',
    label: 'Overview',
    shortLabel: 'Dashboard',
    icon: '◈',
    group: 'CORE',
    groupTitle: 'Essentials',
    description: 'See live numbers at a glance and jump straight to any task.',
    keywords: 'home dashboard stats summary',
  },
  {
    id: 'editor',
    label: 'Website Editor',
    shortLabel: 'Edit Pages',
    icon: '✎',
    group: 'CORE',
    groupTitle: 'Essentials',
    description: 'Change text, buttons, and hero banners on any page with live preview.',
    keywords: 'pages text copy hero banner edit cms',
  },
  {
    id: 'events',
    label: 'Events',
    shortLabel: 'Events',
    icon: '★',
    group: 'COMPETITION',
    groupTitle: 'Events & Prizes',
    description: 'Add new tournaments or birthdays, upload posters, and set Live/Over status.',
    keywords: 'tournaments birthday posters schedule',
  },
  {
    id: 'contests',
    label: 'Creative Contests',
    shortLabel: 'Contests',
    icon: '❖',
    group: 'COMPETITION',
    groupTitle: 'Events & Prizes',
    description: 'Open or close photo contests, review submissions, and choose Judge Picks.',
    keywords: 'art profile contest entries judge pick',
  },
  {
    id: 'winners',
    label: 'Winners & Rewards',
    shortLabel: 'Winners',
    icon: '♛',
    group: 'COMPETITION',
    groupTitle: 'Events & Prizes',
    description: 'Post event winners and credit Pips or Coins prizes directly to players.',
    keywords: 'pips coins prizes rewards leaderboard',
  },
  {
    id: 'tickets',
    label: 'Ticket Center',
    shortLabel: 'Tickets',
    icon: '✉',
    group: 'COMMUNITY',
    groupTitle: 'Community',
    description: 'Reply to member support tickets, prize claims, and manage ticket forms.',
    keywords: 'support inbox claims help messages',
  },
  {
    id: 'members',
    label: 'Members',
    shortLabel: 'Members',
    icon: '◎',
    group: 'COMMUNITY',
    groupTitle: 'Community',
    description: 'Look up player profiles, check Plato links, and manage account status.',
    keywords: 'users players accounts plato profiles',
  },
  {
    id: 'brackets',
    label: 'Brackets',
    shortLabel: 'Brackets',
    icon: '⑂',
    group: 'COMMUNITY',
    groupTitle: 'Community',
    description: 'Review or archive community tournament brackets.',
    keywords: 'tournament bracket links moderate',
  },
  {
    id: 'spins',
    label: 'Spin Wheels',
    shortLabel: 'Spin Wheels',
    icon: '◌',
    group: 'COMMUNITY',
    groupTitle: 'Community',
    description: 'Review or archive community giveaway spin wheels.',
    keywords: 'wheel giveaway raffle',
  },
  {
    id: 'media',
    label: 'Media Library',
    shortLabel: 'Images',
    icon: '▣',
    group: 'STUDIO & CONTENT',
    groupTitle: 'Media & Brand',
    description: 'Upload photos once (auto-converted to WebP) and reuse them anywhere.',
    keywords: 'upload images photos banners webp gallery',
  },
  {
    id: 'frames',
    label: 'Frame Studio',
    shortLabel: 'Frames',
    icon: '⬡',
    group: 'STUDIO & CONTENT',
    groupTitle: 'Media & Brand',
    description: 'Upload avatar frame overlays (auto-WebP) and enable or reorder templates.',
    keywords: 'avatar frame png overlay studio',
  },
  {
    id: 'zeno',
    label: 'Zeno Management',
    shortLabel: 'Zeno Bot',
    icon: '⚡',
    group: 'STUDIO & CONTENT',
    groupTitle: 'Media & Brand',
    description: 'Create and switch active Zeno leaderboard seasons.',
    keywords: 'bot leaderboard seasons rankings',
  },
  {
    id: 'staff',
    label: 'Staff & Sponsors',
    shortLabel: 'Staff',
    icon: '✦',
    group: 'STUDIO & CONTENT',
    groupTitle: 'Media & Brand',
    description: 'Add or hide public Staff & Sponsor cards shown on the About page.',
    keywords: 'team admins sponsors partners about',
  },
  {
    id: 'announcements',
    label: 'Announcements',
    shortLabel: 'Alerts',
    icon: '⚑',
    group: 'STUDIO & CONTENT',
    groupTitle: 'Media & Brand',
    description: 'Post site-wide news banners and maintenance notices.',
    keywords: 'banner notice news broadcast pin',
  },
  {
    id: 'appearance',
    label: 'Appearance',
    shortLabel: 'Theme',
    icon: '◐',
    group: 'PLATFORM',
    groupTitle: 'Site & Safety',
    description: 'Adjust site accent colors or reset back to the official Nova Blaze theme.',
    keywords: 'colors theme style css design',
  },
  {
    id: 'settings',
    label: 'Site Settings',
    shortLabel: 'Settings',
    icon: '⚙',
    group: 'PLATFORM',
    groupTitle: 'Site & Safety',
    description: 'Turn features on/off and manage Discord, Plato, and Instagram links.',
    keywords: 'flags links discord instagram config',
  },
  {
    id: 'analytics',
    label: 'Analytics',
    shortLabel: 'Analytics',
    icon: '▤',
    group: 'PLATFORM',
    groupTitle: 'Site & Safety',
    description: 'View real registration, vote, and page activity counts.',
    keywords: 'metrics traffic stats counts',
  },
  {
    id: 'audit',
    label: 'Activity & Audit Logs',
    shortLabel: 'Logs',
    icon: '☰',
    group: 'PLATFORM',
    groupTitle: 'Site & Safety',
    description: 'See a history of every change made by admins.',
    keywords: 'history activity log changes',
  },
  {
    id: 'security',
    label: 'Security',
    shortLabel: 'Security',
    icon: '⛨',
    group: 'PLATFORM',
    groupTitle: 'Site & Safety',
    description: 'View Super Admin access controls and active platform protections.',
    keywords: 'admins access permissions rls',
  },
];

export const QUICK_NAV_IDS: AdminModuleId[] = [
  'overview',
  'editor',
  'events',
  'tickets',
  'media',
  'winners',
  'members',
  'announcements',
];

export interface AdminModuleProps {
  adminUserId: string;
  onNavigate?: (tab: AdminModuleId) => void;
  initialPageKey?: string;
}

export async function logAdminAudit(
  actorId: string,
  action: string,
  targetType: string,
  targetId: string,
  details: Record<string, unknown>,
): Promise<void> {
  const supabase = getSupabaseClient();
  if (!supabase) return;
  await supabase.from('audit_logs').insert({
    actor_id: actorId,
    action,
    target_type: targetType,
    target_id: targetId,
    details,
  });
}
