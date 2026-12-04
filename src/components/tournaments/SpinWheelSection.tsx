import { useId } from 'react';
import { useArena } from '../../context/ArenaContext';
import { ChamferBox } from '../ui/ChamferBox';
import { ChamferButton } from '../ui/ChamferButton';
import { NovaBlazeCrestGroup } from '../ui/Icons';
import { SectionHeader } from '../ui/SectionHeader';
import styles from './SpinWheelSection.module.css';

interface SpinWheelSectionProps {
  isDesktop: boolean;
}

const SLICE_THEMES = [
  { id: 's0', outer: '#0A1974', inner: '#02071D', text: '#C4C9FB' },
  { id: 's1', outer: '#2144D2', inner: '#09124D', text: '#F4F6FF' },
  { id: 's2', outer: '#151B6D', inner: '#050B2F', text: '#74AEF8' },
  { id: 's3', outer: '#4E4BDD', inner: '#151B6D', text: '#F4F6FF' },
  { id: 's4', outer: '#09124D', inner: '#010615', text: '#C4C9FB' },
  { id: 's5', outer: '#3474F7', inner: '#162296', text: '#F4F6FF' },
];

function buildSlicePath(startAngleDeg: number, endAngleDeg: number, r = 215): string {
  const startRad = ((startAngleDeg - 90) * Math.PI) / 180;
  const endRad = ((endAngleDeg - 90) * Math.PI) / 180;
  const x1 = (r * Math.cos(startRad)).toFixed(2);
  const y1 = (r * Math.sin(startRad)).toFixed(2);
  const x2 = (r * Math.cos(endRad)).toFixed(2);
  const y2 = (r * Math.sin(endRad)).toFixed(2);
  const largeArc = endAngleDeg - startAngleDeg > 180 ? 1 : 0;
  return `M0 0 L${x1} ${y1} A${r} ${r} 0 ${largeArc} 1 ${x2} ${y2} Z`;
}

