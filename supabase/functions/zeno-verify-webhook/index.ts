// Supabase Edge Function: zeno-verify-webhook
// Complete HTTP handler for HMAC-SHA256 signed ownership verification events from Zeno 2.0.
// Consumes single-use verification_challenges, binds unique verified plato_identities,
// upgrades profiles.link_status -> VERIFIED, and records audit_logs.

export async function verifyHmacSignature(
  secret: string,
  timestamp: string,
  rawBody: string,
  signatureHeader: string,
): Promise<boolean> {
  const ts = Number(timestamp);
  if (!Number.isFinite(ts) || Math.abs(Date.now() / 1000 - ts) > 120) {
    return false;
  }
  const prefix = 'sha256=';
  if (!signatureHeader.startsWith(prefix)) return false;

  const key = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign'],
  );
  const sigBuf = await crypto.subtle.sign(
    'HMAC',
    key,
    new TextEncoder().encode(`${timestamp}.${rawBody}`),
  );
  const computed = Array.from(new Uint8Array(sigBuf))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');

  const provided = signatureHeader.slice(prefix.length).toLowerCase();
  if (computed.length !== provided.length) return false;
  let diff = 0;
  for (let i = 0; i < computed.length; i += 1) {
    diff |= computed.charCodeAt(i) ^ provided.charCodeAt(i);
  }
  return diff === 0;
}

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

    const webhookSecret = denoGlobal.env.get('ZENO_WEBHOOK_HMAC_SECRET');
    const supabaseUrl = denoGlobal.env.get('SUPABASE_URL');
    const serviceRoleKey = denoGlobal.env.get('SUPABASE_SERVICE_ROLE_KEY');
    if (!webhookSecret || !supabaseUrl || !serviceRoleKey) {
      return new Response(JSON.stringify({ error: 'Webhook not configured' }), {
        status: 503,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    const timestamp = req.headers.get('X-Zeno-Timestamp') ?? '';
    const signature = req.headers.get('X-Zeno-Signature') ?? '';
    const rawBody = await req.text();

    const validSig = await verifyHmacSignature(webhookSecret, timestamp, rawBody, signature);
    if (!validSig) {
      return new Response(JSON.stringify({ error: 'Invalid signature or expired timestamp' }), {
        status: 401,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    let payload: {
      challengeCode?: string;
      senderPlatoHandle?: string;
      stableProviderId?: string;
    };
    try {
      payload = JSON.parse(rawBody);
    } catch {
      return new Response(JSON.stringify({ error: 'Malformed JSON' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    const code = (payload.challengeCode ?? '').trim().toUpperCase();
    const senderHandle = (payload.senderPlatoHandle ?? '').trim().replace(/^@/, '');
    const senderNorm = senderHandle.toLowerCase();

    if (!code || !senderHandle) {
      return new Response(JSON.stringify({ error: 'Missing challengeCode or senderPlatoHandle' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    const adminHeaders = {
      apikey: serviceRoleKey,
      Authorization: `Bearer ${serviceRoleKey}`,
      'Content-Type': 'application/json',
      Prefer: 'return=representation',
    };

    // Atomically consume pending unexpired challenge
    const chRes = await fetch(
      `${supabaseUrl}/rest/v1/verification_challenges?challenge_code=eq.${encodeURIComponent(code)}&status=eq.PENDING&expires_at=gt.${encodeURIComponent(new Date().toISOString())}`,
      {
        method: 'PATCH',
        headers: adminHeaders,
        body: JSON.stringify({ status: 'CONSUMED', consumed_at: new Date().toISOString() }),
      },
    );
    const consumed = (await chRes.json()) as Array<{
      id: string;
      user_id: string;
      intended_handle_normalized: string;
    }>;

    if (!Array.isArray(consumed) || consumed.length !== 1) {
      return new Response(JSON.stringify({ error: 'Challenge expired, invalid, or already used' }), {
        status: 409,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    const challenge = consumed[0];
    if (challenge.intended_handle_normalized !== senderNorm) {
      return new Response(JSON.stringify({ error: 'Authenticated Plato sender does not match challenge handle' }), {
        status: 403,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    // Create unique verified Plato identity binding
    const bindRes = await fetch(`${supabaseUrl}/rest/v1/plato_identities`, {
      method: 'POST',
      headers: adminHeaders,
      body: JSON.stringify({
        user_id: challenge.user_id,
        stable_provider_id: payload.stableProviderId ?? null,
        plato_handle: senderHandle,
        plato_handle_normalized: senderNorm,
        verification_method: 'zeno_challenge',
      }),
    });

    if (!bindRes.ok) {
      return new Response(JSON.stringify({ error: 'Plato identity already bound to another account' }), {
        status: 409,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    await fetch(`${supabaseUrl}/rest/v1/profiles?id=eq.${challenge.user_id}`, {
      method: 'PATCH',
      headers: adminHeaders,
      body: JSON.stringify({
        public_display_name: senderHandle,
        link_status: 'VERIFIED',
        updated_at: new Date().toISOString(),
      }),
    });

    await fetch(`${supabaseUrl}/rest/v1/audit_logs`, {
      method: 'POST',
      headers: adminHeaders,
      body: JSON.stringify({
        actor_id: challenge.user_id,
        action: 'plato_ownership_verified',
        target_type: 'plato_identities',
        target_id: senderNorm,
        details: { method: 'zeno_challenge' },
      }),
    });

    return new Response(JSON.stringify({ verified: true, userId: challenge.user_id, handle: senderHandle }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    });
  });
}
