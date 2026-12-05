import { useState } from 'react';
import { useArena } from '../../context/ArenaContext';
import { ChamferBox } from '../ui/ChamferBox';
import { ChevronRightIcon } from '../ui/Icons';
import { SectionHeader } from '../ui/SectionHeader';
import styles from './FaqSection.module.css';

interface FaqSectionProps {
  isDesktop: boolean;
}

export function FaqSection({ isDesktop }: FaqSectionProps) {
  const { data } = useArena();
  const [openId, setOpenId] = useState<string | null>(data.faqs[0]?.id ?? null);

  const toggleItem = (id: string) => {
    setOpenId((prev) => (prev === id ? null : id));
  };

  return (
    <section
      id="faq"
      className={`${styles.section} ${isDesktop ? styles.desktop : ''}`}
      aria-label="Frequently Asked Questions"
    >
      <SectionHeader title="FAQ" isDesktop={isDesktop} />

      <div className={styles.list}>
        {data.faqs.map((item) => {
          const isOpen = openId === item.id;
          const panelId = `${item.id}-panel`;
          const buttonId = `${item.id}-trigger`;

          return (
            <ChamferBox
              key={item.id}
              className={`${styles.card} ${isOpen ? styles.cardOpen : ''}`}
              innerClassName={styles.inner}
              accent={isOpen ? 'top-left' : 'none'}
            >
              <button
                id={buttonId}
                type="button"
                className={styles.trigger}
                aria-expanded={isOpen}
                aria-controls={panelId}
                onClick={() => toggleItem(item.id)}
              >
                <span className={styles.tag}>{item.tag}</span>
                <span className={styles.question}>{item.question}</span>
                <ChevronRightIcon
                  className={`${styles.chevron} ${isOpen ? styles.chevronOpen : ''}`}
                />
              </button>

              <div
                id={panelId}
                role="region"
                aria-labelledby={buttonId}
                aria-hidden={!isOpen}
                className={`${styles.answerCollapse} ${isOpen ? styles.answerCollapseOpen : ''}`}
              >
                <div className={styles.answerInner}>
                  <div className={styles.answerWrap}>
                    <p className={styles.answer}>{item.answer}</p>
                  </div>
                </div>
              </div>
            </ChamferBox>
          );
        })}
      </div>
    </section>
  );
}
