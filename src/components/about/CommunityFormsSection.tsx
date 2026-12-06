import { useEffect, useState, type FormEvent } from 'react';
import { useArena } from '../../context/ArenaContext';
import { useAuth } from '../../context/AuthContext';
import type { CommunityFormReceipt, CommunityFormType } from '../../types/arena';
import { soundEngine } from '../../utils/soundEngine';
import { ChamferBox } from '../ui/ChamferBox';
import { ChamferButton } from '../ui/ChamferButton';
import { SectionHeader } from '../ui/SectionHeader';
import styles from './CommunityFormsSection.module.css';

interface CommunityFormsSectionProps {
  isDesktop: boolean;
  initialFormType?: CommunityFormType;
}

interface FormConfig {
  id: CommunityFormType;
  tabLabel: string;
  eyebrow: string;
  title: string;
  description: string;
  reviewBy: string;
  points: string[];
  topicLabel: string;
  topicOptions: string[];
  detailsLabel: string;
  detailsPlaceholder: string;
  submitLabel: string;
}

const FORM_CONFIGS: Record<CommunityFormType, FormConfig> = {
  staff: {
    id: 'staff',
    tabLabel: 'APPLY FOR STAFF',
    eyebrow: 'RECRUITMENT OPEN',
    title: 'STAFF APPLICATION',
    description:
      'Active in Nova Blaze on Plato? Help moderate chat, organize matches, or manage Discord events alongside our leadership team.',
    reviewBy: 'REVIEWED BY FOUNDER, OWNERS & ADMINS',
    points: [
      'Consistent, respectful activity in Nova Blaze Plato GC',
      'Knows Zeno 2.0 moderation rules & community guidelines',
      'Available to assist players during peak hours or tournaments',
    ],
    topicLabel: 'ROLE APPLYING FOR',
    topicOptions: ['Moderator (Plato GC)', 'Event / Tournament Helper', 'Discord Support'],
    detailsLabel: 'EXPERIENCE & WHY YOU WANT TO JOIN',
    detailsPlaceholder:
      'Share your Plato activity hours, moderation or event experience, and how you can help Nova Blaze...',
    submitLabel: 'SUBMIT APPLICATION',
  },
  sponsor: {
    id: 'sponsor',
    tabLabel: 'BECOME A SPONSOR',
    eyebrow: 'PARTNERSHIP & PRIZES',
    title: 'SPONSOR INQUIRY',
    description:
      'Back one of Plato’s biggest gaming communities by sponsoring seasonal tournaments, prize pools, giveaways, or special group events.',
    reviewBy: 'REVIEWED BY OWNERS & EVENT MANAGERS (@Dice · @zuriah)',
    points: [
      'Featured Sponsor spotlight on the Nova Blaze website & Plato GC',
      'Co-branded tournament brackets, giveaways, and event announcements',
      'Flexible prize pool or community reward support tiers',
    ],
    topicLabel: 'SPONSORSHIP TYPE',
    topicOptions: [
      'Title Tournament Sponsor',
      'Event / Giveaway Prize Sponsor',
      'Community Partner',
    ],
    detailsLabel: 'SPONSORSHIP DETAILS & OFFER',
    detailsPlaceholder:
      'Tell us what event or prize pool you want to support and how our owners can reach you...',
    submitLabel: 'SUBMIT SPONSOR INQUIRY',
  },
  suggestion: {
    id: 'suggestion',
    tabLabel: 'SUGGESTIONS',
    eyebrow: 'COMMUNITY FEEDBACK',
    title: 'IDEAS & SUGGESTIONS',
    description:
      'Got an idea for a new Plato tournament format, a Zeno 2.0 command or mini-game, or a website improvement? Drop it directly to the team.',
    reviewBy: 'REVIEWED BY STAFF & DEV (@HawtShot)',
    points: [
      'New Zeno 2.0 bot commands, mini-games, or sticker ideas',
      'Tournament formats, ruleset tweaks, and community meetups',
      'Website features, Discord channels, or group quality-of-life ideas',
    ],
    topicLabel: 'SUGGESTION CATEGORY',
    topicOptions: [
      'Zeno 2.0 Bot Feature / Game',
      'Tournament / Community Event',
      'Website / Discord Improvement',
      'General Group Feedback',
    ],
    detailsLabel: 'YOUR SUGGESTION',
    detailsPlaceholder:
      'Describe your idea clearly so our staff and dev team can review it...',
    submitLabel: 'SEND SUGGESTION',
  },
  support: {
    id: 'support',
    tabLabel: 'SUPPORT / REPORT',
    eyebrow: 'PLAYER HELP & REPORTS',
    title: 'SUPPORT & REPORT TICKET',
    description:
      'Need help with a prize claim, Chat Jail appeal, tournament issue, or want to report a player breaking group rules? Open a direct ticket with Nova Blaze staff.',
    reviewBy: 'REVIEWED BY ADMINS, MODS & OWNERS',
    points: [
      'Report toxic behaviour, spam, scams, or tournament rule breaks',
      'Get help with Winners & Claims prize tickets or match disputes',
      'Flag Zeno 2.0 bot bugs, XP/rank sync issues, or Chat Jail appeals',
    ],
    topicLabel: 'ISSUE / REPORT TYPE',
    topicOptions: [
      'Report a Player / Rule Violation',
      'Prize Claim / Ticket Help',
      'Warning / Chat Jail Appeal',
      'Zeno 2.0 Bot / Website Issue',
      'General Player Support',
    ],
    detailsLabel: 'DESCRIBE THE ISSUE OR REPORT',
    detailsPlaceholder:
      'Include the @username involved, what happened, match/claim details, and any relevant context...',
    submitLabel: 'SUBMIT TICKET',
  },
};

