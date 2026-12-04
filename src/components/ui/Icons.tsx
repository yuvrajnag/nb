import { useId } from 'react';
import type {
  EventCategory,
  EventEmblemType,
  FrameStyleId,
  QuickLinkIconType,
} from '../../types/arena';

interface IconSizeProps {
  className?: string;
}

/** Official Nova Blaze winged-spire emblem geometry (viewBox 0 0 1024 1024, evenodd) */
export const NOVA_BLAZE_CREST_PATHS = {
  arcTopLeft:
    'M470 181 C380 188 262 275 193 383 C210 394 228 405 248 414 C250 412 256 413 258 414 C262 322 355 222 470 181 Z M456 188 C380 212 288 292 238 393 L233 390 C275 295 365 214 456 188 Z',
  wingUpperLeft:
    'M81 223 C84 305 136 356 194 391 C270 440 330 440 390 478 C432 506 452 546 450 590 C448 630 428 655 403 673 C416 648 418 628 413 600 C402 548 355 522 290 506 C190 480 118 405 78 335 C52 285 58 250 81 223 Z M84 270 C92 345 168 425 255 458 C330 485 385 500 418 545 C432 565 437 590 432 618 C446 570 425 525 385 500 C335 468 270 460 215 428 C140 385 95 335 84 270 Z',
  wingMiddleLeft:
    'M99 436 C140 490 192 524 262 536 C305 546 340 556 367 576 C325 568 300 598 299 632 C299 668 322 690 350 721 L505 893 L494 905 L357 762 C320 722 290 695 262 668 C232 630 190 590 160 552 C125 510 104 475 99 436 Z M112 462 C132 505 185 555 228 585 C238 592 240 605 242 618 C247 640 258 655 272 668 C259 645 252 620 250 592 L262 580 C285 566 315 563 345 568 C310 553 275 550 245 560 L229 573 C185 545 142 505 112 462 Z',
  bladeLowerLeft:
    'M152 579 C170 604 198 622 226 633 C275 672 325 712 350 750 C378 795 380 835 363 874 C365 835 350 803 324 772 C290 735 255 715 222 688 C185 658 160 620 152 579 Z',
  arcTopRight:
    'M 553 181 C 643 188 761 275 830 383 C 813 394 795 405 775 414 C 773 412 767 413 765 414 C 761 322 668 222 553 181 Z M 567 188 C 643 212 735 292 785 393 L 790 390 C 748 295 658 214 567 188 Z',
  wingUpperRight:
    'M 942 223 C 939 305 887 356 829 391 C 753 440 693 440 633 478 C 591 506 571 546 573 590 C 575 630 595 655 620 673 C 607 648 605 628 610 600 C 621 548 668 522 733 506 C 833 480 905 405 945 335 C 971 285 965 250 942 223 Z M 939 270 C 931 345 855 425 768 458 C 693 485 638 500 605 545 C 591 565 586 590 591 618 C 577 570 598 525 638 500 C 688 468 753 460 808 428 C 883 385 928 335 939 270 Z',
  wingMiddleRight:
    'M 924 436 C 883 490 831 524 761 536 C 718 546 683 556 656 576 C 698 568 723 598 724 632 C 724 668 701 690 673 721 L 518 893 L 529 905 L 666 762 C 703 722 733 695 761 668 C 791 630 833 590 863 552 C 898 510 919 475 924 436 Z M 911 462 C 891 505 838 555 795 585 C 785 592 783 605 781 618 C 776 640 765 655 751 668 C 764 645 771 620 773 592 L 761 580 C 738 566 708 563 678 568 C 713 553 748 550 778 560 L 794 573 C 838 545 881 505 911 462 Z',
  bladeLowerRight:
    'M 871 579 C 853 604 825 622 797 633 C 748 672 698 712 673 750 C 645 795 643 835 660 874 C 658 835 673 803 699 772 C 733 735 768 715 801 688 C 838 658 863 620 871 579 Z',
  spire:
    'M511.5 11 L555 182 C575 280 598 340 656 365 C598 385 550 460 550 555 C550 630 578 672 628 692 C578 715 556 775 543 830 L511.5 997 L480 830 C467 775 445 715 395 692 C445 672 473 630 473 555 C473 460 425 385 367 365 C425 340 448 280 468 182 Z M511.5 262 C515 320 540 362 590 373 C540 384 515 425 511.5 482 C508 425 483 384 433 373 C483 362 508 320 511.5 262 Z M511.5 335 C515 360 524 370 548 373 C524 376 515 386 511.5 413 C508 386 499 376 475 373 C499 370 508 360 511.5 335 Z M511.5 626 C515 662 533 689 575 696 C533 703 515 728 511.5 770 C508 728 490 703 448 696 C490 689 508 662 511.5 626 Z M511.5 668 C514 685 520 693 537 696 C520 699 514 707 511.5 724 C509 707 503 699 486 696 C503 693 509 685 511.5 668 Z M511.5 75 C513 135 515 200 511.5 250 C508 200 510 135 511.5 75 Z M511.5 494 C516 530 516 580 511.5 614 C507 580 507 530 511.5 494 Z M511.5 782 C515 835 514 900 511.5 950 C509 900 508 835 511.5 782 Z',
} as const;