export function SpinWheelSection({ isDesktop }: SpinWheelSectionProps) {
  const { data } = useArena();
  const { spinWheel } = data;
  const uid = useId().replace(/:/g, '');
  const previewNames =
    spinWheel.entries.length >= 2
      ? spinWheel.entries.slice(0, 8)
      : ['@Sarlix', '@zuriah', '@kithv', '@Dice'];
  const sliceAngle = 360 / previewNames.length;

  return (
    <section
      className={`${styles.section} ${isDesktop ? styles.desktop : ''}`}
      aria-label="Spin and win lucky draw wheel"
    >
      <SectionHeader title="SPIN & WIN" isDesktop={isDesktop} showDivider={false} />

      <ChamferBox
        className={styles.card}
        innerClassName={styles.inner}
        accent="both-bevel"
      >
        <div className={styles.wheelWrap}>
          <svg
            viewBox="0 0 500 500"
            className={styles.wheelSvg}
            role="img"
            aria-label={`Lucky winner wheel with ${spinWheel.entries.length} players ready`}
          >
            <defs>
              {SLICE_THEMES.map((t) => (
                <radialGradient
                  key={t.id}
                  id={`${uid}-${t.id}`}
                  cx="0"
                  cy="0"
                  r="215"
                  gradientUnits="userSpaceOnUse"
                >
                  <stop offset="18%" stopColor={t.inner} />
                  <stop offset="100%" stopColor={t.outer} />
                </radialGradient>
              ))}
              <radialGradient id={`${uid}-hub`} cx="50%" cy="42%" r="58%">
                <stop offset="0%" stopColor="#0A1974" />
                <stop offset="68%" stopColor="#02071D" />
                <stop offset="100%" stopColor="#010615" />
              </radialGradient>
              <radialGradient id={`${uid}-core`} cx="50%" cy="50%" r="50%">
                <stop offset="0%" stopColor="#F4F6FF" stopOpacity="0.95" />
                <stop offset="45%" stopColor="#74AEF8" stopOpacity="0.55" />
                <stop offset="100%" stopColor="#3474F7" stopOpacity="0" />
              </radialGradient>
              <linearGradient id={`${uid}-spire`} x1="511.5" y1="11" x2="511.5" y2="997" gradientUnits="userSpaceOnUse">
                <stop offset="0%" stopColor="#F4F6FF" />
                <stop offset="28%" stopColor="#C4C9FB" />
                <stop offset="58%" stopColor="#74AEF8" />
                <stop offset="100%" stopColor="#3474F7" />
              </linearGradient>
              <linearGradient id={`${uid}-wings`} x1="80" y1="220" x2="940" y2="740" gradientUnits="userSpaceOnUse">
                <stop offset="0%" stopColor="#F4F6FF" />
                <stop offset="25%" stopColor="#C4C9FB" />
                <stop offset="50%" stopColor="#3474F7" />
                <stop offset="75%" stopColor="#C4C9FB" />
                <stop offset="100%" stopColor="#F4F6FF" />
              </linearGradient>
              <linearGradient id={`${uid}-arc`} x1="193" y1="181" x2="830" y2="414" gradientUnits="userSpaceOnUse">
                <stop offset="0%" stopColor="#74AEF8" />
                <stop offset="50%" stopColor="#4E4BDD" />
                <stop offset="100%" stopColor="#74AEF8" />
              </linearGradient>
              <linearGradient id={`${uid}-blade`} x1="512" y1="436" x2="512" y2="905" gradientUnits="userSpaceOnUse">
                <stop offset="0%" stopColor="#74AEF8" />
                <stop offset="55%" stopColor="#3474F7" />
                <stop offset="100%" stopColor="#2526A3" />
              </linearGradient>
              <linearGradient id={`${uid}-ptr`} x1="250" y1="16" x2="250" y2="56" gradientUnits="userSpaceOnUse">
                <stop offset="0%" stopColor="#F4F6FF" />
                <stop offset="100%" stopColor="#74AEF8" />
              </linearGradient>
            </defs>

            <circle
              cx="250"
              cy="250"
              r="224"
              fill="none"
              stroke="#2526A3"
              strokeOpacity="0.65"
              strokeWidth="2"
              strokeDasharray="8 7"
            />
            <circle
              cx="250"
              cy="250"
              r="217"
              fill="#010615"
              stroke="#3474F7"
              strokeWidth="4"
            />
            <g transform="translate(250, 250)">
              {previewNames.map((name, idx) => {
                const start = idx * sliceAngle - sliceAngle / 2;
                const end = start + sliceAngle;
                const mid = idx * sliceAngle;
                const theme = SLICE_THEMES[idx % SLICE_THEMES.length];
                const shortName =
                  name.length > 10 ? `${name.slice(0, 9)}…` : name;

                return (
                  <g key={`${name}-${idx}`}>
                    <path
                      d={buildSlicePath(start, end)}
                      fill={`url(#${uid}-${theme.id})`}
                      stroke="#010615"
                      strokeWidth="2.5"
                    />
                    <g transform={`rotate(${start}) translate(0, -210)`}>
                      <circle cx="0" cy="0" r="3" fill="#74AEF8" />
                    </g>
                    <g transform={`rotate(${mid}) translate(0, -142)`}>
                      <text
                        x="0"
                        y="6"
                        textAnchor="middle"
                        fill={theme.text}
                        fontFamily="Orbitron, sans-serif"
                        fontWeight="800"
                        fontSize={previewNames.length > 6 ? '18' : '22'}
                      >
                        {shortName}
                      </text>
                    </g>
                  </g>
                );
              })}
            </g>

            {/* Center hub */}
            <circle
              cx="250"
              cy="250"
              r="54"
              fill={`url(#${uid}-hub)`}
              stroke="#3474F7"
              strokeWidth="3.5"
            />
            <circle
              cx="250"
              cy="250"
              r="47"
              fill="none"
              stroke="#74AEF8"
              strokeOpacity="0.32"
              strokeWidth="1.2"
            />
            <g transform="translate(212, 212) scale(0.074)">
              <NovaBlazeCrestGroup
                spireFill={`url(#${uid}-spire)`}
                wingFill={`url(#${uid}-wings)`}
                arcFill={`url(#${uid}-arc)`}
                bladeFill={`url(#${uid}-blade)`}
                coreGlow
                coreGlowId={`${uid}-core`}
              />
            </g>
            {/* Top pointer */}
            <polygon
              points="250,56 231,18 269,18"
              fill={`url(#${uid}-ptr)`}
              stroke="#010615"
              strokeWidth="2.5"
            />
          </svg>
        </div>

        <p className={styles.statusMsg}>
          {spinWheel.entries.length} PLAYERS LOADED ·{' '}
          {spinWheel.allowRepeatWinners ? 'REPEAT ON' : 'SINGLE-WIN MODE'}
        </p>

        <ChamferButton
          variant="primary"
          className={styles.spinBtn}
          to="/spin"
        >
          ENTER SPIN WHEEL
        </ChamferButton>
      </ChamferBox>
    </section>
  );
}
