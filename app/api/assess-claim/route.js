import { postToSynoraWebhook, readWebhookConfig } from '../synora-webhook.js';
import { checkLabAccess } from '../lab-access.js';

export const runtime = 'nodejs';

const allowedResults = {
  R1: ['complete', 'incomplete', 'unavailable'],
  R2: ['missing', 'no_missing', 'unavailable'],
};
const fields = ['memberName', 'policyNumber', 'serviceDate', 'invoiceTotalUsd', 'invoiceNumber'];

function optionalText(value, max) {
  return value == null || (typeof value === 'string' && value.length <= max);
}

function optionalDate(value) {
  if (value == null || value === '') return true;
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value) || value.startsWith('0000')) return false;
  const date = new Date(value + 'T00:00:00Z');
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

function validSelection(selection) {
  return selection && typeof selection === 'object' && !Array.isArray(selection)
    && optionalText(selection.memberName, 70)
    && optionalText(selection.policyNumber, 40)
    && optionalText(selection.invoiceNumber, 60)
    && optionalDate(selection.serviceDate)
    && (selection.invoiceTotalUsd == null || (Number.isFinite(selection.invoiceTotalUsd)
      && selection.invoiceTotalUsd >= 0 && selection.invoiceTotalUsd <= 1000000));
}

export async function POST(request) {
  const denied = checkLabAccess(request);
  if (denied) return denied;
  if (request.headers.get('sec-fetch-site') === 'cross-site') {
    return Response.json({ error: 'This request must come from Synora.' }, { status: 403 });
  }

  const raw = await request.text().catch(() => '');
  let input;
  try {
    if (raw.length > 1024) throw new Error('Invalid body size.');
    input = JSON.parse(raw);
  } catch {
    return Response.json({ error: 'Send a consultation claim and a guide rule.' }, { status: 400 });
  }

  const { ruleId, serviceType, selection } = input ?? {};
  if (typeof ruleId !== 'string' || !Object.hasOwn(allowedResults, ruleId)
    || serviceType !== 'Consultation' || !validSelection(selection)) {
    return Response.json({ error: 'Choose R1 or R2 and a valid consultation record.' }, { status: 400 });
  }

  const config = readWebhookConfig();
  if (!config) {
    return Response.json({ error: 'The n8n connection is not configured.' }, { status: 503 });
  }

  try {
    const upstream = await postToSynoraWebhook(config, {
      action: 'assess',
      ruleId,
      selection: {
        memberName: selection.memberName?.trim() || null,
        policyNumber: selection.policyNumber?.trim() || null,
        serviceDate: selection.serviceDate || null,
        invoiceTotalUsd: selection.invoiceTotalUsd ?? null,
        invoiceNumber: selection.invoiceNumber?.trim() || null,
      },
    }, 18000);
    const answer = await upstream.json().catch(() => null);
    if (!upstream.ok) {
      return Response.json({ error: typeof answer?.error === 'string' ? answer.error : 'n8n could not complete the guide assessment.' }, { status: 502 });
    }
    if (answer?.ruleId !== ruleId || !allowedResults[ruleId].includes(answer.result)) {
      return Response.json({ error: 'n8n returned an unexpected assessment.' }, { status: 502 });
    }
    if (answer.result === 'unavailable') {
      return Response.json({ ruleId, result: answer.result, field: null, value: null });
    }
    if (!fields.includes(answer.field)
      || !(answer.value === null || typeof answer.value === 'string' || Number.isFinite(answer.value))) {
      return Response.json({ error: 'n8n returned an unexpected supporting detail.' }, { status: 502 });
    }

    return Response.json({
      ruleId, result: answer.result, field: answer.field, value: answer.value,
      status: ['ready', 'needs_info'].includes(answer.status) ? answer.status : null,
      reason: typeof answer.reason === 'string' ? answer.reason : null,
      question: typeof answer.question === 'string' ? answer.question : null,
    });
  } catch (error) {
    const timedOut = error.name === 'TimeoutError';
    return Response.json(
      { error: timedOut ? 'The guide assessment timed out.' : 'Could not reach the guide workflow.' },
      { status: timedOut ? 504 : 502 },
    );
  }
}
