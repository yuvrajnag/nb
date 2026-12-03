import { useEffect, useRef, useState } from 'react';
import styles from './TacticalCursor.module.css';

const INTERACTIVE_SELECTOR =
  'a, button, input, select, textarea, [role="tab"], [role="radio"], [role="button"]';

/**
 * Minimal precision tactical HUD reticle that glides smoothly behind the native pointer
 * on fine-pointer desktops (never hides the native OS cursor, never renders on touchscreens,
 * and completely disables itself under prefers-reduced-motion).
 */
export function TacticalCursor() {
  const reticleRef = useRef<HTMLDivElement | null>(null);
  const ambientRef = useRef<HTMLDivElement | null>(null);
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

    const applyTransform = () => {
      const reticle = reticleRef.current;
      if (reticle && initialized) {
        const scale = isPressed ? 0.82 : isHovering ? 1.38 : 1;
        const rot = isHovering ? 45 : 0;
        reticle.style.transform = `translate3d(${currentX}px, ${currentY}px, 0) translate3d(-50%, -50%, 0) rotate(${rot}deg) scale3d(${scale}, ${scale}, 1)`;
        reticle.dataset.state = isPressed
          ? 'press'
          : isHovering
            ? 'hover'
            : 'idle';
      }
      const ambient = ambientRef.current;
      if (ambient && initialized) {
        ambient.style.transform = `translate3d(${currentX}px, ${currentY}px, 0) translate3d(-50%, -50%, 0)`;
      }
    };

    const tick = () => {
      if (initialized) {
        currentX += (targetX - currentX) * 0.22;
        currentY += (targetY - currentY) * 0.22;
        applyTransform();
      }
      rafId = window.requestAnimationFrame(tick);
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
        if (ambientRef.current) ambientRef.current.dataset.visible = 'true';
      }
      const el = e.target as Element | null;
      isHovering = Boolean(el?.closest(INTERACTIVE_SELECTOR));
    };

    const onPointerDown = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return;
      isPressed = true;
    };

    const onPointerUp = () => {
      isPressed = false;
    };

    const onWindowLeave = () => {
      if (reticleRef.current) reticleRef.current.dataset.visible = 'false';
      if (ambientRef.current) ambientRef.current.dataset.visible = 'false';
      initialized = false;
    };

    window.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('pointerdown', onPointerDown, { passive: true });
    window.addEventListener('pointerup', onPointerUp, { passive: true });
    document.addEventListener('mouseleave', onWindowLeave);
    rafId = window.requestAnimationFrame(tick);

    return () => {
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointerup', onPointerUp);
      document.removeEventListener('mouseleave', onWindowLeave);
      window.cancelAnimationFrame(rafId);
    };
  }, [enabled]);

  if (!enabled) return null;

  return (
    <>
      <div
        ref={ambientRef}
        className={styles.ambient}
        data-visible="false"
        aria-hidden="true"
      />
      <div
        ref={reticleRef}
        className={styles.reticle}
        data-visible="false"
        data-state="idle"
        aria-hidden="true"
      >
        <span className={styles.tl} />
        <span className={styles.tr} />
        <span className={styles.bl} />
        <span className={styles.br} />
      </div>
    </>
  );
}
