import { useCallback, useEffect, useRef, useState } from 'react';
import { usePrefersReducedMotion } from '../../hooks/usePrefersReducedMotion';
import { ChamferBox } from '../ui/ChamferBox';
import { ChevronLeftIcon, ChevronRightIcon } from '../ui/Icons';
import { StatusTag } from '../ui/StatusTag';
import styles from './BannerCarousel.module.css';

interface BannerCarouselProps {
  isDesktop: boolean;
}

interface HomeImageBanner {
  id: string;
  label: string;
  desktopSrc: string;
  mobileSrc: string;
  width: number;
  height: number;
  statusTag?: 'OVER';
}

const HOME_BANNERS: HomeImageBanner[] = [
  {
    id: 'banner-novablaze',
    label: 'Nova Blaze Community — Play. Compete. Rise Above.',
    desktopSrc: '/banners/banner-novablaze.webp',
    mobileSrc: '/banners/banner-novablaze-sm.webp',
    width: 1024,
    height: 352,
  },
  {
    id: 'banner-zeno',
    label: 'Nova Blaze Zeno 2.0 — Bigger. Bolder. Back.',
    desktopSrc: '/banners/banner-zeno.webp',
    mobileSrc: '/banners/banner-zeno-sm.webp',
    width: 1024,
    height: 377,
  },
  {
    id: 'banner-dice',
    label: 'Happy Birthday Dice — 1 Million Coins (Over)',
    desktopSrc: '/banners/banner-dice.webp',
    mobileSrc: '/banners/banner-dice-sm.webp',
    width: 1024,
    height: 384,
    statusTag: 'OVER',
  },
];

