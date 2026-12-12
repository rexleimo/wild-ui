'use client';
import { useLocale } from './locale.js';
import type { ReactNode } from 'react';
import { MessageScroller } from './message-scroller.js';
import { classes } from './theme.js';

export interface ChatProps {
  label?: string;
  historyLabel?: string;
  header?: ReactNode;
  children?: ReactNode;
  composer: ReactNode;
  empty?: ReactNode;
  /** Announce brief application events, not every intermediate response chunk. */
  announcement?: string;
  className?: string;
}

/** Layout only: the application owns conversations, messages, cancellation and storage. */
export function Chat({ label, historyLabel, header, children, composer, empty, announcement, className }: ChatProps) {
  const en = useLocale() === 'en-US';
  if (label === undefined) label = en ? "Chat" : '对话';
  if (historyLabel === undefined) historyLabel = en ? "Chat history" : '对话记录';
  return <section aria-label={label} className={classes('rw-chat', className)}>
    {header && <header className="rw-chat-header">{header}</header>}
    <MessageScroller label={historyLabel}>{children ?? empty}</MessageScroller>
    <div className="rw-chat-composer">{composer}</div>
    <span role="status" className="rw-sr-only">{announcement}</span>
  </section>;
}