export type NovaBlazeCrestVariant = 'metallic' | 'compact' | 'etched';

/** Reusable group of official Nova Blaze crest paths for embedding inside larger SVGs */
export function NovaBlazeCrestGroup({
  spireFill,
  wingFill,
  arcFill,
  bladeFill,
  coreGlow = false,
  coreGlowId,
}: {
  spireFill: string;
  wingFill: string;
  arcFill?: string;
  bladeFill?: string;
  coreGlow?: boolean;
  coreGlowId?: string;
}) {
  const resolvedArc = arcFill ?? wingFill;
  const resolvedBlade = bladeFill ?? wingFill;
  return (
    <g fillRule="evenodd">
      <path d={NOVA_BLAZE_CREST_PATHS.arcTopLeft} fill={resolvedArc} />
      <path d={NOVA_BLAZE_CREST_PATHS.arcTopRight} fill={resolvedArc} />
      <path d={NOVA_BLAZE_CREST_PATHS.wingUpperLeft} fill={wingFill} />
      <path d={NOVA_BLAZE_CREST_PATHS.wingUpperRight} fill={wingFill} />
      <path d={NOVA_BLAZE_CREST_PATHS.wingMiddleLeft} fill={resolvedBlade} />
      <path d={NOVA_BLAZE_CREST_PATHS.wingMiddleRight} fill={resolvedBlade} />
      <path d={NOVA_BLAZE_CREST_PATHS.bladeLowerLeft} fill={resolvedBlade} />
      <path d={NOVA_BLAZE_CREST_PATHS.bladeLowerRight} fill={resolvedBlade} />
      <path d={NOVA_BLAZE_CREST_PATHS.spire} fill={spireFill} />
      {coreGlow && coreGlowId && (
        <>
          <circle cx="511.5" cy="373" r="46" fill={`url(#${coreGlowId})`} />
          <circle cx="511.5" cy="696" r="32" fill={`url(#${coreGlowId})`} />
        </>
      )}
    </g>
  );
}

