'use client';
import { useLocale } from './locale.js';
import { useId, useState } from 'react';
import { Button } from './button.js';
import { Badge } from './surfaces.js';
import { MessageScroller } from './message-scroller.js';
import { classes } from './theme.js';

export interface TerminalLine { id: string; text: string; level?: 'info' | 'warning' | 'error' }
export type TerminalState = 'idle' | 'running' | 'done' | 'failed';
export interface TerminalProps {
  title: string;
  /** A bounded, already sanitized buffer. Lines are displayed as literal text. */
  lines: readonly TerminalLine[];
  state?: TerminalState;
  className?: string;
}
const states = {idle:['等待输出','neutral'],running:['正在输出','info'],done:['输出结束','success'],failed:['运行失败','danger']} as const;
const statesEn = {idle:["Waiting",'neutral'],running:["Streaming",'info'],done:["Finished",'success'],failed:["Failed",'danger']} as const;
const levels = {info:'信息',warning:'警告',error:'错误'};
const levelsEn = {info:"Info",warning:"Warning",error:"Error"};

export function Terminal({title, lines, state='idle', className}: TerminalProps) {
  const en = useLocale() === 'en-US';
  const id = useId();
  const [receipt, setReceipt] = useState('');
  const [copying, setCopying] = useState(false);
  const [label, tone] = (en ? statesEn : states)[state];
  async function copy() {
    setCopying(true);
    setReceipt('');
    try {
      await navigator.clipboard.writeText(lines.map(line => line.text).join('\n'));
      setReceipt((en ? "Logs copied." : '已复制当前日志。'));
    } catch {
      setReceipt((en ? "Clipboard unavailable. Select the logs to copy them." : '无法写入剪贴板，可手动选中文本复制。'));
    } finally { setCopying(false); }
  }

  return <section className={classes('rw-terminal',className)} aria-labelledby={id}>
    <header className="rw-ai-observation-head">
      <strong id={id}>{title}</strong><Badge tone={tone}>{label}</Badge>
      <Button size="sm" variant="secondary" aria-disabled={copying || lines.length===0}
        onClick={() => {if(!copying && lines.length>0) void copy();}}>{en ? "Copy logs" : "复制日志"}</Button>
    </header>
    <MessageScroller className="rw-terminal-scroller" label={title + (en ? " output" : '输出')} latestLabel={en ? "Jump to latest" : "回到最新日志"}>
      {lines.length===0 ? <div className="rw-ai-observation-empty">{en ? "No logs yet." : "暂无日志。"}</div> : <ol role="list" className="rw-terminal-lines">
        {lines.map(line => <li key={line.id} data-level={line.level ?? 'info'}>
          <span className="rw-terminal-line-level">{(en ? levelsEn : levels)[line.level ?? 'info']}</span><code>{line.text}</code>
        </li>)}
      </ol>}
    </MessageScroller>
    <div role="status" className="rw-ai-observation-receipt">{receipt}</div>
  </section>;
}
