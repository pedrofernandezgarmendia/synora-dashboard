import { createHash, createHmac, randomUUID, timingSafeEqual } from 'node:crypto';
import { get, list, put } from '@vercel/blob';
import { unstable_cache } from 'next/cache';
import model, { readStudioInputs } from '../../model.js';
import { actionCatalog, executeExternal, verifiedReviewer } from '../../suggestions/actions.js';
import { cashFloor, cashSignal } from '../../suggestions/signal.js';
import { recordModelUsage } from '../model-usage.js';

export const runtime = 'nodejs';
export const maxDuration = 30;

const cookieName = '__Host-synora_suggestions';
const sessionLifespan = 60 * 60 * 24 * 90;
const uuid = /^[0-9a-f-]{36}$/;
const idPattern = /^[0-9a-f]{40}$/;
const approvalHeaders = { 'Cache-Control': 'private, no-store' };

function signature(encoded) {
  const key = process.env.SYNORA_SUGGESTION_SIGNING_KEY;
  if (!key) throw new Error('Missing suggestion signing key');
  return createHmac('sha256', key).update(encoded).digest('base64url');
}

function seal(data) {
  const encoded = Buffer.from(JSON.stringify(data)).toString('base64url');
  return `${encoded}.${signature(encoded)}`;
}

function unseal(value) {
  if (typeof value !== 'string' || value.length > 8000) return null;
  const [encoded, supplied, extra] = value.split('.');
  if (!encoded || !supplied || extra !== undefined) return null;
  const actual = Buffer.from(signature(encoded));
  const digest = Buffer.from(supplied);
  if (actual.length !== digest.length || !timingSafeEqual(actual, digest)) return null;
  try {
    const data = JSON.parse(Buffer.from(encoded, 'base64url').toString());
    return data.expires > Date.now() ? data : null;
  } catch {
    return null;
  }
}

function readSession(request) {
  const cookie = request.headers.get('cookie')?.split(';').map((part) => part.trim())
    .find((part) => part.startsWith(`${cookieName}=`));
  const session = unseal(cookie?.slice(cookieName.length + 1));
  return session?.purpose === 'browser' && uuid.test(session.id) ? session.id : null;
}

function reply(body, status = 200, newSession) {
  const headers = new Headers(approvalHeaders);
  if (newSession) {
    const token = seal({ purpose: 'browser', id: newSession, expires: Date.now() + sessionLifespan * 1000 });
    headers.set('Set-Cookie', `${cookieName}=${token}; Path=/; Max-Age=${sessionLifespan}; Secure; HttpOnly; SameSite=Strict`);
  }
  return Response.json(body, { status, headers });
}

const options = { access: 'private' };
const basePath = (session) => `synora-suggestions/v1/${session}`;
const decisionPath = (session, id) => `${basePath(session)}/decisions/${id}.json`;
const resultPath = (session, id) => `${basePath(session)}/results/${id}.json`;

async function readJson(path) {
  const object = await get(path, { ...options, useCache: false });
  return object?.statusCode === 200 ? await new Response(object.stream).json() : null;
}

async function writeJson(path, record) {
  await put(path, JSON.stringify(record), {
    ...options, contentType: 'application/json', allowOverwrite: false, addRandomSuffix: false,
  });
}

async function withOutcome(receipt) {
  const { session, version, ...visible } = receipt;
  if (receipt.decision !== 'approved' || !receipt.external || receipt.outcome.status !== 'pending') return visible;
  const result = await readJson(resultPath(session, receipt.id));
  return { ...visible, outcome: result ?? { status: 'pending' } };
}

const proposalModel = 'openai/gpt-oss-20b';
const dollars = new Intl.NumberFormat('en-US');

