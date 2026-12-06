// Supabase Edge Function: resolve-plato-link
// Real SSRF-hardened Plato friend-link resolver verified against https://platoapp.com/link/<token>.
// Extracts public OpenGraph metadata (<title>Friend Request</title>, <meta name="description" content="<handle> sent you a friend request">, og:image)
// and links the caller's NOVA BLAZE profile as LINKED (ordinary MEMBER) — NEVER falsely marking VERIFIED.

const ALLOWED_PLATO_HOSTS = new Set(['platoapp.com', 'www.platoapp.com']);
const ALLOWED_AVATAR_HOSTS = new Set([
  'plato-mediaservice-prod.platocdn.com',
  'platocdn.com',
  'platoapp.com',
]);
const FRIEND_PATH_RE = /^\/(?:[a-z]{2}\/)?link\/[a-zA-Z0-9_-]{6,40}$/;
const PRIVATE_IP_RE =
  /^(localhost|127\.|10\.|192\.168\.|169\.254\.|172\.(1[6-9]|2\d|3[01])\.|0\.0\.0\.0|::1|fc|fd|fe80)/i;

const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

export function validatePlatoFriendUrl(rawUrl: string): {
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
    return { valid: false, reason: 'Only HTTPS Plato friend links are permitted.' };
  }
  if (parsed.username || parsed.password || parsed.port) {
    return { valid: false, reason: 'Credentials and custom ports are not allowed.' };
  }

  const host = parsed.hostname.toLowerCase();
  if (PRIVATE_IP_RE.test(host) || !ALLOWED_PLATO_HOSTS.has(host)) {
    return { valid: false, reason: 'Only official platoapp.com friend links are accepted.' };
  }

  if (!FRIEND_PATH_RE.test(parsed.pathname)) {
    return {
      valid: false,
      reason: 'Link must be a Plato friend link (https://platoapp.com/link/...).',
    };
  }

  return { valid: true, normalizedUrl: `https://${host}${parsed.pathname}` };
}

