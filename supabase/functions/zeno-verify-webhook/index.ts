// Supabase Edge Function: zeno-verify-webhook
// Receives HMAC-SHA256 signed verification events from the authorized Zeno 2.0 bot
// when a user sends `/verify <challenge_code>` from their authenticated Plato account.
//
// Integration Contract:
//   POST /functions/v1/zeno-verify-webhook
//   Headers:
//     X-Zeno-Timestamp: <unix_seconds>
//     X-Zeno-Signature: sha256=<hex_hmac_over("${timestamp}.${rawBody}")>
//   Body:
//     { "challengeCode": "NB-XXXX-XXXX", "senderPlatoHandle": "Handle", "stableProviderId": "optional-stable-id" }

async function verifyHmacSignature(
  secret: string,
  timestamp: string,
  rawBody: string,
  signatureHeader: string,
): Promise<boolean> {
  const ts = Number(timestamp);
  if (!Number.isFinite(ts) || Math.abs(Date.now() / 1000 - ts) > 120) {
    return false; // Replay window exceeded (> 2 minutes)
  }
  const expectedPrefix = 'sha256=';
  if (!signatureHeader.startsWith(expectedPrefix)) return false;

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

  const provided = signatureHeader.slice(expectedPrefix.length).toLowerCase();
  if (computed.length !== provided.length) return false;
  let diff = 0;
  for (let i = 0; i < computed.length; i += 1) {
    diff |= computed.charCodeAt(i) ^ provided.charCodeAt(i);
  }
  return diff === 0;
}

export { verifyHmacSignature };