const draftProposal = unstable_cache(async (signal, catalog) => {
  const apiKey = process.env.GROQ_API_KEY;
  if (!apiKey) throw new Error('Missing Groq key');
  const response = await fetch('https://api.groq.com/openai/v1/chat/completions', {
    method: 'POST',
    headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      model: proposalModel,
      messages: [
        { role: 'system', content: 'Choose one enabled action for a financial reviewer. Prefer a task to review runway when projected cash is negative. All amounts are projections. Return only the action key. A cash projection is not evidence of a data error or new funding.' },
        { role: 'user', content: JSON.stringify({ signal, actions: catalog.map(({ key, purpose, enabled }) => ({ key, purpose, enabled })) }) },
      ],
      response_format: { type: 'json_schema', json_schema: { name: 'review_action', strict: true, schema: {
        type: 'object', additionalProperties: false, required: ['action'], properties: {
          action: { type: 'string', enum: catalog.filter((action) => action.enabled).map(({ key }) => key) },
        },
      } } },
      reasoning_effort: 'low', include_reasoning: false, max_completion_tokens: 520,
    }),
    signal: AbortSignal.timeout(12000),
  });
  if (!response.ok) throw new Error(`Groq returned HTTP ${response.status}`);
  const data = await response.json();
  recordModelUsage('propose', proposalModel, data.usage);
  const selection = JSON.parse(data.choices?.[0]?.message?.content ?? '{}');
  const action = selection?.action;
  if (!selection || Object.keys(selection).length !== 1 || !catalog.some((option) => option.enabled && option.key === action)) {
    throw new Error('Groq returned an invalid proposal');
  }
  const projected = `${signal.scenario} projects its lowest month-end cash balance of US$${dollars.format(signal.lowestCash)} in ${signal.lowestMonth}.`;
  const drafts = {
    task: { title: 'Review projected cash runway', draft: `${projected} Review the broker pipeline and verify the assumptions behind the cash forecast.` },
    numeric: { title: 'Test a higher starting capital assumption', draft: `${projected} Test hypothetical starting capital of US$${dollars.format(signal.targetFunding * 1000)} in Studio.` },
    email: { title: 'Review a projected cash shortfall', draft: `${projected} Please review the scenario assumptions and flag any inputs that should change.` },
    issue: { title: 'Investigate the projected cash shortfall', draft: `${projected} Check the forecast inputs and document whether an adjustment is needed.` },
  };
  return { action, ...drafts[action] };
}, ['synora-suggestion-draft-v2'], { revalidate: 86400 });

export async function GET(request) {
  try {
    const query = new URL(request.url).searchParams;
    const incoming = readSession(request);
    const session = incoming || randomUUID();
    const newSession = incoming ? undefined : session;

    if (query.get('view') === 'activity') {
      if (!incoming) return reply({ history: [] }, 200, newSession);
      const { blobs } = await list({ prefix: `${basePath(session)}/decisions/`, limit: 100 });
      const records = (await Promise.all(blobs.map(({ pathname }) => readJson(pathname)))).filter(Boolean)
        .sort((a, b) => b.decidedAt.localeCompare(a.decidedAt));
      return reply({ history: await Promise.all(records.slice(0, 20).map(withOutcome)) });
    }

    const { scenario, assumptions } = readStudioInputs(query);
    const valid = { scenario, view: 'suggestion', ...Object.fromEntries(Object.entries(assumptions).map(([key, value]) => [key, String(value)])) };
    if ([...query].some(([key, value]) => !Object.hasOwn(valid, key) || valid[key] !== value || query.getAll(key).length !== 1)) {
      return reply({ error: 'Select a valid scenario and financial assumptions.' }, 400);
    }
    const signal = cashSignal(scenario, assumptions);
    if (!signal) return reply({ status: 'clear', cashFloor }, 200, newSession);

    const id = createHash('sha256').update(JSON.stringify({ session, signal })).digest('hex').slice(0, 40);
    const saved = incoming ? await readJson(decisionPath(session, id)) : null;
    if (saved) return reply({ status: 'reviewed', receipt: await withOutcome(saved) });

    const catalog = actionCatalog(signal);
    const draft = await draftProposal(signal, catalog);
    const action = catalog.find((option) => option.key === draft.action);
    const proposal = { ...draft, id, signal, actionLabel: action.label, destination: action.destination, external: action.external };
    const token = seal({ purpose: 'proposal', session, proposal: { ...proposal, version: action.version }, expires: Date.now() + 60 * 60 * 1000 });
    return reply({ status: 'pending', proposal, token }, 200, newSession);
  } catch (error) {
    console.error('Synora suggestion unavailable', error instanceof Error ? error.message : 'Unknown error');
    return reply({ error: 'The suggestion could not be loaded. Try again.' }, 503);
  }
}

