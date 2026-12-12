'use client';
import { useLocale } from './locale.js';
import { useId, useRef, useState, type ReactNode } from 'react';
import { Badge } from './surfaces.js';
import { Button } from './button.js';
import { classes } from './theme.js';

const labels = {
  passed: '通过', failed: '失败', skipped: '跳过', running: '进行中', pending: '待运行',
} as const;
const labelsEn = {
  passed: "Passed", failed: "Failed", skipped: "Skipped", running: "Running", pending: "Pending",
} as const;
const tones = {
  passed: 'success', failed: 'danger', skipped: 'neutral', running: 'info', pending: 'neutral',
} as const;
export type TestResultState = keyof typeof labels;
export interface TestResult {
  id: string;
  title: string;
  state: TestResultState;
  durationMs?: number;
  details?: ReactNode;
}
export interface TestResultsProps {
  title: string;
  results: readonly TestResult[];
  /** Compact rows expose details only for failed checks. */
  compact?: boolean;
  actions?: ReactNode;
  onRerun?: () => void | Promise<void>;
  onFix?: (result: TestResult) => void;
  empty?: ReactNode;
  className?: string;
}

function ResultRow({result, compact, onFix}: {result: TestResult} & Pick<TestResultsProps, 'compact' | 'onFix'>) {
  const en = useLocale() === 'en-US';
  const panelId = useId();
  const [open, setOpen] = useState(false);
  const failed = result.state === 'failed';
  const expandable = (failed && !!onFix) || (result.details != null && (!compact || failed));
  const toggle = {
    'aria-expanded': open, 'aria-controls': panelId,
    'aria-label': (open ? (en ? "Hide " : '收起') : (en ? "Show " : '查看')) + result.title + (en ? " details" : '详情'),
    onClick: () => setOpen(value => !value),
  };
  const statusId = panelId + '-state';
  const timeId = panelId + '-time';
  return <li className="rw-test-results-row" data-state={result.state}>
    <div className="rw-test-results-line">
      {compact && expandable
        ? <button type="button" {...toggle} aria-describedby={result.durationMs === undefined ? statusId : statusId + ' ' + timeId}>
          {result.title}
        </button>
        : <strong>{result.title}</strong>}
      <Badge id={statusId} tone={tones[result.state]}>{(en ? labelsEn : labels)[result.state]}</Badge>
      {result.durationMs !== undefined && <span id={timeId} className="rw-test-results-duration">{result.durationMs} ms</span>}
      {compact && expandable && <span aria-hidden="true">{open ? '−' : '+'}</span>}
    </div>
    {!compact && expandable && <Button size="sm" variant="secondary" className="rw-test-results-toggle"
      {...toggle}>{open ? (en ? "− Hide details" : '− 收起详情') : (en ? "+ Show details" : '+ 查看详情')}</Button>}
    {expandable && <div id={panelId} className="rw-test-results-detail" hidden={!open}>
      {open && <>
        {result.details}
        {failed && onFix && <Button size="sm" variant="secondary" onClick={() => onFix(result)}>{en ? "Ask AI to fix" : "让 AI 修复"}</Button>}
      </>}
    </div>}
  </li>;
}

/** Renders results supplied by an application; never runs tests itself. */
export function TestResults({title, results, empty, className, compact, actions, onRerun, onFix}: TestResultsProps) {
  const en = useLocale() === 'en-US';
  if (empty === undefined) empty = en ? "No test results yet." : '暂无测试结果。';
  const titleId = useId();
  const [failedOnly, setFailedOnly] = useState(false);
  const pending = useRef(false);
  const rerunButton = useRef<HTMLButtonElement>(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(false);
  const totals: Record<TestResultState,number> = {passed:0, failed:0, skipped:0, running:0, pending:0};
  for (const result of results) totals[result.state]++;
  const visible = failedOnly ? results.filter(result => result.state === 'failed') : results;
  const executed = totals.passed + totals.failed;
  const rate = executed ? Math.round(1000 * totals.passed / executed) / 10 + '%' : '—';
  const busy = submitting || totals.running + totals.pending > 0;
  function fix(result: TestResult) {
    setFailedOnly(false);
    rerunButton.current?.focus({ preventScroll: true });
    onFix?.(result);
  }
  async function rerun() {
    if (!onRerun || busy || pending.current) return;
    pending.current = true;
    setSubmitting(true);
    setFailedOnly(false);
    setError(false);
    try {
      await onRerun();
    } catch {
      setError(true);
    } finally {
      pending.current = false;
      setSubmitting(false);
    }
  }

  return <section className={classes('rw-test-results',className)} aria-labelledby={titleId} data-compact={compact || undefined}>
    <div className="rw-test-results-head">
      <strong id={titleId}>{title}</strong>
      {actions}
      {onRerun && <Button ref={rerunButton} size="sm" variant="secondary" aria-disabled={busy} onClick={() => void rerun()}>
        {busy ? (en ? "Running tests" : '测试运行中') : (en ? "Rerun tests" : '重新运行测试')}
      </Button>}
      {!compact && results.length > 0 && <Button size="sm" variant="secondary" aria-pressed={failedOnly}
        onClick={() => setFailedOnly(value => !value)}>{en ? "Failures only" : "只看失败"}</Button>}
    </div>
    {error && <div role="alert">{en ? "Test run failed. Try again." : "测试运行失败，请重新运行。"}</div>}
    {results.length > 0 && <div className="rw-test-results-totals" aria-label={en ? "Test summary" : "测试统计"} role="group" aria-live="polite">
      <strong title={en ? "Passed divided by passed and failed" : "通过数除以通过和失败的总数"}>{en ? "Pass rate " : "通过率 "}{rate}</strong>
      {(Object.keys(totals) as TestResultState[]).filter(state => totals[state] > 0 || (state !== 'running' && state !== 'pending')).map(state =>
        <Badge key={state} tone={tones[state]}>{(en ? labelsEn : labels)[state]} {totals[state]}</Badge>)}
      {compact && <div role="group" aria-label={en ? "Filter tests" : "筛选测试"}>
        <Button size="sm" variant="quiet" aria-pressed={!failedOnly} onClick={() => setFailedOnly(false)}>{en ? "All" : "全部"}</Button>
        <Button size="sm" variant="quiet" aria-pressed={failedOnly} onClick={() => setFailedOnly(true)}>{en ? "Failures only" : "只看失败"}</Button>
      </div>}
    </div>}
    {visible.length > 0
      ? <ul role="list" aria-label={title + (en ? " details" : '明细')}>{visible.map(result =>
        <ResultRow key={result.id + ':' + result.state} result={result} compact={compact} onFix={!busy && onFix ? fix : undefined}/>)}</ul>
      : <div className="rw-test-results-empty">{results.length === 0 ? empty : busy ? (en ? "Running tests…" : '正在测试，请稍候。') : (en ? "No failures." : '这次运行没有失败项。')}</div>}
  </section>;
}
