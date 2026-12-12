'use client';

import { useLocale } from './locale.js';
import { useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { Button } from './button.js';
import { classes } from './theme.js';

export interface MessageScrollerProps {
  children: ReactNode;
  label?: string;
  latestLabel?: string;
  /** Pixel distance within which new content should stay pinned to the end. */
  endThreshold?: number;
  className?: string;
}

export function MessageScroller({
  children, label, latestLabel, endThreshold = 24, className,
}: MessageScrollerProps) {
  const en = useLocale() === 'en-US';
  if (label === undefined) label = en ? "Chat history" : '对话记录';
  if (latestLabel === undefined) latestLabel = en ? "Jump to latest" : '回到最新消息';
  const id = useId();
  const viewport = useRef<HTMLDivElement>(null);
  const content = useRef<HTMLDivElement>(null);
  const following = useRef(true);
  const [showLatest, setShowLatest] = useState(false);
  const threshold = Number.isFinite(endThreshold) ? Math.max(1, endThreshold) : 24;

  useEffect(() => {
    const pane = viewport.current;
    const body = content.current;
    if (!pane || !body) return;

    let lastAnchor: Element | null = null;
    function alignEnd() {
      if (!pane || !following.current) return;
      // Revealing a long result must not push its focused disclosure above the viewport.
      const focused = pane.ownerDocument.activeElement;
      const incoming = body?.lastElementChild?.querySelector('[data-rw-scroll-start]') ?? null;
      const target = focused && pane.contains(focused) && focused.matches('button[aria-expanded="true"]')
        ? focused : incoming !== lastAnchor ? incoming : null;
      lastAnchor = incoming;
      if (target) {
        const offset = target.getBoundingClientRect().top - pane.getBoundingClientRect().top;
        const anchor = Math.max(0, pane.scrollTop + offset - 12);
        if (pane.scrollHeight - pane.clientHeight - anchor > threshold) {
          following.current = false;
          pane.scrollTop = anchor;
          setShowLatest(true);
          return;
        }
      }
      pane.scrollTop = pane.scrollHeight;
    }
    alignEnd();
    if (typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(alignEnd);
    observer.observe(pane);
    observer.observe(body);
    return () => observer.disconnect();
  }, [threshold]);

  return <div className={classes('rw-message-scroller', className)}>
    <div id={id} ref={viewport} tabIndex={0} role="region" aria-label={label} className="rw-message-viewport"
      onScroll={event => {
        const pane = event.currentTarget;
        const atEnd = pane.scrollHeight - pane.scrollTop - pane.clientHeight <= threshold;
        following.current = atEnd;
        setShowLatest(!atEnd);
      }}>
      <div ref={content} className="rw-message-stream">{children}</div>
    </div>
    <div className="rw-message-scroller-controls">
      {showLatest && <Button size="sm" variant="secondary" aria-controls={id} onClick={() => {
        const pane = viewport.current;
        if (!pane) return;
        following.current = true;
        pane.scrollTop = pane.scrollHeight;
        pane.focus({preventScroll:true});
        setShowLatest(false);
      }}>{latestLabel}</Button>}
    </div>
  </div>;
}
