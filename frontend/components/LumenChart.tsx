"use client";

import { useId, useState } from "react";

export interface ChartDataPoint {
  label: string;
  value: number;
  formattedValue?: string;
  color?: string;
}

export interface LumenChartProps {
  type?: "bar" | "line" | "donut" | "pie";
  title?: string;
  subtitle?: string;
  data: ChartDataPoint[];
}

type View = "bar" | "line" | "donut" | "table";

// Categorical slots in a fixed order (validated palette; values live in globals.css per theme).
const SLOTS = 8;
const slot = (index: number) => `var(--series-${(index % SLOTS) + 1})`;
const fmt = (point: ChartDataPoint) => point.formattedValue || point.value.toLocaleString();

/** A share chart can't show more than eight colours honestly: the smallest slices fold into "Other". */
function foldForShares(points: ChartDataPoint[]): ChartDataPoint[] {
  if (points.length <= SLOTS) return points;
  const sorted = [...points].sort((a, b) => Math.abs(b.value) - Math.abs(a.value));
  const kept = sorted.slice(0, SLOTS - 1);
  const rest = sorted.slice(SLOTS - 1).reduce((sum, point) => sum + point.value, 0);
  return [...kept, { label: "Other", value: rest }];
}

const VIEWS: Array<{ id: View; label: string; path: JSX.Element }> = [
  { id: "bar", label: "Bars", path: <path d="M5 19V11M12 19V5M19 19v-6" /> },
  { id: "line", label: "Line", path: <path d="m4 17 5-6 4 3 7-8" /> },
  { id: "donut", label: "Shares", path: <><circle cx="12" cy="12" r="8" /><circle cx="12" cy="12" r="3.5" /></> },
  { id: "table", label: "Table", path: <path d="M4 6h16M4 12h16M4 18h16" /> },
];

