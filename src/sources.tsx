'use client';
import { useLocale } from './locale.js';
import { useId, useState } from 'react';
import { Button } from './button.js';
import { classes } from './theme.js';
import { sourceLink } from './source-url.js';

export interface SourceItem {
  id: string;
  title: string;
  url?: string;
  excerpt?: string;
  publisher?: string;
}

export interface SourcesProps {
  items: readonly SourceItem[];
  label?: string;
  defaultOpen?: boolean;
  className?: string;
}

export function Sources({items, label, defaultOpen=false, className}: SourcesProps) {
  const en = useLocale() === 'en-US';
  if (label === undefined) label = en ? "Sources" : '来源';
  const id = useId();
  const [open, setOpen] = useState(defaultOpen);
  if (!items.length) return null;
  return <div className={classes('rw-sources',className)}>
    <Button variant="secondary" className="rw-sources-trigger" aria-controls={id} aria-expanded={open}
      onClick={()=>setOpen(current=>!current)}>
      <span>{label} <span className="rw-source-count">({items.length})</span></span>
      <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true" className="rw-source-chevron"
        fill="none" stroke="currentColor" strokeWidth="1.8"><path d="m4 6 4 4 4-4" /></svg>
    </Button>
    <div id={id} className="rw-source-tray" hidden={!open}>
      <ol className="rw-source-list" aria-label={label} role="list">
        {items.map((item,index)=>{
          const url = sourceLink(item.url);
          const publisher = item.publisher ?? url?.hostname;
          return <li key={item.id}>
            <span className="rw-source-index" aria-hidden="true">{String(index+1).padStart(2,'0')}</span>
            <div className="rw-source-copy">
              {url ? <a href={url.href} target="_blank" rel="noreferrer noopener">{item.title}<span aria-hidden="true"> ↗</span></a> : <strong>{item.title}</strong>}
              {publisher && <small>{publisher}</small>}
              {item.excerpt && <p>{item.excerpt}</p>}
            </div>
          </li>;
        })}
      </ol>
    </div>
  </div>;
}
