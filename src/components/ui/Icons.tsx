import { useId } from 'react';
import type { EventEmblemType, FrameStyleId, QuickLinkIconType } from '../../types/arena';

interface IconSizeProps {
  className?: string;
}

/** Brand Hexagon + Lightning Bolt icon */
export function BrandHexLogo({ className }: IconSizeProps) {
  return (
    <svg
      viewBox="0 0 60 68"
      fill="none"
      className={className}
      aria-hidden="true"
    >
      <path
        d="M30 3L57 19V50L30 66L3 50V19Z"
        stroke="#2BFF99"
        strokeWidth="2.5"
      />
      <path
        d="M37 14L19 39H30L24 56L43 30H32Z"
        fill="#2BFF99"
      />
    </svg>
  );
}

/** Players count silhouette icon (Phone header) */
export function PlayersIcon({ className }: IconSizeProps) {
  return (
    <svg viewBox="0 0 40 42" fill="none" className={className} aria-hidden="true">
      <circle cx="20" cy="12" r="9" fill="#2BFF99" />
      <path d="M4 38C4 20 36 20 36 38Z" fill="#2BFF99" />
    </svg>
  );
}

/** Sharp green left chevron */
export function ChevronLeftIcon({ className }: IconSizeProps) {
  return (
    <svg viewBox="0 0 22 36" fill="none" className={className} aria-hidden="true">
      <path
        d="M19 2L3 18L19 34"
        stroke="currentColor"
        strokeWidth="3.2"
        strokeLinecap="square"
      />
    </svg>
  );
}

/** Sharp green right chevron */
export function ChevronRightIcon({ className }: IconSizeProps) {
  return (
    <svg viewBox="0 0 22 36" fill="none" className={className} aria-hidden="true">
      <path
        d="M3 2L19 18L3 34"
        stroke="#2BFF99"
        strokeWidth="3.2"
        strokeLinecap="square"
      />
    </svg>
  );
}

/** Gradient lightning bolt emblem (Hero slide 1 & About Us) */
export function BoltEmblem({ className }: IconSizeProps) {
  const gradId = useId();
  return (
    <svg viewBox="0 0 180 315" fill="none" className={className} aria-hidden="true">
      <defs>
        <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#2BFF99" />
          <stop offset="1" stopColor="#1B9E68" />
        </linearGradient>
      </defs>
      <path
        d="M129 0L0 175H74L37 315L179 128H97Z"
        fill={`url(#${gradId})`}
      />
    </svg>
  );
}

/** Crosshair target emblem (Solo Rush) */
export function CrosshairEmblem({ className }: IconSizeProps) {
  return (
    <svg
      viewBox="-92 -84 184 168"
      fill="none"
      className={className}
      aria-hidden="true"
    >
      <circle r="62" stroke="#2BFF99" strokeWidth="2" strokeOpacity="0.6" />
      <circle r="40" stroke="#2BFF99" strokeWidth="2" strokeOpacity="0.6" />
      <path
        d="M-84 0H-26M26 0H84M0 -76V-26M0 26V76"
        stroke="#2BFF99"
        strokeWidth="2.5"
      />
      <circle r="7" fill="#EAFFF6" />
    </svg>
  );
}

/** Dual interlocking diamonds emblem (Duo Clash & Squad Siege) */
export function DiamondsEmblem({
  className,
  muted = false,
}: IconSizeProps & { muted?: boolean }) {
  return (
    <svg
      viewBox="-106 -68 212 136"
      fill="none"
      className={className}
      aria-hidden="true"
    >
      <g opacity={muted ? 0.35 : 1}>
        <path
          d="M-46 -60L5 0L-46 60L-97 0Z"
          stroke="#2BFF99"
          strokeWidth="3"
          strokeOpacity="0.6"
        />
        <path
          d="M46 -60L97 0L46 60L-5 0Z"
          stroke="#2BFF99"
          strokeWidth="3"
        />
        <path d="M0 -16L14 0L0 16L-14 0Z" fill="#EAFFF6" />
      </g>
    </svg>
  );
}

