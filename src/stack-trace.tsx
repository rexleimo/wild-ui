'use client';
import { useLocale } from './locale.js';
import { useId, useState } from 'react';
import { Button } from './button.js';
import { classes } from './theme.js';

export interface StackFrame {
  id: string;
  label: string;
  /** Application-supplied, sanitized file name and coordinates. */
  location?: string;
  origin?: 'app' | 'dependency';
}
export interface StackTraceProps {
  title: string;
  message: string;
  frames: readonly StackFrame[];
  defaultExpanded?: boolean;
  className?: string;
}

/** Displays sanitized diagnostic data; no code is run or fetched. */
export function StackTrace({title, message, frames, className, defaultExpanded = false}: StackTraceProps) {
  const en = useLocale() === 'en-US';
  const labelId = useId();
  const listId = useId();
  const [expanded, setExpanded] = useState(defaultExpanded);
  const [includeDependencies, setIncludeDependencies] = useState(false);
  const [notice, setNotice] = useState('');
  const [copying, setCopying] = useState(false);
  const visible = frames.filter(frame => includeDependencies || frame.origin !== 'dependency');
  const hasDependencies = frames.some(frame => frame.origin === 'dependency');

  async function copy() {
    setCopying(true);
    setNotice('');
    try {
      const lines = visible.map(frame => 'at ' + frame.label + (frame.location ? ' (' + frame.location + ')' : ''));
      await navigator.clipboard.writeText([message, ...lines].join('\n'));
      setNotice((en ? "Visible frames copied." : '已复制当前显示的堆栈。'));
    } catch {
      setNotice((en ? "Clipboard unavailable. Select the stack trace to copy it." : '无法写入剪贴板，可选中堆栈文本手动复制。'));
    } finally {
      setCopying(false);
    }
  }

  return <section className={classes('rw-stack-trace',className)} aria-labelledby={labelId}>
    <header>
      <strong id={labelId}>{title}</strong>
      <code className="rw-stack-message">{message}</code>
      <Button className="rw-stack-toggle" size="sm" variant="secondary" aria-expanded={expanded}
        aria-controls={listId} onClick={() => setExpanded(value=>!value)}>
        {expanded ? (en ? "− Hide stack" : '− 收起堆栈') : (en ? "+ Show stack" : '+ 查看堆栈')}（{frames.length}）
      </Button>
    </header>
    <div id={listId} hidden={!expanded} className="rw-stack-expanded">
      <div className="rw-test-results-line">
        {hasDependencies && <Button size="sm" variant="secondary" aria-pressed={includeDependencies}
          onClick={() => {setNotice(''); setIncludeDependencies(value=>!value);}}>{en ? "Include dependency frames" : "包含依赖栈帧"}</Button>}
        {visible.length > 0 && <Button size="sm" variant="secondary" aria-disabled={copying}
          onClick={() => { if (!copying) void copy(); }}>{en ? "Copy visible stack" : "复制当前堆栈"}</Button>}
      </div>
      {visible.length > 0 ? <ol role="list" aria-label={en ? " frames" : "堆栈帧"}>
        {visible.map(frame => <li key={frame.id}>
          <code>{frame.label}</code>{frame.location && <code className="rw-stack-location">{frame.location}</code>}
        </li>)}
      </ol> : <div className="rw-stack-location">{frames.length > 0 ? (en ? "Only dependency frames available. Enable dependencies to show them." : '目前只有依赖栈帧，可打开依赖过滤。') : (en ? "No frames." : '没有可用栈帧。')}</div>}
      <div className="rw-stack-notice" role="status">{notice}</div>
    </div>
  </section>;
}
