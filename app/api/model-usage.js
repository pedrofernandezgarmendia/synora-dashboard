// Groq's GPT OSS 20B public model-card rates in USD per million tokens.
const rates = { input: 0.17, cachedInput: 0.09, output: 0.36 };

export function recordModelUsage(feature, model, usage) {
  if (!Number.isSafeInteger(usage?.prompt_tokens) || usage.prompt_tokens < 0
      || !Number.isSafeInteger(usage?.completion_tokens) || usage.completion_tokens < 0) {
    console.info('Synora model usage unavailable', JSON.stringify({ feature, model }));
    return;
  }
  const input = usage.prompt_tokens;
  const output = usage.completion_tokens;
  const cached = usage.prompt_tokens_details?.cached_tokens ?? 0;
  const cachedInput = Number.isSafeInteger(cached) && cached >= 0 ? Math.min(cached, input) : 0;
  const estimatedUsd = model === 'openai/gpt-oss-20b'
    ? ((input - cachedInput) * rates.input + cachedInput * rates.cachedInput + output * rates.output) / 1_000_000
    : null;
  console.info('Synora model usage', JSON.stringify({ feature, model, input, cachedInput, output, estimatedUsd }));
}
