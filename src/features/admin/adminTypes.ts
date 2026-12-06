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
  group: 'CORE' | 'COMPETITION' | 'COMMUNITY' | 'STUDIO & CONTENT' | 'PLATFORM';
  description: string;
}

export const ADMIN_MODULES: AdminModuleMeta[] = [
  { id: 'overview', label: 'Overview', group: 'CORE', description: 'Live platform metrics and rapid moderation queues.' },
  { id: 'editor', label: 'Website Editor', group: 'CORE', description: 'Edit page copy, sections, CTAs, and revisions with live preview.' },
  { id: 'events', label: 'Events', group: 'COMPETITION', description: 'Create, edit, duplicate, schedule, and publish tournaments.' },
  { id: 'contests', label: 'Creative Contests', group: 'COMPETITION', description: 'Manage creative contests, judging modes, and official Judge Picks.' },
  { id: 'winners', label: 'Winners & Rewards', group: 'COMPETITION', description: 'Publish winners, bulk-import results, and issue reward entitlements.' },
  { id: 'tickets', label: 'Ticket Center', group: 'COMMUNITY', description: 'Resolve member tickets, claims, private notes, and custom forms.' },
  { id: 'members', label: 'Members', group: 'COMMUNITY', description: 'Inspect profiles, linked Plato claims, and account restrictions.' },
  { id: 'brackets', label: 'Brackets', group: 'COMMUNITY', description: 'Inspect, moderate, and archive published community brackets.' },
  { id: 'spins', label: 'Spin Wheels', group: 'COMMUNITY', description: 'Inspect, moderate, and archive published spin wheels.' },
  { id: 'media', label: 'Media Library', group: 'STUDIO & CONTENT', description: 'Upload, categorize, and manage reusable artwork and banners.' },
  { id: 'frames', label: 'Frame Studio', group: 'STUDIO & CONTENT', description: 'Upload, enable/disable, and reorder avatar frame templates.' },
  { id: 'zeno', label: 'Zeno Management', group: 'STUDIO & CONTENT', description: 'Manage leaderboard seasons, sync telemetry, and standings.' },
  { id: 'staff', label: 'Staff & Sponsors', group: 'STUDIO & CONTENT', description: 'Manage public Staff & Sponsor cards (separate from admin access).' },
  { id: 'announcements', label: 'Announcements', group: 'STUDIO & CONTENT', description: 'Publish, pin, schedule, and expire platform banners.' },
  { id: 'appearance', label: 'Appearance', group: 'PLATFORM', description: 'Customize approved CSS design tokens and theme presets.' },
  { id: 'settings', label: 'Site Settings', group: 'PLATFORM', description: 'Configure external invites, global settings, and feature flags.' },
  { id: 'analytics', label: 'Analytics', group: 'PLATFORM', description: 'Real database counts and recorded analytics events.' },
  { id: 'audit', label: 'Activity & Audit Logs', group: 'PLATFORM', description: 'Immutable trail of administrative actions and updates.' },
  { id: 'security', label: 'Security', group: 'PLATFORM', description: 'Super Admin registry (max 5), MFA guidance, and safety controls.' },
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
