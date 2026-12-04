import { useCallback, useEffect, useId, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useArena } from '../../context/ArenaContext';
import { usePrefersReducedMotion } from '../../hooks/usePrefersReducedMotion';
import type { BannerSlide } from '../../types/arena';
import { ChamferBox } from '../ui/ChamferBox';
import { ChamferButton } from '../ui/ChamferButton';
import { ChevronLeftIcon, ChevronRightIcon } from '../ui/Icons';
import styles from './BannerCarousel.module.css';

interface BannerCarouselProps {
  isDesktop: boolean;
}

function SlideDecorativeArt({
  emblem,
  isDesktop,
}: {
  emblem: BannerSlide['emblem'];
  isDesktop: boolean;
}) {
  const uid = useId();
  const hexId = `hex-${uid}`;
  const boltId = `bolt-${uid}`;

  if (isDesktop) {
    return (
      <svg
        viewBox="0 0 1760 480"
        preserveAspectRatio="xMaxYMid slice"
        className={styles.bgArt}
        aria-hidden="true"
      >
        <defs>
          <pattern
            id={hexId}
            width="42"
            height="72"
            patternUnits="userSpaceOnUse"
          >
            <path
              d="M21 0L42 12V36L21 48L0 36V12ZM21 48V72"
              fill="none"
              stroke="#7D88F3"
              strokeOpacity="0.07"
            />
          </pattern>
          <linearGradient id={boltId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#7D88F3" />
            <stop offset="1" stopColor="#6476F2" />
          </linearGradient>
        </defs>

        <rect x="664" y="0" width="1100" height="480" fill={`url(#${hexId})`} />
        <path d="M1264 0h22L1046 480h-22Z" fill="#7D88F3" opacity="0.045" />
        <path d="M1334 0h12L1106 480h-12Z" fill="#7D88F3" opacity="0.045" />
        <path d="M1384 0h22L1166 480h-22Z" fill="#7D88F3" opacity="0.045" />
        <path d="M1464 0h12L1236 480h-12Z" fill="#7D88F3" opacity="0.045" />
        <path d="M1524 0h22L1306 480h-22Z" fill="#7D88F3" opacity="0.045" />

        <path
          d="M1324 90L1454.5 165V315L1324 390L1193.5 315V165Z"
          fill="none"
          stroke="#7D88F3"
          strokeWidth="1.3"
          opacity="0.35"
        />
        <path
          d="M1324 35L1502.3 137.5V342.5L1324 445L1145.7 342.5V137.5Z"
          fill="none"
          stroke="#7D88F3"
          strokeWidth="1.3"
          opacity="0.2"
        />
        <path
          d="M1324 -25L1554.5 107.5V372.5L1324 505L1093.5 372.5V107.5Z"
          fill="none"
          stroke="#7D88F3"
          strokeWidth="1.3"
          opacity="0.12"
        />

        {emblem === 'bolt' && (
          <path
            d="M1369 95L1240 270H1314L1277 410L1419 223H1337Z"
            fill={`url(#${boltId})`}
          />
        )}
        {emblem === 'crosshair' && (
          <g
            transform="translate(1324 240) scale(1.9)"
            stroke="#7D88F3"
            fill="none"
            strokeWidth="2"
          >
            <circle r="62" opacity="0.6" />
            <circle r="40" opacity="0.6" />
            <path d="M-84 0H-26M26 0H84M0-76V-26M0 26V76" strokeWidth="2.5" />
            <circle r="7" fill="#EEF4FF" stroke="none" />
          </g>
        )}
        {emblem === 'diamonds' && (
          <g
            transform="translate(1324 240) scale(1.8)"
            fill="none"
            stroke="#7D88F3"
            strokeWidth="3"
          >
            <path d="M-46-60L5 0L-46 60L-97 0Z" opacity="0.6" />
            <path d="M46-60L97 0L46 60L-5 0Z" />
            <path
              d="M0-16L14 0L0 16L-14 0Z"
              fill="#EEF4FF"
              stroke="none"
            />
          </g>
        )}
      </svg>
    );
  }

  return (
    <svg
      viewBox="0 0 901 545"
      preserveAspectRatio="xMaxYMin slice"
      className={styles.bgArt}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={boltId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#7D88F3" />
          <stop offset="1" stopColor="#6476F2" />
        </linearGradient>
      </defs>
      <path d="M662 0h16L408 545h-16Z" fill="#7D88F3" opacity="0.045" />
      <path d="M712 0h9L451 545h-9Z" fill="#7D88F3" opacity="0.045" />
      <path d="M747 0h16L493 545h-16Z" fill="#7D88F3" opacity="0.045" />
      <path d="M797 0h9L536 545h-9Z" fill="#7D88F3" opacity="0.045" />
      <path d="M847 0h16L593 545h-16Z" fill="#7D88F3" opacity="0.045" />

      <path
        d="M649 46L783 122V276L649 352L515 276V122Z"
        fill="none"
        stroke="#7D88F3"
        strokeWidth="1.2"
        opacity="0.17"
      />
      <path
        d="M649 0L837 92V309L649 415L461 309V92Z"
        fill="none"
        stroke="#7D88F3"
        strokeWidth="1.2"
        opacity="0.17"
      />
      <path
        d="M515 0L408 61V339L649 476L890 339V61L783 0"
        fill="none"
        stroke="#7D88F3"
        strokeWidth="1.2"
        opacity="0.17"
      />

      {emblem === 'bolt' && (
        <path
          d="M687 69L580 215H641L611 330L729 169H661Z"
          fill={`url(#${boltId})`}
        />
      )}
      {emblem === 'crosshair' && (
        <g
          transform="translate(649 199) scale(2.1)"
          stroke="#7D88F3"
          fill="none"
          strokeWidth="2"
        >
          <circle r="62" opacity="0.6" />
          <circle r="40" opacity="0.6" />
          <path d="M-84 0H-26M26 0H84M0-76V-26M0 26V76" strokeWidth="2.5" />
          <circle r="7" fill="#EEF4FF" stroke="none" />
        </g>
      )}
      {emblem === 'diamonds' && (
        <g
          transform="translate(649 199) scale(2)"
          fill="none"
          stroke="#7D88F3"
          strokeWidth="3"
        >
          <path d="M-46-60L5 0L-46 60L-97 0Z" opacity="0.6" />
          <path d="M46-60L97 0L46 60L-5 0Z" />
          <path
            d="M0-16L14 0L0 16L-14 0Z"
            fill="#EEF4FF"
            stroke="none"
          />
        </g>
      )}
    </svg>
  );
}

export function BannerCarousel({ isDesktop }: BannerCarouselProps) {
  const { data, registerForEvent, openComingSoon } = useArena();
  const navigate = useNavigate();
  const reducedMotion = usePrefersReducedMotion();

  const slides = data.bannerSlides;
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

  // Auto-timed swipes on both desktop and phone (5s), paused on hover/focus/drag, respects prefers-reduced-motion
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

  const handleSlideCta = async (slide: BannerSlide) => {
    if (slide.ctaAction === 'tournaments') {
      navigate('/tournaments');
      return;
    }
    if (slide.ctaAction === 'register' && slide.eventId) {
      await registerForEvent(slide.eventId);
      navigate('/tournaments');
      return;
    }
    openComingSoon(`${slide.titlePrimary} ${slide.titleAccent}`);
  };

  return (
    <section
      className={`${styles.section} ${isDesktop ? styles.desktop : ''}`}
      aria-roledescription="carousel"
      aria-label="Featured community events"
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
            {slides.map((slide, idx) => {
              const linkedEvent = slide.eventId
                ? data.events.find((e) => e.id === slide.eventId)
                : undefined;
              const ctaText =
                linkedEvent?.registered && slide.ctaAction === 'register'
                  ? 'ENTERED'
                  : slide.ctaLabel;

              return (
                <div
                  key={slide.id}
                  className={styles.slide}
                  role="group"
                  aria-roledescription="slide"
                  aria-label={`${idx + 1} of ${slides.length}: ${slide.titlePrimary} ${slide.titleAccent}`}
                  aria-hidden={idx !== activeIndex}
                >
                  <ChamferBox
                    className={styles.card}
                    innerClassName={styles.cardInner}
                    accent={isDesktop ? 'both-square' : 'both-bevel'}
                  >
                    <SlideDecorativeArt
                      emblem={slide.emblem}
                      isDesktop={isDesktop}
                    />
                    <div className={styles.content}>
                      <span className={styles.tag}>{slide.tag}</span>

                      <div className={styles.lower}>
                        <h1 className={styles.titlePrimary}>
                          {slide.titlePrimary}
                        </h1>
                        <p className={styles.titleAccent}>
                          {slide.titleAccent}
                        </p>
                        <p className={styles.subtitle}>{slide.subtitle}</p>

                        <div className={styles.footerRow}>
                          <ChamferButton
                            variant="primary"
                            className={styles.ctaBtn}
                            tabIndex={idx === activeIndex ? 0 : -1}
                            onClick={() => handleSlideCta(slide)}
                          >
                            {ctaText}
                          </ChamferButton>

                          <div className={styles.statBlock}>
                            <span className={styles.statLabel}>
                              {slide.statLabel}
                            </span>
                            <span className={styles.statValue}>
                              {slide.statValue}
                            </span>
                          </div>
                        </div>
                      </div>
                    </div>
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
                aria-label={`Show slide ${idx + 1}: ${slide.titlePrimary} ${slide.titleAccent}`}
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
