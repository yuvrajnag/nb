import { useEffect, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { ChamferBox } from './ChamferBox';
import { ChamferButton } from './ChamferButton';
import { ZenoHeadEmblem } from '../zeno/ZenoHeadEmblem';
import styles from './ZenoGuideModal.module.css';

export type GuideTopic = 'frame' | 'spin' | 'bracket';

interface GuideStep {
  title: string;
  zenoLine: string;
  tip: string;
  renderIllustration: () => ReactNode;
}

/** Official Zeno mascot face SVG with gentle guide float */
export function ZenoGuideMascot({ className = '' }: { className?: string }) {
  return <ZenoHeadEmblem className={`${styles.mascotSvg} ${className}`} />;
}

const GUIDE_DATA: Record<
  GuideTopic,
  { heading: string; badge: string; steps: GuideStep[] }
> = {
  frame: {
    heading: 'FRAME STUDIO GUIDE',
    badge: 'ZENO · 3 QUICK STEPS',
    steps: [
      {
        title: '1. UPLOAD YOUR PHOTO',
        zenoLine: 'Tap the circle or hit UPLOAD PHOTO to drop in your favorite profile pic!',
        tip: 'Works with PNG, JPG, or WEBP from phone or PC.',
        renderIllustration: () => (
          <svg viewBox="0 0 220 110" fill="none" className={styles.stepSvg} aria-hidden="true">
            <circle cx="110" cy="55" r="40" stroke="#3474F7" strokeWidth="3" strokeDasharray="6 5" fill="#050B2F" />
            <rect x="88" y="34" width="44" height="36" rx="6" fill="#151B6D" stroke="#74AEF8" strokeWidth="2" />
            <circle cx="101" cy="46" r="5" fill="#74AEF8" />
            <path d="M93 64L104 53L112 60L119 54L127 64H93Z" fill="#3474F7" />
            <circle cx="145" cy="76" r="14" fill="#3474F7" stroke="#010615" strokeWidth="2.5" />
            <path d="M145 70V82M139 76H151" stroke="#010615" strokeWidth="2.5" strokeLinecap="round" />
          </svg>
        ),
      },
      {
        title: '2. PICK FRAME & ADJUST',
        zenoLine: 'Choose Blue, Silver, Purple, or Crimson — then drag to move, zoom, rotate, or flip!',
        tip: 'Drag right on the preview with your finger or mouse.',
        renderIllustration: () => (
          <svg viewBox="0 0 220 110" fill="none" className={styles.stepSvg} aria-hidden="true">
            <circle cx="78" cy="55" r="34" fill="#151B6D" stroke="#74AEF8" strokeWidth="6" />
            <circle cx="78" cy="55" r="24" stroke="#3474F7" strokeWidth="1.5" strokeDasharray="4 4" />
            <path d="M78 39V71M62 55H94" stroke="#F4F6FF" strokeWidth="2" strokeLinecap="round" />
            <rect x="132" y="28" width="66" height="12" rx="4" fill="#09124D" stroke="#3474F7" strokeWidth="1.5" />
            <circle cx="168" cy="34" r="5" fill="#74AEF8" />
            <rect x="132" y="50" width="66" height="12" rx="4" fill="#09124D" stroke="#3474F7" strokeWidth="1.5" />
            <circle cx="152" cy="56" r="5" fill="#3474F7" />
            <rect x="132" y="72" width="30" height="14" rx="3" fill="#3474F7" />
            <rect x="168" y="72" width="30" height="14" rx="3" fill="#09124D" stroke="#3474F7" strokeWidth="1.5" />
          </svg>
        ),
      },
      {
        title: '3. SAVE 1254×1254 PNG',
        zenoLine: 'Hit DOWNLOAD PNG! Everything outside the frame is cleanly cut out with zero background.',
        tip: 'Ready to upload straight to Plato or Discord!',
        renderIllustration: () => (
          <svg viewBox="0 0 220 110" fill="none" className={styles.stepSvg} aria-hidden="true">
            <circle cx="92" cy="55" r="35" fill="#151B6D" stroke="#3474F7" strokeWidth="7" />
            <circle cx="92" cy="55" r="22" fill="#3474F7" fillOpacity="0.25" />
            <path d="M92 43C96 43 99 46 99 50C99 54 96 57 92 57C88 57 85 54 85 50C85 46 88 43 92 43ZM80 70C80 63 85 60 92 60C99 60 104 63 104 70" fill="#C4C9FB" />
            <rect x="142" y="37" width="46" height="36" rx="8" fill="#3474F7" />
            <path d="M165 45V62M158 56L165 63L172 56" stroke="#010615" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        ),
      },
    ],
  },
  spin: {
    heading: 'SPIN WHEEL GUIDE',
    badge: 'ZENO · 3 QUICK STEPS',
    steps: [
      {
        title: '1. ADD PLAYER NAMES',
        zenoLine: 'Type a name and press + ADD, or paste a whole list at once using BULK PASTE!',
        tip: 'Need to test first? Hit LOAD SAMPLE or clear anytime.',
        renderIllustration: () => (
          <svg viewBox="0 0 220 110" fill="none" className={styles.stepSvg} aria-hidden="true">
            <rect x="34" y="24" width="152" height="22" rx="4" fill="#09124D" stroke="#3474F7" strokeWidth="2" />
            <rect x="44" y="32" width="64" height="6" rx="3" fill="#C4C9FB" />
            <rect x="148" y="27" width="32" height="16" rx="3" fill="#3474F7" />
            <rect x="34" y="56" width="46" height="22" rx="4" fill="#151B6D" stroke="#74AEF8" strokeWidth="1.5" />
            <rect x="87" y="56" width="46" height="22" rx="4" fill="#151B6D" stroke="#74AEF8" strokeWidth="1.5" />
            <rect x="140" y="56" width="46" height="22" rx="4" fill="#151B6D" stroke="#74AEF8" strokeWidth="1.5" />
          </svg>
        ),
      },
      {
        title: '2. SET PRIZE & MODE',
        zenoLine: 'Set your giveaway prize label and choose whether winners stay in or get removed after each spin!',
        tip: 'Turning OFF Repeat Winners is great for multi-round giveaways.',
        renderIllustration: () => (
          <svg viewBox="0 0 220 110" fill="none" className={styles.stepSvg} aria-hidden="true">
            <rect x="36" y="26" width="148" height="24" rx="4" fill="#09124D" stroke="#74AEF8" strokeWidth="2" />
            <path d="M50 38H126" stroke="#F4F6FF" strokeWidth="3" strokeLinecap="round" />
            <rect x="64" y="62" width="92" height="24" rx="12" fill="#151B6D" stroke="#3474F7" strokeWidth="2" />
            <circle cx="142" cy="74" r="8" fill="#74AEF8" />
          </svg>
        ),
      },
      {
        title: '3. SPIN & CROWN WINNER',
        zenoLine: 'Press SPIN THE WHEEL! Zeno picks a random winner and logs them in Winner History.',
        tip: 'Use FULL SCREEN when streaming or screen-sharing in GC!',
        renderIllustration: () => (
          <svg viewBox="0 0 220 110" fill="none" className={styles.stepSvg} aria-hidden="true">
            <circle cx="110" cy="58" r="36" fill="#09124D" stroke="#74AEF8" strokeWidth="3" />
            <path d="M110 22V94M74 58H146M84 32L136 84M136 32L84 84" stroke="#3474F7" strokeWidth="2" />
            <circle cx="110" cy="58" r="10" fill="#F4F6FF" stroke="#3474F7" strokeWidth="3" />
            <path d="M110 14L103 26H117L110 14Z" fill="#74AEF8" />
            <path d="M164 26L166 21L168 26L173 28L168 30L166 35L164 30L159 28L164 26Z" fill="#74AEF8" />
          </svg>
        ),
      },
    ],
  },
  bracket: {
    heading: 'BRACKET GUIDE',
    badge: 'ZENO · 3 QUICK STEPS',
    steps: [
      {
        title: '1. ADD PLAYERS & FORMAT',
        zenoLine: 'Paste your player list, pick Single, Double Elim, Round Robin, or Groups, then hit Launch!',
        tip: 'Shuffling randomizes matchups, or keep your seeded order.',
        renderIllustration: () => (
          <svg viewBox="0 0 220 110" fill="none" className={styles.stepSvg} aria-hidden="true">
            <rect x="26" y="22" width="76" height="66" rx="5" fill="#09124D" stroke="#3474F7" strokeWidth="2" />
            <path d="M36 36H88M36 50H78M36 64H84M36 78H72" stroke="#C4C9FB" strokeWidth="3" strokeLinecap="round" />
            <rect x="116" y="22" width="78" height="28" rx="4" fill="#3474F7" />
            <rect x="116" y="58" width="78" height="28" rx="4" fill="#151B6D" stroke="#74AEF8" strokeWidth="1.5" />
          </svg>
        ),
      },
      {
        title: '2. TAP ANY MATCH TO SCORE',
        zenoLine: 'On the live bracket, tap any active match card, pick the winner, and they advance automatically!',
        tip: 'In Double Elim, M15 (Reset Final) only runs if Losers Champ wins GF1.',
        renderIllustration: () => (
          <svg viewBox="0 0 220 110" fill="none" className={styles.stepSvg} aria-hidden="true">
            <rect x="24" y="20" width="68" height="28" rx="4" fill="#09124D" stroke="#3474F7" strokeWidth="2" />
            <rect x="24" y="62" width="68" height="28" rx="4" fill="#09124D" stroke="#3474F7" strokeWidth="2" />
            <path d="M92 34H116V76H92M116 55H136" stroke="#74AEF8" strokeWidth="2.5" />
            <rect x="136" y="40" width="62" height="30" rx="4" fill="#3474F7" />
            <path d="M148 55H186" stroke="#010615" strokeWidth="3" strokeLinecap="round" />
          </svg>
        ),
      },
      {
        title: '3. COPY & SHARE TO GC',
        zenoLine: 'Use Copy Matchups or Share anytime to post clean formatted brackets in Plato or Discord!',
        tip: 'You can also export a PNG or share a read-only link.',
        renderIllustration: () => (
          <svg viewBox="0 0 220 110" fill="none" className={styles.stepSvg} aria-hidden="true">
            <rect x="44" y="22" width="76" height="66" rx="6" fill="#09124D" stroke="#74AEF8" strokeWidth="2" />
            <path d="M58 40H106M58 54H98M58 68H90" stroke="#C4C9FB" strokeWidth="3" strokeLinecap="round" />
            <rect x="136" y="34" width="44" height="44" rx="8" fill="#3474F7" />
            <circle cx="164" cy="46" r="4" fill="#010615" />
            <circle cx="150" cy="56" r="4" fill="#010615" />
            <circle cx="164" cy="66" r="4" fill="#010615" />
            <path d="M164 46L150 56L164 66" stroke="#010615" strokeWidth="2.2" />
          </svg>
        ),
      },
    ],
  },
};

export function TutorialButton({
  onClick,
  compact = false,
  className = '',
  label = 'TUTORIAL',
}: {
  onClick: () => void;
  compact?: boolean;
  className?: string;
  label?: string;
}) {
  return (
    <button
      type="button"
      className={`${styles.triggerBtn} ${compact ? styles.triggerCompact : ''} ${className}`}
      onClick={onClick}
      aria-label={`Open ${label.toLowerCase()}`}
    >
      <svg viewBox="0 0 24 24" fill="none" className={styles.triggerIcon} aria-hidden="true">
        <circle cx="12" cy="12" r="9.5" stroke="currentColor" strokeWidth="1.8" />
        <path
          d="M9.6 9.4C9.9 8.2 10.9 7.5 12.1 7.5C13.5 7.5 14.5 8.4 14.5 9.6C14.5 10.7 13.7 11.3 12.7 11.8C12.1 12.1 11.9 12.6 11.9 13.3V13.8"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
        />
        <circle cx="12" cy="16.6" r="1.1" fill="currentColor" />
      </svg>
      {!compact && <span>{label}</span>}
    </button>
  );
}

export function ZenoGuideModal({
  topic,
  open,
  onClose,
}: {
  topic: GuideTopic;
  open: boolean;
  onClose: () => void;
}) {
  const [stepIdx, setStepIdx] = useState(0);

  useEffect(() => {
    if (open) setStepIdx(0);
  }, [open, topic]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  const guide = GUIDE_DATA[topic];
  const total = guide.steps.length;
  const step = guide.steps[stepIdx] ?? guide.steps[0];
  const isLast = stepIdx === total - 1;

  const modalNode = (
    <div
      className={styles.backdrop}
      role="presentation"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className={styles.modalCard}
        role="dialog"
        aria-modal="true"
        aria-label={guide.heading}
      >
        <ChamferBox
          className={styles.modalCard}
          innerClassName={styles.modalInner}
          accent="both-bevel"
        >
        <div className={styles.topBar}>
          <span className={styles.badge}>{guide.badge}</span>
          <button type="button" className={styles.skipBtn} onClick={onClose}>
            SKIP
          </button>
        </div>

        <h2 className={styles.heading}>{guide.heading}</h2>

        {/* Mascot + Speech Bubble */}
        <div className={styles.mascotRow}>
          <ZenoGuideMascot className={styles.mascot} />
          <div className={styles.speechBubble}>
            <span className={styles.zenoName}>ZENO SAYS</span>
            <p className={styles.zenoLine}>{step.zenoLine}</p>
          </div>
        </div>

        {/* Visual Step Card */}
        <div className={styles.visualCard}>
          {step.renderIllustration()}
          <h3 className={styles.stepTitle}>{step.title}</h3>
          <p className={styles.stepTip}>{step.tip}</p>
        </div>

        {/* Step dots + Footer controls */}
        <div className={styles.footer}>
          <div className={styles.dots} aria-label={`Step ${stepIdx + 1} of ${total}`}>
            {guide.steps.map((s, idx) => (
              <button
                key={s.title}
                type="button"
                className={`${styles.dot} ${idx === stepIdx ? styles.dotActive : ''}`}
                aria-label={`Go to step ${idx + 1}`}
                onClick={() => setStepIdx(idx)}
              />
            ))}
          </div>

          <div className={styles.navBtns}>
            {stepIdx > 0 && (
              <ChamferButton
                variant="chip"
                className={styles.backBtn}
                onClick={() => setStepIdx((i) => Math.max(0, i - 1))}
              >
                BACK
              </ChamferButton>
            )}
            <ChamferButton
              variant="primary"
              className={styles.nextBtn}
              onClick={() => {
                if (isLast) onClose();
                else setStepIdx((i) => Math.min(total - 1, i + 1));
              }}
            >
              {isLast ? "LET'S GO!" : 'NEXT'}
            </ChamferButton>
          </div>
        </div>
        </ChamferBox>
      </div>
    </div>
  );

  return typeof document !== 'undefined'
    ? createPortal(modalNode, document.body)
    : modalNode;
}
