import { useState } from 'react';
import { soundEngine } from '../../utils/soundEngine';
import { ChamferBox } from '../ui/ChamferBox';
import { ChamferButton } from '../ui/ChamferButton';
import { SectionHeader } from '../ui/SectionHeader';
import styles from './NovaBlazeThemeSection.module.css';

interface NovaBlazeThemeSectionProps {
  isDesktop: boolean;
}

const COMMUNITY_BIO = '» NOVΛ ✧ BLAZΞ «';

export function NovaBlazeThemeSection({ isDesktop }: NovaBlazeThemeSectionProps) {
  const [copied, setCopied] = useState(false);

  const handleCopyBio = async () => {
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(COMMUNITY_BIO);
      } else {
        const ta = document.createElement('textarea');
        ta.value = COMMUNITY_BIO;
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        document.execCommand('copy');
        document.body.removeChild(ta);
      }
      soundEngine.playSuccess();
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2400);
    } catch {
      soundEngine.playError();
    }
  };

  return (
    <section
      id="nova-theme"
      className={`${styles.section} ${isDesktop ? styles.desktop : ''}`}
      aria-label="Rep Nova Blaze Community Theme"
    >
      <SectionHeader title="REP NOVA BLAZE" isDesktop={isDesktop} />

      <ChamferBox
        className={styles.card}
        innerClassName={styles.inner}
        accent="both-bevel"
      >
        <div className={styles.copyCol}>
          <span className={styles.eyebrow}>OFFICIAL PLATO IDENTITY · COMMUNITY THEME</span>
          <h3 className={styles.headline}>GET INTO THE NOVA BLAZE THEME</h3>
          <p className={styles.desc}>
            Stand out across Plato — copy our official community bio tag and customize your matching Nova Blaze avatar frame.
          </p>
        </div>

        <div className={styles.kitCol}>
          <div className={styles.bioDisplay} aria-label="Nova Blaze Plato bio tag">
            <span className={styles.bioCaption}>PLATO BIO TAG</span>
            <code className={styles.bioText}>{COMMUNITY_BIO}</code>
          </div>

          <div className={styles.actions}>
            <ChamferButton
              variant="primary"
              className={styles.actionBtn}
              onClick={() => void handleCopyBio()}
            >
              {copied ? 'BIO COPIED' : 'COPY BIO'}
            </ChamferButton>
            <ChamferButton
              variant="outline"
              className={styles.actionBtn}
              to="/tournaments#frame-creation"
            >
              GET FRAME
            </ChamferButton>
          </div>
        </div>
      </ChamferBox>
    </section>
  );
}
