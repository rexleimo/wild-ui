'use client';
import { useState, type ReactNode } from 'react';
import { useLocale } from './locale.js';
import { Button } from './button.js';

export interface TransferProps {
  items: readonly { id: string; label: string }[];
  value: readonly string[];
  onChange: (ids: string[]) => void;
}
export function Transfer({ items, value, onChange }: TransferProps) {
  const en = useLocale() === 'en-US';
  const [checked, setChecked] = useState<string[]>([]);
  const selected = new Set(value);
  return <div className="rw-transfer">{[false,true].map(right => {
    const options = items.filter(item => selected.has(item.id) === right);
    const ids = options.map(item => item.id);
    const marked = ids.filter(id => checked.includes(id));
    const all = marked.length === ids.length;
    return <fieldset key={String(right)}>
      <legend>{right ? (en ? 'Selected' : '已选') : (en ? 'Available' : '可选')} · {ids.length}</legend>
      <label><input type="checkbox" checked={all && !!ids.length} disabled={!ids.length}
        onChange={() => setChecked(all ? checked.filter(id => !ids.includes(id)) : [...new Set([...checked, ...ids])])}/>
        {en ? 'Select all' : '全选'}</label>
      <div>{options.map(item => <label key={item.id}>
        <input type="checkbox" checked={checked.includes(item.id)} onChange={e => setChecked(e.target.checked ?
          [...checked, item.id] : checked.filter(id => id !== item.id))}/>{item.label}
      </label>)}</div>
      <Button size="sm" variant="secondary" disabled={!marked.length} onClick={() => {
        onChange(right ? value.filter(id => !marked.includes(id)) : [...value, ...marked]);
        setChecked(checked.filter(id => !marked.includes(id)));
      }}>{right ? (en ? 'Remove' : '移出') : (en ? 'Add' : '加入')} · {marked.length}</Button>
    </fieldset>;
  })}</div>;
}

export function Steps({ labels, current, error }: { labels: readonly string[]; current: number; error?: string }) {
  const en = useLocale() === 'en-US';
  return <>
    <ol className="rw-steps" aria-label={en ? 'Steps' : '步骤'}>{labels.map((label, i) =>
      <li key={i} aria-current={current === i ? 'step' : undefined} data-complete={i < current || undefined}>
        <b>{i < current ? '✓' : i+1}</b> {label}</li>)}</ol>
    {error && <div role="alert" className="rw-error">{error}</div>}
  </>;
}
export interface TimelineEvent { id: string; time: string; title: ReactNode; description?: ReactNode }
export function Timeline({ events }: { events: readonly TimelineEvent[] }) {
  return <ol className="rw-timeline">{events.map(item => <li key={item.id}>
    <small>{item.time}</small><strong>{item.title}</strong>{item.description}
  </li>)}</ol>;
}

export interface DashboardItem { id: string; title: string; content: ReactNode; wide?: boolean }
export function Dashboard({ items, onChange }: {
  items: readonly DashboardItem[]; onChange: (items: DashboardItem[]) => void;
}) {
  const en = useLocale() === 'en-US';
  const [source, setSource] = useState<string>();
  function move(from: number, to: number) {
    if (!items[from] || !items[to] || from === to) return;
    const next = [...items];
    next.splice(to, 0, ...next.splice(from, 1));
    onChange(next);
  }
  return <div className="rw-dashboard">{items.map((item, i) =>
    <section key={item.id} data-wide={item.wide || undefined} aria-label={item.title}
      onDragOver={e => { if (source) e.preventDefault(); }} onDrop={e => {
        e.preventDefault();
        move(items.findIndex(widget => widget.id === source), i);
        setSource(undefined);
      }}>
      <div draggable onDragStart={e => { e.dataTransfer.setData('text/plain',item.title); setSource(item.id); }}
        onDragEnd={() => setSource(undefined)}>
        <strong>⠿ {item.title}</strong>
        <Button size="sm" variant="quiet" aria-label={(en ? 'Move earlier ' : '前移') + item.title}
          disabled={!i} onClick={() => move(i,i-1)}>←</Button>
        <Button size="sm" variant="quiet" aria-label={(en ? 'Move later ' : '后移') + item.title}
          disabled={i === items.length-1} onClick={() => move(i,i+1)}>→</Button>
        <Button size="sm" variant="quiet" aria-pressed={!!item.wide}
          onClick={() => onChange(items.map(row => row === item ? { ...item, wide: !item.wide } : row))}>
          {en ? 'Full width' : '整行'}</Button>
      </div>
      {item.content}
    </section>)}</div>;
}
