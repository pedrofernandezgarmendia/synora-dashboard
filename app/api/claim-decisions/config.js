export function readDecisionDatabaseConfig() {
  const connection = process.env.SYNORA_REVIEWED_LEDGER_URL?.trim();
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const writer = process.env.SYNORA_REVIEWED_DECISION_DB_TOKEN?.trim();
  const reviewSecret = process.env.SYNORA_CLAIM_REVIEW_SIGNING_KEY?.trim();
  if (!reviewSecret || reviewSecret.length < 32) return null;
  if (connection) return { connection, reviewSecret };
  if (!url || !writer) return null;
  return {
    url, reviewSecret,
    headers: {
      apikey: writer,
      ...(writer.startsWith('eyJ') ? { Authorization: 'Bearer ' + writer } : {}),
    },
  };
}

export function readLegacyDecisionDatabaseConfig() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const publicKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim();
  const secret = process.env.SYNORA_DECISION_DB_KEY?.trim();
  if (!url || !publicKey || !secret) return null;
  return {
    url,
    headers: {
      apikey: publicKey,
      ...(publicKey.startsWith('eyJ') ? { Authorization: 'Bearer ' + publicKey } : {}),
      'X-Synora-Decision-Key': secret,
    },
  };
}
