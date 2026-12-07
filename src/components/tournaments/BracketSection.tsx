import { useArena } from '../../context/ArenaContext';
import { ChamferBox } from '../ui/ChamferBox';
import { ChamferButton } from '../ui/ChamferButton';
import { SectionHeader } from '../ui/SectionHeader';
import styles from './BracketSection.module.css';

interface BracketSectionProps {
  isDesktop: boolean;
}

export function BracketSection({ isDesktop }: BracketSectionProps) {
  const { data } = useArena();
  const { bracket } = data;

  return (
    <section
      className={`${styles.section} ${isDesktop ? styles.desktop : ''}`}
      aria-label="Tournament bracket"
    >
      <SectionHeader title="BRACKET" isDesktop={isDesktop} />

      <ChamferBox
        className={styles.card}
        innerClassName={styles.inner}
        accent={isDesktop ? 'both-bevel' : 'none'}
      >
        <div className={styles.info}>
          <h3 className={styles.provider}>{bracket.provider}</h3>
          <p className={styles.desc}>{bracket.description}</p>
          <p className={styles.status}>{bracket.statusText}</p>
          <div className={styles.ctaWrap}>
            <ChamferButton
              variant="primary"
              className={styles.ctaBtn}
              to="/bracket"
            >
              {bracket.ctaLabel}
            </ChamferButton>
          </div>
        </div>

        <div className={styles.treeWrap}>
          {isDesktop ? (
            <svg
              viewBox="0 0 1050 310"
              className={styles.treeSvg}
              role="img"
              aria-label={`Tournament bracket: ${bracket.round1.join(', ')} advancing to ${bracket.championLabel}`}
            >
              {/* Round 1 */}
              {[
                { y: 6, label: bracket.round1[0] },
                { y: 74, label: bracket.round1[1] },
                { y: 186, label: bracket.round1[2] },
                { y: 254, label: bracket.round1[3] },
              ].map((node) => (
                <g key={node.label}>
                  <path
                    d={`M10 ${node.y}H250L260 ${node.y + 10}V${node.y + 48}H20L10 ${node.y + 38}Z`}
                    fill="var(--card-top1)"
                    stroke="var(--green-bolt-dark)"
                    strokeWidth="1.5"
                  />
                  <text
                    x="135"
                    y={node.y + 31}
                    textAnchor="middle"
                    fill="#F4F6FF"
                    fontFamily="Orbitron, sans-serif"
                    fontWeight="700"
                    fontSize="18"
                  >
                    {node.label}
                  </text>
                </g>
              ))}

              {/* Semifinals */}
              {[
                { y: 40, label: bracket.semifinals[0] },
                { y: 220, label: bracket.semifinals[1] },
              ].map((node, idx) => (
                <g key={`sf-${idx}`}>
                  <path
                    d={`M390 ${node.y}H630L640 ${node.y + 10}V${node.y + 48}H400L390 ${node.y + 38}Z`}
                    fill="var(--card-top1)"
                    stroke="var(--green-bolt-dark)"
                    strokeWidth="1.5"
                  />
                  <text
                    x="515"
                    y={node.y + 31}
                    textAnchor="middle"
                    fill="#9BA9D8"
                    fontFamily="Orbitron, sans-serif"
                    fontWeight="700"
                    fontSize="18"
                  >
                    {node.label}
                  </text>
                </g>
              ))}

              {/* Champion */}
              <g>
                <path
                  d="M790 130H1030L1040 140V178H800L790 168Z"
                  fill="var(--accent)"
                  stroke="var(--green-bolt-dark)"
                  strokeWidth="1.5"
                />
                <text
                  x="915"
                  y="161"
                  textAnchor="middle"
                  fill="var(--bg)"
                  fontFamily="Orbitron, sans-serif"
                  fontWeight="700"
                  fontSize="18"
                >
                  {bracket.championLabel}
                </text>
              </g>

              {/* Connectors */}
              <path
                d="M260 30H325V98H260M325 64H390M260 210H325V278H260M325 244H390M640 64H715V244H640M715 154H790"
                fill="none"
                stroke="var(--accent)"
                strokeWidth="2.5"
              />
            </svg>
          ) : (
            <svg
              viewBox="0 0 390 280"
              className={styles.treeSvg}
              role="img"
              aria-label="Tournament bracket preview diagram"
            >
              {[10, 63, 193, 246].map((y) => (
                <path
                  key={`r1-${y}`}
                  d={`M8 ${y}h88l8 8v23h-88l-8-8Z`}
                  fill="var(--card-top1)"
                  stroke="var(--green-bolt-dark)"
                  strokeWidth="1.5"
                />
              ))}
              {[37, 220].map((y) => (
                <path
                  key={`sf-${y}`}
                  d={`M146 ${y}h88l8 8v23h-88l-8-8Z`}
                  fill="var(--card-top1)"
                  stroke="var(--green-bolt-dark)"
                  strokeWidth="1.5"
                />
              ))}
              <path
                d="M284 128h88l8 8v23h-88l-8-8Z"
                fill="var(--accent)"
                stroke="var(--green-bolt-dark)"
                strokeWidth="1.5"
              />
              <path
                d="M104 25H126V79H104M126 52H146M104 208H126V262H104M126 235H146M242 52H264V235H242M264 144H284"
                fill="none"
                stroke="var(--accent)"
                strokeWidth="2"
              />
            </svg>
          )}
        </div>
      </ChamferBox>
    </section>
  );
}
