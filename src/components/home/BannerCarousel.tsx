import { useCallback, useEffect, useRef, useState } from 'react';
import { usePrefersReducedMotion } from '../../hooks/usePrefersReducedMotion';
import { ChamferBox } from '../ui/ChamferBox';
import { ChevronLeftIcon, ChevronRightIcon } from '../ui/Icons';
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
  const [activeIndex, setActiveIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const [manualTick, setManualTick] = useState(0);
  const pointerStartX = useRef<number | null>(null);

  const goTo = useCallback(
    (nextIndex: number) => {
      setActiveIndex(((nextIndex % slides.length) + slides.length) % slides.length);
      setManualTick((n) => n + 1);
    },
    [slides.length],
  );

  // Auto-timed swipes (5s), paused on hover/focus/drag, respects prefers-reduced-motion
  useEffect(() => {
    if (reducedMotion || isPaused) return;
    const timer = window.setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % slides.length);
    }, 5000);
    return () => window.clearInterval(timer);
  }, [reducedMotion, isPaused, slides.length, manualTick]);

  const handlePointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
    pointerStartX.current = event.clientX;
    setIsPaused(true);
  };

  const handlePointerUp = (event: React.PointerEvent<HTMLDivElement>) => {
    if (pointerStartX.current !== null) {
      const delta = event.clientX - pointerStartX.current;
      if (Math.abs(delta) > 40) {
        goTo(activeIndex + (delta < 0 ? 1 : -1));
      }
      pointerStartX.current = null;
    }
    setIsPaused(false);
  };

  const handleKeyDown = (event: React.KeyboardEvent<HTMLElement>) => {
    if (event.key === 'ArrowRight') {
      event.preventDefault();
      goTo(activeIndex + 1);
    } else if (event.key === 'ArrowLeft') {
      event.preventDefault();
      goTo(activeIndex - 1);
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
              onClick={() => goTo(activeIndex - 1)}
            >
              <span className={styles.edgeArrowInner}>
                <ChevronLeftIcon className={styles.arrowIcon} />
              </span>
            </button>

            <button
              type="button"
              className={`${styles.edgeArrow} ${styles.edgeArrowNext}`}
              aria-label="Next slide"
              onClick={() => goTo(activeIndex + 1)}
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
            className={styles.track}
            style={{
              transform: `translate3d(calc(${-activeIndex * 100}% - ${activeIndex * 24}px), 0, 0)`,
            }}
          >
            {slides.map((slide, idx) => (
              <div
                key={slide.id}
                className={styles.slide}
                role="group"
                aria-roledescription="slide"
                aria-label={`${idx + 1} of ${slides.length}: ${slide.label}`}
                aria-hidden={idx !== activeIndex}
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
                    alt={slide.label}
                    loading="eager"
                    decoding="async"
                    draggable={false}
                    className={styles.bannerImg}
                  />

                  {slide.statusTag && (
                    <span className={styles.overBadge}>{slide.statusTag}</span>
                  )}
                </ChamferBox>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className={styles.controlsBar}>
        {!isDesktop && (
          <button
            type="button"
            className={styles.phoneArrow}
            aria-label="Previous slide"
            onClick={() => goTo(activeIndex - 1)}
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
                onClick={() => goTo(idx)}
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
            onClick={() => goTo(activeIndex + 1)}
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
