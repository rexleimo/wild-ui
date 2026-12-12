'use client';

import { useLocale } from './locale.js';
import { memo, useId, useState } from 'react';
import { Button } from './button.js';
import { CodeBlock } from './code-block.js';
import { Reasoning } from './reasoning.js';
import { Sources, type SourceItem } from './sources.js';
import { StreamingMarkdown } from './streaming-markdown.js';
import { Tool, type ToolState } from './tool.js';
import { Checkpoint, type CheckpointProps } from './checkpoint.js';
import { Confirmation, type ConfirmationProps } from './confirmation.js';
import { DiffView } from './diff-view.js';
import { TestResults, type TestResultsProps } from './test-results.js';
import type { DiffDecision } from './diff.js';

/** Reader-facing summaries and reviewed tool data only. IDs are unique within an answer. */
export type MessagePart =
  | { type: 'reasoning'; id: string; content: string; status: 'streaming' | 'done' | 'stopped' | 'error'; durationMs?: number }
  | { type: 'tool'; id: string; name: string; status: ToolState; input?: unknown; output?: unknown; error?: string; durationMs?: number }
  | { type: 'text'; id: string; markdown: string; streaming?: boolean }
  | { type: 'citation'; id: string; sources: readonly SourceItem[] }
  | { type: 'diff'; id: string; title: string; kind: 'code' | 'text'; before: string; after: string }
  | { type: 'test-results'; id: string; runId: string; label: string }
  | { type: 'checkpoint'; id: string; checkpointId: string; label: string }
  | { type: 'confirmation'; id: string; requestId: string; label: string }
  | { type: 'artifact'; id: string; title: string; version: number; kind: 'code' | 'doc' | 'table' | 'markdown' | 'json'; content: string; language?: string };

function duration(en: boolean, ms?: number) {
  if (ms === undefined || !Number.isFinite(ms) || ms < 0) return '';
  return ' · ' + (ms < 1000 ? Math.round(ms) + ' ms' : (ms / 1000).toFixed(1) + (en ? " s" : ' 秒'));
}

function Summary({ part }: { part: Extract<MessagePart, { type: 'reasoning' }> }) {
  const en = useLocale() === 'en-US';
  const working = part.status === 'streaming';
  const [toggle, setToggle] = useState<{ status: typeof part.status; open: boolean }>();
  const status = working ? 'working' : part.status === 'done' ? 'complete' : 'error';
  return <Reasoning label={en ? "Reasoning summary" : "思考摘要"} status={status} open={toggle?.status === part.status ? toggle.open : working}
    onOpenChange={open => setToggle({ status: part.status, open })}
    statusLabels={{ working: (en ? "Working" : '整理中'), complete: (en ? "Complete" : '已完成') + duration(en, part.durationMs),
      error: part.status === 'stopped' ? (en ? "Stopped" : '已中止') : (en ? "Incomplete" : '未完成') }}>
    {part.content}
  </Reasoning>;
}

function toolData(en: boolean, value: unknown) {
  if (value === undefined) return undefined;
  if (typeof value === 'string') return <p>{value}</p>;
  try { return <pre>{JSON.stringify(value, null, 2)}</pre>; }
  catch { return <p>{en ? "Unable to display data." : "无法展示此数据。"}</p>; }
}

