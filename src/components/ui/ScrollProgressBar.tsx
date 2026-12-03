import { useEffect, useRef, type RefObject } from 'react';
import styles from './ScrollProgressBar.module.css';

interface ScrollProgressBarProps {
  scrollRef: RefObject<HTMLDivElement | null>;
  isDesktop: boolean;
  routeKey: string;
}

/**
 * Razor-thin GPU-scaled scroll telemetry rail tracking #arena-scroll.
 * Uses pure transform: scale3d(progress, 1, 1) — zero layout reflow.
 */
export function ScrollProgressBar({
  scrollRef,
  isDesktop,
  routeKey,
}: ScrollProgressBarProps) {
  const fillRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const sc = scrollRef.current;
    const fill = fillRef.current;
    if (!sc || !fill) return;

    let rafId = 0;

    const update = () => {
      rafId = 0;
      const max = sc.scrollHeight - sc.clientHeight;
      const ratio = max > 4 ? Math.min(1, Math.max(0, sc.scrollTop / max)) : 0;
      fill.style.transform = `scale3d(${ratio}, 1, 1)`;
    };

    const onScroll = () => {
      if (!rafId) {
        rafId = window.requestAnimationFrame(update);
      }
    };

    update();
    sc.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });

    return () => {
      sc.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, [scrollRef, routeKey]);

  return (
    <div
      className={`${styles.rail} ${isDesktop ? styles.desktop : styles.phone}`}
      aria-hidden="true"
    >
      <div ref={fillRef} className={styles.fill} />
    </div>
  );
}
