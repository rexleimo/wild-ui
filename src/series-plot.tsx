'use client';

import { useLocale } from './locale.js';
import { useId, useState, type PointerEvent, type ReactNode } from 'react';

export interface ChartSeries { id: string; label: string }
export interface ChartPoint { id: string; label: string; values: Readonly<Record<string, number>> }
export interface SeriesPlotProps {
  type: 'line' | 'area' | 'stacked-bar';
  label: string;
  series: readonly ChartSeries[];
  data: readonly ChartPoint[];
  unit?: string;
  max?: number;
  formatValue?: (value: number) => string;
  formatTick?: (value: number) => string;
  empty?: ReactNode;
  actions?: ReactNode;
}

const width = 600, height = 144;
const ticks = [4, 3, 2, 1, 0];
const inks = ['var(--rw-ink)', 'var(--rw-danger)', 'var(--rw-info)', 'var(--rw-success)'];
const dashes = ['none', '7 4', '2 3', '8 3 2 3'];
const ink = (i: number) => inks[i % inks.length];

function scaleLimit(peak: number) {
  if (!peak) return 1;
  const step = 10 ** Math.floor(Math.log10(peak / 4));
  return Math.ceil(peak / (4 * step)) * 4 * step;
}

function Swatch({ index, stacked }: { index: number; stacked: boolean }) {
  return <svg aria-hidden="true" width="18" height="10" color={ink(index)}>
    {stacked ? <>
      <rect width="18" height="10" fill="currentColor" />
      {index % 4 !== 0 && <path d="M0 10L6 0M6 10L12 0M12 10L18 0" stroke="var(--rw-paper)" />}
    </> : <path d="M0 5H18" stroke="currentColor" strokeWidth="2.5" strokeDasharray={dashes[index % 4]} />}
  </svg>;
}

