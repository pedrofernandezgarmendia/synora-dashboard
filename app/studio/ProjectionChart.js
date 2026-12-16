'use client';

import { useEffect, useRef } from 'react';
import styles from './Studio.module.css';

const ink = '#89a69b';
const grid = '#253932';
const baseline = '#7faca0';
const cashFloor = '#f49d7c';
const labels = [[0, 'ENE 27'], [6, 'JUL 27'], [12, 'ENE 28'], [18, 'JUL 28'], [24, 'ENE 29'], [30, 'JUL 29'], [35, 'DIC 29']];

function tick(value) {
  const absolute = Math.abs(value);
  const natural = absolute >= 1e6 ? `${+(absolute / 1e6).toFixed(1)}M` : `${Math.round(absolute / 1000)}k`;
  return `${value < 0 ? '−' : ''}$${value === 0 ? '0' : natural}`;
}

function draw(canvas, series, comparison, selected, accent) {
  const width = canvas.clientWidth;
  const height = canvas.clientHeight;
  if (width <= 0 || height <= 0) return;
  const ratio = Math.min(window.devicePixelRatio || 1, 2);
  const pixelWidth = Math.round(width * ratio);
  const pixelHeight = Math.round(height * ratio);
  if (canvas.width !== pixelWidth || canvas.height !== pixelHeight) {
    canvas.width = pixelWidth;
    canvas.height = pixelHeight;
  }
  const ctx = canvas.getContext('2d');
  ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
  ctx.clearRect(0, 0, width, height);

  const left = width < 450 ? 42 : 54;
  const right = width - 14;
  const top = 22;
  const bottom = height - 31;
  const length = series.length - 1;
  const values = comparison ? [...series, ...comparison] : series;
  const rawMin = Math.min(0, ...values);
  const rawMax = Math.max(1000, ...values);
  const units = (rawMax - rawMin) / 4;
  const magnitude = 10 ** Math.floor(Math.log10(units));
  const step = [1, 2, 2.5, 5, 10].find((candidate) => candidate * magnitude >= units) * magnitude;
  const min = Math.floor(rawMin / step) * step;
  const max = Math.ceil(rawMax / step) * step;
  const plotWidth = right - left;
  const x = (i) => left + plotWidth * i / length;
  const y = (value) => bottom - (bottom - top) * (value - min) / (max - min);

  ctx.font = '10px ui-monospace, Consolas, monospace';
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'right';
  ctx.lineWidth = 1;
  for (let value = min; value <= max; value += step) {
    const at = y(value);
    ctx.strokeStyle = value === 0 && min < 0 ? cashFloor : grid;
    ctx.setLineDash(value === 0 ? [4, 5] : []);
    ctx.beginPath(); ctx.moveTo(left, at); ctx.lineTo(right, at); ctx.stroke();
    ctx.fillStyle = value === 0 && min < 0 ? cashFloor : ink;
    ctx.fillText(tick(value), left - 8, at);
  }
  ctx.setLineDash([]);
  ctx.textAlign = 'center';
  for (const [month, label] of labels) {
    if (width < 470 && month !== 35 && month % 12 !== 0) continue;
    const at = x(month);
    ctx.fillStyle = ink;
    ctx.fillText(label, Math.min(width - 23, Math.max(22, at)), bottom + 19);
  }

  function path(points) {
    ctx.beginPath();
    points.forEach((value, index) => (index === 0 ? ctx.moveTo(x(index), y(value)) : ctx.lineTo(x(index), y(value))));
  }

  path(series);
  ctx.lineTo(right, bottom); ctx.lineTo(left, bottom); ctx.closePath();
  const fill = ctx.createLinearGradient(0, top, 0, bottom);
  fill.addColorStop(0, `${accent}36`);
  fill.addColorStop(1, `${accent}03`);
  ctx.fillStyle = fill;
  ctx.fill();

  if (comparison) {
    path(comparison);
    ctx.setLineDash([5, 5]);
    ctx.strokeStyle = baseline;
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.setLineDash([]);
  }

  path(series);
  ctx.lineJoin = 'round';
  ctx.lineWidth = 2.5;
  ctx.strokeStyle = accent;
  ctx.stroke();

  const focusX = x(selected);
  const focusY = y(series[selected]);
  ctx.setLineDash([3, 5]);
  ctx.strokeStyle = `${accent}86`;
  ctx.lineWidth = 1;
  ctx.beginPath(); ctx.moveTo(focusX, top); ctx.lineTo(focusX, bottom); ctx.stroke();
  ctx.setLineDash([]);
  ctx.fillStyle = `${accent}40`;
  ctx.beginPath(); ctx.arc(focusX, focusY, 9, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = accent;
  ctx.beginPath(); ctx.arc(focusX, focusY, 4.25, 0, Math.PI * 2); ctx.fill();
}

export default function ProjectionChart({ series, comparison, selected, onSelect, accent, description }) {
  const canvas = useRef(null);
  const latestDraw = useRef(null);

  useEffect(() => {
    const observer = new ResizeObserver(() => latestDraw.current?.());
    observer.observe(canvas.current);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    latestDraw.current = () => draw(canvas.current, series, comparison, selected, accent);
    latestDraw.current();
  }, [series, comparison, selected, accent]);

  function select(event) {
    const rect = event.currentTarget.getBoundingClientRect();
    const left = rect.width < 450 ? 42 : 54;
    const point = Math.round((event.clientX - rect.left - left) / (rect.width - left - 14) * (series.length - 1));
    onSelect(Math.max(0, Math.min(series.length - 1, point)));
  }

  return <canvas ref={canvas} className={styles.canvas} role="img" aria-label={description} onPointerMove={(event) => { if (event.pointerType === 'mouse') select(event); }} onPointerDown={select} />;
}
