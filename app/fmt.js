export function usd(v, digits) {
  const a = Math.abs(v), s = v < 0 ? '−' : '';
  if (a >= 1e9) return `${s}$${(a / 1e9).toFixed(digits ?? (a >= 1e10 ? 0 : 1))}B`;
  if (a >= 1e6) return `${s}$${(a / 1e6).toFixed(digits ?? (a >= 1e7 ? 0 : 1))}M`;
  if (a >= 1e3) return `${s}$${(a / 1e3).toFixed(digits ?? 0)}K`;
  return `${s}$${a.toFixed(digits ?? 0)}`;
}
export const pct = (v, d = 0) => `${(v * 100).toFixed(d)}%`;
export const num = (v, d = 0) => v.toLocaleString('en-US', { maximumFractionDigits: d, minimumFractionDigits: d });
