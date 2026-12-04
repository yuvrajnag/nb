import { useState } from 'react';
import { useArena } from '../../context/ArenaContext';
import type { FrameStyleId } from '../../types/arena';
import { ChamferBox } from '../ui/ChamferBox';
import { ChamferButton } from '../ui/ChamferButton';
import { HexAvatar, HexSwatchIcon } from '../ui/Icons';
import { SectionHeader } from '../ui/SectionHeader';
import styles from './FrameCreationSection.module.css';

interface FrameCreationSectionProps {
  isDesktop: boolean;
}

export function FrameCreationSection({ isDesktop }: FrameCreationSectionProps) {
  const { data, applyAvatarFrame } = useArena();
  const applied = data.currentUser.appliedFrame;

  const [selectedStyle, setSelectedStyle] = useState<FrameStyleId>(
    applied.style,
  );
  const [selectedColor, setSelectedColor] = useState<string>(applied.color);
  const [justApplied, setJustApplied] = useState(false);

  const handleSelectStyle = (style: FrameStyleId) => {
    setSelectedStyle(style);
    setJustApplied(false);
  };

  const handleSelectColor = (hex: string) => {
    setSelectedColor(hex);
    setJustApplied(false);
  };

  const handleApply = async () => {
    await applyAvatarFrame({ style: selectedStyle, color: selectedColor });
    setJustApplied(true);
  };

  const saveButton = (
    <ChamferButton
      variant="primary"
      className={styles.saveBtn}
      onClick={handleApply}
    >
      {justApplied ? 'FRAME APPLIED' : 'USE THIS FRAME'}
    </ChamferButton>
  );

  return (
    <section
      id="frame-creation"
      className={`${styles.section} ${isDesktop ? styles.desktop : ''}`}
      aria-label="Frame creation"
    >
      <SectionHeader title="FRAME CREATION" isDesktop={isDesktop} />

      <ChamferBox
        className={styles.card}
        innerClassName={styles.inner}
        accent={isDesktop ? 'both-bevel' : 'none'}
      >
        <div className={styles.previewCol}>
          <HexAvatar
            alt={`Live avatar frame preview: ${selectedStyle} style`}
            frameStyle={selectedStyle}
            frameColor={selectedColor}
            avatarColor="#9BA9D8"
            bgColor="#151B6D"
            strokeWidth={7}
            className={styles.previewHex}
          />
          <span className={styles.previewCaption}>LIVE PREVIEW</span>
        </div>

        <div className={styles.controlsCol}>
          <span id="frame-style-label" className={styles.groupLabel}>
            STYLE
          </span>
          <div
            className={styles.styleRow}
            role="radiogroup"
            aria-labelledby="frame-style-label"
          >
            {data.frameStyles.map((styleId) => {
              const active = selectedStyle === styleId;
              return (
                <ChamferButton
                  key={styleId}
                  role="radio"
                  aria-checked={active}
                  variant={active ? 'styleChipActive' : 'styleChip'}
                  className={styles.styleBtn}
                  onClick={() => handleSelectStyle(styleId)}
                >
                  {styleId}
                </ChamferButton>
              );
            })}
          </div>

          <span
            id="frame-color-label"
            className={`${styles.groupLabel} ${styles.colorHeading}`}
          >
            COLOUR
          </span>
          <div
            className={styles.colorRow}
            role="radiogroup"
            aria-labelledby="frame-color-label"
          >
            {data.frameColors.map((option) => {
              const active = selectedColor === option.hex;
              return (
                <button
                  key={option.id}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  aria-label={option.name}
                  className={styles.swatchBtn}
                  onClick={() => handleSelectColor(option.hex)}
                >
                  <HexSwatchIcon
                    fill={option.hex}
                    selected={active}
                    className={styles.swatchIcon}
                  />
                </button>
              );
            })}
          </div>

          {!isDesktop && (
            <div className={styles.phoneSaveWrap}>{saveButton}</div>
          )}
        </div>

        {isDesktop && <div className={styles.desktopSaveCol}>{saveButton}</div>}
      </ChamferBox>
    </section>
  );
}
