import { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  generateAnnouncement,
  splitAnnouncement,
  type AnnouncementKind,
  type AnnouncementOptions,
} from '../engine/announcements';
import type { CopyFormat, TournamentState } from '../engine/types';
import { soundEngine } from '../../../utils/soundEngine';
import {
  IconBell,
  IconCheck,
  IconChevron,
  IconClose,
  IconCopy,
  IconList,
  IconTrophy,
  IconUsers,
} from './BracketIcons';
import styles from './CopyMenu.module.css';

interface MessagePreviewProps {
  state: TournamentState;
  kind: AnnouncementKind;
  options?: AnnouncementOptions;
  onChangeFormat: (fmt: CopyFormat) => void;
  onClose: () => void;
}

export async function safeCopyText(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // Fallback below
  }
  return false;
}

export function MessagePreview({
  state,
  kind,
  options,
  onChangeFormat,
  onClose,
}: MessagePreviewProps) {
  const format = state.settings.copyFormat;
  const generated = useMemo(
    () => generateAnnouncement(state, kind, { ...options, format }),
    [state, kind, options, format],
  );

  const [draft, setDraft] = useState(generated);
  const [copiedPart, setCopiedPart] = useState<number | null>(null);
  const [fallbackNeeded, setFallbackNeeded] = useState(false);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);

  useEffect(() => {
    setDraft(generated);
  }, [generated]);

  const parts = useMemo(() => splitAnnouncement(draft, 1800), [draft]);

  const handleCopyPart = async (partIndex: number) => {
    const content = parts[partIndex] ?? draft;
    const ok = await safeCopyText(content);
    if (ok) {
      setCopiedPart(partIndex);
      setFallbackNeeded(false);
      soundEngine.playTicket();
      window.setTimeout(() => setCopiedPart(null), 2200);
    } else {
      setFallbackNeeded(true);
      textareaRef.current?.focus();
      textareaRef.current?.select();
    }
  };

  const handleWebShare = async () => {
    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      try {
        await navigator.share({
          title: state.name,
          text: parts[0] ?? draft,
        });
        soundEngine.playSuccess();
        return;
      } catch {
        // user cancelled or unavailable -> fallback to copy
      }
    }
    await handleCopyPart(0);
  };

  const content = (
    <div
      className={styles.modalBackdrop}
      role="presentation"
      onClick={onClose}
    >
      <div
        className={styles.previewModal}
        role="dialog"
        aria-modal="true"
        aria-label="Announcement message preview"
        onClick={(e) => e.stopPropagation()}
      >
        <div className={styles.previewHeader}>
          <div>
            <span className={styles.previewEyebrow}>COPY-READY ANNOUNCEMENT</span>
            <h3 className={styles.previewTitle}>Edit &amp; Copy for Chat</h3>
          </div>
          <button
            type="button"
            className={styles.closeBtn}
            aria-label="Close message preview"
            onClick={onClose}
          >
            <IconClose size={14} />
          </button>
        </div>

        <div className={styles.formatBar} role="radiogroup" aria-label="Copy format">
          {(
            [
              { id: 'chat', label: 'Chat' },
              { id: 'plain', label: 'Plain' },
              { id: 'markdown', label: 'Markdown' },
              { id: 'csv', label: 'CSV' },
            ] as const
          ).map((f) => (
            <button
              key={f.id}
              type="button"
              role="radio"
              aria-checked={format === f.id}
              className={`${styles.fmtBtn} ${format === f.id ? styles.fmtActive : ''}`}
              onClick={() => onChangeFormat(f.id)}
            >
              {f.label}
            </button>
          ))}
        </div>

        <label htmlFor="nb-msg-preview" className="sr-only">
          Editable message text
        </label>
        <textarea
          ref={textareaRef}
          id="nb-msg-preview"
          rows={11}
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          className={styles.previewTextarea}
        />

        {parts.length > 1 && (
          <div className={styles.splitNotice}>
            Long message auto-split into <strong>{parts.length} parts</strong> (≤ 1,800 chars
            each for Discord/Plato).
          </div>
        )}

        {fallbackNeeded && (
          <div className={styles.fallbackNote}>
            Clipboard is blocked by your browser. Tap <strong>Select all</strong> then press
            Ctrl/Cmd+C.
          </div>
        )}

        <div className={styles.previewFooter}>
          {parts.map((_, idx) => (
            <button
              key={`part-${idx}`}
              type="button"
              className={styles.primaryCopyBtn}
              onClick={() => void handleCopyPart(idx)}
            >
              {copiedPart === idx ? (
                <>
                  <IconCheck size={13} />
                  <span>Copied! Paste in chat</span>
                </>
              ) : parts.length > 1 ? (
                <>
                  <IconCopy size={13} />
                  <span>{`Copy part ${idx + 1}/${parts.length}`}</span>
                </>
              ) : (
                <>
                  <IconCopy size={13} />
                  <span>Copy message</span>
                </>
              )}
            </button>
          ))}

          {typeof navigator !== 'undefined' && typeof navigator.share === 'function' && (
            <button
              type="button"
              className={styles.secondaryBtn}
              onClick={() => void handleWebShare()}
            >
              Share
            </button>
          )}

          <button
            type="button"
            className={styles.secondaryBtn}
            onClick={() => {
              textareaRef.current?.focus();
              textareaRef.current?.select();
            }}
          >
            Select all
          </button>
        </div>
      </div>
    </div>
  );

  return typeof document !== 'undefined' ? createPortal(content, document.body) : content;
}

