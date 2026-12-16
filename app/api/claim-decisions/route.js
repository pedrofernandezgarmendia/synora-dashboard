import fixtures from '../../../public/claims/decision-fixtures.json';
import { previewDemoDecision } from '../../claims/demo.js';
import { readDecisionDatabaseConfig, readLegacyDecisionDatabaseConfig } from './config.js';
import { checkLabAccess } from '../lab-access.js';
import { createReview, readReview } from './review.js';
import { readReviewedDecision, writeReviewedDecision } from './ledger.js';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const resultId = /^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i;
const decisionColumns = 'id,source_record_id,rule_id,status,record_kind,reason,follow_up_question,supporting_field,supporting_value,created_at';
const reviewedPath = '/rest/v1/synora_reviewed_demo_decisions';
const legacyPath = '/rest/v1/synora_claim_demo_decisions';

function reply(body, status = 200) {
  return Response.json(body, { status, headers: { 'Cache-Control': 'no-store' } });
}

export async function POST(request) {
  const denied = checkLabAccess(request);
  if (denied) return denied;
  if (request.headers.get('sec-fetch-site') === 'cross-site') return reply({ error: 'Open Synora to run the demo.' }, 403);
  if (!request.headers.get('content-type')?.startsWith('application/json')) return reply({ error: 'Send a JSON review request.' }, 400);
  const database = readDecisionDatabaseConfig();
  if (!database) return reply({ error: 'Reviewed decision storage is unavailable.' }, 503);
  const raw = await request.text().catch(() => '');
  if (raw.length > 4600) return reply({ error: 'Invalid review request.' }, 400);
  try {
    let data;
    try { data = JSON.parse(raw); } catch { return reply({ error: 'Invalid review request.' }, 400); }
    if (data?.action === 'preview') {
      const record = fixtures.records.find(({ key }) => key === data.recordKey);
      if (!record) return reply({ error: 'Choose one of the two demo records.' }, 400);
      const preview = previewDemoDecision(record, fixtures.ruleId, fixtures.shared);
      const decision = { ...preview, record_kind: preview.status === 'ready' ? 'final' : 'draft' };
      let correction = null;
      if (data.correction !== undefined) {
        const { id, revision, reason } = data.correction ?? {};
        if (typeof id !== 'string' || !resultId.test(id) || !Number.isSafeInteger(revision) || revision < 1
          || revision >= 2147483647 || typeof reason !== 'string' || !reason.trim() || reason.length > 500) {
          return reply({ error: 'A correction requires a decision ID, its current revision and a reason.' }, 400);
        }
        correction = { id, revision, reason: reason.trim() };
      }
      return reply({ decision, correction, token: createReview(decision, database.reviewSecret, correction), destination: 'the synthetic decision ledger' });
    }
    const review = data?.action === 'approve' ? readReview(data.token, database.reviewSecret) : null;
    if (!review || !resultId.test(review.id)) {
      return reply({ error: 'Review the exact decision again before approving.' }, 409);
    }
    if (database.connection) {
      const receipt = await writeReviewedDecision(database.connection, review);
      if (!receipt) return reply({ error: 'This decision changed. Reopen it and review the current revision.' }, 409);
      const { created, ...visible } = receipt;
      return reply(visible, created ? 201 : 200);
    }
    const query = new URL(reviewedPath, database.url);
    query.searchParams.set('select', 'id');
    const correction = review.correction;
    const { source_record_id: recordKey, ...decision } = review.decision;
    if (correction) {
      query.searchParams.set('id', 'eq.' + correction.id);
      query.searchParams.set('revision', 'eq.' + correction.revision);
      query.searchParams.set('record_key', 'eq.' + recordKey);
    } else {
      query.searchParams.set('on_conflict', 'id');
    }
    const response = await fetch(query, {
      method: correction ? 'PATCH' : 'POST',
      headers: { ...database.headers, 'Content-Type': 'application/json',
        Prefer: correction ? 'return=representation' : 'resolution=ignore-duplicates,return=representation' },
      body: JSON.stringify({
        ...decision,
        ...(correction ? { revision: correction.revision + 1 }
          : { id: review.id, record_key: recordKey }),
        approval_actor: 'synora-lab-reviewer',
        approval_reason: correction?.reason ?? 'Reviewer approved the displayed synthetic decision.',
      }),
      cache: 'no-store',
      redirect: 'error',
      signal: AbortSignal.timeout(5000),
    });
    if (!response.ok) return reply({ error: 'The decision could not be saved.' }, 502);
    const rows = await response.json();
    if (!Array.isArray(rows)) return reply({ error: 'The ledger returned an invalid receipt.' }, 502);
    if (correction) {
      return rows.length ? reply({ id: correction.id, revision: correction.revision + 1 })
        : reply({ error: 'This decision changed. Reopen it and review the current revision.' }, 409);
    }
    return reply({ id: review.id }, rows.length ? 201 : 200);
  } catch {
    return reply({ error: 'Could not reach the decision ledger. Retry the same review to check the save.' }, 502);
  }
}

export async function GET(request) {
  const denied = checkLabAccess(request);
  if (denied) return denied;
  const id = new URL(request.url).searchParams.get('id') ?? '';
  if (!resultId.test(id)) {
    return reply({ error: 'Choose a valid saved decision.' }, 400);
  }
  const databases = [
    { config: readDecisionDatabaseConfig(), path: reviewedPath, columns: decisionColumns + ',revision' },
    { config: readLegacyDecisionDatabaseConfig(), path: legacyPath, columns: decisionColumns + ',n8n_execution_id' },
  ].filter(({ config }) => config);
  if (!databases.length) return reply({ error: 'The decision demo is not configured.' }, 503);

  try {
    for (const { config, path, columns } of databases) {
      if (config.connection) {
        const decision = await readReviewedDecision(config.connection, id);
        if (decision) return reply({ decision });
        continue;
      }
      const query = new URL(path, config.url);
      query.searchParams.set('id', 'eq.' + id);
      query.searchParams.set('select', columns);
      const response = await fetch(query, {
        headers: config.headers,
        cache: 'no-store',
        redirect: 'error',
        signal: AbortSignal.timeout(5000),
      });
      if (!response.ok) return reply({ error: 'The saved decision could not be read.' }, 502);
      const [decision] = await response.json();
      if (decision) return reply({ decision });
    }
    return reply({ error: 'Saved decision not found.' }, 404);
  } catch {
    return reply({ error: 'Could not read the saved row from Supabase.' }, 502);
  }
}