export function BannerCarousel({ isDesktop }: BannerCarouselProps) {
  const reducedMotion = usePrefersReducedMotion();

  const slides = HOME_BANNERS;
  const count = slides.length;
  // Extended track: [clone(last), slide0, slide1, slide2, clone(first)] for seamless infinite looping
  const extendedSlides = [slides[count - 1], ...slides, slides[0]];

  // trackIndex 1..count correspond to real slides 0..count-1
  const [trackIndex, setTrackIndex] = useState(1);
  const [noTransition, setNoTransition] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [manualTick, setManualTick] = useState(0);
  const pointerStartX = useRef<number | null>(null);

  const activeIndex = ((trackIndex - 1) % count + count) % count;

  const stepBy = useCallback(
    (delta: 1 | -1) => {
      setNoTransition(false);
      setTrackIndex((curr) => {
        // Normalize if user clicked rapidly while sitting on a clone sentinel
        if (curr === 0) return count + delta;
        if (curr === count + 1) return 1 + delta;
        return curr + delta;
      });
      setManualTick((n) => n + 1);
    },
    [count],
  );

  const jumpToReal = useCallback((realIndex: number) => {
    setNoTransition(false);
    setTrackIndex(realIndex + 1);
    setManualTick((n) => n + 1);
  }, []);

  const settleLoopClone = useCallback(() => {
    if (trackIndex === count + 1) {
      setNoTransition(true);
      setTrackIndex(1);
    } else if (trackIndex === 0) {
      setNoTransition(true);
      setTrackIndex(count);
    }
  }, [trackIndex, count]);

  // Safety snap timer in case reduced-motion disables CSS transitionend
  useEffect(() => {
    if (trackIndex !== 0 && trackIndex !== count + 1) return;
    const t = window.setTimeout(settleLoopClone, reducedMotion ? 10 : 460);
    return () => window.clearTimeout(t);
  }, [trackIndex, count, reducedMotion, settleLoopClone]);

  // Auto-advance continuously forward (right -> right -> right) every 5s
  useEffect(() => {
    if (reducedMotion || isPaused) return;
    const timer = window.setInterval(() => {
      setNoTransition(false);
      setTrackIndex((curr) => (curr >= count + 1 ? 2 : curr + 1));
    }, 5000);
    return () => window.clearInterval(timer);
  }, [reducedMotion, isPaused, count, manualTick]);

  const handlePointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
    pointerStartX.current = event.clientX;
    setIsPaused(true);
  };

  const handlePointerUp = (event: React.PointerEvent<HTMLDivElement>) => {
    if (pointerStartX.current !== null) {
      const delta = event.clientX - pointerStartX.current;
      if (Math.abs(delta) > 40) {
        stepBy(delta < 0 ? 1 : -1);
      }
      pointerStartX.current = null;
    }
    setIsPaused(false);
  };

  const handleKeyDown = (event: React.KeyboardEvent<HTMLElement>) => {
    if (event.key === 'ArrowRight') {
      event.preventDefault();
      stepBy(1);
    } else if (event.key === 'ArrowLeft') {
      event.preventDefault();
      stepBy(-1);
    }
  };

  return (
    <section
      className={`${styles.section} ${isDesktop ? styles.desktop : ''}`}
      aria-roledescription="carousel"
      aria-label="Featured community banners"
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
      onFocus={() => setIsPaused(true)}
      onBlur={() => setIsPaused(false)}
      onKeyDown={handleKeyDown}
    >
      <div className={styles.carouselFrame}>
        {isDesktop && (
          <>
            <button
              type="button"
              className={`${styles.edgeArrow} ${styles.edgeArrowPrev}`}
              aria-label="Previous slide"
              onClick={() => stepBy(-1)}
            >
              <span className={styles.edgeArrowInner}>
                <ChevronLeftIcon className={styles.arrowIcon} />
              </span>
            </button>

            <button
              type="button"
              className={`${styles.edgeArrow} ${styles.edgeArrowNext}`}
              aria-label="Next slide"
              onClick={() => stepBy(1)}
            >
              <span className={styles.edgeArrowInner}>
                <ChevronRightIcon className={styles.arrowIcon} />
              </span>
            </button>
          </>
        )}

        <div
          className={styles.viewport}
          onPointerDown={handlePointerDown}
          onPointerUp={handlePointerUp}
          onPointerCancel={() => {
            pointerStartX.current = null;
            setIsPaused(false);
          }}
        >
          <div
            className={`${styles.track} ${noTransition ? styles.trackInstant : ''}`}
            style={{
              transform: `translate3d(calc(${-trackIndex * 100}% - ${trackIndex * 24}px), 0, 0)`,
            }}
            onTransitionEnd={settleLoopClone}
          >
            {extendedSlides.map((slide, extIdx) => {
              const isClone = extIdx === 0 || extIdx === count + 1;
              const realIdx = ((extIdx - 1) % count + count) % count;

              return (
                <div
                  key={`${slide.id}-${extIdx}`}
                  className={styles.slide}
                  role={isClone ? undefined : 'group'}
                  aria-roledescription={isClone ? undefined : 'slide'}
                  aria-label={
                    isClone
                      ? undefined
                      : `${realIdx + 1} of ${count}: ${slide.label}`
                  }
                  aria-hidden={isClone || realIdx !== activeIndex}
                >
                  <ChamferBox
                    className={styles.card}
                    innerClassName={styles.cardInner}
                    accent={isDesktop ? 'both-square' : 'both-bevel'}
                  >
                    <img
                      src={isDesktop ? slide.desktopSrc : slide.mobileSrc}
                      srcSet={`${slide.mobileSrc} 800w, ${slide.desktopSrc} 1024w`}
                      sizes="(min-width: 1024px) 92vw, 94vw"
                      width={slide.width}
                      height={slide.height}
                      alt={isClone ? '' : slide.label}
                      loading="eager"
                      decoding="async"
                      draggable={false}
                      className={styles.bannerImg}
                    />

                    {slide.statusTag && (
                      <StatusTag
                        status={slide.statusTag}
                        isDesktop={isDesktop}
                        className={styles.overBadge}
                      />
                    )}
                  </ChamferBox>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      <div className={styles.controlsBar}>
        {!isDesktop && (
          <button
            type="button"
            className={styles.phoneArrow}
            aria-label="Previous slide"
            onClick={() => stepBy(-1)}
          >
            <span className={styles.phoneArrowInner}>
              <ChevronLeftIcon className={styles.phoneArrowIcon} />
            </span>
          </button>
        )}

        <div className={styles.dots} role="tablist" aria-label="Banner slides">
          {slides.map((slide, idx) => {
            const isActive = idx === activeIndex;
            return (
              <button
                key={slide.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                aria-label={`Show slide ${idx + 1}: ${slide.label}`}
                className={`${styles.dotBtn} ${isActive ? styles.dotActive : ''}`}
                onClick={() => jumpToReal(idx)}
              >
                <span className={styles.dotBar} />
              </button>
            );
          })}
        </div>

        {!isDesktop && (
          <button
            type="button"
            className={styles.phoneArrow}
            aria-label="Next slide"
            onClick={() => stepBy(1)}
          >
            <span className={styles.phoneArrowInner}>
              <ChevronRightIcon className={styles.phoneArrowIcon} />
            </span>
          </button>
        )}
      </div>
    </section>
  );
}
