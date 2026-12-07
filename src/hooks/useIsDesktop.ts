import { createContext, createElement, useContext, useEffect, useState, type ReactNode } from 'react';

const DESKTOP_QUERY = '(min-width: 1024px) and (orientation: landscape)';

export type ViewportOverrideMode = 'auto' | 'mobile' | 'desktop';

const ViewportOverrideContext = createContext<ViewportOverrideMode>('auto');

export function ViewportOverrideProvider({
  mode,
  children,
}: {
  mode: ViewportOverrideMode;
  children: ReactNode;
}) {
  return createElement(ViewportOverrideContext.Provider, { value: mode }, children);
}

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
  const override = useContext(ViewportOverrideContext);
  const [nativeIsDesktop, setNativeIsDesktop] = useState<boolean>(evaluateIsDesktop);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const mq =
      typeof window.matchMedia === 'function'
        ? window.matchMedia(DESKTOP_QUERY)
        : null;

    const handleChange = () => {
      setNativeIsDesktop(evaluateIsDesktop());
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

  if (override === 'mobile') return false;
  if (override === 'desktop') return true;
  return nativeIsDesktop;
}
