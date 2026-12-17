import { unstable_cache } from 'next/cache';
import { postToSynoraWebhook, readWebhookConfig } from '../synora-webhook.js';
import { checkLabAccess } from '../lab-access.js';

export const runtime = 'nodejs';

const checkDemoConnection = unstable_cache(async () => {
  const config = readWebhookConfig();
  if (!config) throw new Error('Workflow unavailable');
  const response = await postToSynoraWebhook(config, { projectName: 'Synora Studio' }, 8000);
  if (!response.ok) throw new Error('Workflow did not respond successfully');
  const data = await response.json();
  if (typeof data?.message !== 'string' || !data.message.trim()) throw new Error('Expected a workflow greeting');
  return { message: 'Conexión con n8n verificada.' };
}, ['synora-public-workflow-check-v1'], { revalidate: 120 });

let pendingDemoCheck;
let pauseUntil = 0;

export async function GET(request) {
  if (new URL(request.url).search || request.headers.get('sec-fetch-site') === 'cross-site') {
    return Response.json({ error: 'Abre Synora para comprobar la conexión.' }, { status: 400 });
  }
  const unavailable = () => Response.json({ error: 'No se pudo comprobar la conexión. Intenta de nuevo en unos segundos.' }, {
    status: 503, headers: { 'Cache-Control': 'no-store', 'Retry-After': '30' },
  });
  if (Date.now() < pauseUntil) return unavailable();
  pendingDemoCheck ??= checkDemoConnection().finally(() => { pendingDemoCheck = null; });
  try {
    const result = await pendingDemoCheck;
    return Response.json(result, { headers: { 'Cache-Control': 'public, max-age=0, s-maxage=60' } });
  } catch {
    pauseUntil = Date.now() + 30_000;
    return unavailable();
  }
}

export async function POST(request) {
  const denied = checkLabAccess(request);
  if (denied) return denied;
  if (request.headers.get('sec-fetch-site') === 'cross-site') {
    return Response.json({ error: 'Solicitud no permitida.' }, { status: 403 });
  }

  let projectName = 'Synora Studio';
  if (request.body) {
    const input = await request.json().catch(() => null);
    projectName = typeof input?.projectName === 'string' ? input.projectName.trim() : '';
    if (!/^[\p{L}\p{N}][\p{L}\p{M}\p{N} &.'’-]{0,59}$/u.test(projectName)) {
      return Response.json({ error: 'Enter a project name of 1–60 characters using letters, numbers, spaces, or common punctuation.' }, { status: 400 });
    }
  }

  const config = readWebhookConfig();
  if (!config) {
    return Response.json({ error: 'La conexión con n8n aún no está configurada.' }, { status: 503 });
  }

  try {
    const response = await postToSynoraWebhook(config, { projectName });

    if (response.status === 401 || response.status === 403) {
      return Response.json({ error: 'n8n rechazó la autenticación del webhook.' }, { status: 502 });
    }
    if (response.status === 404) {
      return Response.json({ error: 'n8n no encontró el webhook publicado.' }, { status: 502 });
    }
    if (!response.ok) {
      return Response.json({ error: 'El flujo de n8n no pudo completar la solicitud.' }, { status: 502 });
    }

    const data = await response.json().catch(() => null);
    if (typeof data?.message !== 'string' || !data.message.trim()) {
      return Response.json({ error: 'n8n respondió sin un saludo válido.' }, { status: 502 });
    }

    return Response.json({ message: data.message.trim() });
  } catch (error) {
    if (error.name === 'TimeoutError') {
      return Response.json({ error: 'n8n tardó demasiado en responder.' }, { status: 504 });
    }
    return Response.json({ error: 'No se pudo conectar con n8n.' }, { status: 502 });
  }
}
