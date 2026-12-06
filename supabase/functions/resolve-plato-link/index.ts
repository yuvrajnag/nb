// Supabase Edge Function: resolve-plato-link
// SSRF-hardened Plato profile link validator & authorized resolver contract.
// NEVER acts as an unrestricted URL fetcher and NEVER simulates profile data.

const ALLOWED_PLATO_HOSTS = new Set([
  'platoapp.com',
  'www.platoapp.com',
  'plato.app',
  'm.platoapp.com',
]);

const PRIVATE_IP_RE =
  /^(localhost|127\.|10\.|192\.168\.|169\.254\.|172\.(1[6-9]|2\d|3[01])\.|0\.0\.0\.0|::1|fc|fd|fe80)/i;

export function validatePlatoProfileUrl(rawUrl: string): {
  valid: boolean;
  normalizedUrl?: string;
  reason?: string;
} {
  let parsed: URL;
  try {
    parsed = new URL(rawUrl.trim());
  } catch {
    return { valid: false, reason: 'Invalid URL format.' };
  }

  if (parsed.protocol !== 'https:') {
    return { valid: false, reason: 'Only HTTPS Plato links are permitted.' };
  }

  if (parsed.username || parsed.password || parsed.port) {
    return { valid: false, reason: 'Credentials and custom ports are not allowed.' };
  }

  const host = parsed.hostname.toLowerCase();
  if (PRIVATE_IP_RE.test(host) || !ALLOWED_PLATO_HOSTS.has(host)) {
    return {
      valid: false,
      reason: 'Host is not an authorized Plato profile domain (platoapp.com / plato.app).',
    };
  }

  if (parsed.pathname.length < 3 || parsed.pathname.includes('..')) {
    return { valid: false, reason: 'Incomplete Plato profile path.' };
  }

  return { valid: true, normalizedUrl: parsed.toString() };
}

// Deno Edge Runtime handler (deployed via `supabase functions deploy resolve-plato-link`)
const denoGlobal = (globalThis as unknown as {
  Deno?: {
    serve: (handler: (req: Request) => Promise<Response> | Response) => void;
    env: { get: (key: string) => string | undefined };
  };
}).Deno;

if (denoGlobal) {
  denoGlobal.serve(async (req: Request) => {
    if (req.method !== 'POST') {
      return new Response(JSON.stringify({ error: 'Method not allowed' }), {
        status: 405,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    const authHeader = req.headers.get('Authorization');
    if (!authHeader?.startsWith('Bearer ')) {
      return new Response(JSON.stringify({ error: 'Authentication required' }), {
        status: 401,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    let body: { profileUrl?: string };
    try {
      body = (await req.json()) as { profileUrl?: string };
    } catch {
      return new Response(JSON.stringify({ error: 'Invalid JSON payload' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    const check = validatePlatoProfileUrl(body.profileUrl ?? '');
    if (!check.valid) {
      return new Response(JSON.stringify({ resolved: false, error: check.reason }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    // Authorized upstream resolver URL must be explicitly configured via server secret.
    // We never scrape or invent unofficial Plato APIs.
    const resolverEndpoint = denoGlobal.env.get('AUTHORIZED_PLATO_RESOLVER_URL');
    const resolverToken = denoGlobal.env.get('AUTHORIZED_PLATO_RESOLVER_TOKEN');

    if (!resolverEndpoint || !resolverToken) {
      return new Response(
        JSON.stringify({
          resolved: false,
          mode: 'manual_verification_required',
          message:
            'Automated Plato link resolution is not configured yet. Proceed with Zeno /verify challenge or staff-assisted verification.',
        }),
        {
          status: 503,
          headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' },
        },
      );
    }

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 5000);
    try {
      const upstream = await fetch(resolverEndpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${resolverToken}`,
        },
        body: JSON.stringify({ profileUrl: check.normalizedUrl }),
        redirect: 'error',
        signal: controller.signal,
      });

      if (!upstream.ok) {
        return new Response(
          JSON.stringify({
            resolved: false,
            mode: 'manual_verification_required',
            message: 'Unable to resolve profile link right now. Use manual verification.',
          }),
          { status: 502, headers: { 'Content-Type': 'application/json' } },
        );
      }

      const data = await upstream.json();
      return new Response(JSON.stringify({ resolved: true, profile: data }), {
        status: 200,
        headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' },
      });
    } finally {
      clearTimeout(timeout);
    }
  });
}
