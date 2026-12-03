import { useArena } from '../../context/ArenaContext';
import { ChamferBox } from '../ui/ChamferBox';
import { SectionHeader } from '../ui/SectionHeader';
import styles from './ZenoStickersSection.module.css';

interface ZenoStickersSectionProps {
  isDesktop: boolean;
}

export function ZenoStickersSection({ isDesktop }: ZenoStickersSectionProps) {
  const { data } = useArena();
  const { stickerNative, stickerLegacy } = data.zeno;

  return (
    <section
      className={`${styles.section} ${isDesktop ? styles.desktop : ''}`}
      aria-label="Zeno 2.0 action stickers"
    >
      <SectionHeader title="ACTION STICKERS ENGINE" isDesktop={isDesktop} />

      <div className={styles.split}>
        <ChamferBox className={styles.card} innerClassName={styles.inner}>
          <div className={styles.headRow}>
            <span className={styles.eyebrow}>NATIVE PLATO STICKERS</span>
            <span className={styles.countTag}>{stickerNative.length} ACTIVE</span>
          </div>
          <p className={styles.sub}>
            Dispatches real Plato animated stickers directly in Main GC — usable
            solo or by tagging any member (@user).
          </p>

          <div className={styles.pillsGrid}>
            {stickerNative.map((cmd) => (
              <ChamferBox
                key={cmd}
                className={styles.pill}
                innerClassName={styles.pillInner}
              >
                <code>{cmd}</code>
              </ChamferBox>
            ))}
          </div>
        </ChamferBox>

        <ChamferBox className={styles.card} innerClassName={styles.inner}>
          <div className={styles.headRow}>
            <span className={styles.eyebrow}>CLASSIC TEXT ACTIONS</span>
            <span className={styles.countTag}>{stickerLegacy.length} ACTIVE</span>
          </div>
          <p className={styles.sub}>
            Backward-compatible action triggers formatted in Zeno&rsquo;s sci-fi
            monospace style for quick banter.
          </p>

          <div className={styles.legacyGrid}>
            {stickerLegacy.map((cmd) => (
              <ChamferBox
                key={cmd}
                className={styles.pill}
                innerClassName={styles.pillInner}
              >
                <code>{cmd}</code>
              </ChamferBox>
            ))}
          </div>

          <p className={styles.tip}>TYPE /ACTIONS IN CHAT TO VIEW ALL TRIGGERS</p>
        </ChamferBox>
      </div>
    </section>
  );
}