/** Combined dimmed emblem used for Squad Siege on Phone Home */
export function SquadComboEmblem({ className }: IconSizeProps) {
  return (
    <svg
      viewBox="0 0 170 126"
      fill="none"
      className={className}
      aria-hidden="true"
    >
      <g opacity="0.45">
        <g transform="translate(61 63) scale(0.5)" stroke="#2BFF99" strokeWidth="3">
          <path d="M-46 -60L5 0L-46 60L-97 0Z" strokeOpacity="0.6" />
          <path d="M46 -60L97 0L46 60L-5 0Z" />
          <path d="M0 -16L14 0L0 16L-14 0Z" fill="#EAFFF6" stroke="none" />
        </g>
        <g transform="translate(109 63) scale(0.45)" stroke="#2BFF99" strokeWidth="2">
          <circle r="62" strokeOpacity="0.6" />
          <circle r="40" strokeOpacity="0.6" />
          <path d="M-84 0H-26M26 0H84M0 -76V-26M0 26V76" strokeWidth="2.5" />
          <circle r="7" fill="#EAFFF6" stroke="none" />
        </g>
      </g>
    </svg>
  );
}

export function EventEmblem({
  type,
  muted = false,
  className,
}: {
  type: EventEmblemType;
  muted?: boolean;
  className?: string;
}) {
  switch (type) {
    case 'crosshair':
      return <CrosshairEmblem className={className} />;
    case 'diamonds':
      return <DiamondsEmblem className={className} muted={muted} />;
    case 'combo':
      return <SquadComboEmblem className={className} />;
    case 'bolt':
      return <BoltEmblem className={className} />;
  }
}

/** Hexagon badge with lightning bolt for About Us */
export function AboutHexBadge({
  doubleRing = false,
  className,
}: {
  doubleRing?: boolean;
  className?: string;
}) {
  const gradId = useId();
  return (
    <svg viewBox="0 0 180 200" fill="none" className={className} aria-hidden="true">
      <defs>
        <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#2BFF99" />
          <stop offset="1" stopColor="#1B9E68" />
        </linearGradient>
      </defs>
      <path
        d="M90 10L167 55V145L90 190L13 145V55Z"
        stroke="#2BFF99"
        strokeWidth={doubleRing ? 1.5 : 2.2}
        strokeOpacity={doubleRing ? 0.3 : 0.5}
      />
      {doubleRing && (
        <path
          d="M90 35L145 67V133L90 165L35 133V67Z"
          stroke="#2BFF99"
          strokeWidth="1.5"
          strokeOpacity="0.3"
        />
      )}
      <path
        d="M104 48L62 104H86L74 150L116 92H92Z"
        fill={`url(#${gradId})`}
      />
    </svg>
  );
}

/** Square avatar with configurable frame style (SOLID, DOUBLE, TECH) and colour */
export function SquareAvatar({
  alt,
  frameStyle = 'SOLID',
  frameColor = '#2BFF99',
  avatarColor = '#2BFF99',
  bgColor = '#17392A',
  className,
}: {
  alt: string;
  frameStyle?: FrameStyleId;
  frameColor?: string;
  avatarColor?: string;
  bgColor?: string;
  className?: string;
}) {
  const clipId = useId();
  return (
    <svg
      viewBox="0 0 100 100"
      fill="none"
      className={className}
      role="img"
      aria-label={alt}
      data-testid="desktop-square-avatar"
      data-frame-style={frameStyle}
      data-frame-color={frameColor}
    >
      <defs>
        <clipPath id={clipId}>
          <rect x="8" y="8" width="84" height="84" />
        </clipPath>
      </defs>
      {/* Square background */}
      <rect x="8" y="8" width="84" height="84" fill={bgColor} />
      {/* Player silhouette clipped to square */}
      <g clipPath={`url(#${clipId})`} fill={avatarColor}>
        <circle cx="50" cy="40" r="16" />
        <path d="M20 94C20 58 80 58 80 94Z" />
      </g>
      {/* Main square frame */}
      <rect
        x="8"
        y="8"
        width="84"
        height="84"
        stroke={frameColor}
        strokeWidth="3.5"
      />
      {/* DOUBLE outer thin square */}
      {frameStyle === 'DOUBLE' && (
        <rect
          x="2.5"
          y="2.5"
          width="95"
          height="95"
          stroke={frameColor}
          strokeWidth="1.8"
        />
      )}
      {/* TECH outer dashed square */}
      {frameStyle === 'TECH' && (
        <rect
          x="2.5"
          y="2.5"
          width="95"
          height="95"
          stroke={frameColor}
          strokeWidth="2.8"
          strokeDasharray="18 10"
        />
      )}
    </svg>
  );
}

