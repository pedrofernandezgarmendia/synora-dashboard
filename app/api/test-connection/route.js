import { postToSynoraWebhook, readWebhookConfig } from '../synora-webhook.js';
import { checkLabAccess } from '../lab-access.js';

export const runtime = 'nodejs';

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
