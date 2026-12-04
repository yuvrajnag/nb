import { useArena } from '../../context/ArenaContext';
import { ChamferBox } from '../ui/ChamferBox';
import { ChamferButton } from '../ui/ChamferButton';
import { SectionHeader } from '../ui/SectionHeader';
import styles from './SpinWheelSection.module.css';

interface SpinWheelSectionProps {
  isDesktop: boolean;
}

const SLICE_FILLS = ['#B47CFF', '#241A4A', '#7C5CE6', '#191433'];
const SLICE_TEXTS = ['#0A0614', '#F5F2FF', '#0A0614', '#F5F2FF'];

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
            <circle
              cx="250"
              cy="250"
              r="217"
              fill="#090714"
              stroke="#B47CFF"
              strokeWidth="4"
            />
            <g transform="translate(250, 250)">
              {previewNames.map((name, idx) => {
                const start = idx * sliceAngle - sliceAngle / 2;
                const end = start + sliceAngle;
                const mid = idx * sliceAngle;
                const fill = SLICE_FILLS[idx % SLICE_FILLS.length];
                const textColor = SLICE_TEXTS[idx % SLICE_TEXTS.length];
                const shortName =
                  name.length > 10 ? `${name.slice(0, 9)}…` : name;

                return (
                  <g key={`${name}-${idx}`}>
                    <path
                      d={buildSlicePath(start, end)}
                      fill={fill}
                      stroke="#090714"
                      strokeWidth="3"
                    />
                    <g transform={`rotate(${mid}) translate(0, -142)`}>
                      <text
                        x="0"
                        y="6"
                        textAnchor="middle"
                        fill={textColor}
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
              r="52"
              fill="#090714"
              stroke="#B47CFF"
              strokeWidth="3.5"
            />
            <polygon
              points="256,222 232,253 248,253 242,278 268,247 252,247"
              fill="#B47CFF"
            />
            {/* Top pointer */}
            <polygon points="250,52 230,18 270,18" fill="#F5F2FF" />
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