/** Hexagon avatar with configurable frame style (SOLID, DOUBLE, TECH) and colour */
export function HexAvatar({
  alt,
  frameStyle = 'SOLID',
  frameColor = '#2BFF99',
  avatarColor = '#2BFF99',
  bgColor = '#14261F',
  showOuterAmbientDash = false,
  strokeWidth = 6,
  className,
}: {
  alt: string;
  frameStyle?: FrameStyleId;
  frameColor?: string;
  avatarColor?: string;
  bgColor?: string;
  showOuterAmbientDash?: boolean;
  strokeWidth?: number;
  className?: string;
}) {
  const clipId = useId();
  return (
    <svg
      viewBox="0 0 260 270"
      fill="none"
      className={className}
      role="img"
      aria-label={alt}
    >
      <defs>
        <clipPath id={clipId}>
          <path d="M130 30L221.35 82.5V187.5L130 240L38.65 187.5V82.5Z" />
        </clipPath>
      </defs>
      {/* Hexagon background */}
      <path
        d="M130 30L221.35 82.5V187.5L130 240L38.65 187.5V82.5Z"
        fill={bgColor}
      />
      {/* Player silhouette clipped to hex */}
      <g clipPath={`url(#${clipId})`} fill={avatarColor}>
        <circle cx="130" cy="109" r="30" />
        <path d="M78 205C78 130 182 130 182 205Z" />
      </g>
      {/* Inner main frame */}
      <path
        d="M130 25L225.7 80V190L130 245L34.3 190V80Z"
        stroke={frameColor}
        strokeWidth={strokeWidth}
      />
      {/* DOUBLE outer thin ring */}
      {frameStyle === 'DOUBLE' && (
        <path
          d="M130 10L238.75 72.5V197.5L130 260L21.25 197.5V72.5Z"
          stroke={frameColor}
          strokeWidth={Math.max(2, strokeWidth * 0.4)}
        />
      )}
      {/* TECH outer dashed ring */}
      {frameStyle === 'TECH' && (
        <path
          d="M130 10L238.75 72.5V197.5L130 260L21.25 197.5V72.5Z"
          stroke={frameColor}
          strokeWidth={Math.max(4, strokeWidth * 0.85)}
          strokeDasharray="38 24"
        />
      )}
      {/* Subtle ambient dash in desktop profile badge when SOLID */}
      {showOuterAmbientDash && frameStyle === 'SOLID' && (
        <path
          d="M130 10L238.75 72.5V197.5L130 260L21.25 197.5V72.5Z"
          stroke={frameColor}
          strokeWidth="3"
          strokeOpacity="0.4"
          strokeDasharray="34 20"
        />
      )}
    </svg>
  );
}

/** Gift box inside a green hexagon (Your Rewards card 1) */
export function GiftHexIcon({ className }: IconSizeProps) {
  return (
    <svg viewBox="0 0 160 180" fill="none" className={className} aria-hidden="true">
      <path
        d="M80 7L152.2 48.5V131.5L80 173L7.8 131.5V48.5Z"
        fill="#17392A"
        stroke="#2BFF99"
        strokeWidth="2.5"
      />
      <rect x="47" y="73" width="66" height="19" fill="#2BFF99" />
      <rect x="53" y="97" width="23" height="37" fill="#2BFF99" />
      <rect x="84" y="97" width="23" height="37" fill="#2BFF99" />
      <path
        d="M80 72C50 70 50 38 67 42C74 45 78 60 80 72C82 60 86 45 93 42C110 38 110 70 80 72"
        stroke="#EAFFF6"
        strokeWidth="4"
      />
    </svg>
  );
}

/** Hexagon badge with centered bold Orbitron label (rank number or team initial) */
export function TextHexIcon({
  label,
  strokeColor,
  textColor,
  fillColor = '#14261F',
  className,
}: {
  label: string;
  strokeColor: string;
  textColor: string;
  fillColor?: string;
  className?: string;
}) {
  return (
    <svg viewBox="0 0 100 112" fill="none" className={className} aria-hidden="true">
      <path
        d="M50 6L92 30.5V81.5L50 106L8 81.5V30.5Z"
        fill={fillColor}
        stroke={strokeColor}
        strokeWidth="3"
      />
      <text
        x="50"
        y="68"
        textAnchor="middle"
        fill={textColor}
        fontFamily="Orbitron, sans-serif"
        fontWeight="800"
        fontSize="40"
      >
        {label}
      </text>
    </svg>
  );
}