export function SeriesPlot({ type, label, series, data, max, formatValue = String, formatTick = formatValue,
  unit, empty, actions }: SeriesPlotProps) {
  const en = useLocale() === 'en-US';
  if (empty === undefined) empty = en ? "No data" : '暂无数据';
  const id = useId();
  const [cursor, setCursor] = useState<number | null>(null);
  const stacked = type === 'stacked-bar';
  // Keep the series aligned. A missing measurement is different from a measured zero.
  const points = series.length ? data.filter(({ values }) =>
    series.every(s => Number.isFinite(values[s.id]) && values[s.id] >= 0)) : [];
  const count = points.length;
  const last = count - 1;
  const index = Math.min(cursor ?? last, last);
  const current = points[index];
  const sums = points.map(p => series.reduce((sum, s) => sum + p.values[s.id], 0));
  const peak = stacked ? sums.reduce((v, n) => Math.max(v, n), 0)
    : points.reduce((v, p) => series.reduce((m, s) => Math.max(m, p.values[s.id]), v), 0);
  const limit = max && Number.isFinite(max) && max >= peak ? max : scaleLimit(peak);
  const slot = width / Math.max(1, count);
  const x = (i: number) => (i + .5) * slot;
  const y = (value: number) => height * (1 - value / limit);
  const total = (s: ChartSeries) => points.reduce((sum, p) => sum + p.values[s.id], 0);
  const caption = <figcaption id={id}><strong>{label}{unit && <small> / {unit}</small>}</strong>{actions}</figcaption>;
  if (!current) return <figure className="rw-plot" aria-labelledby={id}>{caption}<div className="rw-plot-empty">{empty}</div></figure>;

  function pointAt(event: PointerEvent<HTMLDivElement>) {
    const bounds = event.currentTarget.getBoundingClientRect();
    const fraction = (event.clientX - bounds.left) / bounds.width;
    setCursor(Math.min(last, Math.max(0, Math.floor(fraction * count))));
  }
  const at = x(index) / width * 100;
  const guide = stacked ? sums[index] : current.values[series[0].id];
  const stride = Math.ceil(count / 6);
  const reading = series.map(s => s.label + ' ' + formatValue(current.values[s.id]) + (unit ?? '')).join(en ? ', ' : '，');
  return <figure className="rw-plot" data-type={type} aria-labelledby={id}>
    {caption}
    <div className="rw-plot-legend">
      {series.map((s, i) => <span key={s.id}><Swatch index={i} stacked={stacked}/>{s.label} <b>{formatValue(total(s))}</b></span>)}
    </div>
    <div className="rw-plot-layout">
      <div className="rw-plot-scale" aria-hidden="true">
        {ticks.map(t => <span key={t}>{formatTick(Number((limit * t / 4).toPrecision(12)))}</span>)}
      </div>
      <div className="rw-plot-field" role="slider" tabIndex={0} aria-label={label}
        aria-valuemin={0} aria-valuemax={last} aria-valuenow={index} aria-valuetext={current.label + (en ? ', ' : '，') + reading}
        onPointerMove={pointAt} onPointerDown={pointAt}
        onPointerLeave={e => { if (e.pointerType !== 'touch') setCursor(null); }}
        onPointerCancel={() => setCursor(null)}
        onFocus={() => setCursor(previous => previous ?? last)} onBlur={() => setCursor(null)}
        onKeyDown={event => {
          switch (event.key) {
            case 'ArrowLeft': case 'ArrowDown': setCursor(Math.max(0, index - 1)); break;
            case 'ArrowRight': case 'ArrowUp': setCursor(Math.min(last, index + 1)); break;
            case 'Home': setCursor(0); break;
            case 'End': setCursor(last); break;
            case 'Escape': setCursor(null); break;
            default: return;
          }
          event.preventDefault();
        }}>
        <svg className="rw-plot-drawing" aria-hidden="true" viewBox="0 0 600 144" preserveAspectRatio="none">
          {stacked ? <>
            <defs>
              {series.map((s, i) => <pattern key={s.id} id={id + '-fill-' + i} patternUnits="userSpaceOnUse" width="7" height="7"
                patternTransform={'rotate(' + [0, 35, -35, 90][i % 4] + ')'}>
                <rect width="7" height="7" fill={ink(i)}/>
                {i % 4 !== 0 && <path d="M3 0V7" stroke="var(--rw-paper)" strokeOpacity=".68" strokeWidth="1.5"/>}
              </pattern>)}
            </defs>
            {points.map((p, i) => {
              let base = 0;
              return <g key={p.id}>{series.map((s, j) => {
                const bottom = y(base);
                base += p.values[s.id];
                return <rect key={s.id} x={x(i) - slot * .31} width={slot * .62} y={y(base)} height={bottom - y(base)}
                  fill={'url(#' + id + '-fill-' + j + ')'}/>;
              })}</g>;
            })}
          </> : series.map((s, j) => {
            const path = points.map((p, i) => (i ? 'L' : 'M') + x(i) + ' ' + y(p.values[s.id])).join('');
            return <g key={s.id} color={ink(j)}>
              {type === 'area' && <path d={path + 'V' + height + 'H' + x(0) + 'Z'} fill="currentColor" fillOpacity=".14"/>}
              <path d={path} className="rw-plot-line" strokeDasharray={dashes[j % 4]}/>
            </g>;
          })}
          {cursor !== null && <path className="rw-plot-guides" d={'M' + x(index) + ' 0V144 M0 ' + y(guide) + 'H600'}/>}
        </svg>
        {!stacked && (cursor !== null || count === 1) && series.map((s, j) =>
          <span key={s.id} className="rw-plot-dot" style={{ color: ink(j), left: at + '%', top: y(current.values[s.id]) / height * 100 + '%' }}/>)}
        {cursor !== null && <div role="tooltip" className="rw-plot-tip"
          style={at > 50 ? { right: (100 - at) + '%' } : { left: at + '%' }}>
          <strong>{current.label}{unit && ' · ' + unit}</strong>
          {series.map((s, j) => <span key={s.id}><Swatch index={j} stacked={stacked}/>{s.label}<b>{formatValue(current.values[s.id])}</b></span>)}
        </div>}
      </div>
      <div className="rw-plot-labels" aria-hidden="true">
        {points.map((p, i) => i % stride === 0 && <span key={p.id} style={{ left: x(i) / width * 100 + '%', maxWidth: stride * 100 / count + '%' }}>{p.label}</span>)}
      </div>
    </div>
  </figure>;
}
