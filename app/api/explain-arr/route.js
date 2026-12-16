import { unstable_cache } from 'next/cache';
import model, { readStudioInputs, simulateStudio } from '../../model';
import { recordModelUsage } from '../model-usage';

export const runtime = 'nodejs';

const instruction = 'You explain dashboard figures to a business reader. Use only the figures provided and keep their units. In up to three sentences, describe what changed and suggest one possible reason, clearly labelled as a hypothesis. End with one thing the reader could check.';
const dollars = new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 });
const modelId = 'openai/gpt-oss-20b';

const explain = unstable_cache(async (figures, language) => {
  const apiKey = process.env.GROQ_API_KEY?.trim();
  if (!apiKey) throw new Error('GROQ_API_KEY is missing');

  const { current, previous, changeInArr } = figures;
  const amount = (value) => `US$${dollars.format(value)}`;
  const difference = amount(Math.abs(changeInArr));
  const spanish = language === 'es';
  const movement = changeInArr === 0 ? 'held steady' : `${changeInArr > 0 ? 'rose' : 'fell'} by ${difference}`;
  const movimiento = changeInArr === 0 ? 'se mantuvo estable' : `${changeInArr > 0 ? 'subió' : 'bajó'} ${difference}`;
  const change = spanish
    ? `El ARR proyectado ${movimiento}, de ${amount(previous.arr)} al cierre de ${previous.endOfYear} a ${amount(current.arr)} al cierre de ${current.endOfYear}.`
    : `Projected ARR ${movement}, from ${amount(previous.arr)} at end-${previous.endOfYear} to ${amount(current.arr)} at end-${current.endOfYear}.`;
  const explanations = spanish ? {
    brokers: {
      hypothesis: `El cambio de ${previous.brokers} a ${current.brokers} corredores proyectados podría explicar parte de la variación del ARR.`,
      check: 'Revisa cuántos corredores supone captar y retener el modelo.',
    },
    insurers: {
      hypothesis: `El cambio de ${previous.insurers} a ${current.insurers} aseguradoras proyectadas podría explicar parte de la variación del ARR.`,
      check: 'Revisa cuántas aseguradoras supone captar y retener el modelo.',
    },
    client_mix: {
      hypothesis: 'El cambio en la mezcla proyectada de corredores y aseguradoras podría explicar parte de la variación del ARR.',
      check: 'Revisa las tarifas recurrentes que el modelo aplica a cada tipo de cliente.',
    },
  } : {
    brokers: {
      hypothesis: `The shift in projected broker count from ${previous.brokers} to ${current.brokers} may help explain the ARR change.`,
      check: 'Review the model’s assumptions for how many brokers sign and how many stay.',
    },
    insurers: {
      hypothesis: `The shift in projected insurer count from ${previous.insurers} to ${current.insurers} may help explain the ARR change.`,
      check: 'Review the model’s assumptions for how many insurers sign and how many stay.',
    },
    client_mix: {
      hypothesis: 'The projected change in the mix of brokers and insurers may help explain the ARR change.',
      check: 'Review the monthly recurring fees assumed for brokers and insurers in this scenario.',
    },
  };

  const response = await fetch('https://api.groq.com/openai/v1/chat/completions', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      model: modelId,
      messages: [
        { role: 'system', content: `${instruction} These are projections. Select the hypothesis and check that best fit the supplied figures by returning the key of one supported explanation. The interface displays the verified change and the selected explanation.` },
        { role: 'user', content: JSON.stringify({ figures, change, explanations }) },
      ],
      response_format: {
        type: 'json_schema',
        json_schema: {
          name: 'arr_explanation',
          strict: true,
          schema: {
            type: 'object',
            properties: {
              explanation: { type: 'string', enum: Object.keys(explanations) },
            },
            required: ['explanation'],
            additionalProperties: false,
          },
        },
      },
      reasoning_effort: 'low',
      include_reasoning: false,
      max_completion_tokens: 512,
    }),
    signal: AbortSignal.timeout(10000),
  });

  if (!response.ok) throw new Error(`Groq returned HTTP ${response.status}`);

  const data = await response.json();
  recordModelUsage('explain-arr', modelId, data.usage);
  const selection = JSON.parse(data.choices?.[0]?.message?.content ?? '{}');
  if (!selection || Object.keys(selection).length !== 1 || !Object.hasOwn(explanations, selection.explanation)) {
    throw new Error('Groq returned an invalid explanation');
  }
  return { change, ...explanations[selection.explanation] };
}, ['synora-arr-explanation-v4'], { revalidate: 86400 });

export async function GET(request) {
  const filters = new URL(request.url).searchParams;
  const scenario = filters.get('scenario');
  const language = filters.get('language') ?? 'en';
  const { assumptions } = readStudioInputs(filters);
  const valid = { scenario, language, brokers: String(assumptions.brokers), insurers: String(assumptions.insurers) };
  if (!Object.hasOwn(model, scenario) || !['en', 'es'].includes(language) ||
      [...filters].some(([key, value]) => !Object.hasOwn(valid, key) || valid[key] !== value || filters.getAll(key).length !== 1)) {
    return Response.json({ error: 'Select a valid financial scenario.' }, { status: 400 });
  }

  const [, previous, current] = simulateStudio(scenario, assumptions).years;
  const figures = {
    scenario,
    metric: 'Projected annual recurring revenue',
    unit: 'USD per year',
    current: { endOfYear: current.year, arr: current.arr, brokers: current.b, insurers: current.i },
    previous: { endOfYear: previous.year, arr: previous.arr, brokers: previous.b, insurers: previous.i },
    changeInArr: current.arr - previous.arr,
  };

  try {
    return Response.json(await explain(figures, language), {
      headers: { 'Cache-Control': 'public, max-age=0, s-maxage=3600' },
    });
  } catch (error) {
    console.error('ARR explanation unavailable', error instanceof Error ? error.message : 'Unknown error');
    return Response.json({ error: 'Explanation unavailable.' }, {
      status: 503,
      headers: { 'Cache-Control': 'no-store' },
    });
  }
}
