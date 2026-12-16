'use client';
import { useState } from 'react';

function niceTicks(min, max, count = 5) {
  if (min === max) { max = min + 1; }
  const span = max - min;
  const step0 = span / count;
  const mag = Math.pow(10, Math.floor(Math.log10(step0)));
  const norm = step0 / mag;
  const step = (norm < 1.5 ? 1 : norm < 3 ? 2 : norm < 7 ? 5 : 10) * mag;
  const lo = Math.floor(min / step) * step;
  const hi = Math.ceil(max / step) * step;
  const ticks = [];
  for (let v = lo; v <= hi + step / 2; v += step) ticks.push(Math.round(v * 1e6) / 1e6);
  return ticks;
}

export function Legend({ items }) {
  return (
    <div className="legend">
      {items.map((it) => (
        <span key={it.name}><i className={it.line ? 'line' : ''} style={{ background: it.color }} />{it.name}</span>
      ))}
    </div>
  );
}

/* Multi-series line chart. series: [{name, color, values, dashed}] */
export function LineChart({ series, labels, yFmt = (v) => v, height = 300, labelEvery = 1, refY, width = 520 }) {
  const [hover, setHover] = useState(null);
  const W = width, H = height, P = { l: 64, r: 16, t: 12, b: 28 };
  const all = series.flatMap((s) => s.values).concat(refY !== undefined ? [refY] : []);
  const ticks = niceTicks(Math.min(0, ...all), Math.max(...all));
  const y0 = ticks[0], y1 = ticks[ticks.length - 1];
  const n = labels.length;
  const x = (i) => P.l + (i * (W - P.l - P.r)) / Math.max(1, n - 1);
  const y = (v) => P.t + (1 - (v - y0) / (y1 - y0)) * (H - P.t - P.b);
  const onMove = (e) => {
    const r = e.currentTarget.getBoundingClientRect();
    const px = ((e.clientX - r.left) / r.width) * W;
    const i = Math.round(((px - P.l) / (W - P.l - P.r)) * (n - 1));
    setHover(i >= 0 && i < n ? i : null);
  };
  return (
    <div className="chart-box">
      <svg className="chart" viewBox={`0 0 ${W} ${H}`} onMouseMove={onMove} onMouseLeave={() => setHover(null)} role="img">
        {ticks.map((t) => (
          <g key={t}>
            <line className={t === 0 ? 'zero' : 'grid-line'} x1={P.l} x2={W - P.r} y1={y(t)} y2={y(t)} />
            <text x={P.l - 8} y={y(t) + 4} textAnchor="end">{yFmt(t)}</text>
          </g>
        ))}
        {labels.map((l, i) => (i % labelEvery === 0 ? <text key={i} x={x(i)} y={H - 8} textAnchor="middle">{l}</text> : null))}
        {refY !== undefined && <line x1={P.l} x2={W - P.r} y1={y(refY)} y2={y(refY)} stroke="#b3261e" strokeDasharray="4 4" />}
        {series.map((s) => (
          <polyline key={s.name} fill="none" stroke={s.color} strokeWidth="2.5" strokeLinejoin="round" strokeDasharray={s.dashed ? '6 5' : undefined}
            points={s.values.map((v, i) => `${x(i)},${y(v)}`).join(' ')} />
        ))}
        {hover !== null && (
          <g>
            <line x1={x(hover)} x2={x(hover)} y1={P.t} y2={H - P.b} stroke="#9a95b8" strokeDasharray="3 3" />
            {series.map((s) => <circle key={s.name} cx={x(hover)} cy={y(s.values[hover])} r="4" fill={s.color} stroke="#fff" strokeWidth="2" />)}
          </g>
        )}
      </svg>
      {hover !== null && (
        <div className="tip" style={{ left: `${(x(hover) / W) * 100}%`, top: 0 }}>
          <b>{labels[hover]}</b>
          {series.map((s) => <div key={s.name}>{s.name}: {yFmt(s.values[hover])}</div>)}
        </div>
      )}
    </div>
  );
}

