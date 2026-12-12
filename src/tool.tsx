'use client';

import { useLocale } from './locale.js';
import { useId, useState, type ReactNode } from 'react';
import { Badge } from './surfaces.js';
import { Button } from './button.js';
import { classes } from './theme.js';

export type ToolState = 'queued' | 'running' | 'success' | 'error' | 'cancelled';
const labels = {
  queued: ['等待执行','neutral'], running: ['运行中','info'], success: ['执行完成','success'],
  error: ['执行失败','danger'], cancelled: ['已取消','neutral'],
} as const;
const labelsEn = {
  queued: ["Queued",'neutral'], running: ["Running",'info'], success: ["Complete",'success'],
  error: ["Failed",'danger'], cancelled: ["Cancelled",'neutral'],
} as const;

export interface ToolProps {
  title: string;
  state: ToolState;
  stateLabel?: string;
  /** Render reviewed arguments/results. Do not pass credentials or private logs. */
  input?: ReactNode;
  output?: ReactNode;
  error?: string;
  actions?: ReactNode;
  defaultOpen?: boolean;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  className?: string;
}

export function Tool({
  title, state, stateLabel, input, output, error, actions, defaultOpen = false, open, onOpenChange, className,
}: ToolProps) {
  const en = useLocale() === 'en-US';
  const id = useId();
  const [localOpen, setLocalOpen] = useState(defaultOpen);
  const expanded = open ?? localOpen;
  const [label, tone] = (en ? labelsEn : labels)[state];
  const canExpand = input != null || output != null || Boolean(error);

  return <section className={classes('rw-tool', className)} aria-label={title}>
    <header className="rw-tool-head">
      {canExpand ? <Button variant="secondary" aria-expanded={expanded} aria-controls={id} onClick={() => {
        if (open === undefined) setLocalOpen(!expanded);
        onOpenChange?.(!expanded);
      }}>{title}<span aria-hidden="true">{expanded ? '−' : '+'}</span></Button> : <strong>{title}</strong>}
      <span role="status"><Badge tone={tone}>{stateLabel ?? label}</Badge></span>
    </header>
    {canExpand && <div id={id} hidden={!expanded} className="rw-tool-details">
      {input != null && <div><strong>{en ? "Input" : "输入"}</strong>{input}</div>}
      {error && <p className="rw-tool-error">{error}</p>}
      {output != null && <div><strong>{en ? "Output" : "结果"}</strong>{output}</div>}
    </div>}
    {actions && <div className="rw-tool-actions">{actions}</div>}
  </section>;
}
