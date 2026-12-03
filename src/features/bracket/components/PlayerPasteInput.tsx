import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type ChangeEvent,
  type ClipboardEvent,
  type FormEvent,
} from 'react';
import {
  MAX_PARTICIPANTS,
  disambiguateDuplicateParticipants,
  parseParticipants,
  removeDuplicateParticipants,
} from '../engine/parseParticipants';
import type { DrawMode, Participant } from '../engine/types';
import { DEMO_PLAYERS } from '../hooks/useBracket';
import { soundEngine } from '../../../utils/soundEngine';
import { PlayerChips } from './PlayerChips';
import styles from './PlayerInput.module.css';

interface PlayerPasteInputProps {
  participants: Participant[];
  drawMode: DrawMode;
  disabled?: boolean;
  onChangeParticipants: (next: Participant[], pushHistory?: boolean) => void;
  onToggleLock: (id: string) => void;
  onSwap: (idA: string, idB: string) => void;
  onUndo?: () => void;
}

export function PlayerPasteInput({
  participants,
  drawMode,
  disabled = false,
  onChangeParticipants,
  onToggleLock,
  onSwap,
  onUndo,
}: PlayerPasteInputProps) {
  const [rawText, setRawText] = useState(() =>
    participants.map((p) => p.name).join('\n'),
  );
  const [splitOnSpaces, setSplitOnSpaces] = useState(false);
  const [quickAdd, setQuickAdd] = useState('');
  const [pasteNotice, setPasteNotice] = useState<string | null>(null);
  const quickAddRef = useRef<HTMLInputElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const lastSyncedRef = useRef<string>(rawText);

  // Sync textarea when external actions (like Reset/Demo/Undo) replace the list
  useEffect(() => {
    const joined = participants.map((p) => p.name).join('\n');
    const parsedNow = parseParticipants(lastSyncedRef.current, { splitOnSpaces });
    const parsedJoined = parsedNow.names.map((p) => p.name).join('\n');
    if (joined !== parsedJoined && joined !== lastSyncedRef.current) {
      setRawText(joined);
      lastSyncedRef.current = joined;
    }
  }, [participants, splitOnSpaces]);

  const parsed = useMemo(
    () => parseParticipants(rawText, { splitOnSpaces }),
    [rawText, splitOnSpaces],
  );

  // Debounced sync (~120ms) from raw textarea -> tournament participants
  useEffect(() => {
    if (disabled) return;
    const timer = window.setTimeout(() => {
      if (rawText === lastSyncedRef.current) return;
      lastSyncedRef.current = rawText;

      // Preserve lock flags by matching name
      const lockByName = new Map(
        participants.map((p) => [p.name.toLowerCase(), Boolean(p.locked)]),
      );
      const next = parsed.names.map((p) => ({
        ...p,
        locked: lockByName.get(p.name.toLowerCase()) ?? false,
      }));
      onChangeParticipants(next, true);
    }, 120);
    return () => window.clearTimeout(timer);
  }, [rawText, parsed.names, disabled, onChangeParticipants, participants]);

  const handlePaste = (e: ClipboardEvent<HTMLTextAreaElement>) => {
    const pasted = e.clipboardData.getData('text');
    if (!pasted.trim()) return;
    const result = parseParticipants(pasted, { splitOnSpaces });
    if (result.names.length >= 2) {
      setPasteNotice(`Added ${result.names.length} players`);
      soundEngine.playSuccess();
      window.setTimeout(() => setPasteNotice(null), 4200);
    }
  };

  const applyParticipantList = (next: Participant[]) => {
    const text = next.map((p) => p.name).join('\n');
    lastSyncedRef.current = text;
    setRawText(text);
    onChangeParticipants(next, true);
  };

  const handleQuickAddSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (disabled) return;
    const clean = quickAdd.trim();
    if (!clean) return;
    if (participants.length >= MAX_PARTICIPANTS) {
      soundEngine.playError();
      return;
    }
    const added = parseParticipants(clean).names;
    if (added.length === 0) return;
    const merged = [...participants, ...added]
      .slice(0, MAX_PARTICIPANTS)
      .map((p, i) => ({ ...p, seed: i + 1 }));
    applyParticipantList(merged);
    setQuickAdd('');
    soundEngine.playClick();
    quickAddRef.current?.focus();
  };

  const handleFileImport = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const content = typeof reader.result === 'string' ? reader.result : '';
      if (!content.trim()) return;
      const mergedRaw = rawText.trim() ? `${rawText.trim()}\n${content}` : content;
      setRawText(mergedRaw);
      const count = parseParticipants(content).names.length;
      setPasteNotice(`Imported ${count} players from ${file.name}`);
      soundEngine.playSuccess();
      window.setTimeout(() => setPasteNotice(null), 4200);
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const count = parsed.names.length;
  const pct = Math.min(100, Math.round((count / MAX_PARTICIPANTS) * 100));
  const meterClass =
    count >= MAX_PARTICIPANTS
      ? styles.meterRed
      : count >= 90
        ? styles.meterAmber
        : styles.meterGreen;

  return (
    <div className={styles.wrap}>
      {/* Single-line rapid Add Player */}
      <form className={styles.quickAddRow} onSubmit={handleQuickAddSubmit}>
        <label htmlFor="nb-quick-add" className="sr-only">
          Add single player
        </label>
        <input
          ref={quickAddRef}
          id="nb-quick-add"
          type="text"
          value={quickAdd}
          disabled={disabled || count >= MAX_PARTICIPANTS}
          onChange={(e) => setQuickAdd(e.target.value)}
          placeholder="Add player + Enter (e.g. @Sarlix)"
          className={styles.quickAddInput}
        />
        <button
          type="submit"
          className={styles.quickAddBtn}
          disabled={disabled || !quickAdd.trim() || count >= MAX_PARTICIPANTS}
        >
          + ADD
        </button>
      </form>

      {/* Main Paste Anyone, Anywhere Box */}
      <div className={styles.textareaBlock}>
        <div className={styles.labelBar}>
          <label htmlFor="nb-bulk-paste" className={styles.label}>
            PASTE OR TYPE NAMES
          </label>
          <span
            className={`${styles.counter} ${
              count >= MAX_PARTICIPANTS
                ? styles.counterRed
                : count >= 90
                  ? styles.counterAmber
                  : ''
            }`}
          >
            {count} / {MAX_PARTICIPANTS}
          </span>
        </div>

        <div className={styles.meterTrack} aria-hidden="true">
          <div
            className={`${styles.meterFill} ${meterClass}`}
            style={{ width: `${pct}%` }}
          />
        </div>

        <textarea
          id="nb-bulk-paste"
          rows={5}
          value={rawText}
          disabled={disabled}
          onChange={(e) => setRawText(e.target.value)}
          onPaste={handlePaste}
          placeholder="@player1 @player2, player3, player4 ..."
          className={styles.textarea}
        />

        {parsed.canSplitOnSpaces && !disabled && (
          <label className={styles.spaceToggle}>
            <input
              type="checkbox"
              checked={splitOnSpaces}
              onChange={(e) => setSplitOnSpaces(e.target.checked)}
            />
            <span>Split single line on spaces</span>
          </label>
        )}
      </div>

      {/* Paste notification toast */}
      {pasteNotice && (
        <div className={styles.toastRow} role="status" aria-live="polite">
          <span>{pasteNotice}</span>
          {onUndo && (
            <button
              type="button"
              className={styles.toastAction}
              onClick={() => {
                onUndo();
                setPasteNotice(null);
              }}
            >
              UNDO
            </button>
          )}
        </div>
      )}

      {/* Warnings: Over-limit + Duplicates */}
      {parsed.overLimit.length > 0 && (
        <div className={styles.warningRed} role="alert">
          <strong>
            {parsed.overLimit.length} names over the limit ({MAX_PARTICIPANTS}) were not
            added.
          </strong>{' '}
          Nothing was silently dropped—scroll chips below to inspect.
        </div>
      )}

      {parsed.duplicates.length > 0 && !disabled && (
        <div className={styles.warningAmber} role="alert">
          <span>
            {parsed.duplicates.reduce((acc, d) => acc + (d.indices.length - 1), 0)}{' '}
            duplicate name(s) found ({parsed.duplicates.map((d) => d.sampleName).join(', ')}).
          </span>
          <div className={styles.dupActions}>
            <button
              type="button"
              className={styles.dupBtn}
              onClick={() => {
                applyParticipantList(removeDuplicateParticipants(parsed.names));
                soundEngine.playClick();
              }}
            >
              Remove duplicates
            </button>
            <button
              type="button"
              className={styles.dupBtnOutline}
              onClick={() => {
                applyParticipantList(disambiguateDuplicateParticipants(parsed.names));
                soundEngine.playClick();
              }}
            >
              Keep both (Name 2)
            </button>
          </div>
        </div>
      )}

      {/* Quick Actions Row */}
      {!disabled && (
        <div className={styles.quickActions}>
          <button
            type="button"
            className={styles.utilBtn}
            disabled={participants.length < 2}
            onClick={() => {
              const copy = [...participants];
              for (let i = copy.length - 1; i > 0; i -= 1) {
                const j = Math.floor(Math.random() * (i + 1));
                [copy[i], copy[j]] = [copy[j], copy[i]];
              }
              applyParticipantList(copy.map((p, i) => ({ ...p, seed: i + 1 })));
              soundEngine.playTab();
            }}
          >
            Shuffle
          </button>
          <button
            type="button"
            className={styles.utilBtn}
            disabled={participants.length < 2}
            onClick={() => {
              const sorted = [...participants]
                .sort((a, b) => a.name.localeCompare(b.name))
                .map((p, i) => ({ ...p, seed: i + 1 }));
              applyParticipantList(sorted);
              soundEngine.playClick();
            }}
          >
            Sort A→Z
          </button>
          <button
            type="button"
            className={styles.utilBtn}
            disabled={participants.length < 2}
            onClick={() => {
              const rev = [...participants]
                .reverse()
                .map((p, i) => ({ ...p, seed: i + 1 }));
              applyParticipantList(rev);
              soundEngine.playClick();
            }}
          >
            Reverse
          </button>
          <button
            type="button"
            className={styles.utilBtnAccent}
            onClick={() => {
              applyParticipantList(DEMO_PLAYERS);
              soundEngine.playSuccess();
            }}
          >
            Add 8 demo players
          </button>
          <button
            type="button"
            className={styles.utilBtn}
            onClick={() => fileInputRef.current?.click()}
          >
            Import .txt / .csv
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept=".txt,.csv,text/plain,text/csv"
            className="sr-only"
            onChange={handleFileImport}
          />
          <button
            type="button"
            className={styles.utilBtnDanger}
            disabled={participants.length === 0 && !rawText}
            onClick={() => {
              applyParticipantList([]);
              soundEngine.playClick();
            }}
          >
            Clear all
          </button>
        </div>
      )}

      {/* Live Preview Chips */}
      <PlayerChips
        participants={parsed.names.length > 0 || !rawText ? participants : parsed.names}
        overLimit={parsed.overLimit}
        drawMode={drawMode}
        disabled={disabled}
        onRemove={(id) => {
          const next = participants
            .filter((p) => p.id !== id)
            .map((p, i) => ({ ...p, seed: i + 1 }));
          applyParticipantList(next);
          soundEngine.playClick();
        }}
        onRename={(id, newName) => {
          const next = participants.map((p) =>
            p.id === id ? { ...p, name: newName } : p,
          );
          applyParticipantList(next);
        }}
        onToggleLock={onToggleLock}
        onReorder={(from, to) => {
          if (to < 0 || to >= participants.length) return;
          const next = [...participants];
          const [moved] = next.splice(from, 1);
          next.splice(to, 0, moved);
          applyParticipantList(next.map((p, i) => ({ ...p, seed: i + 1 })));
        }}
        onSwap={onSwap}
      />
    </div>
  );
}
