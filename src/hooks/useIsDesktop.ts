import { useEffect, useState } from 'react';

const DESKTOP_QUERY = '(min-width: 1024px) and (orientation: landscape)';

function evaluateIsDesktop(): boolean {
  if (typeof window === 'undefined') {
    return false;
  }
  if (typeof window.matchMedia === 'function') {
    const mq = window.matchMedia(DESKTOP_QUERY);
    if (mq && typeof mq.matches === 'boolean') {
      return mq.matches;
    }
  }
  return window.innerWidth >= 1024 && window.innerWidth > window.innerHeight;
}

export function useIsDesktop(): boolean {
  const [isDesktop, setIsDesktop] = useState<boolean>(evaluateIsDesktop);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const mq =
      typeof window.matchMedia === 'function'
        ? window.matchMedia(DESKTOP_QUERY)
        : null;

    const handleChange = () => {
      setIsDesktop(evaluateIsDesktop());
    };

    handleChange();
    if (mq) {
      if (typeof mq.addEventListener === 'function') {
        mq.addEventListener('change', handleChange);
      } else if (typeof mq.addListener === 'function') {
        mq.addListener(handleChange);
      }
    }
    window.addEventListener('resize', handleChange);

    return () => {
      if (mq) {
        if (typeof mq.removeEventListener === 'function') {
          mq.removeEventListener('change', handleChange);
        } else if (typeof mq.removeListener === 'function') {
          mq.removeListener(handleChange);
        }
      }
      window.removeEventListener('resize', handleChange);
    };
  }, []);

  return isDesktop;
}
