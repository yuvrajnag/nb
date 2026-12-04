import styles from './SleepyRobot.module.css';

interface SleepyRobotProps {
  className?: string;
}

/**
 * Animated sleeping Zeno mascot extracted from Sleepy Robot.html
 * using lightweight transparent WebP layers (~71 KB total).
 */
export function SleepyRobot({ className = '' }: SleepyRobotProps) {
  return (
    <div
      className={`${styles.stage} ${className}`}
      role="img"
      aria-label="Sleeping robot mascot"
    >
      <img
        src="/mascots/sleepy-robot.webp"
        alt="Sleeping robot"
        width={560}
        height={580}
        loading="lazy"
        decoding="async"
        draggable={false}
        className={styles.char}
      />
      <img
        src="/mascots/sleepy-z1.webp"
        alt=""
        aria-hidden="true"
        width={93}
        height={92}
        loading="lazy"
        decoding="async"
        draggable={false}
        className={`${styles.z} ${styles.z1}`}
      />
      <img
        src="/mascots/sleepy-z2.webp"
        alt=""
        aria-hidden="true"
        width={117}
        height={118}
        loading="lazy"
        decoding="async"
        draggable={false}
        className={`${styles.z} ${styles.z2}`}
      />
      <img
        src="/mascots/sleepy-z3.webp"
        alt=""
        aria-hidden="true"
        width={137}
        height={146}
        loading="lazy"
        decoding="async"
        draggable={false}
        className={`${styles.z} ${styles.z3}`}
      />
    </div>
  );
}
