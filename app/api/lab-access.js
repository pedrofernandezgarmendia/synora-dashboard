import { createHash, timingSafeEqual } from 'node:crypto';

function digest(value) {
  return createHash('sha256').update(value).digest();
}

export function checkLabAccess(request) {
  const key = process.env.SYNORA_LAB_ACCESS_KEY?.trim();
  const supplied = request.headers.get('authorization')?.match(/^Bearer ([^\s]{1,512})$/i)?.[1];
  if (!key || key.length < 32) {
    return Response.json({ error: 'Protected Synora operations are not configured.' }, {
      status: 503, headers: { 'Cache-Control': 'no-store' },
    });
  }
  if (!supplied || !timingSafeEqual(digest(supplied), digest(key))) {
    return Response.json({ error: 'A Synora lab access key is required.' }, {
      status: 401, headers: { 'Cache-Control': 'no-store', 'WWW-Authenticate': 'Bearer realm="Synora Lab"' },
    });
  }
  return null;
}