/** Official Nova Blaze winged-spire crest rendered in the Zeno 2.0 palette */
export function NovaBlazeCrest({
  className,
  variant = 'metallic',
  framed = false,
}: IconSizeProps & {
  variant?: NovaBlazeCrestVariant;
  framed?: boolean;
}) {
  const uid = useId().replace(/:/g, '');
  const spireGrad = `nb-spire-${uid}`;
  const wingGrad = `nb-wing-${uid}`;
  const arcGrad = `nb-arc-${uid}`;
  const bladeGrad = `nb-blade-${uid}`;
  const coreGrad = `nb-core-${uid}`;
  const auraGrad = `nb-aura-${uid}`;

  if (variant === 'etched') {
    return (
      <svg
        viewBox="0 0 1024 1024"
        fill="none"
        className={className}
        aria-hidden="true"
      >
        <defs>
          <linearGradient id={spireGrad} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#C4C9FB" stopOpacity="0.85" />
            <stop offset="0.52" stopColor="#3474F7" stopOpacity="0.65" />
            <stop offset="1" stopColor="#2526A3" stopOpacity="0.35" />
          </linearGradient>
          <linearGradient id={wingGrad} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#74AEF8" stopOpacity="0.6" />
            <stop offset="0.55" stopColor="#3474F7" stopOpacity="0.45" />
            <stop offset="1" stopColor="#4E4BDD" stopOpacity="0.25" />
          </linearGradient>
        </defs>
        <NovaBlazeCrestGroup
          spireFill={`url(#${spireGrad})`}
          wingFill={`url(#${wingGrad})`}
          arcFill={`url(#${wingGrad})`}
          bladeFill={`url(#${wingGrad})`}
        />
      </svg>
    );
  }

  return (
    <svg
      viewBox="0 0 1024 1024"
      fill="none"
      className={className}
      aria-hidden="true"
    >
      <defs>
        <radialGradient id={auraGrad} cx="50%" cy="48%" r="48%">
          <stop offset="0" stopColor="#3474F7" stopOpacity={framed ? '0.32' : '0.22'} />
          <stop offset="0.55" stopColor="#4E4BDD" stopOpacity={framed ? '0.12' : '0.07'} />
          <stop offset="1" stopColor="#010615" stopOpacity="0" />
        </radialGradient>
        <radialGradient id={coreGrad} cx="50%" cy="50%" r="50%">
          <stop offset="0" stopColor="#F4F6FF" stopOpacity="0.95" />
          <stop offset="0.38" stopColor="#74AEF8" stopOpacity="0.6" />
          <stop offset="1" stopColor="#3474F7" stopOpacity="0" />
        </radialGradient>
        <linearGradient id={spireGrad} x1="511.5" y1="11" x2="511.5" y2="997" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#F4F6FF" />
          <stop offset="0.22" stopColor="#C4C9FB" />
          <stop offset="0.48" stopColor="#74AEF8" />
          <stop offset="0.74" stopColor="#3474F7" />
          <stop offset="1" stopColor="#2144D2" />
        </linearGradient>
        <linearGradient id={wingGrad} x1="80" y1="220" x2="940" y2="720" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#F4F6FF" />
          <stop offset="0.2" stopColor="#C4C9FB" />
          <stop offset="0.5" stopColor="#3474F7" />
          <stop offset="0.8" stopColor="#C4C9FB" />
          <stop offset="1" stopColor="#F4F6FF" />
        </linearGradient>
        <linearGradient id={arcGrad} x1="193" y1="181" x2="830" y2="414" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#74AEF8" />
          <stop offset="0.5" stopColor="#4E4BDD" />
          <stop offset="1" stopColor="#74AEF8" />
        </linearGradient>
        <linearGradient id={bladeGrad} x1="512" y1="436" x2="512" y2="905" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#74AEF8" />
          <stop offset="0.48" stopColor="#3474F7" />
          <stop offset="1" stopColor="#2526A3" />
        </linearGradient>
      </defs>

      <circle cx="512" cy="504" r="468" fill={`url(#${auraGrad})`} />

      {framed && (
        <>
          <circle
            cx="512"
            cy="512"
            r="486"
            stroke="#3474F7"
            strokeOpacity="0.26"
            strokeWidth="8"
            strokeDasharray="64 32"
          />
          <circle
            cx="512"
            cy="512"
            r="436"
            stroke="#4E4BDD"
            strokeOpacity="0.34"
            strokeWidth="5"
          />
        </>
      )}

      <NovaBlazeCrestGroup
        spireFill={`url(#${spireGrad})`}
        wingFill={`url(#${wingGrad})`}
        arcFill={`url(#${arcGrad})`}
        bladeFill={`url(#${bladeGrad})`}
        coreGlow={variant !== 'compact'}
        coreGlowId={coreGrad}
      />
    </svg>
  );
}

/** Brand Navbar Logo — Official Nova Blaze Crest */
export function BrandHexLogo({ className }: IconSizeProps) {
  return <NovaBlazeCrest variant="compact" className={className} />;
}

/** Players count silhouette icon (Phone header) */
export function PlayersIcon({ className }: IconSizeProps) {
  return (
    <svg viewBox="0 0 40 42" fill="none" className={className} aria-hidden="true">
      <circle cx="20" cy="12" r="9" fill="#3474F7" />
      <path d="M4 38C4 20 36 20 36 38Z" fill="#3474F7" />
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
        stroke="#3474F7"
        strokeWidth="3.2"
        strokeLinecap="square"
      />
    </svg>
  );
}

