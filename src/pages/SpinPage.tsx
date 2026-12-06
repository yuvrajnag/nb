import { useEffect, useId, useRef, useState, type FormEvent } from 'react';
import { createPortal } from 'react-dom';
import { ChamferBox } from '../components/ui/ChamferBox';
import { ChamferButton } from '../components/ui/ChamferButton';
import { NovaBlazeCrestGroup } from '../components/ui/Icons';
import { SectionHeader } from '../components/ui/SectionHeader';
import { TutorialButton, ZenoGuideModal } from '../components/ui/ZenoGuideModal';
import { useArena } from '../context/ArenaContext';
import { useAuth } from '../context/AuthContext';
import { useIsDesktop } from '../hooks/useIsDesktop';
import { usePrefersReducedMotion } from '../hooks/usePrefersReducedMotion';
import { soundEngine } from '../utils/soundEngine';
import styles from './SpinPage.module.css';

const SLICE_PALETTE = [
  { id: 's0', outer: '#0A1974', inner: '#02071D', text: '#C4C9FB' },
  { id: 's1', outer: '#2144D2', inner: '#09124D', text: '#F4F6FF' },
  { id: 's2', outer: '#151B6D', inner: '#050B2F', text: '#74AEF8' },
  { id: 's3', outer: '#4E4BDD', inner: '#151B6D', text: '#F4F6FF' },
  { id: 's4', outer: '#09124D', inner: '#010615', text: '#C4C9FB' },
  { id: 's5', outer: '#3474F7', inner: '#162296', text: '#F4F6FF' },
];

const SAMPLE_NAMES = [
  'Demo 1',
  'Demo 2',
  'Demo 3',
  'Demo 4',
  'Demo 5',
  'Demo 6',
  'Demo 7',
  'Demo 8',
];

function buildSlicePath(startDeg: number, endDeg: number, r = 216): string {
  const startRad = ((startDeg - 90) * Math.PI) / 180;
  const endRad = ((endDeg - 90) * Math.PI) / 180;
  const x1 = (r * Math.cos(startRad)).toFixed(2);
  const y1 = (r * Math.sin(startRad)).toFixed(2);
  const x2 = (r * Math.cos(endRad)).toFixed(2);
  const y2 = (r * Math.sin(endRad)).toFixed(2);
  const largeArc = endDeg - startDeg > 180 ? 1 : 0;
  return `M0 0 L${x1} ${y1} A${r} ${r} 0 ${largeArc} 1 ${x2} ${y2} Z`;
}

function easeOutQuint(t: number): number {
  return 1 - Math.pow(1 - t, 5);
}