/** Hexagon colour swatch for Frame Creation */
export function HexSwatchIcon({
  fill,
  selected,
  className,
}: {
  fill: string;
  selected: boolean;
  className?: string;
}) {
  return (
    <svg viewBox="0 0 68 76" fill="none" className={className} aria-hidden="true">
      <path
        d="M34 4L62 20V56L34 72L6 56V20Z"
        fill={fill}
        stroke={selected ? '#EAFFF6' : '#0A0E0D'}
        strokeWidth="4.5"
      />
    </svg>
  );
}

/** Crisp inline SVG logos for Home Quick Links */
export function QuickLinkLogo({
  icon,
  className,
}: {
  icon: QuickLinkIconType;
  className?: string;
}) {
  switch (icon) {
    case 'plato':
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <path
            d="M4 5.5C4 4.67 4.67 4 5.5 4H18.5C19.33 4 20 4.67 20 5.5V15.5C20 16.33 19.33 17 18.5 17H10.5L6 20.5V17H5.5C4.67 17 4 16.33 4 15.5V5.5Z"
            stroke="#2BFF99"
            strokeWidth="1.9"
            strokeLinejoin="round"
          />
          <path
            d="M9.5 13.5V7.5H13.2C14.75 7.5 15.6 8.35 15.6 9.6C15.6 10.85 14.75 11.7 13.2 11.7H11.2V13.5H9.5ZM11.2 10.3H12.95C13.55 10.3 13.9 10.02 13.9 9.6C13.9 9.18 13.55 8.9 12.95 8.9H11.2V10.3Z"
            fill="#2BFF99"
          />
        </svg>
      );
    case 'instagram':
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <rect
            x="3.5"
            y="3.5"
            width="17"
            height="17"
            rx="4.5"
            stroke="#2BFF99"
            strokeWidth="1.9"
          />
          <circle cx="12" cy="12" r="4.1" stroke="#2BFF99" strokeWidth="1.9" />
          <circle cx="17.2" cy="6.8" r="1.2" fill="#2BFF99" />
        </svg>
      );
    case 'discord':
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <path
            d="M19.27 5.33A16.5 16.5 0 0 0 15.16 4c-.18.32-.39.75-.53 1.1a15.3 15.3 0 0 0-5.26 0c-.14-.35-.35-.78-.53-1.1a16.4 16.4 0 0 0-4.11 1.33C2.1 9.28 1.39 13.13 1.74 16.92a16.6 16.6 0 0 0 5.04 2.58c.41-.56.77-1.15 1.08-1.78-.59-.22-1.16-.5-1.7-.82.14-.11.28-.22.42-.33 3.28 1.53 6.84 1.53 10.08 0 .14.11.28.22.42.33-.54.32-1.11.6-1.7.82.31.63.67 1.22 1.08 1.78a16.6 16.6 0 0 0 5.04-2.58c.42-4.4-.72-8.21-2.23-11.59Z"
            stroke="#2BFF99"
            strokeWidth="1.75"
            strokeLinejoin="round"
          />
          <circle cx="9.1" cy="13.2" r="1.45" fill="#2BFF99" />
          <circle cx="14.9" cy="13.2" r="1.45" fill="#2BFF99" />
        </svg>
      );
    case 'leaderboard':
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <path
            d="M4 19V11H9V19M9 19V5H15V19M15 19V8.5H20V19M3 19H21"
            stroke="#2BFF99"
            strokeWidth="1.9"
            strokeLinecap="square"
            strokeLinejoin="miter"
          />
        </svg>
      );
    case 'rules':
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <path
            d="M12 3L19.5 6.2V11.6C19.5 16.2 16.3 19.8 12 21.2C7.7 19.8 4.5 16.2 4.5 11.6V6.2L12 3Z"
            stroke="#2BFF99"
            strokeWidth="1.9"
            strokeLinejoin="miter"
          />
          <path
            d="M8.8 12.1L11 14.3L15.6 9.7"
            stroke="#2BFF99"
            strokeWidth="2"
            strokeLinecap="square"
          />
        </svg>
      );
    case 'support':
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <path
            d="M5 13V11.5C5 7.63 8.13 4.5 12 4.5C15.87 4.5 19 7.63 19 11.5V13"
            stroke="#2BFF99"
            strokeWidth="1.9"
          />
          <rect x="3.5" y="12" width="3.5" height="6" stroke="#2BFF99" strokeWidth="1.8" />
          <rect x="17" y="12" width="3.5" height="6" stroke="#2BFF99" strokeWidth="1.8" />
          <path
            d="M19 18V19.2C19 20 18.3 20.5 17.4 20.5H13.5"
            stroke="#2BFF99"
            strokeWidth="1.8"
          />
        </svg>
      );
  }
}