/* Bar chart. groups: labels; series: [{name,color,values}]; stacked or grouped */
export function BarChart({ labels, series, yFmt = (v) => v, height = 300, stacked = false, labelEvery = 1, width = 520 }) {
  const [hover, setHover] = useState(null);
  const W = width, H = height, P = { l: 64, r: 12, t: 12, b: 28 };
  const totals = labels.map((_, i) => (stacked ? series.reduce((a, s) => a + Math.max(0, s.values[i]), 0) : Math.max(...series.map((s) => s.values[i]))));
  const mins = labels.map((_, i) => Math.min(0, ...series.map((s) => s.values[i])));
  const ticks = niceTicks(Math.min(0, ...mins), Math.max(...totals));
  const y0 = ticks[0], y1 = ticks[ticks.length - 1];
  const n = labels.length;
  const band = (W - P.l - P.r) / n;
  const y = (v) => P.t + (1 - (v - y0) / (y1 - y0)) * (H - P.t - P.b);
  const bw = stacked ? Math.min(46, band * 0.62) : Math.min(28, (band * 0.75) / series.length);
  return (
    <div className="chart-box">
      <svg className="chart" viewBox={`0 0 ${W} ${H}`} onMouseLeave={() => setHover(null)} role="img">
        {ticks.map((t) => (
          <g key={t}>
            <line className={t === 0 ? 'zero' : 'grid-line'} x1={P.l} x2={W - P.r} y1={y(t)} y2={y(t)} />
            <text x={P.l - 8} y={y(t) + 4} textAnchor="end">{yFmt(t)}</text>
          </g>
        ))}
        {labels.map((l, i) => {
          const cx = P.l + band * i + band / 2;
          let acc = 0;
          return (
            <g key={i} onMouseEnter={() => setHover(i)}>
              <rect x={P.l + band * i} y={P.t} width={band} height={H - P.t - P.b} fill={hover === i ? 'rgba(106,71,245,0.05)' : 'transparent'} />
              {series.map((s, k) => {
                const v = s.values[i];
                if (stacked) {
                  const top = y(acc + v), bot = y(acc);
                  acc += v;
                  return <rect key={s.name} x={cx - bw / 2} y={top} width={bw} height={Math.max(0, bot - top)} fill={s.color} rx="2" />;
                }
                const bx = cx - (bw * series.length) / 2 + k * bw;
                const top = v >= 0 ? y(v) : y(0);
                return <rect key={s.name} x={bx + 1} y={top} width={bw - 2} height={Math.abs(y(v) - y(0))} fill={s.color} rx="2" />;
              })}
              {i % labelEvery === 0 && <text x={cx} y={H - 8} textAnchor="middle">{l}</text>}
            </g>
          );
        })}
      </svg>
      {hover !== null && (
        <div className="tip" style={{ left: `${((P.l + band * hover + band / 2) / W) * 100}%`, top: 0 }}>
          <b>{labels[hover]}</b>
          {series.map((s) => <div key={s.name}>{s.name}: {yFmt(s.values[hover])}</div>)}
        </div>
      )}
    </div>
  );
}

/* Horizontal bars for comparisons */
export function HBars({ rows, fmt = (v) => v, color = 'var(--accent)' }) {
  const max = Math.max(1, ...rows.map((r) => r.value));
  return (
    <div style={{ display: 'grid', gap: 10 }}>
      {rows.map((r) => (
        <div key={r.label}>
          <div className="kpi-row" style={{ margin: '0 0 4px' }}><span>{r.label}</span><b className="tnum">{fmt(r.value)}</b></div>
          <div className="bar-track"><div className="bar-fill" style={{ width: `${(r.value / max) * 100}%`, background: r.color || color }} /></div>
        </div>
      ))}
    </div>
  );
}
