import { useArena } from '../../context/ArenaContext';
import { ChamferBox } from '../ui/ChamferBox';
import { ChamferButton } from '../ui/ChamferButton';
import { GiftHexIcon, TextHexIcon } from '../ui/Icons';
import { SectionHeader } from '../ui/SectionHeader';
import styles from './YourRewardsSection.module.css';

interface YourRewardsSectionProps {
  isDesktop: boolean;
}

export function YourRewardsSection({ isDesktop }: YourRewardsSectionProps) {
  const { data, claimReward } = useArena();

  return (
    <section
      className={`${styles.section} ${isDesktop ? styles.desktop : ''}`}
      aria-label="Your rewards"
    >
      <SectionHeader title="YOUR REWARDS" isDesktop={isDesktop} />

      <div className={styles.grid}>
        {data.rewards.map((reward) => {
          const isBonus = reward.kind === 'bonus';

          return (
            <ChamferBox
              key={reward.id}
              as="article"
              className={isBonus ? styles.cardBonus : styles.cardPlacement}
              innerClassName={
                isBonus ? styles.innerBonus : styles.innerPlacement
              }
            >
              {isBonus ? (
                <GiftHexIcon className={styles.giftIcon} />
              ) : (
                <TextHexIcon
                  label={reward.rankBadge ?? '3'}
                  strokeColor="#FFD166"
                  textColor="#FFD166"
                  fillColor="#2A2616"
                  className={styles.rankHex}
                />
              )}

              <div className={styles.copy}>
                <span
                  className={isBonus ? styles.eyebrowGreen : styles.eyebrowGold}
                >
                  {reward.eyebrow}
                </span>
                <h3
                  className={
                    isBonus ? styles.amountBonus : styles.amountPlacement
                  }
                >
                  {reward.amountLabel}
                </h3>
                <p className={styles.desc}>{reward.description}</p>
                {reward.expiryText && (
                  <span className={styles.expiry}>{reward.expiryText}</span>
                )}
              </div>

              <ChamferButton
                variant="primary"
                className={`${styles.claimBtn} ${!isBonus ? styles.claimBtnCompact : ''}`}
                disabled={reward.claimed}
                onClick={() => claimReward(reward.id)}
                aria-label={
                  reward.claimed
                    ? `${reward.amountLabel} claimed`
                    : `Claim ${reward.amountLabel}`
                }
              >
                {reward.claimed ? 'CLAIMED' : 'CLAIM'}
              </ChamferButton>
            </ChamferBox>
          );
        })}
      </div>
    </section>
  );
}
