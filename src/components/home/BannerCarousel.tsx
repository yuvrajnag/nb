import { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useVisualCms } from '../../context/VisualCmsContext';
import { EditablePencil } from '../../features/cms/EditableRegion';
import { usePrefersReducedMotion } from '../../hooks/usePrefersReducedMotion';
import { ChamferBox } from '../ui/ChamferBox';
import { ChevronLeftIcon, ChevronRightIcon } from '../ui/Icons';
import styles from './BannerCarousel.module.css';

interface BannerCarouselProps {
  isDesktop: boolean;
}

export function BannerCarousel({ isDesktop }: BannerCarouselProps) {
  const reducedMotion = usePrefersReducedMotion();
  const navigate = useNavigate();
  const { site, isEditMode, isPreviewMode, openSheet } = useVisualCms();

  const editingActive = isEditMode && !isPreviewMode;
  const slides = site.home.banners.filter((s) => (editingActive ? true : !s.hidden));
  const count = slides.length;

  const [trackIndex, setTrackIndex] = useState(1);
  const [noTransition, setNoTransition] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [manualTick, setManualTick] = useState(0);
  const pointerStartX = useRef<number | null>(null);

  // Keep trackIndex valid if slides are added/removed
  useEffect(() => {
    if (count > 0 && trackIndex > count) {
      setNoTransition(true);
      setTrackIndex(1);
    }
  }, [count, trackIndex]);

  const activeIndex = count > 0 ? ((trackIndex - 1) % count + count) % count : 0;
  const activeSlide = slides[activeIndex];

  const stepBy = useCallback(
    (delta: 1 | -1) => {
      if (count <= 1) return;
      setNoTransition(false);
      setTrackIndex((curr) => {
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
    if (count <= 1) return;
    if (trackIndex === count + 1) {
      setNoTransition(true);
      setTrackIndex(1);
    } else if (trackIndex === 0) {
      setNoTransition(true);
      setTrackIndex(count);
    }
  }, [trackIndex, count]);

  useEffect(() => {
    if (count <= 1) return;
    if (trackIndex !== 0 && trackIndex !== count + 1) return;
    const t = window.setTimeout(settleLoopClone, reducedMotion ? 10 : 460);
    return () => window.clearTimeout(t);
  }, [trackIndex, count, reducedMotion, settleLoopClone]);

  // Pause carousel automatically while editing!
  useEffect(() => {
    if (reducedMotion || isPaused || editingActive || !site.home.carouselAutoplay || count <= 1) return;
    const timer = window.setInterval(() => {
      setNoTransition(false);
      setTrackIndex((curr) => (curr >= count + 1 ? 2 : curr + 1));
    }, Math.max(2000, site.home.carouselIntervalMs || 5000));
    return () => window.clearInterval(timer);
  }, [reducedMotion, isPaused, editingActive, site.home.carouselAutoplay, site.home.carouselIntervalMs, count, manualTick]);

  // Zero-banner state (never resurrects hardcoded slides!)
  if (count === 0) {
    if (!editingActive) return null;
    return (
      <section className={`${styles.section} ${isDesktop ? styles.desktop : ''}`} aria-label="Empty banner carousel">
        <ChamferBox accent="both-bevel">
          <div style={{ padding: 24, textAlign: 'center', display: 'flex', flexDirection: 'column', gap: 10, alignItems: 'center' }}>
            <span style={{ color: 'var(--muted)', fontSize: 14 }}>No banners right now (hidden from visitors).</span>
            <EditablePencil
              label="Add Banner Slide"
              onClick={() => openSheet({ kind: 'banner', pageKey: 'home', label: 'Edit Banner Carousel' })}
            />
          </div>
        </ChamferBox>
      </section>
    );
  }

  const extendedSlides = count > 1 ? [slides[count - 1], ...slides, slides[0]] : [slides[0]];
  const effectiveIndex = count > 1 ? trackIndex : 0;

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
      <div className={styles.carouselFrame} style={{ position: 'relative' }}>
        {editingActive && activeSlide && (
          <div style={{ position: 'absolute', top: 10, right: 12, zIndex: 45 }}>
            <EditablePencil
              label="Banner Slide"
              onClick={() =>
                openSheet({
                  kind: 'banner',
                  pageKey: 'home',
                  id: activeSlide.id,
                  label: 'Edit Banner Carousel',
                })
              }
            />
          </div>
        )}

        {isDesktop && count > 1 && (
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
              transform: `translate3d(calc(${-effectiveIndex * 100}% - ${effectiveIndex * 24}px), 0, 0)`,
            }}
            onTransitionEnd={settleLoopClone}
          >
            {extendedSlides.map((slide, extIdx) => {
              const isClone = count > 1 && (extIdx === 0 || extIdx === count + 1);
              const realIdx = count > 1 ? ((extIdx - 1) % count + count) % count : 0;
              const src = isDesktop ? slide.desktopSrc || slide.mobileSrc : slide.mobileSrc || slide.desktopSrc;

              return (
                <div
                  key={`${slide.id}-${extIdx}`}
                  className={styles.slide}
                  role={isClone ? undefined : 'group'}
                  aria-roledescription={isClone ? undefined : 'slide'}
                  aria-label={isClone ? undefined : `${realIdx + 1} of ${count}: ${slide.label}`}
                  aria-hidden={isClone || realIdx !== activeIndex}
                  onClick={() => {
                    if (editingActive || !slide.clickUrl) return;
                    if (slide.clickUrl.startsWith('/')) navigate(slide.clickUrl);
                    else if (/^https?:\/\//i.test(slide.clickUrl)) window.open(slide.clickUrl, '_blank', 'noopener,noreferrer');
                  }}
                  style={!editingActive && slide.clickUrl ? { cursor: 'pointer' } : undefined}
                >
                  <ChamferBox
                    className={styles.card}
                    innerClassName={styles.cardInner}
                    accent="both-bevel"
                  >
                    <img
                      src={src}
                      alt={slide.label}
                      width={1024}
                      height={352}
                      loading={realIdx === 0 ? 'eager' : 'lazy'}
                      decoding="async"
                      draggable={false}
                      className={styles.bannerImg}
                      style={{
                        objectFit: slide.fit ?? 'cover',
                        objectPosition: `${slide.focalX ?? 50}% ${slide.focalY ?? 50}%`,
                      }}
                    />
                  </ChamferBox>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {count > 1 && (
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
                className={`${styles.dot} ${isActive ? styles.dotActive : ''}`}
                onClick={() => jumpToReal(idx)}
              />
            );
          })}
        </div>
      )}
    </section>
  );
}
