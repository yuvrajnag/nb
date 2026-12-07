import { useCallback, useEffect, useRef, useState, type MouseEvent } from 'react';
import { Link } from 'react-router-dom';
import { soundEngine } from '../../utils/soundEngine';
import { ZenoHeadEmblem } from '../zeno/ZenoHeadEmblem';
import styles from './ArenaFooter.module.css';

const BEST_KEY = 'nb_zeno_footer_best_v2';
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
  superHit: boolean;
}

function getRankTitle(score: number): string {
  if (score >= 45) return 'NOVA GOD';
  if (score >= 30) return 'CYBER SNIPER';
  if (score >= 18) return 'ARENA PRO';
  if (score >= 8) return 'WARMING UP';
  return 'ZENO ESCAPED!';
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
  const [pos, setPos] = useState({ x: 50, y: 52 });
  const [quip, setQuip] = useState("BET YOU CAN'T CATCH ME!");
  const [popups, setPopups] = useState<HitPopup[]>([]);
  const [burstKey, setBurstKey] = useState(0);
  const dodgeTimerRef = useRef<number | null>(null);
  const popupIdRef = useRef(1);

  const randomPos = useCallback(() => {
    const x = 14 + Math.random() * 72;
    const y = 26 + Math.random() * 52;
    setPos({ x, y });
    setIsSuperZeno(Math.random() < 0.25);
  }, []);

  useEffect(() => {
    if (phase !== 'playing') return;
    const countdown = window.setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          setPhase('done');
          soundEngine.playSuccess();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    // Zeno dodges faster during high combos!
    const dodgeMs = combo >= 5 ? 1050 : 1380;
    dodgeTimerRef.current = window.setInterval(() => {
      randomPos();
      setCombo(0);
      setQuip('TOO SLOW! HEHE');
    }, dodgeMs);

    return () => {
      window.clearInterval(countdown);
      if (dodgeTimerRef.current !== null) window.clearInterval(dodgeTimerRef.current);
    };
  }, [phase, combo, randomPos]);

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
    setQuip('CATCH ME IF YOU CAN!');
    randomPos();
  };

  const spawnPopup = (x: number, y: number, text: string, superHit: boolean) => {
    const id = popupIdRef.current++;
    setPopups((prev) => [...prev.slice(-4), { id, x, y, text, superHit }]);
    window.setTimeout(() => {
      setPopups((prev) => prev.filter((p) => p.id !== id));
    }, 650);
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

    spawnPopup(pos.x, pos.y, isSuperZeno ? `+${pts} SUPER!` : `+${pts}`, isSuperZeno || nextMult >= 3);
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
    randomPos();
  };

  const handleArenaMiss = () => {
    if (phase !== 'playing') return;
    setCombo(0);
    setQuip('MISSED! HAHA!');
    soundEngine.playError();
  };

  const timePct = Math.round((timeLeft / ROUND_SECONDS) * 100);

  return (
    <footer
      className={`${styles.footer} ${isDesktop ? styles.desktop : ''}`}
      aria-label="Nova Blaze interactive footer"
    >
      <div className={`${styles.arcadeCard} ${isOverdrive ? styles.arcadeOverdrive : ''}`}>
        {/* Top draining cyber timer rail */}
        <div className={styles.timerRail} aria-hidden="true">
          <div className={styles.timerFill} style={{ width: `${timePct}%` }} />
        </div>

        <div className={styles.arcadeHeader}>
          <div className={styles.arcadeTitleWrap}>
            <span className={styles.arcadeTag}>
              {isOverdrive ? `OVERDRIVE x${multiplier} ACTIVE` : 'ARCADE // TAP BLITZ'}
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
          <div className={styles.radarSweep} aria-hidden="true" />

          <span className={styles.quipBubble} key={quip}>
            {phase === 'done'
              ? `${getRankTitle(score)} · ${score} PTS!`
              : quip}
          </span>

          {popups.map((p) => (
            <span
              key={p.id}
              className={`${styles.hitPopup} ${p.superHit ? styles.hitPopupSuper : ''}`}
              style={{ left: `${p.x}%`, top: `${p.y}%` }}
              aria-hidden="true"
            >
              {p.text}
            </span>
          ))}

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

      {/* Ultra-clean Footer: NOVA BLAZE + PRIVACY & TERMS */}
      <div className={styles.bottomBar}>
        <span className={styles.brandCopy}>NOVA BLAZE</span>
        <div className={styles.legalLinks}>
          <Link to="/privacy" className={styles.legalLink}>PRIVACY</Link>
          <span className={styles.dot} aria-hidden="true">·</span>
          <Link to="/terms" className={styles.legalLink}>TERMS</Link>
        </div>
      </div>
    </footer>
  );
}
