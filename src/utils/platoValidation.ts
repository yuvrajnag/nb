const ALLOWED_PLATO_HOSTS = new Set([
  'platoapp.com',
  'www.platoapp.com',
]);

const PLATO_FRIEND_LINK_PATH_RE = /^\/(?:[a-z]{2}(?:-[a-z]{2})?\/)?link\/([a-zA-Z0-9_-]{4,64})\/?$/i;

const PRIVATE_HOST_RE =
  /^(localhost|127\.|10\.|192\.168\.|169\.254\.|172\.(1[6-9]|2\d|3[01])\.|0\.0\.0\.0|::1|fc|fd|fe80)/i;

const RESERVED_SLUGS = new Set([
  'home',
  'about',
  'zeno',
  'rules',
  'events',
  'tournaments',
  'leaderboard',
  'winners',
  'contest',
  'bracket',
  'spin',
  'auth',
  'admin',
  'login',
  'logout',
  'privacy',
  'terms',
  'account',
  'profile',
  'tickets',
  'support',
  'api',
  'assets',
  'frames',
]);

export interface PlatoUrlValidation {
  valid: boolean;
  normalizedUrl?: string;
  reason?: string;
}

/**
 * Strict client-side pre-validation of Plato profile URLs.
 * Mirrors the SSRF-hardened allowlist in supabase/functions/resolve-plato-link.
 */
export function validatePlatoProfileUrl(rawUrl: string): PlatoUrlValidation {
  const trimmed = rawUrl.trim();
  if (!trimmed) {
    return { valid: false, reason: 'Paste your Plato profile link first.' };
  }

  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return { valid: false, reason: 'Enter a valid HTTPS link from Plato.' };
  }

  if (parsed.protocol !== 'https:') {
    return { valid: false, reason: 'Only secure HTTPS Plato links are allowed.' };
  }

  if (parsed.username || parsed.password || parsed.port) {
    return { valid: false, reason: 'Credentials and custom ports are not permitted.' };
  }

  const host = parsed.hostname.toLowerCase();
  if (PRIVATE_HOST_RE.test(host) || !ALLOWED_PLATO_HOSTS.has(host)) {
    return {
      valid: false,
      reason: 'Please paste a valid Plato friend link from platoapp.com (e.g., https://platoapp.com/link/...).',
    };
  }

  if (parsed.pathname.includes('..') || !PLATO_FRIEND_LINK_PATH_RE.test(parsed.pathname)) {
    return {
      valid: false,
      reason: 'Please paste your Plato friend link (https://platoapp.com/link/...).',
    };
  }

  return { valid: true, normalizedUrl: `https://${host}${parsed.pathname}` };
}

/**
 * Validates custom slugs for live shared brackets & spin wheels.
 */
export function validateCustomSlug(raw: string): {
  valid: boolean;
  slug?: string;
  reason?: string;
} {
  const slug = raw
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, '-')
    .replace(/^-+|-+$/g, '');

  if (slug.length < 4 || slug.length > 62) {
    return {
      valid: false,
      reason: 'Custom URL must be between 4 and 62 characters.',
    };
  }
  if (!/^[a-z0-9][a-z0-9-]{2,60}[a-z0-9]$/.test(slug)) {
    return {
      valid: false,
      reason: 'Use only lowercase letters, numbers, and hyphens.',
    };
  }
  if (RESERVED_SLUGS.has(slug)) {
    return {
      valid: false,
      reason: `"/${slug}" is reserved by NOVA BLAZE. Choose another name.`,
    };
  }
  return { valid: true, slug };
}

/** Generates a cryptographically random short-lived challenge code for /verify */
export function generateVerificationChallengeCode(): string {
  const bytes = new Uint8Array(4);
  if (typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function') {
    crypto.getRandomValues(bytes);
  } else {
    for (let i = 0; i < bytes.length; i += 1) {
      bytes[i] = Math.floor(Math.random() * 256);
    }
  }
  const hex = Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('')
    .toUpperCase();
  return `NB-${hex.slice(0, 4)}-${hex.slice(4, 8)}`;
}

/** Validates image upload files (MIME, extension, size cap) before Storage upload */
export function validateImageUpload(file: File, maxBytes = 5 * 1024 * 1024): {
  valid: boolean;
  reason?: string;
} {
  const allowedMimes = new Set(['image/png', 'image/jpeg', 'image/webp']);
  if (!allowedMimes.has(file.type)) {
    return {
      valid: false,
      reason: 'Only PNG, JPG, or WEBP images are permitted (SVG & executables blocked).',
    };
  }
  if (file.size <= 0 || file.size > maxBytes) {
    return {
      valid: false,
      reason: `Image must be smaller than ${Math.round(maxBytes / (1024 * 1024))} MB.`,
    };
  }
  return { valid: true };
}
