'use client';
import { useLocale } from './locale.js';
import { useId, type ReactNode } from 'react';
import { Task, type TaskProps } from './task.js';
import { classes } from './theme.js';

export interface QueueItem extends Omit<TaskProps, 'actions' | 'className'> {
  id: string;
}

export interface QueueProps<T extends QueueItem = QueueItem> {
  items: readonly T[];
  title?: string;
  empty?: ReactNode;
  renderActions?: (item: T) => ReactNode;
  statusMessage?: string;
  className?: string;
}

/** A view over application-owned tasks. Rendering, paging and unmounting do not change the jobs. */
export function Queue<T extends QueueItem>({
  items, title, empty, renderActions, statusMessage, className,
}: QueueProps<T>) {
  const en = useLocale() === 'en-US';
  if (title === undefined) title = en ? "Task queue" : '任务队列';
  if (empty === undefined) empty = en ? "No tasks." : '没有任务。';
  const headingId = useId();
  return <section className={classes('rw-queue', className)} aria-labelledby={headingId}>
    <header className="rw-queue-header">
      <h2 id={headingId}>{title}</h2><span>{items.length}{en ? " items" : " 项"}</span>
    </header>
    <span className="rw-sr-only" role="status">{statusMessage}</span>
    {items.length ? <ul aria-label={title + (en ? " list" : '列表')} role="list">
      {items.map(item => {
        const {id, ...data} = item;
        return <li key={id}><Task {...data} actions={renderActions?.(item)} /></li>;
      })}
    </ul> : <div className="rw-queue-empty">{empty}</div>}
  </section>;
}
