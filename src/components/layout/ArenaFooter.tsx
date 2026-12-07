import { useCallback, useEffect, useRef, useState, type MouseEvent } from 'react';
import { Link } from 'react-router-dom';
import { useVisualCms } from '../../context/VisualCmsContext';
import { EditablePencil } from '../../features/cms/EditableRegion';
import { soundEngine } from '../../utils/soundEngine';
import { ZenoHeadEmblem } from '../zeno/ZenoHeadEmblem';
import styles from './ArenaFooter.module.css';

const BEST_KEY = 'nb_zeno_footer_best_v4';
const ROUND_SECONDS = 15;

const FUNNY_QUIPS = [
  'OUCH! FAST HANDS!',
  'LAG!! THAT WAS LAG!',
  'STOP POKING MY VISOR!',
  'OKAY PRO PLAYER!',
  'ZENO OVERDRIVE!!',
  'REPORTED FOR AIMBOT!',
  'CRITICAL HIT!!',
  'TOO CLEAN!!',
];

interface HitPopup {
  id: number;
  x: number;
  y: number;
  text: string;
  tone: 'normal' | 'super' | 'penalty';
}

function getRankTitle(score: number): string {
  if (score >= 38) return 'NOVA GOD';
  if (score >= 24) return 'CYBER SNIPER';
  if (score >= 14) return 'ARENA PRO';
  if (score >= 5) return 'WARMING UP';
  return 'ZENO DESTROYED YOU!';
}