const kinds = { code: '代码', doc: '文档', table: '表格', markdown: 'Markdown', json: 'JSON' };
const kindsEn = { code: "Code", doc: "Document", table: "Table", markdown: 'Markdown', json: 'JSON' };
export type ArtifactPart = Extract<MessagePart, { type: 'artifact' }>;
export function Artifact({ part }: { part: ArtifactPart }) {
  const en = useLocale() === 'en-US';
  const [raw, setRaw] = useState(false);
  const json = part.kind === 'json' || (part.kind === 'code' && part.language === 'json');
  const language = json ? 'json' : part.kind === 'code' ? part.language : 'markdown';
  const [open, setOpen] = useState(false);
  const id = useId();
  let code = part.content;
  let invalid = false;
  if (open && json && !raw) {
    try { code = JSON.stringify(JSON.parse(code), null, 2); }
    catch { invalid = true; }
  }
  function download() {
    const link = document.createElement('a');
    const url = URL.createObjectURL(new Blob([part.content], { type: 'text/plain;charset=utf-8' }));
    link.href = url;
    const suffix = json ? 'json' : part.kind === 'code' ? 'txt' : 'md';
    link.download = part.title.replace(/[\\/:*?"<>|]/g, '-') + '-v' + part.version + '.' + suffix;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  return <section className="rw-artifact" aria-label={part.title}>
    <div className="rw-artifact-bar">
      <div><small>{en ? "Result · " : "生成结果 · "}{(en ? kindsEn : kinds)[part.kind]} · v{part.version}</small><strong>{part.title}</strong></div>
      <Button variant="secondary" size="sm" aria-controls={id} aria-expanded={open}
        onClick={() => setOpen(!open)}>{open ? (en ? "Hide preview" : '收起预览') : (en ? "Preview" : '预览')}</Button>
      <Button variant="quiet" size="sm" onClick={download}>{en ? "Download" : "下载"}</Button>
    </div>
    <div id={id} hidden={!open} className="rw-artifact-preview">
      {open && <>
        <Button size="sm" variant="quiet" onClick={() => setRaw(!raw)}>{raw ? (en ? "View preview" : '查看预览') : (en ? "View source" : '查看原文')}</Button>
        {invalid && <p role="status">{en ? "Invalid JSON. Showing source." : "JSON 格式无效，已显示原文。"}</p>}
        {raw || json || part.kind === 'code'
          ? <CodeBlock label={part.title} language={language} code={code}/>
          : <StreamingMarkdown markdown={part.content}/>}
      </>}
    </div>
  </section>;
}

/** The stream names records. Only the host can supply their data and action handlers. */
export interface ChatTasks {
  testResults?: (runId: string) => TestResultsProps | undefined;
  checkpoint?: (id: string) => CheckpointProps | undefined;
  confirmation?: (id: string) => (ConfirmationProps & { checkpointId?: string }) | undefined;
}

export type ReviewCache = WeakMap<MessagePart, readonly DiffDecision[]>;

export const PartView = memo(function PartView({ part, streaming, tasks, actionable, reviews }: {
  part: MessagePart; streaming: boolean; tasks?: ChatTasks; actionable?: boolean;
  reviews: ReviewCache;
}) {
  const en = useLocale() === 'en-US';
  switch (part.type) {
    case 'reasoning': return <Summary part={part}/>;
    case 'tool': return <Tool title={part.name} state={part.status} error={part.error}
      stateLabel={part.status === 'success' ? (en ? "Complete" : '执行完成') + duration(en, part.durationMs) : undefined}
      input={toolData(en, part.input)} output={toolData(en, part.output)}/>;
    case 'text': return <StreamingMarkdown markdown={part.markdown} streaming={part.streaming ?? streaming}/>;
    case 'citation': return <Sources label={en ? "Sources" : "引用来源"} items={part.sources}/>;
    case 'artifact': return <Artifact part={part}/>;
    case 'test-results': {
      const record = tasks?.testResults?.(part.runId);
      return record ? <div data-rw-scroll-start="">
        <TestResults key={part.runId} compact {...record} onRerun={actionable ? record.onRerun : undefined}
          onFix={actionable ? record.onFix : undefined}/>
      </div> : <small>{part.label}{en ? " · Test results unavailable" : " · 测试记录不可用"}</small>;
    }
    case 'diff': return <div data-rw-scroll-start="">
      <DiffView kind={part.kind} label={part.title} before={part.before} after={part.after}
        defaultDecisions={reviews.get(part)} onReviewChange={review => reviews.set(part, review.decisions)}
        defaultMode={part.kind === 'code' ? 'split' : 'unified'}/>
    </div>;
    case 'checkpoint': {
      const point = tasks?.checkpoint?.(part.checkpointId);
      return point ? <Checkpoint {...point}/> : <small>{part.label}{en ? " · Checkpoint unavailable" : " · 检查点不可用"}</small>;
    }
    case 'confirmation': {
      const record = tasks?.confirmation?.(part.requestId);
      if (!record) return <small>{part.label}{en ? " · Confirmation unavailable" : " · 确认请求不可用"}</small>;
      const { checkpointId, ...props } = record;
      const decided = props.state === 'approved' || props.state === 'declined';
      if (!decided && !actionable) return <small>{part.label} · {streaming ? (en ? "Preparing" : '准备中') : (en ? "Request expired" : '请求已失效')}</small>;
      const saved = props.state === 'approved' && checkpointId ? tasks?.checkpoint?.(checkpointId) : undefined;
      return <><Confirmation {...props}/>{saved && <Checkpoint {...saved}/>}</>;
    }
  }
});