const FORM_TABS: CommunityFormType[] = ['staff', 'sponsor', 'suggestion', 'support'];

export function CommunityFormsSection({
  isDesktop,
  initialFormType = 'staff',
}: CommunityFormsSectionProps) {
  const { submitCommunityForm } = useArena();
  const { user: authUser, requireMemberAccess } = useAuth();
  const [activeTab, setActiveTab] = useState<CommunityFormType>(initialFormType);
  const [discordTag, setDiscordTag] = useState('');
  const [topic, setTopic] = useState(FORM_CONFIGS[initialFormType].topicOptions[0]);
  const [details, setDetails] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [receipt, setReceipt] = useState<CommunityFormReceipt | null>(null);

  const isLinked = authUser?.isLinkedMember ?? false;
  const lockedPlatoHandle =
    isLinked && authUser?.platoHandle ? `@${authUser.platoHandle}` : null;

  useEffect(() => {
    setActiveTab(initialFormType);
    setTopic(FORM_CONFIGS[initialFormType].topicOptions[0]);
    setError(null);
    setReceipt(null);
  }, [initialFormType]);

  const config = FORM_CONFIGS[activeTab];

  const handleTabSwitch = (nextTab: CommunityFormType) => {
    setActiveTab(nextTab);
    setTopic(FORM_CONFIGS[nextTab].topicOptions[0]);
    setError(null);
    setReceipt(null);
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!lockedPlatoHandle) {
      requireMemberAccess(() => {});
      return;
    }
    const cleanDetails = details.trim();
    if (cleanDetails.length < 10) {
      soundEngine.playError();
      setError('Please add at least 10 characters of details before submitting.');
      return;
    }

    setError(null);
    setSubmitting(true);
    try {
      const result = await submitCommunityForm({
        type: activeTab,
        platoUsername: lockedPlatoHandle,
        contact: discordTag.trim(),
        selection: topic,
        details: cleanDetails,
      });
      setReceipt(result);
      setDetails('');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section
      id="forms"
      className={`${styles.section} ${isDesktop ? styles.desktop : ''}`}
      aria-label="Community Applications and Suggestions"
    >
      <SectionHeader title="COMMUNITY FORMS" isDesktop={isDesktop} />

      <div className={styles.tabsBar} role="tablist" aria-label="Form selector">
        {FORM_TABS.map((tabId) => {
          const item = FORM_CONFIGS[tabId];
          const isActive = activeTab === tabId;
          return (
            <ChamferButton
              key={tabId}
              variant={isActive ? 'chipActive' : 'chip'}
              className={styles.tabBtn}
              role="tab"
              aria-selected={isActive}
              onClick={() => handleTabSwitch(tabId)}
            >
              {item.tabLabel}
            </ChamferButton>
          );
        })}
      </div>

      <ChamferBox
        className={styles.panelCard}
        innerClassName={styles.panelInner}
        accent="both-bevel"
      >
        <div className={styles.infoCol}>
          <span className={styles.eyebrow}>{config.eyebrow}</span>
          <h3 className={styles.infoTitle}>{config.title}</h3>
          <p className={styles.infoDesc}>{config.description}</p>

          <ul className={styles.pointsList}>
            {config.points.map((point) => (
              <li key={point} className={styles.pointItem}>
                <span className={styles.pointMark} aria-hidden="true" />
                <span>{point}</span>
              </li>
            ))}
          </ul>

          <div className={styles.reviewBox}>{config.reviewBy}</div>
        </div>

        <div className={styles.formCol}>
          {receipt ? (
            <ChamferBox
              className={styles.receiptCard}
              innerClassName={styles.receiptInner}
            >
              <span className={styles.receiptTag}>SUBMISSION LOGGED</span>
              <h4 className={styles.receiptTitle}>
                TICKET #{receipt.ticketId}
              </h4>
              <p className={styles.receiptText}>
                Thanks! Your <strong>{config.title.toLowerCase()}</strong> has
                been recorded in the Nova Blaze queue. Staff will follow up with
                you on Plato or Discord.
              </p>
              <div className={styles.receiptActions}>
                <ChamferButton
                  variant="primary"
                  className={styles.submitBtn}
                  onClick={() => setReceipt(null)}
                >
                  SUBMIT ANOTHER
                </ChamferButton>
              </div>
            </ChamferBox>
          ) : (
            <form
              className={styles.form}
              onSubmit={handleSubmit}
              noValidate
              aria-label={config.title}
            >
              <div className={styles.fieldRow}>
                <div className={styles.field}>
                  <label htmlFor="nb-plato-handle" className={styles.label}>
                    YOUR PLATO ID (LOCKED)
                  </label>
                  <input
                    id="nb-plato-handle"
                    name="platoHandle"
                    type="text"
                    readOnly
                    disabled
                    value={lockedPlatoHandle ?? 'Link Plato account to submit'}
                    className={styles.input}
                    style={{ opacity: 0.85, cursor: 'not-allowed' }}
                  />
                </div>

                <div className={styles.field}>
                  <label htmlFor="nb-discord-tag" className={styles.label}>
                    DISCORD USERNAME (OPTIONAL)
                  </label>
                  <input
                    id="nb-discord-tag"
                    name="discordTag"
                    type="text"
                    value={discordTag}
                    onChange={(e) => setDiscordTag(e.target.value)}
                    placeholder="username"
                    className={styles.input}
                  />
                </div>
              </div>

              <div className={styles.field}>
                <label htmlFor="nb-form-topic" className={styles.label}>
                  {config.topicLabel}
                </label>
                <select
                  id="nb-form-topic"
                  name="topic"
                  value={topic}
                  onChange={(e) => setTopic(e.target.value)}
                  className={styles.select}
                >
                  {config.topicOptions.map((opt) => (
                    <option key={opt} value={opt}>
                      {opt}
                    </option>
                  ))}
                </select>
              </div>

              <div className={styles.field}>
                <label htmlFor="nb-form-details" className={styles.label}>
                  {config.detailsLabel} *
                </label>
                <textarea
                  id="nb-form-details"
                  name="details"
                  rows={4}
                  required
                  value={details}
                  onChange={(e) => setDetails(e.target.value)}
                  placeholder={config.detailsPlaceholder}
                  className={styles.textarea}
                />
              </div>

              {error && (
                <div className={styles.errorBanner} role="alert">
                  {error}
                </div>
              )}

              <div className={styles.formActions}>
                <ChamferButton
                  type="submit"
                  variant="primary"
                  className={styles.submitBtn}
                  disabled={submitting}
                >
                  {submitting ? 'SENDING...' : config.submitLabel}
                </ChamferButton>
              </div>
            </form>
          )}
        </div>
      </ChamferBox>
    </section>
  );
}