export function ArenaFooter({ isDesktop }: { isDesktop: boolean }) {
  const { site, openSheet } = useVisualCms();
  const brandWords = (site.branding.footerBrandText || site.branding.siteName || 'NOVA BLAZE').trim().split(/\s+/);
  const firstWord = brandWords[0] || 'NOVA';
  const restWords = brandWords.slice(1).join(' ');
  const [phase, setPhase] = useState<'idle' | 'playing' | 'done'>('idle');
  const [score, setScore] = useState(0);
  const [combo, setCombo] = useState(0);
  const [isSuperZeno, setIsSuperZeno] = useState(false);
  const [best, setBest] = useState<number>(() => {
    try {
      return Number(window.localStorage.getItem(BEST_KEY) || '0') || 0;
    } catch {
      return 0;
    }
  });
  const [timeLeft, setTimeLeft] = useState(ROUND_SECONDS);
  const [pos, setPos] = useState({ x: 50, y: 54 });
  const [decoyPos, setDecoyPos] = useState<{ x: number; y: number } | null>(null);
  const [quip, setQuip] = useState("BET YOU CAN'T CATCH ME!");
  const [popups, setPopups] = useState<HitPopup[]>([]);
  const [burstKey, setBurstKey] = useState(0);

  // Live physics refs for ultra-evasive smooth + juking movement
  const posRef = useRef({ x: 50, y: 54 });
  const velRef = useRef({ vx: 42, vy: 34 });
  const decoyRef = useRef({ x: 24, y: 40, vx: -32, vy: 28 });
  const comboRef = useRef(0);
  const popupIdRef = useRef(1);

  useEffect(() => {
    comboRef.current = combo;
  }, [combo]);

  const randomizeJump = useCallback(() => {
    const x = 12 + Math.random() * 76;
    const y = 26 + Math.random() * 56;
    const speedBoost = 1 + Math.min(1.1, comboRef.current * 0.14);
    const angle = Math.random() * Math.PI * 2;
    const speed = (48 + Math.random() * 34) * speedBoost;
    posRef.current = { x, y };
    velRef.current = { vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed };
    setPos({ x, y });
    setIsSuperZeno(Math.random() < 0.22);

    // Respawn moving glitch trap away from Zeno
    let dx = 12 + Math.random() * 76;
    let dy = 26 + Math.random() * 56;
    if (Math.hypot(dx - x, dy - y) < 24) dx = x > 50 ? 20 : 80;
    const dAngle = Math.random() * Math.PI * 2;
    const dSpeed = 32 + Math.random() * 24;
    decoyRef.current = { x: dx, y: dy, vx: Math.cos(dAngle) * dSpeed, vy: Math.sin(dAngle) * dSpeed };
    setDecoyPos({ x: dx, y: dy });
  }, []);

  // Strict 15-second round countdown
  useEffect(() => {
    if (phase !== 'playing') return;
    const countdown = window.setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          setPhase('done');
          setDecoyPos(null);
          soundEngine.playSuccess();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(countdown);
  }, [phase]);

  // Continuous evasive physics loop + sudden random direction jukes
  useEffect(() => {
    if (phase !== 'playing') return;
    let rafId = 0;
    let lastTime = performance.now();
    let jukeAcc = 0;

    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;
      jukeAcc += dt;

      // Sudden erratic velocity juke every ~0.48s (even faster at high combo)
      const jukePeriod = Math.max(0.32, 0.56 - comboRef.current * 0.03);
      if (jukeAcc >= jukePeriod) {
        jukeAcc = 0;
        const angle = Math.random() * Math.PI * 2;
        const speed = (54 + Math.random() * 38) * (1 + Math.min(1.0, comboRef.current * 0.12));
        velRef.current = { vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed };
      }

      // Move Zeno with elastic arena wall bounces
      let nx = posRef.current.x + velRef.current.vx * dt;
      let ny = posRef.current.y + velRef.current.vy * dt;
      if (nx < 10) {
        nx = 10;
        velRef.current.vx = Math.abs(velRef.current.vx);
      } else if (nx > 90) {
        nx = 90;
        velRef.current.vx = -Math.abs(velRef.current.vx);
      }
      if (ny < 24) {
        ny = 24;
        velRef.current.vy = Math.abs(velRef.current.vy);
      } else if (ny > 84) {
        ny = 84;
        velRef.current.vy = -Math.abs(velRef.current.vy);
      }
      posRef.current = { x: nx, y: ny };
      setPos({ x: nx, y: ny });

      // Move red glitch decoy smoothly too
      const d = decoyRef.current;
      let dx = d.x + d.vx * dt;
      let dy = d.y + d.vy * dt;
      if (dx < 10) {
        dx = 10;
        d.vx = Math.abs(d.vx);
      } else if (dx > 90) {
        dx = 90;
        d.vx = -Math.abs(d.vx);
      }
      if (dy < 24) {
        dy = 24;
        d.vy = Math.abs(d.vy);
      } else if (dy > 84) {
        dy = 84;
        d.vy = -Math.abs(d.vy);
      }
      d.x = dx;
      d.y = dy;
      setDecoyPos({ x: dx, y: dy });

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [phase]);

  useEffect(() => {
    if (score > best) {
      setBest(score);
      try {
        window.localStorage.setItem(BEST_KEY, String(score));
      } catch {
        // ignore storage errors
      }
    }
  }, [score, best]);

  const multiplier = combo >= 8 ? 5 : combo >= 5 ? 3 : combo >= 2 ? 2 : 1;
  const isOverdrive = phase === 'playing' && combo >= 5;

  const startRound = () => {
    soundEngine.playTab();
    setScore(0);
    setCombo(0);
    comboRef.current = 0;
    setTimeLeft(ROUND_SECONDS);
    setPopups([]);
    setPhase('playing');
    setQuip('15s HARD MODE — CATCH HIM!');
    randomizeJump();
  };

  const spawnPopup = (x: number, y: number, text: string, tone: HitPopup['tone']) => {
    const id = popupIdRef.current++;
    setPopups((prev) => [...prev.slice(-4), { id, x, y, text, tone }]);
    window.setTimeout(() => {
      setPopups((prev) => prev.filter((p) => p.id !== id));
    }, 620);
  };

  const handleCatchZeno = (e: MouseEvent<HTMLButtonElement>) => {
    e.stopPropagation();
    if (phase !== 'playing') {
      startRound();
      return;
    }

    const nextCombo = combo + 1;
    const nextMult = nextCombo >= 8 ? 5 : nextCombo >= 5 ? 3 : nextCombo >= 2 ? 2 : 1;
    const pts = isSuperZeno ? nextMult * 2 : nextMult;

    if (isSuperZeno || nextCombo >= 5) soundEngine.playTicket();
    else soundEngine.playClick();

    spawnPopup(
      posRef.current.x,
      posRef.current.y,
      isSuperZeno ? `+${pts} SUPER!` : `+${pts}`,
      isSuperZeno || nextMult >= 3 ? 'super' : 'normal',
    );
    setScore((s) => s + pts);
    setCombo(nextCombo);
    comboRef.current = nextCombo;
    setBurstKey((k) => k + 1);
    setQuip(
      isSuperZeno
        ? 'SUPER ZENO HIT!!'
        : nextCombo >= 5
          ? `OVERDRIVE x${nextMult}!!`
          : FUNNY_QUIPS[Math.floor(Math.random() * FUNNY_QUIPS.length)],
    );
    randomizeJump();
  };

  const handleHitDecoy = (e: MouseEvent<HTMLButtonElement>) => {
    e.stopPropagation();
    if (phase !== 'playing') return;
    soundEngine.playError();
    spawnPopup(decoyRef.current.x, decoyRef.current.y, '-2 TRAP!', 'penalty');
    setScore((s) => Math.max(0, s - 2));
    setCombo(0);
    comboRef.current = 0;
    setQuip('BAITED BY GLITCH TRAP!!');
    randomizeJump();
  };

  const handleArenaMiss = (e: MouseEvent<HTMLDivElement>) => {
    if (phase !== 'playing') return;
    const rect = e.currentTarget.getBoundingClientRect();
    const mx = ((e.clientX - rect.left) / rect.width) * 100;
    const my = ((e.clientY - rect.top) / rect.height) * 100;
    spawnPopup(mx, my, '-1 MISS', 'penalty');
    setScore((s) => Math.max(0, s - 1));
    setCombo(0);
    comboRef.current = 0;
    setQuip('MISSED! -1 PT');
    soundEngine.playError();
  };

  const timePct = Math.round((timeLeft / ROUND_SECONDS) * 100);

  return (
    <footer
      className={`${styles.footer} ${isDesktop ? styles.desktop : ''}`}
      aria-label="Nova Blaze interactive footer"
    >
      {/* 2-layer chamfered outer frame so top-left & bottom-right diagonals have complete crisp borders */}
      <div
        className={`${styles.arcadeFrame} ${isOverdrive ? styles.arcadeOverdrive : ''}`}
        style={site.branding.showFooterGame === false ? { display: 'none' } : undefined}
      >
        <div className={styles.arcadeCard}>
          <div className={styles.timerRail} aria-hidden="true">
            <div className={styles.timerFill} style={{ width: `${timePct}%` }} />
          </div>

          <div className={styles.arcadeHeader}>
            <div className={styles.arcadeTitleWrap}>
              <span className={styles.arcadeTag}>
                {isOverdrive ? `OVERDRIVE x${multiplier} ACTIVE` : '15s HARD MODE // TAP BLITZ'}
              </span>
              <h3 className={styles.arcadeTitle}>ZENO OVERDRIVE</h3>
            </div>

            <div className={styles.statsRow}>
              <div className={styles.statBox}>
                <span className={styles.statLabel}>SCORE</span>
                <strong className={styles.statVal}>{score}</strong>
              </div>
              <div className={styles.statBox}>
                <span className={styles.statLabel}>COMBO</span>
                <strong className={styles.statCombo}>x{multiplier}</strong>
              </div>
              <div className={styles.statBox}>
                <span className={styles.statLabel}>TIME</span>
                <strong className={styles.statVal}>{timeLeft}s</strong>
              </div>
              <div className={styles.statBox}>
                <span className={styles.statLabel}>BEST</span>
                <strong className={styles.statBest}>{best}</strong>
              </div>
            </div>
          </div>

          <div className={styles.arena} onClick={handleArenaMiss}>
            <div className={styles.arenaGrid} aria-hidden="true" />

            <span className={styles.quipBubble} key={quip}>
              {phase === 'done'
                ? `${getRankTitle(score)} · ${score} PTS!`
                : quip}
            </span>

            {popups.map((p) => (
              <span
                key={p.id}
                className={`${styles.hitPopup} ${
                  p.tone === 'super'
                    ? styles.hitPopupSuper
                    : p.tone === 'penalty'
                      ? styles.hitPopupPenalty
                      : ''
                }`}
                style={{ left: `${p.x}%`, top: `${p.y}%` }}
                aria-hidden="true"
              >
                {p.text}
              </span>
            ))}

            {phase === 'playing' && decoyPos && (
              <button
                type="button"
                className={styles.decoyTarget}
                style={{ left: `${decoyPos.x}%`, top: `${decoyPos.y}%` }}
                onClick={handleHitDecoy}
                aria-label="Glitch trap decoy"
              >
                <span className={styles.decoyMark} aria-hidden="true">✕</span>
              </button>
            )}

            <button
              type="button"
              className={`${styles.zenoTarget} ${phase === 'playing' ? styles.zenoActive : ''} ${isSuperZeno && phase === 'playing' ? styles.zenoSuper : ''}`}
              style={{ left: `${pos.x}%`, top: `${pos.y}%` }}
              onClick={handleCatchZeno}
              aria-label="Catch Zeno mascot"
            >
              {burstKey > 0 && <span key={burstKey} className={styles.hitRing} aria-hidden="true" />}
              <ZenoHeadEmblem className={styles.zenoIcon} />
            </button>

            {phase !== 'playing' && (
              <button
                type="button"
                className={styles.playOverlayBtn}
                onClick={(e) => {
                  e.stopPropagation();
                  startRound();
                }}
              >
                {phase === 'done' ? `PLAY AGAIN (${score} PTS)` : 'START 15S BLITZ'}
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Bigger, bolder wordmark + PRIVACY · TERMS */}
      <div className={styles.bottomBar} style={{ position: 'relative' }}>
        <span className={styles.brandCopy}>
          {firstWord} {restWords && <span className={styles.brandAccent}>{restWords}</span>}
        </span>
        <EditablePencil
          label="Footer & Branding"
          onClick={() => openSheet({ kind: 'branding', pageKey: 'global', label: 'Logo, Branding & Footer' })}
        />
        <div className={styles.legalLinks}>
          <Link to="/privacy" className={styles.legalLink}>PRIVACY</Link>
          <span className={styles.dot} aria-hidden="true">·</span>
          <Link to="/terms" className={styles.legalLink}>TERMS</Link>
        </div>
      </div>
    </footer>
  );
}
