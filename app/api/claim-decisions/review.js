import { createHmac, randomUUID, timingSafeEqual } from 'node:crypto';

export function createReview(decision, secret, correction = null) {
  const review = { id: randomUUID(), expires: Date.now() + 15 * 60 * 1000, decision, correction };
  const payload = Buffer.from(JSON.stringify(review)).toString('base64url');
  return payload + '.' + sign(payload, secret).toString('base64url');
}

export function readReview(token, secret) {
  if (typeof token !== 'string' || token.length > 4096 || !/^[\w-]+\.[\w-]{43}$/.test(token)) return null;
  const [payload, signature] = token.split('.');
  const received = Buffer.from(signature, 'base64url');
  const expected = sign(payload, secret);
  if (received.length !== expected.length || signature !== received.toString('base64url')
    || !timingSafeEqual(received, expected)) return null;
  try {
    const review = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'));
    return review.expires > Date.now() ? review : null;
  } catch {
    return null;
  }
}

function sign(payload, secret) {
  return createHmac('sha256', secret).update('synora-claim-demo-review-v1:').update(payload).digest();
}
