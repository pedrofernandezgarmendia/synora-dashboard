import { createHash, createHmac, timingSafeEqual } from 'node:crypto';
import { createGithubIssue, githubHeaders, validateDestination } from './github-issue.mjs';
import { createResendEmail, validateResendDestination, verifyResendEmail } from './resend-email.mjs';
import { createTrelloCard, validateTrelloDestination, verifyTrelloCard } from './trello-card.mjs';

const approvalKey = process.env.SYNORA_ACTION_APPROVER_KEY?.trim();
const approvalName = process.env.SYNORA_ACTION_APPROVER_NAME?.trim();
const externalEnabled = approvalKey?.length >= 32 && approvalName;

const email = { apiKey: process.env.RESEND_API_KEY, to: process.env.SYNORA_ACTION_EMAIL_TO };
const trello = { apiKey: process.env.TRELLO_API_KEY, token: process.env.TRELLO_TOKEN, listId: process.env.SYNORA_ACTION_TRELLO_LIST_ID };
const [owner, repo, extra] = (process.env.SYNORA_ACTION_GITHUB_REPO || '').split('/');
const github = { owner, repo, token: process.env.SYNORA_ACTION_GITHUB_TOKEN };
const destinationVersion = (value) => createHmac('sha256', process.env.SYNORA_SUGGESTION_SIGNING_KEY || '').update(value).digest('hex');

export function actionCatalog(signal) {
  const trelloReady = Boolean(externalEnabled && validateTrelloDestination(trello));
  const emailReady = Boolean(externalEnabled && validateResendDestination(email));
  const githubReady = Boolean(externalEnabled && !extra && validateDestination(github));
  return [
    { key: 'task', label: 'Create a task', destination: trelloReady ? 'Configured Trello list' : 'Synora task inbox', external: trelloReady, enabled: true,
      version: trelloReady ? destinationVersion(trello.listId) : null,
      purpose: 'Ask the team to review cash runway and validate the broker pipeline.' },
    { key: 'numeric', label: 'Save a numeric change', destination: 'Current simulation', external: false, enabled: signal.targetFunding !== null, version: null,
      purpose: 'Save a higher hypothetical starting capital assumption for the current simulation. It is a what-if assumption, not a funding commitment.' },
    { key: 'email', label: 'Send a test email', destination: 'Configured test inbox', external: true, enabled: emailReady,
      version: emailReady ? destinationVersion(email.to) : null,
      purpose: 'Alert the designated test recipient to investigate the projected cash risk.' },
    { key: 'issue', label: 'Open a GitHub issue', destination: 'Configured test repository', external: true, enabled: githubReady,
      version: githubReady ? destinationVersion(`${owner}/${repo}`) : null,
      purpose: 'Document a reproducible model or data-quality problem when the facts show one.' },
  ];
}

export function verifiedReviewer(key) {
  if (!externalEnabled || typeof key !== 'string' || key.length > 256) return null;
  const hash = (value) => createHash('sha256').update(value).digest();
  return timingSafeEqual(hash(key), hash(approvalKey)) ? approvalName : null;
}

export async function executeExternal(action, proposal) {
  const { id, title, draft, signal } = proposal;
  const payload = { requestId: id, recordId: `synora-${signal.scenario.toLowerCase()}`, title, body: draft };
  const options = { timeoutMs: 5000 };

  if (action === 'task') {
    const task = await createTrelloCard(trello, payload, options);
    if (task.state !== 'created') return { status: task.state === 'rejected' ? 'failed' : 'unknown' };
    const verified = await verifyTrelloCard(trello, payload, task.cardId, options);
    return { status: verified.state === 'verified' ? 'completed' : 'unknown', url: task.cardUrl };
  }

  if (action === 'email') {
    const message = await createResendEmail(email, payload, options);
    if (message.state !== 'accepted') return { status: message.state === 'rejected' ? 'failed' : 'unknown' };
    const verified = await verifyResendEmail(email, payload, message.emailId, options);
    return { status: verified.deliveryState === 'delivered' ? 'completed' : 'accepted', deliveryState: verified.deliveryState };
  }

  const issue = await createGithubIssue(github, payload, options);
  if (issue.state !== 'created') return { status: issue.state === 'rejected' ? 'failed' : 'unknown' };
  const readback = await fetch(`https://api.github.com/repos/${owner}/${repo}/issues/${issue.issueNumber}`, {
    headers: githubHeaders(github.token), cache: 'no-store', signal: AbortSignal.timeout(5000), redirect: 'error',
  });
  const saved = readback.ok ? await readback.json() : null;
  return { status: saved?.id === issue.issueId && saved?.title === title ? 'completed' : 'unknown', url: issue.issueUrl };
}
