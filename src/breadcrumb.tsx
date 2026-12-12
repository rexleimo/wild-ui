'use client';
import { useLocale } from './locale.js';
import type { ComponentPropsWithoutRef, ReactNode } from 'react';
import { classes } from './theme.js';

export interface BreadcrumbItem { id: string; label: ReactNode; href?: string }
export interface BreadcrumbProps extends Omit<ComponentPropsWithoutRef<'nav'>,'children'> {
  items: readonly BreadcrumbItem[];
  label?: string;
  separator?: ReactNode;
}
export function Breadcrumb({items,label,separator='/',className,...props}: BreadcrumbProps) {
  const en = useLocale() === 'en-US';
  if (label === undefined) label = en ? "Breadcrumb" : '当前位置';
  if (!items.length) return null;
  return <nav aria-label={label} {...props} className={classes('rw-breadcrumb',className)}>
    <ol role="list">{items.map((item,index)=>{
      const current=index===items.length-1;
      return <li key={item.id}>
        {index>0 && <span className="rw-breadcrumb-divider" aria-hidden="true">{separator}</span>}
        {current ? <span aria-current="page">{item.label}</span>
          :item.href ? <a href={item.href}>{item.label}</a> : <span>{item.label}</span>}
      </li>;
    })}</ol>
  </nav>;
}
