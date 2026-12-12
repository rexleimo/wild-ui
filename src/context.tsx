'use client';
import { useLocale } from './locale.js';
import type { ReactNode } from 'react';
import { Button } from './button.js';
import { Popover } from './popover.js';
import { Badge } from './surfaces.js';
import { Progress } from './progress.js';

export interface ContextItem {
  id: string;
  label: string;
  tokens?: number;
}
export interface ContextProps {
  label?: string;
  usedTokens: number | null;
  maxTokens: number | null;
  parts?: readonly ContextItem[];
  actions?: ReactNode;
  formatTokens?: (value: number) => string;
}

const valid = (n: number | null): n is number => n !== null && Number.isSafeInteger(n) && n >= 0;
const format = new Intl.NumberFormat('zh-CN');

export function Context({
  label,usedTokens,maxTokens,parts=[],actions,formatTokens=n=>format.format(n),
}:ContextProps) {
  const en = useLocale() === 'en-US';
  if (label === undefined) label = en ? "Context usage" : '上下文用量';
  const measured=valid(usedTokens);
  const bounded=valid(maxTokens)&&maxTokens>0;
  const usage=(measured?formatTokens(usedTokens):(en ? "Unknown" : '未知'))+' / '+(bounded?formatTokens(maxTokens):(en ? "Unknown" : '未知'));
  const over=measured&&bounded&&usedTokens>maxTokens;
  return <Popover.Root>
    <Popover.Trigger className="rw-context-trigger">
      <span>{label}</span><span className="rw-context-usage">{usage}</span>
    </Popover.Trigger>
    <Popover.Content className="rw-context-panel">
      <header className="rw-context-header">
        <Popover.Title>{label}</Popover.Title>
        <Popover.Close aria-label={en ? "Close usage details" : "关闭用量明细"} render={<Button variant="quiet" size="sm" className="rw-context-close" />}>
          <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true"><path d="m4 4 8 8m0-8-8 8" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" /></svg>
        </Popover.Close>
      </header>
      <div className="rw-context-summary">
        <div className="rw-context-readout"><strong>{usage}</strong> <small>tokens</small></div>
        {over&&<Badge tone="warning">{en ? "Over budget" : "超出预算"}</Badge>}
        {measured&&bounded&& <Progress label={en ? "Context budget" : "上下文预算"} max={maxTokens} value={Math.min(usedTokens,maxTokens)}
          aria-valuetext={usage + ' tokens' + (over ? (en ? ", over budget" : '，超出预算') : '')} />}
      </div>
      {!!parts.length && <ul role="list" aria-label={en ? "Usage details" : "用量明细"}>
        {parts.map(({id,label,tokens})=><li key={id}><span>{label}</span><span>{typeof tokens === 'number' && valid(tokens)?formatTokens(tokens):(en ? "Unknown" : '未知')}</span></li>)}
      </ul>}
      <footer className="rw-context-footer">
        <Popover.Description>{en ? "Estimates only. Billing may differ." : "估算值，不等同于计费数据。"}</Popover.Description>
        {actions&& <div className="rw-feedback-actions">{actions}</div>}
      </footer>
    </Popover.Content>
  </Popover.Root>;
}