/** Official Nova Blaze crest emblem (Events / Hero fallback) */
export function BoltEmblem({ className }: IconSizeProps) {
  return <NovaBlazeCrest variant="metallic" className={className} />;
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
      <circle r="62" stroke="#3474F7" strokeWidth="2" strokeOpacity="0.6" />
      <circle r="40" stroke="#3474F7" strokeWidth="2" strokeOpacity="0.6" />
      <path
        d="M-84 0H-26M26 0H84M0 -76V-26M0 26V76"
        stroke="#3474F7"
        strokeWidth="2.5"
      />
      <circle r="7" fill="#F4F6FF" />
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
          stroke="#3474F7"
          strokeWidth="3"
          strokeOpacity="0.6"
        />
        <path
          d="M46 -60L97 0L46 60L-5 0Z"
          stroke="#3474F7"
          strokeWidth="3"
        />
        <path d="M0 -16L14 0L0 16L-14 0Z" fill="#F4F6FF" />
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
        <g transform="translate(61 63) scale(0.5)" stroke="#3474F7" strokeWidth="3">
          <path d="M-46 -60L5 0L-46 60L-97 0Z" strokeOpacity="0.6" />
          <path d="M46 -60L97 0L46 60L-5 0Z" />
          <path d="M0 -16L14 0L0 16L-14 0Z" fill="#F4F6FF" stroke="none" />
        </g>
        <g transform="translate(109 63) scale(0.45)" stroke="#3474F7" strokeWidth="2">
          <circle r="62" strokeOpacity="0.6" />
          <circle r="40" strokeOpacity="0.6" />
          <path d="M-84 0H-26M26 0H84M0 -76V-26M0 26V76" strokeWidth="2.5" />
          <circle r="7" fill="#F4F6FF" stroke="none" />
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

/** Official Nova Blaze Crest Badge for About Us & Zeno About sections */
export function AboutHexBadge({
  doubleRing = false,
  className,
}: {
  doubleRing?: boolean;
  className?: string;
}) {
  return (
    <NovaBlazeCrest
      variant="metallic"
      framed={doubleRing}
      className={className}
    />
  );
}

/** Square avatar with configurable frame style (SOLID, DOUBLE, TECH) and colour */
export function SquareAvatar({
  alt,
  frameStyle = 'SOLID',
  frameColor = '#3474F7',
  avatarColor = '#3474F7',
  bgColor = '#151B6D',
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
  frameColor = '#3474F7',
  avatarColor = '#3474F7',
  bgColor = '#151B6D',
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
        fill="#151B6D"
        stroke="#3474F7"
        strokeWidth="2.5"
      />
      <rect x="47" y="73" width="66" height="19" fill="#3474F7" />
      <rect x="53" y="97" width="23" height="37" fill="#3474F7" />
      <rect x="84" y="97" width="23" height="37" fill="#3474F7" />
      <path
        d="M80 72C50 70 50 38 67 42C74 45 78 60 80 72C82 60 86 45 93 42C110 38 110 70 80 72"
        stroke="#F4F6FF"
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
  fillColor = '#151B6D',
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
        stroke={selected ? '#F4F6FF' : '#010615'}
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
            stroke="#3474F7"
            strokeWidth="1.9"
            strokeLinejoin="round"
          />
          <path
            d="M9.5 13.5V7.5H13.2C14.75 7.5 15.6 8.35 15.6 9.6C15.6 10.85 14.75 11.7 13.2 11.7H11.2V13.5H9.5ZM11.2 10.3H12.95C13.55 10.3 13.9 10.02 13.9 9.6C13.9 9.18 13.55 8.9 12.95 8.9H11.2V10.3Z"
            fill="#3474F7"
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
            stroke="#3474F7"
            strokeWidth="1.9"
          />
          <circle cx="12" cy="12" r="4.1" stroke="#3474F7" strokeWidth="1.9" />
          <circle cx="17.2" cy="6.8" r="1.2" fill="#3474F7" />
        </svg>
      );
    case 'discord':
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <path
            d="M19.27 5.33A16.5 16.5 0 0 0 15.16 4c-.18.32-.39.75-.53 1.1a15.3 15.3 0 0 0-5.26 0c-.14-.35-.35-.78-.53-1.1a16.4 16.4 0 0 0-4.11 1.33C2.1 9.28 1.39 13.13 1.74 16.92a16.6 16.6 0 0 0 5.04 2.58c.41-.56.77-1.15 1.08-1.78-.59-.22-1.16-.5-1.7-.82.14-.11.28-.22.42-.33 3.28 1.53 6.84 1.53 10.08 0 .14.11.28.22.42.33-.54.32-1.11.6-1.7.82.31.63.67 1.22 1.08 1.78a16.6 16.6 0 0 0 5.04-2.58c.42-4.4-.72-8.21-2.23-11.59Z"
            stroke="#3474F7"
            strokeWidth="1.75"
            strokeLinejoin="round"
          />
          <circle cx="9.1" cy="13.2" r="1.45" fill="#3474F7" />
          <circle cx="14.9" cy="13.2" r="1.45" fill="#3474F7" />
        </svg>
      );
    case 'youtube':
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <rect
            x="2.5"
            y="5"
            width="19"
            height="14"
            rx="3.5"
            stroke="#3474F7"
            strokeWidth="1.9"
          />
          <path d="M10 9.2L15.4 12L10 14.8V9.2Z" fill="#3474F7" />
        </svg>
      );
    case 'leaderboard':
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <path
            d="M4 19V11H9V19M9 19V5H15V19M15 19V8.5H20V19M3 19H21"
            stroke="#3474F7"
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
            stroke="#3474F7"
            strokeWidth="1.9"
            strokeLinejoin="miter"
          />
          <path
            d="M8.8 12.1L11 14.3L15.6 9.7"
            stroke="#3474F7"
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
            stroke="#3474F7"
            strokeWidth="1.9"
          />
          <rect x="3.5" y="12" width="3.5" height="6" stroke="#3474F7" strokeWidth="1.8" />
          <rect x="17" y="12" width="3.5" height="6" stroke="#3474F7" strokeWidth="1.8" />
          <path
            d="M19 18V19.2C19 20 18.3 20.5 17.4 20.5H13.5"
            stroke="#3474F7"
            strokeWidth="1.8"
          />
        </svg>
      );
  }
}