export function SpinPage() {
  const isDesktop = useIsDesktop();
  const reducedMotion = usePrefersReducedMotion();
  const wheelUid = useId().replace(/:/g, '');
  const { requireMemberAccess } = useAuth();
  const {
    data,
    updateSpinEntries,
    setSpinRepeatMode,
    setSpinPrizeLabel,
    recordSpinWinner,
    clearSpinHistory,
  } = useArena();

  const { entries, allowRepeatWinners, prizeLabel, history } = data.spinWheel;

  const [newName, setNewName] = useState('');
  const [bulkOpen, setBulkOpen] = useState(false);
  const [bulkText, setBulkText] = useState('');
  const [isSpinning, setIsSpinning] = useState(false);
  const [rotationDeg, setRotationDeg] = useState(0);
  const [pointerKick, setPointerKick] = useState(false);
  const [latestWinner, setLatestWinner] = useState<string | null>(null);
  const [showCelebration, setShowCelebration] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [copiedWinner, setCopiedWinner] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [tutorialOpen, setTutorialOpen] = useState(false);

  const rafRef = useRef<number | null>(null);
  const kickTimerRef = useRef<number | null>(null);
  const currentRotRef = useRef(0);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (showCelebration) setShowCelebration(false);
        else if (isFullscreen) setIsFullscreen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [showCelebration, isFullscreen]);

  useEffect(() => {
    return () => {
      if (rafRef.current !== null) window.cancelAnimationFrame(rafRef.current);
      if (kickTimerRef.current !== null) window.clearTimeout(kickTimerRef.current);
    };
  }, []);

  const canSpin = entries.length >= 2 && !isSpinning;
  const sliceAngle = entries.length > 0 ? 360 / entries.length : 360;

  const handleAddSingle = async (e: FormEvent) => {
    e.preventDefault();
    const clean = newName.trim();
    if (!clean) return;
    setError(null);
    await updateSpinEntries([...entries, clean]);
    setNewName('');
    soundEngine.playClick();
  };

  const handleBulkAdd = async () => {
    const parsed = bulkText
      .split(/[\n,]+/)
      .map((s) => s.trim())
      .filter((s) => s.length > 0);
    if (parsed.length === 0) return;
    setError(null);
    await updateSpinEntries([...entries, ...parsed]);
    setBulkText('');
    setBulkOpen(false);
    soundEngine.playSuccess();
  };

  const handleRemoveEntry = async (index: number) => {
    if (isSpinning) return;
    const next = entries.filter((_, i) => i !== index);
    await updateSpinEntries(next);
  };

  const handleShuffle = async () => {
    if (isSpinning || entries.length < 2) return;
    const copy = [...entries];
    for (let i = copy.length - 1; i > 0; i -= 1) {
      const j = Math.floor(Math.random() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    await updateSpinEntries(copy);
    soundEngine.playTab();
  };

  const handleSpin = async () => {
    if (!requireMemberAccess(() => {})) return;
    if (entries.length < 2) {
      soundEngine.playError();
      setError('Add at least 2 names to spin the wheel.');
      return;
    }
    if (isSpinning) return;

    setError(null);
    setLatestWinner(null);
    setShowCelebration(false);
    setIsSpinning(true);

    const snapshotEntries = [...entries];
    const count = snapshotEntries.length;
    const stepDeg = 360 / count;
    const winnerIndex = Math.floor(Math.random() * count);
    const winnerName = snapshotEntries[winnerIndex];

    // Slice i is centered at angle = i * stepDeg clockwise from top (0deg).
    // Rotating the wheel by R puts slice i under top pointer when (i * stepDeg + R) % 360 === 0
    // => R ≡ -i * stepDeg (mod 360). Add slight natural jitter within ±32% of slice width.
    const jitter = (Math.random() - 0.5) * stepDeg * 0.62;
    const desiredMod = ((-winnerIndex * stepDeg + jitter) % 360 + 360) % 360;
    const startRot = currentRotRef.current;
    const currentMod = ((startRot % 360) + 360) % 360;
    const deltaMod = (desiredMod - currentMod + 360) % 360;
    const extraTurns = (6 + Math.floor(Math.random() * 3)) * 360;
    const targetRot = startRot + extraTurns + deltaMod;

    if (reducedMotion) {
      currentRotRef.current = targetRot;
      setRotationDeg(targetRot);
      setIsSpinning(false);
      setLatestWinner(winnerName);
      setShowCelebration(true);
      soundEngine.playWheelWin();
      await recordSpinWinner(winnerName);
      return;
    }

    const durationMs = 4800;
    const startTime = performance.now();
    let lastPegIndex = Math.floor(
      (((startRot + stepDeg / 2) % 360) + 360) / stepDeg,
    );

    const animate = (now: number) => {
      const elapsed = now - startTime;
      const t = Math.min(1, elapsed / durationMs);
      const eased = easeOutQuint(t);
      const nextRot = startRot + (targetRot - startRot) * eased;
      currentRotRef.current = nextRot;
      setRotationDeg(nextRot);

      const pegIndex = Math.floor((nextRot + stepDeg / 2) / stepDeg);
      if (pegIndex !== lastPegIndex) {
        lastPegIndex = pegIndex;
        const speedRatio = Math.max(0.08, 1 - t);
        soundEngine.playWheelTick(speedRatio);
        setPointerKick(true);
        if (kickTimerRef.current !== null) window.clearTimeout(kickTimerRef.current);
        kickTimerRef.current = window.setTimeout(() => setPointerKick(false), 60);
      }

      if (t < 1) {
        rafRef.current = window.requestAnimationFrame(animate);
      } else {
        rafRef.current = null;
        setIsSpinning(false);
        setLatestWinner(winnerName);
        setShowCelebration(true);
        soundEngine.playWheelWin();
        void recordSpinWinner(winnerName);
      }
    };

    rafRef.current = window.requestAnimationFrame(animate);
  };

  const handleCopyWinner = () => {
    if (!latestWinner) return;
    const text = `LUCKY DRAW WINNER: ${latestWinner} (${prizeLabel || 'NOVA BLAZE GIVEAWAY'})`;
    try {
      void navigator.clipboard?.writeText(text);
    } catch {
      // ignore clipboard errors
    }
    setCopiedWinner(true);
    soundEngine.playTicket();
    window.setTimeout(() => setCopiedWinner(false), 1800);
  };

  const renderWheelSvg = (sizeClass: string, scopeKey = 'main') => {
    const uid = `${wheelUid}-${scopeKey}`;
    return (
      <svg
        viewBox="0 0 500 500"
        className={sizeClass}
        role="img"
        aria-label={`Spin wheel with ${entries.length} participants`}
      >
        <defs>
          {SLICE_PALETTE.map((t) => (
            <radialGradient
              key={t.id}
              id={`${uid}-${t.id}`}
              cx="0"
              cy="0"
              r="216"
              gradientUnits="userSpaceOnUse"
            >
              <stop offset="18%" stopColor={t.inner} />
              <stop offset="100%" stopColor={t.outer} />
            </radialGradient>
          ))}
          <radialGradient id={`${uid}-hub`} cx="50%" cy="42%" r="58%">
            <stop offset="0%" stopColor="#0A1974" />
            <stop offset="68%" stopColor="#02071D" />
            <stop offset="100%" stopColor="#010615" />
          </radialGradient>
          <radialGradient id={`${uid}-core`} cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#F4F6FF" stopOpacity="0.95" />
            <stop offset="45%" stopColor="#74AEF8" stopOpacity="0.55" />
            <stop offset="100%" stopColor="#3474F7" stopOpacity="0" />
          </radialGradient>
          <linearGradient id={`${uid}-spire`} x1="511.5" y1="11" x2="511.5" y2="997" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#F4F6FF" />
            <stop offset="28%" stopColor="#C4C9FB" />
            <stop offset="58%" stopColor="#74AEF8" />
            <stop offset="100%" stopColor="#3474F7" />
          </linearGradient>
          <linearGradient id={`${uid}-wings`} x1="80" y1="220" x2="940" y2="740" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#F4F6FF" />
            <stop offset="25%" stopColor="#C4C9FB" />
            <stop offset="50%" stopColor="#3474F7" />
            <stop offset="75%" stopColor="#C4C9FB" />
            <stop offset="100%" stopColor="#F4F6FF" />
          </linearGradient>
          <linearGradient id={`${uid}-arc`} x1="193" y1="181" x2="830" y2="414" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#74AEF8" />
            <stop offset="50%" stopColor="#4E4BDD" />
            <stop offset="100%" stopColor="#74AEF8" />
          </linearGradient>
          <linearGradient id={`${uid}-blade`} x1="512" y1="436" x2="512" y2="905" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#74AEF8" />
            <stop offset="55%" stopColor="#3474F7" />
            <stop offset="100%" stopColor="#2526A3" />
          </linearGradient>
          <linearGradient id={`${uid}-ptr`} x1="250" y1="16" x2="250" y2="56" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#F4F6FF" />
            <stop offset="100%" stopColor="#74AEF8" />
          </linearGradient>
        </defs>

        <circle
          cx="250"
          cy="250"
          r="224"
          fill="none"
          stroke="#2526A3"
          strokeOpacity="0.65"
          strokeWidth="2"
          strokeDasharray="10 8"
        />
        <circle
          cx="250"
          cy="250"
          r="218"
          fill="#010615"
          stroke="#3474F7"
          strokeWidth="4"
        />
        <g transform="translate(250, 250)">
          <g
            style={{
              transform: `rotate(${rotationDeg}deg)`,
              transformOrigin: '0px 0px',
            }}
          >
            {entries.length === 0 ? (
              <circle cx="0" cy="0" r="214" fill="#050B2F" />
            ) : entries.length === 1 ? (
              <g>
                <circle cx="0" cy="0" r="214" fill={`url(#${uid}-s1)`} />
                <text
                  x="0"
                  y="-115"
                  textAnchor="middle"
                  fill="#F4F6FF"
                  fontFamily="Orbitron, sans-serif"
                  fontWeight="800"
                  fontSize="24"
                >
                  {entries[0]}
                </text>
              </g>
            ) : (
              entries.map((name, idx) => {
                const start = idx * sliceAngle - sliceAngle / 2;
                const end = start + sliceAngle;
                const mid = idx * sliceAngle;
                const palette = SLICE_PALETTE[idx % SLICE_PALETTE.length];
                const shortLabel = name.length > 12 ? `${name.slice(0, 11)}…` : name;
                const fontSize =
                  entries.length > 14
                    ? 12
                    : entries.length > 10
                      ? 14
                      : entries.length > 6
                        ? 17
                        : 21;

                return (
                  <g key={`${name}-${idx}`}>
                    <path
                      d={buildSlicePath(start, end)}
                      fill={`url(#${uid}-${palette.id})`}
                      stroke="#010615"
                      strokeWidth="2.5"
                    />
                    <g transform={`rotate(${start}) translate(0, -210)`}>
                      <circle cx="0" cy="0" r="3.2" fill="#74AEF8" />
                    </g>
                    <g transform={`rotate(${mid}) translate(0, -138)`}>
                      <text
                        x="0"
                        y="5"
                        textAnchor="middle"
                        fill={palette.text}
                        fontFamily="Orbitron, sans-serif"
                        fontWeight="800"
                        fontSize={fontSize}
                        transform={entries.length > 8 ? 'rotate(-90)' : undefined}
                      >
                        {shortLabel}
                      </text>
                    </g>
                  </g>
                );
              })
            )}
          </g>
        </g>

        <circle
          cx="250"
          cy="250"
          r="54"
          fill={`url(#${uid}-hub)`}
          stroke="#3474F7"
          strokeWidth="3.5"
        />
        <circle
          cx="250"
          cy="250"
          r="47"
          fill="none"
          stroke="#74AEF8"
          strokeOpacity="0.32"
          strokeWidth="1.2"
        />
        <g transform="translate(212, 212) scale(0.074)">
          <NovaBlazeCrestGroup
            spireFill={`url(#${uid}-spire)`}
            wingFill={`url(#${uid}-wings)`}
            arcFill={`url(#${uid}-arc)`}
            bladeFill={`url(#${uid}-blade)`}
            coreGlow
            coreGlowId={`${uid}-core`}
          />
        </g>

        <g
          style={{
            transform: pointerKick ? 'rotate(-16deg)' : 'rotate(0deg)',
            transformOrigin: '250px 18px',
            transition: 'transform 60ms cubic-bezier(0.22, 1, 0.36, 1)',
          }}
        >
          <polygon
            points="250,56 230,16 270,16"
            fill={`url(#${uid}-ptr)`}
            stroke="#010615"
            strokeWidth="2.5"
          />
        </g>
      </svg>
    );
  };

  return (
    <div className={`${styles.page} ${isDesktop ? styles.desktop : ''}`}>
      {/* Header Banner */}
      <section className={styles.section} aria-label="Spin wheel header">
        <ChamferBox
          className={styles.bannerCard}
          innerClassName={styles.bannerInner}
          accent="both-bevel"
        >
          <div>
            <span className={styles.tag}>
              <span className={styles.tagDot} aria-hidden="true" />
              NOVA BLAZE · LUCKY WINNER WHEEL
            </span>
            <h1 className={styles.titlePrimary}>SPIN &amp; WIN</h1>
            <p className={styles.subtitle}>
              ADD PLAYER NAMES · SPIN THE WHEEL · CROWN A RANDOM LUCKY WINNER
            </p>
          </div>

          <div className={styles.bannerActions}>
            <TutorialButton onClick={() => setTutorialOpen(true)} />
            <ChamferButton variant="chip" className={styles.backBtn} to="/tournaments">
              &lt; ARENA
            </ChamferButton>
          </div>
        </ChamferBox>
      </section>

      <ZenoGuideModal
        topic="spin"
        open={tutorialOpen}
        onClose={() => setTutorialOpen(false)}
      />

      {/* Main Split: Wheel Left, Controls Right */}
      <section className={styles.section} aria-label="Spin wheel workspace">
        <div className={styles.workspace}>
          {/* Wheel Stage */}
          <ChamferBox
            className={styles.wheelCard}
            innerClassName={styles.wheelInner}
            accent="both-bevel"
          >
            <div className={styles.wheelTopBar}>
              <span className={styles.wheelCountBadge}>
                {entries.length} ENTRIES LOADED
              </span>
              <button
                type="button"
                className={styles.fsTriggerBtn}
                onClick={() => setIsFullscreen(true)}
              >
                <svg
                  width="13"
                  height="13"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  aria-hidden="true"
                >
                  <path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5" />
                </svg>
                <span>FULL SCREEN</span>
              </button>
            </div>

            {latestWinner && (
              <div className={styles.winnerBanner} role="status" aria-live="polite">
                <div>
                  <span className={styles.winnerEyebrow}>
                    LUCKY WINNER · {prizeLabel || 'GIVEAWAY'}
                  </span>
                  <div className={styles.winnerName}>{latestWinner}</div>
                </div>
                <button
                  type="button"
                  className={styles.copyWinBtn}
                  onClick={handleCopyWinner}
                >
                  {copiedWinner ? 'COPIED!' : 'COPY WINNER'}
                </button>
              </div>
            )}

            <div className={styles.wheelWrap}>
              {renderWheelSvg(styles.wheelSvg)}
            </div>

            {error && (
              <div className={styles.errorBanner} role="alert">
                {error}
              </div>
            )}

            <ChamferButton
              variant="primary"
              className={styles.spinBtn}
              disabled={!canSpin}
              onClick={handleSpin}
            >
              {isSpinning
                ? 'SPINNING...'
                : entries.length < 2
                  ? 'ADD AT LEAST 2 NAMES'
                  : 'SPIN THE WHEEL'}
            </ChamferButton>
          </ChamferBox>

          {/* Controls Panel */}
          <div className={styles.controlsCol}>
            <ChamferBox
              className={styles.controlCard}
              innerClassName={styles.controlInner}
            >
              <div className={styles.field}>
                <label htmlFor="sp-prize" className={styles.label}>
                  PRIZE / ROUND TITLE
                </label>
                <input
                  id="sp-prize"
                  type="text"
                  value={prizeLabel}
                  onChange={(e) => void setSpinPrizeLabel(e.target.value)}
                  placeholder="500 COINS GIVEAWAY"
                  className={styles.input}
                  disabled={isSpinning}
                />
              </div>

              <div className={styles.field}>
                <span className={styles.label}>WINNER RULE</span>
                <div className={styles.modeRow} role="radiogroup" aria-label="Winner repeat mode">
                  <ChamferButton
                    variant={!allowRepeatWinners ? 'chipActive' : 'chip'}
                    className={styles.modeBtn}
                    role="radio"
                    aria-checked={!allowRepeatWinners}
                    disabled={isSpinning}
                    onClick={() => void setSpinRepeatMode(false)}
                  >
                    SINGLE-TIME WINNER
                  </ChamferButton>
                  <ChamferButton
                    variant={allowRepeatWinners ? 'chipActive' : 'chip'}
                    className={styles.modeBtn}
                    role="radio"
                    aria-checked={allowRepeatWinners}
                    disabled={isSpinning}
                    onClick={() => void setSpinRepeatMode(true)}
                  >
                    REPEAT WINNERS
                  </ChamferButton>
                </div>
                <p className={styles.modeHint}>
                  {allowRepeatWinners
                    ? 'Winners stay on the wheel and can be drawn again.'
                    : 'Winners are automatically removed after winning so everyone gets a fair shot.'}
                </p>
              </div>

              <form className={styles.addForm} onSubmit={handleAddSingle}>
                <label htmlFor="sp-add-name" className="sr-only">
                  Add participant name
                </label>
                <input
                  id="sp-add-name"
                  type="text"
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  placeholder="Type @player name..."
                  className={styles.input}
                  disabled={isSpinning}
                />
                <ChamferButton
                  type="submit"
                  variant="primary"
                  className={styles.addBtn}
                  disabled={isSpinning}
                >
                  + ADD
                </ChamferButton>
              </form>

              <div className={styles.quickRow}>
                <button
                  type="button"
                  className={styles.utilBtn}
                  disabled={isSpinning}
                  onClick={() => setBulkOpen((b) => !b)}
                >
                  {bulkOpen ? 'CLOSE BULK PASTE' : '+ BULK PASTE'}
                </button>
                <button
                  type="button"
                  className={styles.utilBtn}
                  disabled={isSpinning}
                  onClick={handleShuffle}
                >
                  SHUFFLE
                </button>
                <button
                  type="button"
                  className={styles.utilBtn}
                  disabled={isSpinning}
                  onClick={() => void updateSpinEntries(SAMPLE_NAMES)}
                >
                  LOAD SAMPLE 8
                </button>
                <button
                  type="button"
                  className={styles.utilBtnDanger}
                  disabled={isSpinning || entries.length === 0}
                  onClick={() => void updateSpinEntries([])}
                >
                  CLEAR ALL
                </button>
              </div>

              {bulkOpen && (
                <div className={styles.bulkBox}>
                  <textarea
                    rows={4}
                    value={bulkText}
                    onChange={(e) => setBulkText(e.target.value)}
                    placeholder="Paste names separated by commas or new lines..."
                    className={styles.textarea}
                    aria-label="Bulk paste participant names"
                  />
                  <ChamferButton
                    variant="outline"
                    className={styles.bulkAddBtn}
                    onClick={handleBulkAdd}
                  >
                    ADD ALL NAMES
                  </ChamferButton>
                </div>
              )}

              <div className={styles.entriesHeader}>
                <span className={styles.label}>
                  WHEEL ENTRIES ({entries.length})
                </span>
              </div>

              {entries.length === 0 ? (
                <p className={styles.emptyText}>
                  No names on the wheel yet. Add at least 2 players above!
                </p>
              ) : (
                <ul className={styles.chipList} aria-label="Wheel participants">
                  {entries.map((name, idx) => (
                    <li key={`${name}-${idx}`} className={styles.nameChip}>
                      <span>{name}</span>
                      <button
                        type="button"
                        className={styles.removeChipBtn}
                        disabled={isSpinning}
                        aria-label={`Remove ${name}`}
                        onClick={() => void handleRemoveEntry(idx)}
                      >
                        ×
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </ChamferBox>

            {/* Winner History Log */}
            <ChamferBox
              className={styles.controlCard}
              innerClassName={styles.controlInner}
            >
              <div className={styles.historyHeader}>
                <SectionHeader title="WINNER HISTORY" isDesktop={isDesktop} showDivider={false} />
                {history.length > 0 && (
                  <button
                    type="button"
                    className={styles.utilBtnDanger}
                    onClick={() => void clearSpinHistory()}
                  >
                    CLEAR
                  </button>
                )}
              </div>

              {history.length === 0 ? (
                <p className={styles.emptyText}>
                  Winners drawn during this session will appear here.
                </p>
              ) : (
                <ol className={styles.historyList} aria-label="Spin winner history">
                  {history.map((item, idx) => (
                    <li key={item.id} className={styles.historyRow}>
                      <span className={styles.historyIdx}>
                        #{String(history.length - idx).padStart(2, '0')}
                      </span>
                      <div className={styles.historyMain}>
                        <span className={styles.historyWinner}>{item.winner}</span>
                        <span className={styles.historyPrize}>{item.prizeLabel}</span>
                      </div>
                      <span className={styles.historyTime}>{item.timestamp}</span>
                    </li>
                  ))}
                </ol>
              )}
            </ChamferBox>
          </div>
        </div>
      </section>

      {/* Fullscreen Wheel Stage (shows ONLY the giant wheel + SPIN button + EXIT) */}
      {isFullscreen &&
        typeof document !== 'undefined' &&
        createPortal(
          <div className={styles.fsOverlay} role="dialog" aria-modal="true" aria-label="Fullscreen spin wheel">
            <div className={styles.fsHeader}>
              <div className={styles.fsTitleBlock}>
                <span className={styles.fsEyebrow}>NOVA BLAZE · LIVE DRAW</span>
                <span className={styles.fsTitle}>
                  {prizeLabel || 'SPIN & WIN GIVEAWAY'}
                </span>
              </div>
              <button
                type="button"
                className={styles.fsExitBtn}
                onClick={() => setIsFullscreen(false)}
              >
                <svg
                  width="13"
                  height="13"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.4"
                  aria-hidden="true"
                >
                  <path d="M5 5l14 14M19 5L5 19" />
                </svg>
                <span>EXIT</span>
              </button>
            </div>

            <div className={styles.fsCenter}>
              {renderWheelSvg(styles.fsWheelSvg, 'fs')}

              <ChamferButton
                variant="primary"
                className={styles.fsSpinBtn}
                disabled={!canSpin}
                onClick={handleSpin}
              >
                {isSpinning
                  ? 'SPINNING...'
                  : entries.length < 2
                    ? 'ADD AT LEAST 2 NAMES'
                    : 'SPIN THE WHEEL'}
              </ChamferButton>
            </div>
          </div>,
          document.body,
        )}

      {/* Dramatic Sci-Fi Winner Celebration Overlay */}
      {showCelebration &&
        latestWinner &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            className={styles.celebBackdrop}
            role="presentation"
            onClick={() => setShowCelebration(false)}
          >
            {!reducedMotion && (
              <div className={styles.burstField} aria-hidden="true">
                {Array.from({ length: 18 }, (_, i) => {
                  const angle = i * 20;
                  const dist = i % 2 === 0 ? 235 : 185;
                  return (
                    <span
                      key={`burst-${i}`}
                      className={`${styles.burstDiamond} ${
                        i % 3 === 0 ? styles.burstGold : ''
                      }`}
                      style={
                        {
                          '--ang': `${angle}deg`,
                          '--dist': `${dist}px`,
                        } as React.CSSProperties
                      }
                    />
                  );
                })}
              </div>
            )}

            <ChamferBox
              className={styles.celebCard}
              innerClassName={styles.celebInner}
              accent="both-bevel"
            >
              <div
                onClick={(e) => e.stopPropagation()}
                style={{
                  width: '100%',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  gap: 12,
                }}
              >
                <svg
                  width="36"
                  height="26"
                  viewBox="0 0 24 18"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  aria-hidden="true"
                  className={styles.celebCrown}
                >
                  <path d="M2 15L4 4L9 9L12 2L15 9L20 4L22 15H2Z" />
                </svg>
                <span className={styles.celebEyebrow}>LUCKY DRAW WINNER</span>
                <div className={styles.celebWinnerName}>{latestWinner}</div>
                <span className={styles.celebPrize}>
                  {prizeLabel || 'NOVA BLAZE GIVEAWAY'}
                </span>

                <div className={styles.celebActions}>
                  <button
                    type="button"
                    className={styles.celebPrimaryBtn}
                    disabled={!canSpin}
                    onClick={() => {
                      setShowCelebration(false);
                      void handleSpin();
                    }}
                  >
                    SPIN AGAIN
                  </button>
                  <button
                    type="button"
                    className={styles.celebSecondaryBtn}
                    onClick={handleCopyWinner}
                  >
                    {copiedWinner ? 'COPIED!' : 'COPY WINNER'}
                  </button>
                  <button
                    type="button"
                    className={styles.celebCloseBtn}
                    onClick={() => setShowCelebration(false)}
                  >
                    CLOSE
                  </button>
                </div>
              </div>
            </ChamferBox>
          </div>,
          document.body,
        )}
    </div>
  );
}
