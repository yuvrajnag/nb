import { createPortal } from 'react-dom';
import styles from './PhoneBracket.module.css';

export type PhoneTab = 'setup' | 'rounds' | 'canvas' | 'manage';

interface PhoneActionBarProps {
  activeTab: PhoneTab;
  onSelectTab: (tab: PhoneTab) => void;
}

export function PhoneActionBar({ activeTab, onSelectTab }: PhoneActionBarProps) {
  const items: Array<{ id: PhoneTab; icon: string; label: string }> = [
    { id: 'setup', icon: '👥', label: 'Players' },
    { id: 'rounds', icon: '⚔️', label: 'Matches' },
    { id: 'canvas', icon: '⛶', label: 'Bracket' },
    { id: 'manage', icon: '☰', label: 'More' },
  ];

  const bar = (
    <nav className={styles.phoneBar} aria-label="Bracket phone navigation">
      {items.map((item) => (
        <button
          key={item.id}
          type="button"
          className={`${styles.phoneBarBtn} ${
            activeTab === item.id ? styles.phoneBarActive : ''
          }`}
          aria-current={activeTab === item.id ? 'page' : undefined}
          onClick={() => onSelectTab(item.id)}
        >
          <span className={styles.phoneBarIcon} aria-hidden="true">
            {item.icon}
          </span>
          <span className={styles.phoneBarLabel}>{item.label}</span>
        </button>
      ))}
    </nav>
  );

  return typeof document !== 'undefined' ? createPortal(bar, document.body) : bar;
}
