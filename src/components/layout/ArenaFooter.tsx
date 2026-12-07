import { useCallback, useEffect, useRef, useState, type MouseEvent } from 'react';
import { Link } from 'react-router-dom';
import { soundEngine } from '../../utils/soundEngine';
import { ZenoHeadEmblem } from '../zeno/ZenoHeadEmblem';
import styles from './ArenaFooter.module.css';

const BEST_KEY = 'nb_zeno_footer_best_v3';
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
  if (score >= 40) return 'NOVA GOD';
  if (score >= 26) return 'CYBER SNIPER';
  if (score >= 15) return 'ARENA PRO';
  if (score >= 6) return 'WARMING UP';
  return 'ZENO DESTROYED YOU!';
}

export function ArenaFooter({ isDesktop }: { isDesktop: boolean }) {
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
  const dodgeTimerRef = useRef<number | null>(null);
  const popupIdRef = useRef(1);

  const randomPos = useCallback((showDecoy: boolean) => {
    const x = 12 + Math.random() * 76;
    const y = 26 + Math.random() * 56;
    setPos({ x, y });
    setIsSuperZeno(Math.random() < 0.22);

    if (showDecoy) {
      // Spawn decoy away from Zeno
      let dx = 12 + Math.random() * 76;
      let dy = 26 + Math.random() * 56;
      if (Math.hypot(dx - x, dy - y) < 22) {
        dx = x > 50 ? 22 : 78;
      }
      setDecoyPos({ x: dx, y: dy });
    } else {
      setDecoyPos(null);
    }
  }, []);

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

    // Harder dynamic dodge speed: 820ms base, drops to 520ms under high combo!
    const dodgeMs = Math.max(520, 820 - combo * 45);
    dodgeTimerRef.current = window.setInterval(() => {
      randomPos(combo >= 2 || timeLeft <= 10);
      setCombo(0);
      setQuip('TOO SLOW! HEHE');
    }, dodgeMs);

    return () => {
      window.clearInterval(countdown);
      if (dodgeTimerRef.current !== null) window.clearInterval(dodgeTimerRef.current);
    };
  }, [phase, combo, timeLeft, randomPos]);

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
    setTimeLeft(ROUND_SECONDS);
    setPopups([]);
    setPhase('playing');
    setQuip('HARD MODE — AVOID RED GLITCH!');
    randomPos(true);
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
      pos.x,
      pos.y,
      isSuperZeno ? `+${pts} SUPER!` : `+${pts}`,
      isSuperZeno || nextMult >= 3 ? 'super' : 'normal',
    );
    setScore((s) => s + pts);
    setCombo(nextCombo);
    setBurstKey((k) => k + 1);
    setQuip(
      isSuperZeno
        ? 'SUPER ZENO HIT!!'
        : nextCombo >= 5
          ? `OVERDRIVE x${nextMult}!!`
          : FUNNY_QUIPS[Math.floor(Math.random() * FUNNY_QUIPS.length)],
    );
    randomPos(true);
  };

  const handleHitDecoy = (e: MouseEvent<HTMLButtonElement>) => {
    e.stopPropagation();
    if (phase !== 'playing' || !decoyPos) return;
    soundEngine.playError();
    spawnPopup(decoyPos.x, decoyPos.y, '-2 TRAP!', 'penalty');
    setScore((s) => Math.max(0, s - 2));
    setCombo(0);
    setQuip('BAITED BY GLITCH TRAP!!');
    randomPos(true);
  };

  const handleArenaMiss = (e: MouseEvent<HTMLDivElement>) => {
    if (phase !== 'playing') return;
    const rect = e.currentTarget.getBoundingClientRect();
    const mx = ((e.clientX - rect.left) / rect.width) * 100;
    const my = ((e.clientY - rect.top) / rect.height) * 100;
    spawnPopup(mx, my, '-1 MISS', 'penalty');
    setScore((s) => Math.max(0, s - 1));
    setCombo(0);
    setQuip('MISSED! -1 PT');
    soundEngine.playError();
  };

  const timePct = Math.round((timeLeft / ROUND_SECONDS) * 100);

  return (
    <footer
      className={`${styles.footer} ${isDesktop ? styles.desktop : ''}`}
      aria-label="Nova Blaze interactive footer"
    >
      <div className={`${styles.arcadeCard} ${isOverdrive ? styles.arcadeOverdrive : ''}`}>
        <div className={styles.timerRail} aria-hidden="true">
          <div className={styles.timerFill} style={{ width: `${timePct}%` }} />
        </div>

        <div className={styles.arcadeHeader}>
          <div className={styles.arcadeTitleWrap}>
            <span className={styles.arcadeTag}>
              {isOverdrive ? `OVERDRIVE x${multiplier} ACTIVE` : 'HARD MODE // TAP BLITZ'}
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

      {/* Bigger, bolder NOVA BLAZE brand wordmark + PRIVACY · TERMS */}
      <div className={styles.bottomBar}>
        <span className={styles.brandCopy}>
          NOVA <span className={styles.brandAccent}>BLAZE</span>
        </span>
        <div className={styles.legalLinks}>
          <Link to="/privacy" className={styles.legalLink}>PRIVACY</Link>
          <span className={styles.dot} aria-hidden="true">·</span>
          <Link to="/terms" className={styles.legalLink}>TERMS</Link>
        </div>
      </div>
    </footer>
  );
}
