'use client';
import { useLocale } from './locale.js';
import type { ReactNode } from 'react';
import { Badge } from './surfaces.js';
import { classes } from './theme.js';

export type MessageRole = 'user' | 'assistant' | 'tool' | 'system';
export type MessageState = 'streaming' | 'error' | 'stopped';
export interface MessageProps {
  role: MessageRole;
  children: ReactNode;
  label?: string;
  status?: MessageState;
  statusLabels?: Partial<Record<MessageState, string>>;
  metadata?: ReactNode;
  actions?: ReactNode;
  className?: string;
}
const roleNames: Record<MessageRole, string> = { user: '你', assistant: '助手', tool: '工具', system: '系统' };
const roleNamesEn: Record<MessageRole, string> = { user: "You", assistant: "Assistant", tool: "Tool", system: "System" };
const stateNames: Record<MessageState, string> = { streaming: '生成中', error: '生成失败', stopped: '已停止' };
const stateNamesEn: Record<MessageState, string> = { streaming: "Generating", error: "Generation failed", stopped: "Stopped" };

export function Message({ role, label, children, status, statusLabels, metadata, actions, className }: MessageProps) {
  const en = useLocale() === 'en-US';
  if (label === undefined) label = (en ? roleNamesEn : roleNames)[role];
  return <article aria-label={label} className={classes('rw-message', className)} data-role={role}>
    <header className="rw-message-heading"><strong>{label}</strong>{metadata && <span className="rw-message-meta">{metadata}</span>}</header>
    <div className="rw-message-body">{children}</div>
    <span role="status" className={status ? 'rw-message-status' : 'rw-sr-only'}>
      {status && <Badge tone={status === 'error' ? 'danger' : 'neutral'}>{statusLabels?.[status] ?? (en ? stateNamesEn : stateNames)[status]}</Badge>}
    </span>
    {actions && <footer className="rw-message-actions">{actions}</footer>}
  </article>;
}
