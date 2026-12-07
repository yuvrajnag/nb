import type { SVGProps } from 'react';

export type CmsIconName =
  | 'pencil'
  | 'home'
  | 'arena'
  | 'events'
  | 'contests'
  | 'zeno'
  | 'about'
  | 'rules'
  | 'winners'
  | 'intro'
  | 'global'
  | 'sections'
  | 'plus'
  | 'palette'
  | 'brand'
  | 'media'
  | 'history'
  | 'eye'
  | 'eyeOff'
  | 'undo'
  | 'redo'
  | 'publish'
  | 'more'
  | 'close'
  | 'arrowUp'
  | 'arrowDown'
  | 'arrowLeft'
  | 'copy'
  | 'trash'
  | 'settings'
  | 'users'
  | 'tickets'
  | 'activity'
  | 'shield'
  | 'check'
  | 'chevronDown'
  | 'expand'
  | 'shrink'
  | 'help'
  | 'link'
  | 'save'
  | 'rotate'
  | 'star';

interface CmsIconProps extends SVGProps<SVGSVGElement> {
  name: CmsIconName;
  size?: number;
}

/**
 * Crisp geometric sci-fi SVG icon set for NOVA BLAZE Visual Website Builder.
 * Uniform 1.85px stroke weight — zero Unicode emoji or mismatched system glyphs.
 */
