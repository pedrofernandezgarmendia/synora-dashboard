"use client";

import type { ReactNode } from "react";

export function Section({ title, children }: { title: string; children?: ReactNode }) {
  return <h3 className="section">{title}{children}</h3>;
}

export function Card({ title, sub, children, wide }: { title: string; sub?: string; children: ReactNode; wide?: boolean }) {
  return (
    <div className={`card ${wide ? "wide" : ""}`}>
      <h2>{title}</h2>
      {sub && <p className="card-sub">{sub}</p>}
      {children}
    </div>
  );
}

export function Stat({ label, value, note, tone }: { label: string; value: string; note?: string; tone?: "ai" | "neutral" }) {
  return (
    <div className="kpi">
      <div className="kpi-label">{label}</div>
      <div className={`kpi-value ${tone === "neutral" ? "neutral" : ""}`}>{value}</div>
      {note && <div className="kpi-note">{note}</div>}
    </div>
  );
}

export function Slider({
  label,
  value,
  min,
  max,
  step,
  onChange,
  format,
  hint,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  onChange: (v: number) => void;
  format: (v: number) => string;
  hint?: string;
}) {
  return (
    <label className="slider">
      <span className="slider-top">
        <span>{label}</span>
        <b>{format(value)}</b>
      </span>
      <input type="range" min={min} max={max} step={step} value={value} onChange={(e) => onChange(Number(e.target.value))} />
      {hint && <span className="slider-hint">{hint}</span>}
    </label>
  );
}

export function Tag({ children, tone = "muted" }: { children: ReactNode; tone?: "good" | "warn" | "bad" | "muted" }) {
  return <span className={`tag tag-${tone}`}>{children}</span>;
}

export function Callout({ children, title }: { children: ReactNode; title?: string }) {
  return (
    <div className="callout">
      {title && <b>{title}</b>}
      <div>{children}</div>
    </div>
  );
}

export function Source({ children }: { children: ReactNode }) {
  return <p className="src">{children}</p>;
}