export default function LumenChart({ type = "bar", title, subtitle, data }: LumenChartProps) {
  const [view, setView] = useState<View>(type === "pie" ? "donut" : type);
  const [hovered, setHovered] = useState<number | null>(null);
  const gradientId = useId();

  const points = (data ?? []).filter((point) => Number.isFinite(point.value));
  if (points.length === 0) return null;
  const maxValue = Math.max(...points.map((point) => Math.abs(point.value)), 1);
  const shares = foldForShares(points);
  const total = shares.reduce((sum, point) => sum + Math.abs(point.value), 0) || 1;
  const hoverList = view === "donut" ? shares : points;
  const active = hovered !== null ? hoverList[hovered] : undefined;

  return (
    <figure className="chart">
      <figcaption className="chart-head">
        <div>
          {title && <h4>{title}</h4>}
          {subtitle && <p>{subtitle}</p>}
        </div>
        <div className="chart-views" role="tablist" aria-label="Chart view">
          {VIEWS.map((option) => (
            <button key={option.id} role="tab" aria-selected={view === option.id} className={view === option.id ? "is-on" : ""} onClick={() => { setView(option.id); setHovered(null); }} title={option.label}>
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">{option.path}</svg>
              <span>{option.label}</span>
            </button>
          ))}
        </div>
      </figcaption>

      {view === "bar" && (
        <div className="chart-bars" onMouseLeave={() => setHovered(null)}>
          {points.map((point, index) => (
            <div key={index} className={`chart-bar-row ${hovered === index ? "is-hovered" : ""}`} onMouseEnter={() => setHovered(index)}>
              <span className="chart-bar-label" title={point.label}>{point.label}</span>
              <span className="chart-bar-track"><span className="chart-bar-fill" style={{ width: `${Math.max(1.5, (Math.abs(point.value) / maxValue) * 100)}%` }} /></span>
              <span className="chart-bar-value">{fmt(point)}</span>
            </div>
          ))}
        </div>
      )}

      {view === "line" && (() => {
        const count = points.length;
        const step = count > 1 ? 440 / (count - 1) : 0;
        const coords = points.map((point, index) => ({ x: count > 1 ? 30 + index * step : 250, y: 150 - (Math.abs(point.value) / maxValue) * 125 }));
        const line = coords.map((c, index) => `${index ? "L" : "M"} ${c.x} ${c.y}`).join(" ");
        const area = `${line} L ${coords[coords.length - 1].x} 150 L ${coords[0].x} 150 Z`;
        return (
          <div className="chart-line">
            <svg viewBox="0 0 500 160" preserveAspectRatio="none" role="img" aria-label={title ?? "Line chart"} onMouseLeave={() => setHovered(null)}>
              <defs>
                <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" style={{ stopColor: "var(--series-1)", stopOpacity: 0.18 }} />
                  <stop offset="100%" style={{ stopColor: "var(--series-1)", stopOpacity: 0 }} />
                </linearGradient>
              </defs>
              {[25, 87.5, 150].map((y) => <line key={y} x1="20" x2="480" y1={y} y2={y} className="chart-grid" />)}
              <path d={area} fill={`url(#${gradientId})`} />
              <path d={line} className="chart-line-path" vectorEffect="non-scaling-stroke" />
              {hovered !== null && coords[hovered] && <line x1={coords[hovered].x} x2={coords[hovered].x} y1="20" y2="150" className="chart-crosshair" vectorEffect="non-scaling-stroke" />}
              {coords.map((c, index) => (
                <g key={index} onMouseEnter={() => setHovered(index)}>
                  <rect x={c.x - Math.max(step, 20) / 2} y="0" width={Math.max(step, 20)} height="160" fill="transparent" />
                </g>
              ))}
            </svg>
            <div className="chart-line-dots" aria-hidden="true">
              {coords.map((c, index) => <span key={index} className={hovered === index ? "is-hovered" : ""} style={{ left: `${(c.x / 500) * 100}%`, top: `${(c.y / 160) * 100}%` }} />)}
            </div>
            <div className="chart-line-labels">
              {points.map((point, index) => {
                // Label every point when they fit; otherwise every nth, plus whichever is hovered.
                const every = Math.ceil(count / 7);
                if (index % every !== 0 && index !== count - 1 && hovered !== index) return null;
                return <span key={index} title={point.label} className={hovered === index ? "is-hovered" : ""} style={{ left: `${(coords[index].x / 500) * 100}%` }}>{point.label}</span>;
              })}
            </div>
          </div>
        );
      })()}

      {view === "donut" && (
        <div className="chart-donut">
          <svg viewBox="0 0 160 160" width="156" height="156" role="img" aria-label={title ?? "Share chart"} onMouseLeave={() => setHovered(null)}>
            {(() => {
              let start = 0;
              const radius = 58;
              const circumference = 2 * Math.PI * radius;
              const gap = shares.length > 1 ? 2 : 0;
              return shares.map((point, index) => {
                const length = (Math.abs(point.value) / total) * circumference;
                const dash = `${Math.max(0, length - gap)} ${circumference}`;
                const offset = -start;
                start += length;
                return (
                  <circle key={index} cx="80" cy="80" r={radius} fill="none" strokeWidth={hovered === index ? 20 : 16} strokeDasharray={dash} strokeDashoffset={offset} transform="rotate(-90 80 80)"
                    style={{ stroke: slot(index), opacity: hovered !== null && hovered !== index ? 0.35 : 1, transition: "opacity .15s ease, stroke-width .15s ease" }}
                    onMouseEnter={() => setHovered(index)} />
                );
              });
            })()}
            <text x="80" y="78" textAnchor="middle" className="chart-donut-total">{active ? `${Math.round((Math.abs(active.value) / total) * 100)}%` : shares.length}</text>
            <text x="80" y="95" textAnchor="middle" className="chart-donut-caption">{active ? "of total" : "groups"}</text>
          </svg>
          <ul className="chart-legend" onMouseLeave={() => setHovered(null)}>
            {shares.map((point, index) => (
              <li key={index} className={hovered === index ? "is-hovered" : ""} onMouseEnter={() => setHovered(index)}>
                <i style={{ background: slot(index) }} aria-hidden="true" />
                <span className="chart-legend-name" title={point.label}>{point.label}</span>
                <span className="chart-legend-pct">{Math.round((Math.abs(point.value) / total) * 100)}%</span>
                <span className="chart-legend-value">{fmt(point)}</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {view === "table" && (
        <div className="answer-table-wrap">
          <table className="answer-table">
            <thead><tr><th>Label</th><th className="num">Value</th></tr></thead>
            <tbody>{points.map((point, index) => <tr key={index}><td>{point.label}</td><td className="num">{fmt(point)}</td></tr>)}</tbody>
          </table>
        </div>
      )}

      {view !== "table" && (
        <p className="chart-readout" aria-live="polite">
          {active ? <><strong>{active.label}</strong><span>{fmt(active)}</span></> : <span className="chart-readout-hint">Hover a mark to read its value</span>}
        </p>
      )}
    </figure>
  );
}
