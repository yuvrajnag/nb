import {
  forwardRef,
  type ButtonHTMLAttributes,
  type CSSProperties,
  type ReactNode,
} from 'react';
import { Link } from 'react-router-dom';
import styles from './ChamferButton.module.css';

export type ChamferButtonVariant =
  | 'primary'
  | 'outline'
  | 'chip'
  | 'chipActive'
  | 'styleChip'
  | 'styleChipActive';

interface CommonProps {
  children: ReactNode;
  variant?: ChamferButtonVariant;
  fullWidth?: boolean;
  className?: string;
  style?: CSSProperties;
}

type ButtonProps = CommonProps &
  Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'className' | 'style'> & {
    to?: undefined;
  };

type LinkButtonProps = CommonProps & {
  to: string;
  'aria-label'?: string;
};

export const ChamferButton = forwardRef<
  HTMLButtonElement,
  ButtonProps | LinkButtonProps
>(function ChamferButton(props, ref) {
  const {
    children,
    variant = 'primary',
    fullWidth = false,
    className = '',
    style,
  } = props;

  const classes = [
    styles.btn,
    styles[variant],
    fullWidth ? styles.fullWidth : '',
    className,
  ]
    .filter(Boolean)
    .join(' ');

  if ('to' in props && props.to !== undefined) {
    return (
      <Link
        to={props.to}
        className={classes}
        style={style}
        aria-label={props['aria-label']}
      >
        <span className={styles.inner}>{children}</span>
      </Link>
    );
  }

  const {
    to: _unused,
    variant: _v,
    fullWidth: _f,
    className: _c,
    style: _s,
    children: _ch,
    type = 'button',
    ...rest
  } = props as ButtonProps;

  return (
    <button ref={ref} type={type} className={classes} style={style} {...rest}>
      <span className={styles.inner}>{children}</span>
    </button>
  );
});
