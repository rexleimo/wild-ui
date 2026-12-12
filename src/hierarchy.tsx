'use client';
import { useEffect, useRef, useState } from 'react';
import { useLocale } from './locale.js';
import { Button } from './button.js';

export interface Branch {
  id: string;
  label: string;
  children?: readonly Branch[];
  load?: (signal: AbortSignal) => Promise<readonly Branch[]>;
}
interface HierarchyProps { label: string; nodes: readonly Branch[] }

function useBranches() {
  const [cache, setCache] = useState(new Map<string, readonly Branch[] | 'loading' | 'error'>());
  const active = useRef(new Map<string, AbortController>());
  useEffect(() => {
    const requests = active.current;
    return () => { requests.forEach(request => request.abort()); requests.clear(); };
  }, []);
  async function load(node: Branch) {
    if (!node.load || active.current.has(node.id) || Array.isArray(cache.get(node.id))) return;
    const controller = new AbortController();
    active.current.set(node.id, controller);
    setCache(old => new Map(old).set(node.id, 'loading'));
    try {
      const children = await node.load(controller.signal);
      if (!controller.signal.aborted) setCache(old => new Map(old).set(node.id, children));
    } catch {
      if (!controller.signal.aborted) setCache(old => new Map(old).set(node.id, 'error'));
    } finally { active.current.delete(node.id); }
  }
  return { load, children: (node: Branch) => node.children ?? cache.get(node.id) };
}

export interface TreeProps extends HierarchyProps {
  value: readonly string[];
  onChange: (ids: string[]) => void;
  /** Reorder siblings. The owner updates the nodes. */
  onMove?: (source: string, target: string) => void;
}
export function Tree({ label, nodes, value, onChange, onMove }: TreeProps) {
  const en = useLocale() === 'en-US';
  const [query, search] = useState('');
  const [open, expand] = useState<string[]>([]);
  const drag = useRef<string | undefined>(undefined);
  const { load, children } = useBranches();
  const term = query.trim().toLowerCase();
  function matches(node: Branch): boolean {
    const nested = children(node);
    return node.label.toLowerCase().includes(term) || (Array.isArray(nested) && nested.some(matches));
  }
  function list(items: readonly Branch[], includeAll = false, cached = false) {
    return <ul>{items.map((node, i) => {
      if (!includeAll && !matches(node)) return null;
      const nested = children(node);
      const expandable = Array.isArray(nested) ? nested.length > 0 : !!node.load;
      const visible = expandable && (!!term || open.includes(node.id));
      const selected = value.includes(node.id);
      const movable = !!onMove && !term && items.length > 1 && !cached;
      return <li key={node.id}>
        <div className="rw-tree-row" draggable={movable}
          onDragStart={e => { drag.current = node.id; e.dataTransfer.setData('text/plain', node.label); }}
          onDragEnd={() => { drag.current = undefined; }}
          onDragOver={e => { if (movable && items.some(item => item.id === drag.current)) e.preventDefault(); }}
          onDrop={e => {
            e.preventDefault();
            if (movable && drag.current && drag.current !== node.id && items.some(item => item.id === drag.current))
              onMove?.(drag.current, node.id);
          }}>
          {expandable && <Button size="sm" variant="quiet" aria-label={node.label} aria-expanded={visible}
            disabled={!!term && nested !== undefined} onClick={() => {
              if (!visible || nested === undefined) void load(node);
              expand(visible && !term ? open.filter(id => id !== node.id) : [...open, node.id]);
            }}>{visible && nested !== undefined ? '−' : '+'}</Button>}
          <label><input type="checkbox" checked={selected}
            onChange={() => onChange(selected ? value.filter(id => id !== node.id) : [...value, node.id])}/>{node.label}</label>
          {movable && ([-1,1] as const).map(step => <Button key={step} size="sm" variant="quiet"
            aria-label={(step < 0 ? (en ? 'Move up ' : '上移') : (en ? 'Move down ' : '下移')) + node.label}
            disabled={!items[i+step]} onClick={() => onMove?.(node.id, items[i+step].id)}>{step < 0 ? '↑' : '↓'}</Button>)}
        </div>
        {visible && (nested === 'loading' ? <small role="status">{en ? 'Loading…' : '加载中…'}</small> :
          nested === 'error' ? <Button onClick={() => load(node)}>{en ? 'Retry' : '重试'}</Button> :
          nested && list(nested, includeAll || node.label.toLowerCase().includes(term), cached || !node.children))}
      </li>;
    })}</ul>;
  }
  return <section className="rw-tree" aria-label={label}>
    <input className="rw-input" type="search" aria-label={label} placeholder={en ? 'Search loaded nodes' : '搜索已加载节点'}
      value={query} onChange={e => search(e.target.value)}/>
    {nodes.some(matches) ? list(nodes) : <p role="status">{en ? 'No matches' : '无匹配节点'}</p>}
  </section>;
}

export interface CascaderProps extends HierarchyProps {
  value: readonly string[];
  onChange: (path: string[]) => void;
}
export function Cascader({ label, nodes, value, onChange }: CascaderProps) {
  const en = useLocale() === 'en-US';
  const { load, children } = useBranches();
  function level(items: readonly Branch[], depth: number): React.ReactNode {
    const current = items.find(item => item.id === value[depth]);
    const nested = current && children(current);
    return <>
      <select className="rw-input" aria-label={label + ' ' + (depth + 1)} value={current?.id ?? ''}
        onChange={e => {
          const next = items.find(item => item.id === e.target.value);
          onChange(next ? [...value.slice(0, depth), next.id] : value.slice(0, depth));
          if (next) void load(next);
        }}>
        <option value="">{en ? 'Choose…' : '请选择'}</option>
        {items.map(item => <option key={item.id} value={item.id}>{item.label}</option>)}
      </select>
      {nested === 'loading' ? <span role="status">{en ? 'Loading…' : '加载中…'}</span> :
        current?.load && (nested === 'error' || !nested) ? <Button onClick={() => load(current)}>
          {en ? 'Load options' : '加载选项'}</Button> :
        nested && typeof nested !== 'string' && nested.length > 0 && level(nested, depth+1)}
    </>;
  }
  return <div className="rw-cascade" role="group" aria-label={label}>{level(nodes, 0)}</div>;
}
