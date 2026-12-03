import { useEffect, useRef } from 'react';
import { useArena } from '../../context/ArenaContext';
import { ChamferBox } from './ChamferBox';
import { ChamferButton } from './ChamferButton';
import styles from './ComingSoonModal.module.css';

export function ComingSoonModal() {
  const { comingSoon, closeComingSoon } = useArena();
  const closeBtnRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    if (!comingSoon) return;

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        closeComingSoon();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    const timer = window.setTimeout(() => {
      closeBtnRef.current?.focus();
    }, 0);

    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.clearTimeout(timer);
    };
  }, [comingSoon, closeComingSoon]);

  if (!comingSoon) return null;

  return (
    <div
      className={styles.backdrop}
      onClick={closeComingSoon}
      role="presentation"
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="coming-soon-title"
        onClick={(e) => e.stopPropagation()}
        style={{ width: 'min(100%, 460px)' }}
      >
        <ChamferBox
          className={styles.dialog}
          innerClassName={styles.content}
          accent="both-bevel"
        >
          <span className={styles.tag}>COMING SOON</span>
          <h2 id="coming-soon-title" className={styles.title}>
            {comingSoon.title}
          </h2>
          <p className={styles.body}>
            {comingSoon.description ??
              'This destination is not designed yet and will launch in an upcoming Nova Blaze update.'}
          </p>
          <div className={styles.actions}>
            <ChamferButton
              variant="primary"
              className={styles.closeBtn}
              onClick={closeComingSoon}
              ref={closeBtnRef}
            >
              CLOSE
            </ChamferButton>
          </div>
        </ChamferBox>
      </div>
    </div>
  );
}
