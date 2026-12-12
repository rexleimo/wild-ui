'use client';
import { useLocale } from './locale.js';
import type { ReactNode } from 'react';
import { Badge } from './surfaces.js';
import { Progress } from './progress.js';
import { classes } from './theme.js';

export type TaskState = 'queued' | 'running' | 'done' | 'failed' | 'cancelled';

const metadata = {
  queued: ['排队中', 'neutral'],
  running: ['进行中', 'info'],
  done: ['已完成', 'success'],
  failed: ['失败', 'danger'],
  cancelled: ['已取消', 'neutral'],
} as const;
const metadataEn = {
  queued: ["Queued", 'neutral'],
  running: ["In progress", 'info'],
  done: ["Complete", 'success'],
  failed: ["Failed", 'danger'],
  cancelled: ["Cancelled", 'neutral'],
} as const;

export interface TaskProps {
  title: string;
  state: TaskState;
  stateLabel?: string;
  description?: ReactNode;
  /** A value from 0–100, null for unknown progress, or omitted to hide the bar. */
  progress?: number | null;
  actions?: ReactNode;
  className?: string;
}

export function Task({ title, state, stateLabel, description, progress, actions, className }: TaskProps) {
  const en = useLocale() === 'en-US';
  const [label, tone] = (en ? metadataEn : metadata)[state];
  return <div className={classes('rw-task', className)} data-state={state}>
    <div className="rw-task-head">
      <strong>{title}</strong>
      <Badge tone={tone}>{stateLabel ?? label}</Badge>
    </div>
    {description && <div className="rw-task-description">{description}</div>}
    {progress !== undefined && <Progress label={title + (en ? " progress" : '进度')} value={progress} />}
    {actions && <div className="rw-task-actions">{actions}</div>}
  </div>;
}
