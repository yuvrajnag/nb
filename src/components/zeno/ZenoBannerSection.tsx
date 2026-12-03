import { useId } from 'react';
import { useArena } from '../../context/ArenaContext';
import { ChamferBox } from '../ui/ChamferBox';
import { ChamferButton } from '../ui/ChamferButton';
import styles from './ZenoBannerSection.module.css';

interface ZenoBannerSectionProps {
  isDesktop: boolean;
}

export function ZenoBannerSection({ isDesktop }: ZenoBannerSectionProps) {
  const { data } = useArena();
  const { zeno } = data;
  const uid = useId();
  const hexId = `zhex-${uid}`;
  const boltId = `zbolt-${uid}`;

  const scrollTo = (id: string) => {
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  return (
    <section
      className={`${styles.section} ${isDesktop ? styles.desktop : ''}`}
      aria-label="Zeno 2.0 overview banner"
    >
      <ChamferBox
        className={styles.card}
        innerClassName={styles.inner}
        accent={isDesktop ? 'both-square' : 'both-bevel'}
      >
        {/* Decorative sci-fi hex mesh & Zeno core emblem */}
        <svg
          viewBox={isDesktop ? '0 0 1760 480' : '0 0 901 660'}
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
                stroke="#2BFF99"
                strokeOpacity="0.07"
              />
            </pattern>
            <linearGradient id={boltId} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#2BFF99" />
              <stop offset="1" stopColor="#1B9E68" />
            </linearGradient>
          </defs>

          {isDesktop ? (
            <>
              <rect x="640" y="0" width="1120" height="480" fill={`url(#${hexId})`} />
              <path d="M1240 0h22L1022 480h-22Z" fill="#2BFF99" opacity="0.045" />
              <path d="M1320 0h12L1092 480h-12Z" fill="#2BFF99" opacity="0.045" />
              <path d="M1380 0h22L1162 480h-22Z" fill="#2BFF99" opacity="0.045" />
              <path
                d="M1340 90L1470.5 165V315L1340 390L1209.5 315V165Z"
                fill="none"
                stroke="#2BFF99"
                strokeWidth="1.3"
                opacity="0.22"
              />
              <path
                d="M1340 30L1522 135V345L1340 450L1158 345V135Z"
                fill="none"
                stroke="#2BFF99"
                strokeWidth="1.3"
                opacity="0.14"
              />
            </>
          ) : (
            <>
              <path d="M662 0h16L408 660h-16Z" fill="#2BFF99" opacity="0.045" />
              <path d="M740 0h12L480 660h-12Z" fill="#2BFF99" opacity="0.045" />
              <path
                d="M660 40L794 116V270L660 346L526 270V116Z"
                fill="none"
                stroke="#2BFF99"
                strokeWidth="1.2"
                opacity="0.2"
              />
              <path
                d="M698 70L594 212H654L625 322L739 166H673Z"
                fill={`url(#${boltId})`}
                opacity="0.85"
              />
            </>
          )}
        </svg>

        <div className={styles.leftCol}>
          <span className={styles.tag}>
            <span className={`${styles.liveDot} live-dot-pulse`} aria-hidden="true" />
            <span>{zeno.bannerTag}</span>
          </span>

          <h1 className={styles.titlePrimary}>{zeno.bannerTitlePrimary}</h1>
          <p className={styles.titleAccent}>{zeno.bannerTitleAccent}</p>
          <p className={styles.subtitle}>{zeno.bannerSubtitle}</p>

          <div className={styles.actions}>
            <ChamferButton
              variant="primary"
              className={styles.primaryBtn}
              onClick={() => scrollTo('zeno-commands')}
            >
              EXPLORE COMMANDS
            </ChamferButton>
            <ChamferButton
              variant="outline"
              className={styles.outlineBtn}
              onClick={() => scrollTo('zeno-games')}
            >
              GAME GRID
            </ChamferButton>
          </div>
        </div>

        <div className={styles.rightCol}>
          <div className={styles.statsGrid}>
            {zeno.stats.map((item) => (
              <ChamferBox
                key={item.label}
                className={styles.statTile}
                innerClassName={styles.statInner}
              >
                <span className={styles.statLabel}>{item.label}</span>
                <span
                  className={`${styles.statValue} ${item.accent ? styles.statAccent : ''}`}
                >
                  {item.value}
                </span>
              </ChamferBox>
            ))}
          </div>
        </div>
      </ChamferBox>
    </section>
  );
}
