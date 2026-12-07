import { useState } from 'react';
import { useVisualCms } from '../../context/VisualCmsContext';
import { soundEngine } from '../../utils/soundEngine';
import { ChamferBox } from '../ui/ChamferBox';
import { ChamferButton } from '../ui/ChamferButton';
import { SectionHeader } from '../ui/SectionHeader';
import styles from './NovaBlazeThemeSection.module.css';

interface NovaBlazeThemeSectionProps {
  isDesktop: boolean;
}

export function NovaBlazeThemeSection({ isDesktop }: NovaBlazeThemeSectionProps) {
  const { site } = useVisualCms();
  const [copied, setCopied] = useState(false);
  const bioText = site.home.themeBioTag || '» NOVΛ ✧ BLAZΞ «';

  const handleCopyBio = async () => {
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(bioText);
      } else {
        const ta = document.createElement('textarea');
        ta.value = bioText;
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
      <SectionHeader title={site.home.themeSectionTitle || 'REP NOVA BLAZE'} isDesktop={isDesktop} />

      <ChamferBox
        className={styles.card}
        innerClassName={styles.inner}
        accent="both-bevel"
      >
        <div className={styles.copyCol}>
          <span className={styles.eyebrow}>{site.home.themeEyebrow}</span>
          <h3 className={styles.headline}>{site.home.themeHeadline}</h3>
          <p className={styles.desc}>{site.home.themeDescription}</p>
        </div>

        <div className={styles.kitCol}>
          <div className={styles.bioDisplay} aria-label="Nova Blaze Plato bio tag">
            <span className={styles.bioCaption}>PLATO BIO TAG</span>
            <code className={styles.bioText}>{bioText}</code>
          </div>

          <div className={styles.actions}>
            <ChamferButton
              variant="primary"
              className={styles.actionBtn}
              onClick={() => void handleCopyBio()}
            >
              {copied ? 'BIO COPIED' : site.home.themeCopyBtnLabel || 'COPY BIO'}
            </ChamferButton>
            <ChamferButton
              variant="outline"
              className={styles.actionBtn}
              to={site.home.themeFrameBtnUrl || '/tournaments#frame-creation'}
            >
              {site.home.themeFrameBtnLabel || 'GET FRAME'}
            </ChamferButton>
          </div>
        </div>
      </ChamferBox>
    </section>
  );
}
