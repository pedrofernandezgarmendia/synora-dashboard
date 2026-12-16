const prefix = 'synora.claims.v1.';

export const claimFields = {
  memberName: 'Member',
  policyNumber: 'Policy number',
  serviceDate: 'Service date',
  invoiceTotalUsd: 'Invoice total',
  invoiceNumber: 'Invoice number',
};

export function rememberDecision(recordKey, id) {
  try {
    localStorage.setItem(prefix + 'latest.' + recordKey, id);
  } catch {
    // The saved decision can still be reopened directly by ID.
  }
}

export function recentDecision(recordKey) {
  try {
    return localStorage.getItem(prefix + 'latest.' + recordKey);
  } catch {
    return null;
  }
}

export function previewDemoDecision(record, ruleId, shared) {
  const claim = { ...shared, invoiceNumber: record.invoiceNumber };
  const missingField = Object.keys(claimFields).find((field) =>
    claim[field] == null || (typeof claim[field] === 'string' && !claim[field].trim()),
  );
  return {
    source_record_id: record.key,
    rule_id: ruleId,
    status: missingField ? 'needs_info' : 'ready',
    supporting_field: missingField ?? 'invoiceTotalUsd',
    supporting_value: missingField ? null : claim.invoiceTotalUsd,
    reason: missingField ? `${claimFields[missingField]} is missing.` : 'All five required details are present.',
    follow_up_question: missingField ? `Can you provide the ${claimFields[missingField].toLowerCase()}?` : null,
  };
}

export function saveDemoDecision(preview) {
  const decision = { ...preview, id: preview.id ?? 'local-' + crypto.randomUUID() };
  try {
    localStorage.setItem(prefix + decision.id, JSON.stringify(decision));
  } catch {
    throw new Error('Browser storage is unavailable. Enable it and try saving again.');
  }
  return decision;
}

export function readDemoDecision(id) {
  const decision = JSON.parse(localStorage.getItem(prefix + id));
  if (!decision) throw new Error('This demo decision was not found in this browser.');
  return decision;
}
