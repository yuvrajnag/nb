import { useEffect, type RefObject } from 'react';

/**
 * Observes top-level <section> elements inside the custom #arena-scroll container
 * and settles below-the-fold sections using pure GPU translate3d transforms (ZERO opacity fades).
 * Respects prefers-reduced-motion and gracefully no-ops if IntersectionObserver is unavailable.
 */
export function useScrollReveal(
  scrollRef: RefObject<HTMLDivElement | null>,
  routeKey: string,
) {
  useEffect(() => {
    const sc = scrollRef.current;
    if (!sc || typeof IntersectionObserver === 'undefined') return;

    const prefersReduced =
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
    if (prefersReduced) return;

    const sections = Array.from(sc.querySelectorAll('main section'));
    if (sections.length === 0) return;

    const scRect = sc.getBoundingClientRect();

    // Mark only sections genuinely below the current fold as queued for GPU lift
    for (const sec of sections) {
      const rect = sec.getBoundingClientRect();
      if (rect.top > scRect.bottom - 16) {
        sec.setAttribute('data-reveal', 'pending');
      } else {
        sec.setAttribute('data-reveal', 'settled');
      }
    }

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            entry.target.setAttribute('data-reveal', 'settled');
            observer.unobserve(entry.target);
          }
        }
      },
      {
        root: sc,
        rootMargin: '0px 0px -4% 0px',
        threshold: 0.04,
      },
    );

    for (const sec of sections) {
      if (sec.getAttribute('data-reveal') === 'pending') {
        observer.observe(sec);
      }
    }

    return () => {
      observer.disconnect();
    };
  }, [scrollRef, routeKey]);
}
