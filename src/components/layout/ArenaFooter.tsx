import { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { soundEngine } from '../../utils/soundEngine';
import { ZenoHeadEmblem } from '../zeno/ZenoHeadEmblem';
import styles from './ArenaFooter.module.css';

const BEST_KEY = 'nb_zeno_footer_best_v1';
const ROUND_SECONDS = 10;

const FUNNY_QUIPS = [
  'OUCH! FAST HANDS!',
  'LAG!! THAT WAS LAG!',
  'STOP POKING MY HELMET!',
  'OKAY PRO PLAYER!',
  'ZENO OVERDRIVE!!',
  'REPORTED FOR AIMBOT!',
  'HEY WATCH THE VISOR!',
  'TOO CLEAN!!',
];

function getRankTitle(score: number): string {
  if (score >= 18) return 'NOVA GOD';
  if (score >= 13) return 'CYBER SNIPER';
  if (score >= 8) return 'ARENA PRO';
  if (score >= 4) return 'WARMING UP';
  return 'ZENO ESCAPED!';
}

export function ArenaFooter({ isDesktop }: { isDesktop: boolean }) {
  const [phase, setPhase] = useState<'idle' | 'playing' | 'done'>('idle');
  const [score, setScore] = useState(0);
  const [best, setBest] = useState<number>(() => {
    try {
      return Number(window.localStorage.getItem(BEST_KEY) || '0') || 0;
    } catch {
      return 0;
    }
  });
  const [timeLeft, setTimeLeft] = useState(ROUND_SECONDS);
  const [pos, setPos] = useState({ x: 50, y: 50 });
  const [quip, setQuip] = useState("BET YOU CAN'T CATCH ME!");
  const [burstKey, setBurstKey] = useState(0);
  const dodgeTimerRef = useRef<number | null>(null);

  const randomPos = useCallback(() => {
    // Keep Zeno comfortably inside 14%..86% horizontally & 24%..78% vertically
    const x = 14 + Math.random() * 72;
    const y = 24 + Math.random() * 54;
    setPos({ x, y });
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

    // Zeno dodges on his own if you take too long
    dodgeTimerRef.current = window.setInterval(() => {
      randomPos();
      setQuip('TOO SLOW! HEHE');
    }, 1450);

    return () => {
      window.clearInterval(countdown);
      if (dodgeTimerRef.current !== null) window.clearInterval(dodgeTimerRef.current);
    };
  }, [phase, randomPos]);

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

  const startRound = () => {
    soundEngine.playTab();
    setScore(0);
    setTimeLeft(ROUND_SECONDS);
    setPhase('playing');
    setQuip('CATCH ME IF YOU CAN!');
    randomPos();
  };

  const handleCatchZeno = () => {
    if (phase === 'idle' || phase === 'done') {
      startRound();
      return;
    }
    soundEngine.playClick();
    setScore((s) => s + 1);
    setBurstKey((k) => k + 1);
    setQuip(FUNNY_QUIPS[Math.floor(Math.random() * FUNNY_QUIPS.length)]);
    randomPos();
  };

  return (
    <footer
      className={`${styles.footer} ${isDesktop ? styles.desktop : ''}`}
      aria-label="Nova Blaze interactive footer"
    >
      <div className={styles.arcadeCard}>
        <div className={styles.arcadeHeader}>
          <div className={styles.arcadeTitleWrap}>
            <span className={styles.arcadeTag}>MINI-GAME // FOOTER ARCADE</span>
            <h3 className={styles.arcadeTitle}>CATCH ZENO BLITZ</h3>
          </div>

          <div className={styles.statsRow}>
            <div className={styles.statBox}>
              <span className={styles.statLabel}>SCORE</span>
              <strong className={styles.statVal}>{score}</strong>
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

        <div className={styles.arena}>
          <div className={styles.arenaGrid} aria-hidden="true" />
          <span className={styles.quipBubble} key={quip}>
            {phase === 'done'
              ? `${getRankTitle(score)} · ${score} HITS!`
              : quip}
          </span>

          <button
            type="button"
            className={`${styles.zenoTarget} ${phase === 'playing' ? styles.zenoActive : ''}`}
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
              onClick={startRound}
            >
              {phase === 'done' ? `PLAY AGAIN (${score} PTS)` : 'TAP ZENO OR PLAY 10s BLITZ'}
            </button>
          )}
        </div>
      </div>

      <div className={styles.bottomBar}>
        <div className={styles.ticksRow} aria-hidden="true">
          <span className={styles.hairline} />
          <span className={styles.ticks}>///</span>
          <span className={styles.hairline} />
        </div>
        <div className={styles.metaRow}>
          <span className={styles.brandCopy}>NOVA BLAZE · PLATO GAMING GROUP</span>
          <div className={styles.legalLinks}>
            <Link to="/privacy" className={styles.legalLink}>PRIVACY</Link>
            <Link to="/terms" className={styles.legalLink}>TERMS</Link>
            <Link to="/tickets" className={styles.legalLink}>SUPPORT</Link>
          </div>
        </div>
        <span className={styles.signature}>BUILT FOR PLAYERS. POWERED BY ZENO.</span>
      </div>
    </footer>
  );
}
