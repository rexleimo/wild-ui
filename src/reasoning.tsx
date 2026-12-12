'use client';
import { useLocale } from './locale.js';
import { useId, useState, type ReactNode } from 'react';
import { Button } from './button.js';

export interface ReasoningProps {
  /** A summary intended for the reader; never raw or private model reasoning. */
  children?: ReactNode;
  label?: string;
  status?: 'working' | 'complete' | 'error';
  statusLabels?: Partial<Record<'working' | 'complete' | 'error', string>>;
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
}

const defaults = { working: '整理中', complete: '已完成', error: '未完成' };
const defaultsEn = { working: "Working", complete: "Complete", error: "Incomplete" };

export function Reasoning({
  children, label, status = 'complete', statusLabels, open, defaultOpen = false, onOpenChange,
}: ReasoningProps) {
  const en = useLocale() === 'en-US';
  if (label === undefined) label = en ? "Reasoning" : '处理说明';
  const id = useId();
  const [localOpen, setLocalOpen] = useState(defaultOpen);
  const expanded = open ?? localOpen;
  function toggle() {
    if (open === undefined) setLocalOpen(!expanded);
    onOpenChange?.(!expanded);
  }
  return <div className="rw-reasoning" data-open={expanded || undefined}>
    <div className="rw-reasoning-head">
      <Button variant="quiet" className="rw-reasoning-trigger" aria-controls={id} aria-expanded={expanded} onClick={toggle}>
        <span className="rw-reasoning-icon" aria-hidden="true">▸</span><span>{label}</span>
      </Button>
      <span className="rw-reasoning-status" data-state={status} role="status">{statusLabels?.[status] ?? (en ? defaultsEn : defaults)[status]}</span>
    </div>
    <div id={id} hidden={!expanded} className="rw-reasoning-panel">{children}</div>
  </div>;
}