export function CmsIcon({ name, size = 16, className, ...rest }: CmsIconProps) {
  const base = {
    width: size,
    height: size,
    viewBox: '0 0 24 24',
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: 1.85,
    strokeLinecap: 'round' as const,
    strokeLinejoin: 'round' as const,
    'aria-hidden': true,
    className,
    ...rest,
  };

  switch (name) {
    case 'pencil':
      return (
        <svg {...base}>
          <path d="M16.862 3.487a2.1 2.1 0 0 1 2.97 2.97L7.5 18.79 3 20l1.21-4.5L16.862 3.487Z" />
          <path d="m14.5 5.85 3.65 3.65" />
        </svg>
      );
    case 'home':
      return (
        <svg {...base}>
          <path d="M3 10.5 12 3l9 7.5" />
          <path d="M5.5 9.5V20h13V9.5" />
          <path d="M9.5 20v-6h5v6" />
        </svg>
      );
    case 'arena':
      return (
        <svg {...base}>
          <path d="m14.5 17.5 3 3 3-3" />
          <path d="M17.5 20.5V14l-9-9H4v4.5l9 9" />
          <path d="m20 4-6 6" />
          <path d="m4 20 4.5-4.5" />
        </svg>
      );
    case 'events':
      return (
        <svg {...base}>
          <rect x="3" y="4.5" width="18" height="16.5" rx="2" />
          <path d="M8 2.5v4M16 2.5v4M3 9.5h18" />
          <path d="M8.5 14h2.5v2.5H8.5z" fill="currentColor" stroke="none" />
        </svg>
      );
    case 'contests':
      return (
        <svg {...base}>
          <path d="M12 3 14.6 8.6 21 9.5l-4.6 4.4 1.1 6.3L12 17.2 6.5 20.2l1.1-6.3L3 9.5l6.4-.9L12 3Z" />
        </svg>
      );
    case 'zeno':
      return (
        <svg {...base}>
          <path d="M13 2 4.5 13.5h6.5L10 22l9.5-12H13l0-8Z" />
        </svg>
      );
    case 'about':
      return (
        <svg {...base}>
          <circle cx="9" cy="8" r="3.2" />
          <path d="M3 19.5c0-3 2.7-5 6-5s6 2 6 5" />
          <circle cx="17.5" cy="9.5" r="2.3" />
          <path d="M16.5 14.8c2.3.4 4.5 1.9 4.5 4.7" />
        </svg>
      );
    case 'rules':
      return (
        <svg {...base}>
          <path d="M12 2.5 19.5 5.8v5.7c0 5-3.2 8.7-7.5 10-4.3-1.3-7.5-5-7.5-10V5.8L12 2.5Z" />
          <path d="m9 12.2 2.1 2.1 4.2-4.4" />
        </svg>
      );
    case 'winners':
      return (
        <svg {...base}>
          <path d="M7 4h10v5a5 5 0 0 1-10 0V4Z" />
          <path d="M7 6H4.5v2a3 3 0 0 0 2.5 2.95M17 6h2.5v2A3 3 0 0 1 17 10.95" />
          <path d="M12 14v4M8.5 20h7" />
        </svg>
      );
    case 'intro':
      return (
        <svg {...base}>
          <polygon points="12 2.5 20 7 20 17 12 21.5 4 17 4 7" />
          <circle cx="12" cy="12" r="3" />
        </svg>
      );
    case 'global':
      return (
        <svg {...base}>
          <circle cx="12" cy="12" r="9" />
          <path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18" />
        </svg>
      );
    case 'sections':
      return (
        <svg {...base}>
          <rect x="3.5" y="4" width="17" height="4.5" rx="1" />
          <rect x="3.5" y="10.2" width="17" height="4.5" rx="1" />
          <rect x="3.5" y="16.4" width="17" height="3.6" rx="1" />
        </svg>
      );
    case 'plus':
      return (
        <svg {...base}>
          <path d="M12 5v14M5 12h14" />
        </svg>
      );
    case 'palette':
      return (
        <svg {...base}>
          <path d="M12 3a9 9 0 1 0 0 18h1.5a2.5 2.5 0 0 0 0-5H12a2 2 0 0 1 0-4h4.5A4.5 4.5 0 0 0 21 7.5 9 9 0 0 0 12 3Z" />
          <circle cx="7.5" cy="10.5" r="1" fill="currentColor" stroke="none" />
          <circle cx="10.5" cy="7.5" r="1" fill="currentColor" stroke="none" />
          <circle cx="15" cy="7.5" r="1" fill="currentColor" stroke="none" />
        </svg>
      );
    case 'brand':
      return (
        <svg {...base}>
          <path d="M12 2 15.2 8.8 22 12l-6.8 3.2L12 22l-3.2-6.8L2 12l6.8-3.2L12 2Z" />
        </svg>
      );
    case 'media':
      return (
        <svg {...base}>
          <rect x="3" y="4" width="18" height="16" rx="2" />
          <circle cx="8.5" cy="9" r="1.5" />
          <path d="m21 15.5-5-4.5-6.5 6.5L7 15l-4 4" />
        </svg>
      );
    case 'history':
      return (
        <svg {...base}>
          <path d="M3 12a9 9 0 1 0 3-6.7L3 8" />
          <path d="M3 3.5V8h4.5" />
          <path d="M12 7.5v4.8l3.2 2" />
        </svg>
      );
    case 'eye':
      return (
        <svg {...base}>
          <path d="M2 12s3.8-6.5 10-6.5S22 12 22 12s-3.8 6.5-10 6.5S2 12 2 12Z" />
          <circle cx="12" cy="12" r="2.8" />
        </svg>
      );
    case 'eyeOff':
      return (
        <svg {...base}>
          <path d="M3 3l18 18" />
          <path d="M10.6 5.6A9.8 9.8 0 0 1 12 5.5c6.2 0 10 6.5 10 6.5a17 17 0 0 1-3.4 4.1" />
          <path d="M6.3 6.3A17.2 17.2 0 0 0 2 12s3.8 6.5 10 6.5c1.5 0 2.9-.3 4.2-.9" />
        </svg>
      );
    case 'undo':
      return (
        <svg {...base}>
          <path d="M9 7H4v5" />
          <path d="M4.5 11.5A7.5 7.5 0 0 1 20 13.5a7.5 7.5 0 0 1-2.5 5.5" />
        </svg>
      );
    case 'redo':
      return (
        <svg {...base}>
          <path d="M15 7h5v5" />
          <path d="M19.5 11.5A7.5 7.5 0 0 0 4 13.5a7.5 7.5 0 0 0 2.5 5.5" />
        </svg>
      );
    case 'publish':
      return (
        <svg {...base}>
          <path d="M12 19V5" />
          <path d="m6 11 6-6 6 6" />
          <path d="M5 19h14" />
        </svg>
      );
    case 'more':
      return (
        <svg {...base}>
          <circle cx="5" cy="12" r="1.6" fill="currentColor" stroke="none" />
          <circle cx="12" cy="12" r="1.6" fill="currentColor" stroke="none" />
          <circle cx="19" cy="12" r="1.6" fill="currentColor" stroke="none" />
        </svg>
      );
    case 'close':
      return (
        <svg {...base}>
          <path d="M18 6 6 18M6 6l12 12" />
        </svg>
      );
    case 'arrowUp':
      return (
        <svg {...base}>
          <path d="M12 18V6M6.5 11.5 12 6l5.5 5.5" />
        </svg>
      );
    case 'arrowDown':
      return (
        <svg {...base}>
          <path d="M12 6v12M6.5 12.5 12 18l5.5-5.5" />
        </svg>
      );
    case 'arrowLeft':
      return (
        <svg {...base}>
          <path d="M18 12H6M11.5 6.5 6 12l5.5 5.5" />
        </svg>
      );
    case 'copy':
      return (
        <svg {...base}>
          <rect x="9" y="9" width="11" height="11" rx="1.5" />
          <path d="M5 15H4.5A1.5 1.5 0 0 1 3 13.5v-9A1.5 1.5 0 0 1 4.5 3h9A1.5 1.5 0 0 1 15 4.5V5" />
        </svg>
      );
    case 'trash':
      return (
        <svg {...base}>
          <path d="M4 7h16M9.5 4h5M6.5 7l1 13h9l1-13M10 11v5M14 11v5" />
        </svg>
      );
    case 'settings':
      return (
        <svg {...base}>
          <circle cx="12" cy="12" r="3" />
          <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09a1.65 1.65 0 0 0-1-1.51 1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09a1.65 1.65 0 0 0 1.51-1 1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33h.08a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82v.08a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1Z" />
        </svg>
      );
    case 'users':
      return (
        <svg {...base}>
          <circle cx="12" cy="8" r="3.5" />
          <path d="M5 20c0-3.5 3.1-6 7-6s7 2.5 7 6" />
        </svg>
      );
    case 'tickets':
      return (
        <svg {...base}>
          <path d="M3 8a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v2a2 2 0 0 0 0 4v2a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-2a2 2 0 0 0 0-4V8Z" />
          <path d="M10 6v12" strokeDasharray="2 2" />
        </svg>
      );
    case 'activity':
      return (
        <svg {...base}>
          <path d="M3 12h4l2.5-6 4 12 2.5-6H21" />
        </svg>
      );
    case 'shield':
      return (
        <svg {...base}>
          <path d="M12 2.5 19.5 6v6c0 4.8-3.2 8.4-7.5 9.5-4.3-1.1-7.5-4.7-7.5-9.5V6L12 2.5Z" />
        </svg>
      );
    case 'check':
      return (
        <svg {...base}>
          <path d="m5 12.5 4.5 4.5L19 7.5" />
        </svg>
      );
    case 'chevronDown':
      return (
        <svg {...base}>
          <path d="m6 9 6 6 6-6" />
        </svg>
      );
    case 'expand':
      return (
        <svg {...base}>
          <path d="M15 4h5v5M9 20H4v-5M20 4l-6 6M4 20l6-6" />
        </svg>
      );
    case 'shrink':
      return (
        <svg {...base}>
          <path d="M4 14h6v6M20 10h-6V4M14 10l6-6M10 14l-6 6" />
        </svg>
      );
    case 'help':
      return (
        <svg {...base}>
          <circle cx="12" cy="12" r="9" />
          <path d="M9.5 9.2a2.6 2.6 0 0 1 5 .8c0 1.8-2.5 2.2-2.5 3.6" />
          <circle cx="12" cy="17.2" r="0.9" fill="currentColor" stroke="none" />
        </svg>
      );
    case 'link':
      return (
        <svg {...base}>
          <path d="M10 14 20 4M15 4h5v5" />
          <path d="M18 13v5a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h5" />
        </svg>
      );
    case 'save':
      return (
        <svg {...base}>
          <path d="M5 4h11l3 3v13H5V4Z" />
          <path d="M8 4v5h7V4M8 20v-6h8v6" />
        </svg>
      );
    case 'rotate':
      return (
        <svg {...base}>
          <path d="M20 12a8 8 0 1 1-2.3-5.7L20 8.5" />
          <path d="M20 3.5v5h-5" />
        </svg>
      );
    case 'star':
      return (
        <svg {...base}>
          <path d="m12 3.5 2.6 5.4 6 .8-4.3 4.2 1 6-5.3-2.8-5.3 2.8 1-6-4.3-4.2 6-.8L12 3.5Z" />
        </svg>
      );
  }
}
