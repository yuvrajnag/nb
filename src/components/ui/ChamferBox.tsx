import type { CSSProperties, ReactNode } from 'react';
import styles from './ChamferBox.module.css';

export type CornerAccentStyle = 'none' | 'top-left' | 'both-square' | 'both-bevel';

interface ChamferBoxProps {
  children: ReactNode;
  className?: string;
  innerClassName?: string;
  style?: CSSProperties;
  accent?: CornerAccentStyle;
  as?: 'div' | 'section' | 'article' | 'aside';
  id?: string;
  'aria-label'?: string;
}

export function ChamferBox({
  children,
  className = '',
  innerClassName = '',
  style,
  accent = 'none',
  as: Tag = 'div',
  id,
  'aria-label': ariaLabel,
}: ChamferBoxProps) {
  const outerClasses = [
    styles.outer,
    accent !== 'none' ? styles.accentTopLeft : '',
    accent === 'both-square' ? styles.accentBottomRightSquare : '',
    accent === 'both-bevel' ? styles.accentBottomRightBevel : '',
    className,
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <Tag id={id} aria-label={ariaLabel} className={outerClasses} style={style}>
      <div className={`${styles.inner} ${innerClassName}`}>{children}</div>
      {accent === 'both-bevel' && (
        <span className={styles.accentBevelWrap} aria-hidden="true">
          <span className={styles.accentBevelInner} />
        </span>
      )}
    </Tag>
  );
}
