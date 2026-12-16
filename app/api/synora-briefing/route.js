import { unstable_cache } from 'next/cache';
import { recordModelUsage } from '../model-usage';

export const runtime = 'nodejs';

const model = 'openai/gpt-oss-120b';
const context = [
  'Synora is an investor dashboard for a proposed AI workforce for insurance workflows.',
  'Summary gives the overview. Demand, Market, and Go-to-market cover the opportunity and plan.',
  'Product & rivals, Business model, and Financials & ask cover the product, economics, and funding.',
  'The financial model uses Conservative, Base, and Upside scenarios for January 2027 through December 2029. These are assumptions.',
  'Plan & team, Diligence, and Sources help readers review supporting information.',
  'Pilot demo is a simulation and should not be read as live operating results.',
].join('\n');

const getBriefing = unstable_cache(async () => {
  const apiKey = process.env.GROQ_API_KEY?.trim();
  if (!apiKey) throw new Error('GROQ_API_KEY is missing');

  const response = await fetch('https://api.groq.com/openai/v1/chat/completions', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      model,
      messages: [
        { role: 'system', content: 'Write two short paragraphs guiding an investor through the dashboard. Start directly with the guidance. Use only the supplied facts and distinguish projected scenarios and simulations from measured results. Use plain text with no headings, lists, or Markdown. Do not invent metrics.' },
        { role: 'user', content: context },
      ],
      reasoning_effort: 'low',
      include_reasoning: false,
      max_completion_tokens: 512,
    }),
    signal: AbortSignal.timeout(10000),
  });

  if (!response.ok) throw new Error(`Groq returned HTTP ${response.status}`);

  const data = await response.json();
  recordModelUsage('briefing', model, data.usage);
  const briefing = data.choices?.[0]?.message?.content?.replace(/\*\*(.+?)\*\*/g, '$1').trim();
  if (!briefing) throw new Error('Groq returned an empty briefing');
  return briefing;
}, ['synora-groq-investor-briefing-v2'], { revalidate: 86400 });

export async function GET(request) {
  if (new URL(request.url).search) {
    return Response.json({ error: 'This endpoint does not accept parameters.' }, { status: 400 });
  }

  try {
    return Response.json({ briefing: await getBriefing(), model }, {
      headers: { 'Cache-Control': 'public, max-age=0, s-maxage=3600, stale-while-revalidate=86400' },
    });
  } catch (error) {
    console.error('Synora briefing unavailable', error instanceof Error ? error.message : 'Unknown error');
    return Response.json({ error: 'Briefing unavailable.' }, {
      status: 503,
      headers: { 'Cache-Control': 'no-store' },
    });
  }
}
