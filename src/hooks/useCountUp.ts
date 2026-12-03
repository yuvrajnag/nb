import { useEffect, useState, type RefObject } from 'react';
import { usePrefersReducedMotion } from './usePrefersReducedMotion';

/**
 * Animates a number smoothly from 0 -> target using requestAnimationFrame (easeOutCubic)
 * once the trigger element enters the viewport. Instant when reduced-motion is enabled
 * or in environments without IntersectionObserver.
 */
export function useCountUp(
  target: number,
  containerRef: RefObject<HTMLElement | null>,
  durationMs = 1150,
): number {
  const reducedMotion = usePrefersReducedMotion();
  const [value, setValue] = useState<number>(() =>
    reducedMotion || typeof IntersectionObserver === 'undefined' ? target : 0,
  );
  const [started, setStarted] = useState<boolean>(
    () => reducedMotion || typeof IntersectionObserver === 'undefined',
  );

  useEffect(() => {
    if (reducedMotion || typeof IntersectionObserver === 'undefined') {
      setValue(target);
      setStarted(true);
      return;
    }

    const el = containerRef.current;
    if (!el || started) return;

    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setStarted(true);
          io.disconnect();
        }
      },
      { threshold: 0.15 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [containerRef, reducedMotion, started, target]);

  useEffect(() => {
    if (!started) return;
    if (reducedMotion || typeof IntersectionObserver === 'undefined') {
      setValue(target);
      return;
    }

    let rafId = 0;
    const startTime = performance.now();

    const tick = (now: number) => {
      const elapsed = now - startTime;
      const t = Math.min(1, elapsed / durationMs);
      const eased = 1 - Math.pow(1 - t, 3);
      setValue(Math.round(target * eased));
      if (t < 1) {
        rafId = window.requestAnimationFrame(tick);
      } else {
        setValue(target);
      }
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [started, target, durationMs, reducedMotion]);

  return value;
}
