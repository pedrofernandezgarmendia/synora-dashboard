import model, { readStudioInputs } from '../../model';
import { answerFromDashboard } from './dashboard-answer';
import { planFormat, planMessages, renderPlan } from './provider-plan';
import { recordModelUsage } from '../model-usage';

export const runtime = 'nodejs';

let providerRetryAt = 0;
let activeProviderRequests = 0;
const maxProviderRequests = 2;
const chatModel = 'openai/gpt-oss-20b';

function rateLimited(retrySeconds) {
  return Response.json({ error: 'The AI provider is busy. Please try again shortly.' }, {
    status: 429,
    headers: { 'Cache-Control': 'no-store', 'Retry-After': String(retrySeconds) },
  });
}

function validHistory(history) {
  return Array.isArray(history) && history.length <= 3 && history.every((message) =>
    message && ['user', 'assistant'].includes(message.role) && typeof message.content === 'string' &&
    message.content.trim() && message.content.length <= 1000);
}

export async function POST(request) {
  const invalid = () => Response.json({ error: 'Invalid chat request.' }, { status: 400 });
  const failed = () => Response.json({ error: 'The chat is temporarily unavailable.' }, { status: 503 });
  if (!request.headers.get('content-type')?.startsWith('application/json')) return invalid();

  let payload;
  try {
    const raw = await request.text();
    if (raw.length > 10000) return invalid();
    payload = JSON.parse(raw);
  } catch {
    return invalid();
  }

  const { scenario, assumptions, month, question, history } = payload ?? {};
  if (typeof scenario !== 'string' || !Object.hasOwn(model, scenario) || !Number.isInteger(month) || month < 0 || month >= 36 ||
      typeof question !== 'string' || !question.trim() || question.length > 500 || !validHistory(history)) {
    return invalid();
  }

  const controls = ['brokers', 'insurers', 'funding'];
  if (!assumptions || Object.keys(assumptions).length !== controls.length ||
      controls.some((key) => !Number.isInteger(assumptions[key]))) return invalid();
  const { assumptions: checked } = readStudioInputs(new URLSearchParams(assumptions));
  if (controls.some((key) => checked[key] !== assumptions[key])) return invalid();

  const requestContext = { scenario, assumptions: checked, month, question: question.trim(), history };
  const dashboardAnswer = answerFromDashboard(requestContext);
  const sendAnswer = (answer, source) => Response.json({ answer }, {
    headers: { 'Cache-Control': 'no-store', 'X-Synora-Answer-Source': source },
  });
  if (dashboardAnswer) return sendAnswer(dashboardAnswer, 'dashboard');

  const remainingSeconds = Math.ceil((providerRetryAt - Date.now()) / 1000);
  if (remainingSeconds > 0) return rateLimited(remainingSeconds);
  if (activeProviderRequests >= maxProviderRequests) return rateLimited(5);

  activeProviderRequests++;
  try {
    const apiKey = process.env.GROQ_API_KEY?.trim();
    if (!apiKey) throw new Error('GROQ_API_KEY is missing');

    const response = await fetch('https://api.groq.com/openai/v1/chat/completions', {
      method: 'POST',
      headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: chatModel,
        messages: planMessages(requestContext),
        response_format: planFormat,
        reasoning_effort: 'low',
        include_reasoning: false,
        temperature: 0.1,
        max_completion_tokens: 512,
      }),
      cache: 'no-store',
      signal: AbortSignal.timeout(12000),
    });

    if (response.status === 429) {
      const seconds = Number(response.headers.get('Retry-After'));
      const retrySeconds = Number.isFinite(seconds) && seconds > 0 ? Math.ceil(seconds) : 60;
      providerRetryAt = Math.max(providerRetryAt, Date.now() + retrySeconds * 1000);
      return rateLimited(retrySeconds);
    }
    if (!response.ok) throw new Error(`Groq returned HTTP ${response.status}`);
    const result = await response.json();
    recordModelUsage('ask-data', chatModel, result.usage);
    const answer = renderPlan(result.choices?.[0]?.message?.content, requestContext);
    return sendAnswer(answer, 'provider');
  } catch (error) {
    console.error('Synora KPI chat unavailable', error instanceof Error ? error.message : 'Unknown error');
    return failed();
  } finally {
    activeProviderRequests--;
  }
}