export async function POST(request) {
  if (request.headers.get('origin') !== new URL(request.url).origin) return reply({ error: 'Invalid request origin.' }, 403);
  if (!request.headers.get('content-type')?.startsWith('application/json')) return reply({ error: 'Invalid request body.' }, 400);

  try {
    const raw = await request.text();
    if (raw.length > 10000) return reply({ error: 'Invalid request body.' }, 400);
    let payload;
    try { payload = JSON.parse(raw); } catch { return reply({ error: 'Invalid request body.' }, 400); }
    const { token, decision, name, accessKey } = payload ?? {};
    const session = readSession(request);
    const signed = unseal(token);
    const proposal = signed?.proposal;
    if (!session || signed?.purpose !== 'proposal' || signed.session !== session || !proposal || !idPattern.test(proposal.id) ||
        !['approve', 'reject'].includes(decision) || !Object.hasOwn(model, proposal.signal.scenario)) {
      return reply({ error: 'This proposal is invalid or expired. Reload the dashboard.' }, 400);
    }

    const reviewer = typeof name === 'string' ? name.trim() : '';
    const verified = proposal.external && decision === 'approve' ? verifiedReviewer(accessKey) : null;
    if (proposal.external && decision === 'approve' && !verified) return reply({ error: 'Enter the reviewer access key to approve this external action.' }, 403);
    if (!verified && (reviewer.length < 2 || reviewer.length > 64 || /[\x00-\x1f\x7f]/.test(reviewer))) {
      return reply({ error: 'Enter the reviewer’s name.' }, 400);
    }

    const path = decisionPath(session, proposal.id);
    const saved = await readJson(path);
    if (saved) return reply({ receipt: await withOutcome(saved) });

    const available = actionCatalog(proposal.signal).find(({ key }) => key === proposal.action);
    if (decision === 'approve' && (!available?.enabled || available.external !== proposal.external || available.version !== proposal.version)) {
      return reply({ error: 'This action changed. Reload and review the new proposal.' }, 409);
    }

    const approved = decision === 'approve';
    const { title, draft, ...details } = proposal;
    const receipt = {
      ...details, ...(approved ? { title, draft } : {}), session, decision: approved ? 'approved' : 'rejected',
      decidedBy: verified || reviewer, decidedAt: new Date().toISOString(), verifiedReviewer: Boolean(verified),
      outcome: { status: approved ? (proposal.external ? 'pending' : 'completed') : 'discarded' },
    };

    // The immutable write is both the audit entry and the internal task or numeric record.
    // Only the request that wins this write may call an external destination.
    try {
      await writeJson(path, receipt);
    } catch (error) {
      const winner = await readJson(path);
      if (!winner) throw error;
      return reply({ receipt: await withOutcome(winner) });
    }

    if (approved && proposal.external) {
      let result;
      try { result = await executeExternal(proposal.action, proposal); }
      catch { result = { status: 'unknown' }; }
      await writeJson(resultPath(session, proposal.id), { ...result, checkedAt: new Date().toISOString() });
      receipt.outcome = result;
    }

    return reply({ receipt: await withOutcome(receipt) });
  } catch (error) {
    console.error('Synora decision unavailable', error instanceof Error ? error.message : 'Unknown error');
    return reply({ error: 'The decision could not be confirmed. Reload its activity before retrying.' }, 503);
  }
}
