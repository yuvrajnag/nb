import { useArena } from '../../context/ArenaContext';
import { useVisualCms } from '../../context/VisualCmsContext';
import { EditablePencil } from '../../features/cms/EditableRegion';
import type { StaffMember, StaffTierId } from '../../types/arena';
import { ChamferBox } from '../ui/ChamferBox';
import { NovaBlazeCrest } from '../ui/Icons';
import { SectionHeader } from '../ui/SectionHeader';
import styles from './StaffDirectorySection.module.css';

interface StaffDirectorySectionProps {
  isDesktop: boolean;
}

function getTierClass(tier: StaffTierId): string {
  switch (tier) {
    case 'FOUNDER':
      return styles.tierFounder;
    case 'OWNER':
      return styles.tierOwner;
    case 'ADMIN':
      return styles.tierAdmin;
    case 'MOD':
      return styles.tierMod;
    case 'VOLUNTEER':
      return styles.tierVolunteer;
    case 'DEV':
      return styles.tierDev;
  }
}

function getExtraTagClass(tag: string): string {
  const upper = tag.toUpperCase();
  if (upper.includes('DISCORD')) return styles.extraCyan;
  if (upper.includes('ZENO') || upper.includes('WEB')) return styles.extraPurple;
  if (upper.includes('EVENT') || upper.includes('TOURNAMENT')) return styles.extraGreen;
  return styles.extraMuted;
}

function DevCodeEmblem() {
  return (
    <svg
      viewBox="0 0 200 200"
      fill="none"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="devCodeSlash" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#F4F6FF" stopOpacity="0.95" />
          <stop offset="50%" stopColor="#74AEF8" stopOpacity="0.85" />
          <stop offset="100%" stopColor="#4E4BDD" stopOpacity="0.65" />
        </linearGradient>
        <linearGradient id="devCodeBrackets" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#C4C9FB" stopOpacity="0.85" />
          <stop offset="55%" stopColor="#6F77F0" stopOpacity="0.72" />
          <stop offset="100%" stopColor="#3474F7" stopOpacity="0.55" />
        </linearGradient>
      </defs>
      {/* Left angle bracket < */}
      <path
        d="M72 52L24 100L72 148"
        stroke="url(#devCodeBrackets)"
        strokeWidth="12"
        strokeLinecap="square"
        strokeLinejoin="miter"
      />
      {/* Center slash / */}
      <path
        d="M116 38L84 162"
        stroke="url(#devCodeSlash)"
        strokeWidth="11"
        strokeLinecap="square"
      />
      {/* Right angle bracket > */}
      <path
        d="M128 52L176 100L128 148"
        stroke="url(#devCodeBrackets)"
        strokeWidth="12"
        strokeLinecap="square"
        strokeLinejoin="miter"
      />
    </svg>
  );
}

function StaffCard({
  member,
  spotlight,
}: {
  member: StaffMember;
  spotlight: boolean;
}) {
  const { openSheet } = useVisualCms();
  const customAvatar = (member as StaffMember & { avatarUrl?: string }).avatarUrl;
  const tierClass = getTierClass(member.tier);
  const hasBio = Boolean(member.bio && member.bio.trim().length > 0);
  const isDev = member.tier === 'DEV';

  return (
    <ChamferBox
      className={`${styles.card} ${tierClass} ${spotlight ? styles.spotlightCard : ''} ${!hasBio ? styles.compactCard : ''}`}
      innerClassName={`${styles.cardInner} ${spotlight && hasBio ? styles.spotlightInner : ''} ${!hasBio ? styles.compactInner : ''}`}
      accent={spotlight ? 'both-bevel' : 'top-left'}
    >
      {spotlight && (
        <div
          className={`${styles.spotlightWatermark} ${isDev ? styles.devWatermark : ''}`}
          aria-hidden="true"
        >
          {isDev ? <DevCodeEmblem /> : <NovaBlazeCrest variant="etched" />}
        </div>
      )}

      <div className={styles.cardTop} style={{ position: 'relative' }}>
        <div style={{ position: 'absolute', top: 0, right: 0, zIndex: 20 }}>
          <EditablePencil
            compact
            label={`Staff ${member.handle}`}
            onClick={() => openSheet({ kind: 'staff', pageKey: 'about', id: member.id, label: `Edit ${member.handle}` })}
          />
        </div>
        <div className={styles.avatarBox} aria-hidden="true">
          <span className={styles.avatarInnerRing} />
          {customAvatar ? (
            <img
              src={customAvatar}
              alt={member.handle}
              style={{ width: '100%', height: '100%', objectFit: 'cover', borderRadius: 'inherit' }}
            />
          ) : (
            <span className={styles.avatarInitials}>{member.initials}</span>
          )}
        </div>

        <div className={styles.identity}>
          <div className={styles.eyebrowRow}>
            <span className={styles.rolePill}>{member.roleLabel}</span>
          </div>

          <h4 className={styles.handle}>{member.handle}</h4>

          {member.extraTags && member.extraTags.length > 0 && (
            <div className={styles.extraTags}>
              {member.extraTags.map((tag) => (
                <span
                  key={tag}
                  className={`${styles.extraTag} ${getExtraTagClass(tag)}`}
                >
                  {tag}
                </span>
              ))}
            </div>
          )}
        </div>
      </div>

      {hasBio && <p className={styles.bio}>{member.bio}</p>}
    </ChamferBox>
  );
}

export function StaffDirectorySection({ isDesktop }: StaffDirectorySectionProps) {
  const { data } = useArena();
  const { staffGroups } = data.aboutPage;

  return (
    <section
      id="staff"
      className={`${styles.section} ${isDesktop ? styles.desktop : ''}`}
      aria-label="Nova Blaze Staff Directory"
    >
      <SectionHeader title="NOVA BLAZE STAFF" isDesktop={isDesktop} />

      <div className={styles.groupsStack}>
        {staffGroups.map((group) => {
          const isSingleSpotlight = group.members.length === 1;
          const tierClass = getTierClass(group.id);
          const countLabel = String(group.members.length).padStart(2, '0');

          return (
            <div
              key={group.id}
              className={`${styles.tierGroup} ${tierClass}`}
              aria-label={`${group.title} team`}
            >
              <div className={styles.tierHeader}>
                <div className={styles.tierTitleWrap}>
                  <span className={styles.tierAccentBar} aria-hidden="true" />
                  <div>
                    <h3 className={styles.tierTitle}>{group.title}</h3>
                    <p className={styles.tierSubtitle}>{group.subtitle}</p>
                  </div>
                </div>

                <span className={styles.tierCount}>{countLabel}</span>
              </div>

              <div
                className={
                  isSingleSpotlight ? styles.spotlightGrid : styles.membersGrid
                }
              >
                {group.members.map((member) => (
                  <StaffCard
                    key={member.id}
                    member={member}
                    spotlight={isSingleSpotlight}
                  />
                ))}
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