interface CopyMenuProps {
  onSelect: (kind: AnnouncementKind) => void;
}

const MENU_ITEMS: Array<{
  kind: AnnouncementKind;
  label: string;
  icon: 'copy' | 'bell' | 'check' | 'trophy' | 'list' | 'users';
}> = [
  { kind: 'matchups', label: 'Matchups (Draw)', icon: 'copy' },
  { kind: 'ready_matches', label: 'All Ready Matches', icon: 'bell' },
  { kind: 'round_winners', label: 'Round Winners + Next', icon: 'check' },
  { kind: 'champion', label: 'Champion & Podium', icon: 'trophy' },
  { kind: 'full_bracket', label: 'Full Bracket Recap', icon: 'list' },
  { kind: 'player_list', label: 'Player List (Seeds)', icon: 'users' },
  { kind: 'alive_status', label: 'Still In / Out', icon: 'list' },
];

function MenuIcon({ icon }: { icon: (typeof MENU_ITEMS)[number]['icon'] }) {
  if (icon === 'bell') return <IconBell size={13} />;
  if (icon === 'check') return <IconCheck size={13} />;
  if (icon === 'trophy') return <IconTrophy size={13} />;
  if (icon === 'list') return <IconList size={13} />;
  if (icon === 'users') return <IconUsers size={13} />;
  return <IconCopy size={13} />;
}

export function CopyMenu({ onSelect }: CopyMenuProps) {
  const [open, setOpen] = useState(false);

  return (
    <div className={styles.menuWrap}>
      <button
        type="button"
        className={styles.triggerBtn}
        aria-expanded={open}
        aria-haspopup="menu"
        onClick={() => setOpen((o) => !o)}
      >
        <IconCopy size={13} />
        <span>Copy</span>
        <IconChevron size={11} up={open} />
      </button>

      {open && (
        <div className={styles.dropdown} role="menu" aria-label="Copy announcements">
          {MENU_ITEMS.map((item) => (
            <button
              key={item.kind}
              type="button"
              role="menuitem"
              className={styles.menuItem}
              onClick={() => {
                setOpen(false);
                onSelect(item.kind);
              }}
            >
              <MenuIcon icon={item.icon} />
              <span>{item.label}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

interface RoundCompleteBarProps {
  message: string;
  actionLabel: string;
  onAction: () => void;
  onDismiss: () => void;
}

export function RoundCompleteBar({
  message,
  actionLabel,
  onAction,
  onDismiss,
}: RoundCompleteBarProps) {
  return (
    <div className={styles.promptBar} role="status" aria-live="polite">
      <span className={styles.promptText}>{message}</span>
      <div className={styles.promptActions}>
        <button type="button" className={styles.promptCta} onClick={onAction}>
          {actionLabel}
        </button>
        <button
          type="button"
          className={styles.promptDismiss}
          aria-label="Dismiss notice"
          onClick={onDismiss}
        >
          <IconClose size={13} />
        </button>
      </div>
    </div>
  );
}