export function parsePlatoFriendMetadata(html: string): {
  valid: boolean;
  platoHandle?: string;
  avatarUrl?: string | null;
  reason?: string;
} {
  const titleMatch = html.match(/<title[^>]*>\s*([^<]+?)\s*<\/title>/i);
  const title = titleMatch?.[1]?.trim() ?? '';
  if (!/friend request/i.test(title)) {
    return { valid: false, reason: 'Link is not a Plato friend-request link.' };
  }

  const descMatch = html.match(
    /<meta[^>]+name=["']description["'][^>]+content=["']([^"']+)["']|<meta[^>]+content=["']([^"']+)["'][^>]+name=["']description["']/i,
  );
  const description = (descMatch?.[1] ?? descMatch?.[2] ?? '').trim();
  const handleMatch = description.match(/^(.+?)\s+sent you a friend request$/i);
  const platoHandle = handleMatch?.[1]?.trim();

  if (!platoHandle || platoHandle.length < 2 || platoHandle.length > 32) {
    return { valid: false, reason: 'Could not extract a valid Plato handle from link metadata.' };
  }

  const imgMatch = html.match(
    /<meta[^>]+property=["']og:image["'][^>]+content=["']([^"']+)["']|<meta[^>]+content=["']([^"']+)["'][^>]+property=["']og:image["']/i,
  );
  let avatarUrl: string | null = null;
  const candidateImg = (imgMatch?.[1] ?? imgMatch?.[2] ?? '').trim();
  if (candidateImg) {
    try {
      const imgParsed = new URL(candidateImg);
      const imgHost = imgParsed.hostname.toLowerCase();
      if (
        imgParsed.protocol === 'https:' &&
        (ALLOWED_AVATAR_HOSTS.has(imgHost) || imgHost.endsWith('.platocdn.com'))
      ) {
        avatarUrl = imgParsed.toString();
      }
    } catch {
      avatarUrl = null;
    }
  }

  return { valid: true, platoHandle, avatarUrl };
}

async function fetchPlatoFriendHtml(startUrl: string): Promise<{ status: number; html?: string }> {
  let currentUrl = startUrl;
  for (let hop = 0; hop < 3; hop += 1) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 5000);
    try {
      const res = await fetch(currentUrl, {
        method: 'GET',
        redirect: 'manual',
        headers: {
          'User-Agent': 'Mozilla/5.0 (compatible; NovaBlazeResolver/1.0)',
          Accept: 'text/html',
        },
        signal: controller.signal,
      });

      if (res.status >= 300 && res.status < 400) {
        const loc = res.headers.get('location');
        if (!loc) return { status: 400 };
        const nextUrl = new URL(loc, currentUrl).toString();
        const nextCheck = validatePlatoFriendUrl(nextUrl);
        if (!nextCheck.valid || !nextCheck.normalizedUrl) {
          return { status: 400 };
        }
        currentUrl = nextCheck.normalizedUrl;
        continue;
      }

      if (res.status !== 200) {
        return { status: res.status };
      }

      // Cap read to 64 KB to prevent resource exhaustion
      const reader = res.body?.getReader();
      if (!reader) return { status: 502 };
      const chunks: Uint8Array[] = [];
      let total = 0;
      while (total < 65536) {
        const { done, value } = await reader.read();
        if (done || !value) break;
        chunks.push(value);
        total += value.byteLength;
      }
      await reader.cancel().catch(() => undefined);
      const merged = new Uint8Array(total);
      let offset = 0;
      for (const c of chunks) {
        merged.set(c, offset);
        offset += c.byteLength;
      }
      const html = new TextDecoder('utf-8').decode(merged);
      return { status: 200, html };
    } finally {
      clearTimeout(timer);
    }
  }
  return { status: 400 };
}

const denoGlobal = (globalThis as unknown as {
  Deno?: {
    serve: (handler: (req: Request) => Promise<Response> | Response) => void;
    env: { get: (key: string) => string | undefined };
  };
}).Deno;

if (denoGlobal) {
  denoGlobal.serve(async (req: Request) => {
    if (req.method === 'OPTIONS') {
      return new Response('ok', { headers: CORS_HEADERS });
    }
    if (req.method !== 'POST') {
      return new Response(JSON.stringify({ error: 'Method not allowed' }), {
        status: 405,
        headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' },
      });
    }

    const authHeader = req.headers.get('Authorization');
    if (!authHeader?.startsWith('Bearer ')) {
      return new Response(JSON.stringify({ error: 'Authentication required' }), {
        status: 401,
        headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' },
      });
    }

    let body: { profileUrl?: string; mode?: 'connect' | 'refresh' };
    try {
      body = (await req.json()) as { profileUrl?: string; mode?: 'connect' | 'refresh' };
    } catch {
      return new Response(JSON.stringify({ error: 'Invalid request payload' }), {
        status: 400,
        headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' },
      });
    }

    const check = validatePlatoFriendUrl(body.profileUrl ?? '');
    if (!check.valid || !check.normalizedUrl) {
      return new Response(
        JSON.stringify({
          resolved: false,
          error: 'This Plato link has expired or is invalid. Please generate a new friend link and try again.',
        }),
        { status: 400, headers: { ...CORS_HEADERS, 'Content-Type': 'application/json', 'Cache-Control': 'no-store' } },
      );
    }

    const fetched = await fetchPlatoFriendHtml(check.normalizedUrl);
    if (fetched.status !== 200 || !fetched.html) {
      return new Response(
        JSON.stringify({
          resolved: false,
          error: 'This Plato link has expired or is invalid. Please generate a new friend link and try again.',
        }),
        { status: 404, headers: { ...CORS_HEADERS, 'Content-Type': 'application/json', 'Cache-Control': 'no-store' } },
      );
    }

    const parsed = parsePlatoFriendMetadata(fetched.html);
    if (!parsed.valid || !parsed.platoHandle) {
      return new Response(
        JSON.stringify({
          resolved: false,
          error: 'This Plato link has expired or is invalid. Please generate a new friend link and try again.',
        }),
        { status: 422, headers: { ...CORS_HEADERS, 'Content-Type': 'application/json', 'Cache-Control': 'no-store' } },
      );
    }

    const supabaseUrl = denoGlobal.env.get('SUPABASE_URL');
    const serviceRoleKey = denoGlobal.env.get('SUPABASE_SERVICE_ROLE_KEY');
    if (!supabaseUrl || !serviceRoleKey) {
      return new Response(
        JSON.stringify({ resolved: false, error: 'Unable to connect your Plato profile right now. Please try again later.' }),
        { status: 503, headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' } },
      );
    }

    // Verify caller JWT via Supabase Auth API
    const userRes = await fetch(`${supabaseUrl}/auth/v1/user`, {
      headers: { Authorization: authHeader, apikey: serviceRoleKey },
    });
    if (!userRes.ok) {
      return new Response(JSON.stringify({ error: 'Invalid or expired session' }), {
        status: 401,
        headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' },
      });
    }
    const authUser = (await userRes.json()) as { id: string };
    const uid = authUser.id;
    const handleNorm = parsed.platoHandle.toLowerCase();

    const adminHeaders = {
      apikey: serviceRoleKey,
      Authorization: `Bearer ${serviceRoleKey}`,
      'Content-Type': 'application/json',
      Prefer: 'return=representation',
    };

    // Guard: if refreshing an existing linked/verified account, do NOT silently replace with a different handle
    const existingClaimRes = await fetch(
      `${supabaseUrl}/rest/v1/linked_identity_claims?user_id=eq.${uid}&select=plato_handle_normalized`,
      { headers: adminHeaders },
    );
    const existingClaims = (await existingClaimRes.json()) as Array<{ plato_handle_normalized: string }>;
    if (
      body.mode === 'refresh' &&
      existingClaims.length > 0 &&
      existingClaims[0].plato_handle_normalized !== handleNorm
    ) {
      return new Response(
        JSON.stringify({
          resolved: false,
          error: 'This link belongs to a different Plato ID. Submit an Account Help ticket to change your linked identity.',
        }),
        { status: 409, headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' } },
      );
    }

    // Guard: prevent linking a Plato handle that is ALREADY linked or verified on another Google account!
    const [verifiedRes, linkedOtherRes] = await Promise.all([
      fetch(
        `${supabaseUrl}/rest/v1/plato_identities?plato_handle_normalized=eq.${encodeURIComponent(handleNorm)}&select=user_id`,
        { headers: adminHeaders },
      ),
      fetch(
        `${supabaseUrl}/rest/v1/linked_identity_claims?plato_handle_normalized=eq.${encodeURIComponent(handleNorm)}&status=neq.REVOKED&select=user_id`,
        { headers: adminHeaders },
      ),
    ]);
    const verifiedOwners = (await verifiedRes.json()) as Array<{ user_id: string }>;
    const linkedOwners = (await linkedOtherRes.json()) as Array<{ user_id: string }>;
    const takenByOther =
      verifiedOwners.some((row) => row.user_id !== uid) ||
      linkedOwners.some((row) => row.user_id !== uid);

    if (takenByOther) {
      return new Response(
        JSON.stringify({
          resolved: false,
          error: `This Plato account (@${parsed.platoHandle}) is already linked to another NOVA BLAZE account.`,
        }),
        { status: 409, headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' } },
      );
    }

    // Look up informational Zeno ranking (does not grant ownership proof)
    const lbRes = await fetch(
      `${supabaseUrl}/rest/v1/leaderboard_entries?plato_handle_normalized=eq.${encodeURIComponent(handleNorm)}&order=synced_at.desc&limit=1`,
      { headers: adminHeaders },
    );
    const lbRows = (await lbRes.json()) as Array<{ xp: number; level: number; rank_position: number; rank_title: string }>;
    const lb = lbRows[0] ?? null;

    // Persist linked claim (enforces unique handle per account in DB as well)
    const claimWriteRes = await fetch(`${supabaseUrl}/rest/v1/linked_identity_claims?on_conflict=user_id`, {
      method: 'POST',
      headers: { ...adminHeaders, Prefer: 'resolution=merge-duplicates,return=representation' },
      body: JSON.stringify({
        user_id: uid,
        plato_handle: parsed.platoHandle,
        plato_handle_normalized: handleNorm,
        plato_avatar_url: parsed.avatarUrl ?? null,
        status: 'LINKED',
        last_refreshed_at: new Date().toISOString(),
      }),
    });
    if (!claimWriteRes.ok) {
      return new Response(
        JSON.stringify({
          resolved: false,
          error: `This Plato account (@${parsed.platoHandle}) is already linked to another NOVA BLAZE account.`,
        }),
        { status: 409, headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' } },
      );
    }

    // Update profile as LINKED (preserving VERIFIED if already verified; default level = 1 once linked)
    const currentProfileRes = await fetch(
      `${supabaseUrl}/rest/v1/profiles?id=eq.${uid}&select=link_status`,
      { headers: adminHeaders },
    );
    const curProfiles = (await currentProfileRes.json()) as Array<{ link_status: string }>;
    const nextStatus = curProfiles[0]?.link_status === 'VERIFIED' ? 'VERIFIED' : 'LINKED';
    const effectiveLevel = lb ? lb.level : 1;

    await fetch(`${supabaseUrl}/rest/v1/profiles?id=eq.${uid}`, {
      method: 'PATCH',
      headers: adminHeaders,
      body: JSON.stringify({
        public_display_name: parsed.platoHandle,
        avatar_url: parsed.avatarUrl ?? null,
        link_status: nextStatus,
        xp: lb ? lb.xp : 0,
        level: effectiveLevel,
        rank_title: lb ? lb.rank_title : null,
        updated_at: new Date().toISOString(),
      }),
    });

    // Upgrade WATCHER -> MEMBER (never downgrade staff/admin roles)
    await fetch(`${supabaseUrl}/rest/v1/user_roles?user_id=eq.${uid}&role=eq.WATCHER`, {
      method: 'PATCH',
      headers: adminHeaders,
      body: JSON.stringify({ role: 'MEMBER' }),
    });

    // Record audit history without logging the raw temporary friend-link token
    await fetch(`${supabaseUrl}/rest/v1/identity_history`, {
      method: 'POST',
      headers: adminHeaders,
      body: JSON.stringify({
        user_id: uid,
        event_type: body.mode === 'refresh' ? 'refreshed' : 'linked',
        new_handle: parsed.platoHandle,
        actor_id: uid,
      }),
    });

    return new Response(
      JSON.stringify({
        resolved: true,
        profile: {
          platoHandle: parsed.platoHandle,
          avatarUrl: parsed.avatarUrl ?? null,
          linkStatus: nextStatus,
          zenoRank: lb ? lb.rank_position : null,
          xp: lb ? lb.xp : 0,
          level: effectiveLevel,
          rankTitle: lb ? lb.rank_title : 'Unranked',
        },
      }),
      { status: 200, headers: { ...CORS_HEADERS, 'Content-Type': 'application/json', 'Cache-Control': 'no-store' } },
    );
  });
}