/** Crisp inline category badge icons overlaid at bottom-right of Event Cards */
export function EventCategoryIcon({
  category,
  className,
}: {
  category: EventCategory;
  className?: string;
}) {
  switch (category) {
    case 'bday':
      // Precision birthday cake with lit candle
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <path
            d="M12 2.5C13.3 4.2 13.6 5.5 12 6.8C10.4 5.5 10.7 4.2 12 2.5Z"
            fill="#F4F6FF"
          />
          <path d="M12 7V10" stroke="#74AEF8" strokeWidth="2" strokeLinecap="square" />
          <rect
            x="4"
            y="10"
            width="16"
            height="10.5"
            stroke="#74AEF8"
            strokeWidth="1.9"
          />
          <path
            d="M4 14.2C6 15.6 8 15.6 10 14.2C11.3 13.3 12.7 13.3 14 14.2C16 15.6 18 15.6 20 14.2"
            stroke="#C4C9FB"
            strokeWidth="1.7"
          />
          <path d="M2.5 20.5H21.5" stroke="#3474F7" strokeWidth="2" strokeLinecap="square" />
        </svg>
      );
    case 'themed':
      // Celestial star-crest emblem for Themed Tours
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <path
            d="M12 2.5L14.8 8.8L21.5 12L14.8 15.2L12 21.5L9.2 15.2L2.5 12L9.2 8.8L12 2.5Z"
            stroke="#C4C9FB"
            strokeWidth="1.8"
            strokeLinejoin="miter"
          />
          <path
            d="M12 7.5L13.5 10.5L16.5 12L13.5 13.5L12 16.5L10.5 13.5L7.5 12L10.5 10.5L12 7.5Z"
            fill="#74AEF8"
          />
        </svg>
      );
    case 'giveaway':
      // Precision gift box with ribbon bow for Giveaways
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <rect x="3.5" y="9" width="17" height="4" stroke="#74AEF8" strokeWidth="1.8" />
          <rect x="5" y="13" width="14" height="7.5" stroke="#3474F7" strokeWidth="1.8" />
          <path d="M12 9V20.5" stroke="#C4C9FB" strokeWidth="1.8" />
          <path
            d="M12 9C9 9 6.5 7.8 6.8 5.8C7.1 4.1 9.5 4.2 12 9ZM12 9C15 9 17.5 7.8 17.2 5.8C16.9 4.1 14.5 4.2 12 9Z"
            stroke="#F4F6FF"
            strokeWidth="1.7"
            strokeLinejoin="round"
          />
        </svg>
      );
    case 'contest':
      // Creative showcase frame + spark star for Contests
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <path
            d="M4 4H17L20 7V20H7L4 17V4Z"
            stroke="#74AEF8"
            strokeWidth="1.8"
          />
          <path
            d="M12 7.2L13.4 10.6L16.8 12L13.4 13.4L12 16.8L10.6 13.4L7.2 12L10.6 10.6L12 7.2Z"
            fill="#C4C9FB"
          />
        </svg>
      );
    case 'tournament':
      // Championship trophy cup for Tournaments
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <path
            d="M7 4H17V10.2C17 13.1 14.8 15.2 12 15.2C9.2 15.2 7 13.1 7 10.2V4Z"
            stroke="#74AEF8"
            strokeWidth="1.8"
          />
          <path
            d="M7 6.2H4.2V8.8C4.2 10.5 5.3 11.7 7 11.9M17 6.2H19.8V8.8C19.8 10.5 18.7 11.7 17 11.9"
            stroke="#3474F7"
            strokeWidth="1.8"
          />
          <path d="M12 15.2V19.5M8.2 20H15.8" stroke="#C4C9FB" strokeWidth="1.9" strokeLinecap="square" />
        </svg>
      );
  }
}
