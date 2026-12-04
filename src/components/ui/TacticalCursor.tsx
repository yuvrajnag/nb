import { useEffect, useRef, useState } from 'react';
import styles from './TacticalCursor.module.css';

const INTERACTIVE_SELECTOR =
  'a, button, input, select, textarea, [role="tab"], [role="radio"], [role="button"], label';

/**
 * High-contrast, zero-waste Nova Blaze tactical HUD cursor for fine-pointer desktops.
 * - Instant 0ms inner precision dot + smooth lagging chamfered reticle ring
 * - High-contrast icy-white + electric-cyan strokes with dark halo so it stays
 *   unmistakably visible over dark navy, electric blue, and bright event artwork
 * - Automatically sleeps its rAF loop when idle (0% CPU when pointer is stationary)
 * - Disabled on touchscreens and under prefers-reduced-motion
 */
export function TacticalCursor() {
  const reticleRef = useRef<HTMLDivElement | null>(null);
  const dotRef = useRef<HTMLDivElement | null>(null);
  const [enabled, setEnabled] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)');
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

    const sync = () => {
      setEnabled(finePointer.matches && !reducedMotion.matches);
    };
    sync();

    finePointer.addEventListener?.('change', sync);
    reducedMotion.addEventListener?.('change', sync);
    return () => {
      finePointer.removeEventListener?.('change', sync);
      reducedMotion.removeEventListener?.('change', sync);
    };
  }, []);

  useEffect(() => {
    if (!enabled) return;

    let targetX = -100;
    let targetY = -100;
    let currentX = -100;
    let currentY = -100;
    let initialized = false;
    let isHovering = false;
    let isPressed = false;
    let rafId = 0;

    const applyState = () => {
      const state = isPressed ? 'press' : isHovering ? 'hover' : 'idle';
      const reticle = reticleRef.current;
      if (reticle && initialized) {
        const scale = isPressed ? 0.8 : isHovering ? 1.28 : 1;
        const rot = isHovering ? 45 : 0;
        reticle.style.transform = `translate3d(${currentX}px, ${currentY}px, 0) translate3d(-50%, -50%, 0) rotate(${rot}deg) scale3d(${scale}, ${scale}, 1)`;
        reticle.dataset.state = state;
      }
      const dot = dotRef.current;
      if (dot && initialized) {
        const dotScale = isPressed ? 1.35 : isHovering ? 1.15 : 1;
        dot.style.transform = `translate3d(${targetX}px, ${targetY}px, 0) translate3d(-50%, -50%, 0) scale3d(${dotScale}, ${dotScale}, 1)`;
        dot.dataset.state = state;
      }
    };

    const tick = () => {
      rafId = 0;
      if (!initialized) return;
      const dx = targetX - currentX;
      const dy = targetY - currentY;
      currentX += dx * 0.28;
      currentY += dy * 0.28;

      if (Math.abs(dx) < 0.2 && Math.abs(dy) < 0.2) {
        currentX = targetX;
        currentY = targetY;
        applyState();
        return; // Sleep until next pointer event
      }

      applyState();
      rafId = window.requestAnimationFrame(tick);
    };

    const wake = () => {
      if (!rafId) {
        rafId = window.requestAnimationFrame(tick);
      }
    };

    const onPointerMove = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return;
      targetX = e.clientX;
      targetY = e.clientY;
      if (!initialized) {
        currentX = targetX;
        currentY = targetY;
        initialized = true;
        if (reticleRef.current) reticleRef.current.dataset.visible = 'true';
        if (dotRef.current) dotRef.current.dataset.visible = 'true';
      }
      const el = e.target as Element | null;
      isHovering = Boolean(el?.closest(INTERACTIVE_SELECTOR));
      applyState();
      wake();
    };

    const onPointerDown = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return;
      isPressed = true;
      applyState();
      wake();
    };

    const onPointerUp = () => {
      isPressed = false;
      applyState();
      wake();
    };

    const onWindowLeave = () => {
      if (reticleRef.current) reticleRef.current.dataset.visible = 'false';
      if (dotRef.current) dotRef.current.dataset.visible = 'false';
      initialized = false;
      if (rafId) {
        window.cancelAnimationFrame(rafId);
        rafId = 0;
      }
    };

    window.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('pointerdown', onPointerDown, { passive: true });
    window.addEventListener('pointerup', onPointerUp, { passive: true });
    document.addEventListener('mouseleave', onWindowLeave);

    return () => {
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointerup', onPointerUp);
      document.removeEventListener('mouseleave', onWindowLeave);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, [enabled]);

  if (!enabled) return null;

  return (
    <>
      <div
        ref={reticleRef}
        className={styles.reticle}
        data-visible="false"
        data-state="idle"
        aria-hidden="true"
      >
        <span className={styles.ring} />
        <span className={styles.tl} />
        <span className={styles.tr} />
        <span className={styles.bl} />
        <span className={styles.br} />
      </div>
      <div
        ref={dotRef}
        className={styles.dot}
        data-visible="false"
        data-state="idle"
        aria-hidden="true"
      />
    </>
  );
}
