import { useId } from 'react';
import { useArena } from '../../context/ArenaContext';
import { ChamferBox } from '../ui/ChamferBox';
import { ChamferButton } from '../ui/ChamferButton';
import { NovaBlazeCrestGroup } from '../ui/Icons';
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
                stroke="#3474F7"
                strokeOpacity="0.07"
              />
            </pattern>
            <linearGradient id={boltId} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#3474F7" />
              <stop offset="1" stopColor="#2144D2" />
            </linearGradient>
          </defs>

          {isDesktop ? (
            <>
              <rect x="640" y="0" width="1120" height="480" fill={`url(#${hexId})`} />
              <g transform="translate(1220, 48) scale(0.375)" opacity="0.42">
                <NovaBlazeCrestGroup
                  spireFill="#C4C9FB"
                  wingFill={`url(#${boltId})`}
                  arcFill="#4E4BDD"
                  bladeFill="#2144D2"
                />
              </g>
            </>
          ) : (
            <>
              <g transform="translate(534, 67) scale(0.246)" opacity="0.55">
                <NovaBlazeCrestGroup
                  spireFill="#F4F6FF"
                  wingFill={`url(#${boltId})`}
                  arcFill="#4E4BDD"
                  bladeFill="#2144D2"
                />
              </g>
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
      </ChamferBox>
    </section>
  );
}
