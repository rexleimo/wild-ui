'use client';
import { useLocale } from './locale.js';
import { Button } from './button.js';
import { Popover } from './popover.js';
import { sourceLink } from './source-url.js';

export interface InlineCitationProps {
  label: string;
  title: string;
  url?: string;
  publisher?: string;
  excerpt?: string;
  linkLabel?: string;
}

export function InlineCitation({ label, title, url, publisher, excerpt, linkLabel }: InlineCitationProps) {
  const en = useLocale() === 'en-US';
  if (linkLabel === undefined) linkLabel = en ? "Read original" : '阅读原文';
  const link = sourceLink(url);
  const source = publisher ?? link?.hostname;
  return <Popover.Root>
    <Popover.Trigger aria-label={label + (en ? ': ' : '：') + title} render={<Button variant="quiet" size="sm" className="rw-citation-trigger" />}>
      {label}
    </Popover.Trigger>
    <Popover.Content className="rw-citation-content" side="top">
      {source && <span className="rw-citation-publisher">{source}</span>}
      <Popover.Title>{title}</Popover.Title>
      {excerpt && <Popover.Description>{excerpt}</Popover.Description>}
      {link && <a className="rw-citation-link" href={link.href} target="_blank" rel="noopener noreferrer">{linkLabel} <span aria-hidden="true">↗</span></a>}
    </Popover.Content>
  </Popover.Root>;
}
