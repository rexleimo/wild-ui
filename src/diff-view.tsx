'use client';

import { useLocale } from './locale.js';
import { Fragment, memo, useId, useMemo, useState } from 'react';
import { Button } from './button.js';
import { CodeBlock } from './code-block.js';
import { compareDocuments, mergeReview, wordDiff, type DiffBlock, type DiffDecision, type DiffReview } from './diff.js';

export interface DiffChange { label: string; before: string | number; after: string | number }
interface DocumentDiff {
  kind: 'code' | 'text';
  before: string;
  after: string;
  defaultDecisions?: readonly DiffDecision[];
  onReviewChange?: (review: DiffReview) => void;
}

export type DiffViewProps = {
  label?: string;
  defaultMode?: 'unified' | 'split';
} & ({ changes: readonly DiffChange[] } | DocumentDiff);

export function DiffView(props: DiffViewProps) {
  const en = useLocale() === 'en-US';
  const { label = (en ? "Changes" : '变更对比'), defaultMode = 'split' } = props;
  const [mode, setMode] = useState(defaultMode);
  const different = 'changes' in props ? props.changes.filter(row => row.before !== row.after) : [];
  return <section className="rw-diff" aria-label={label} data-mode={mode} data-kind={'kind' in props ? props.kind : undefined}>
    <div className="rw-diff-bar">
      <strong>{label}</strong>
      <div role="group" aria-label={en ? "View mode" : "对比方式"}>
        <Button size="sm" variant="quiet" aria-pressed={mode === 'unified'} onClick={() => setMode('unified')}>{en ? "Inline" : "行内"}</Button>
        <Button size="sm" variant="quiet" aria-pressed={mode === 'split'} onClick={() => setMode('split')}>{en ? "Side by side" : "并排"}</Button>
      </div>
    </div>
    {'kind' in props ? <DocumentReview key={JSON.stringify([props.kind, props.before, props.after])}
      {...props} split={mode === 'split'}/> : different.length ? different.map((row, i) => <div key={i} className="rw-diff-row">
      <strong>{row.label}</strong>
      <del><span>{en ? "− Before" : "− 变更前"}</span>{row.before}</del>
      <ins><span>{en ? "+ After" : "+ 变更后"}</span>{row.after}</ins>
    </div>) : <p>{en ? "No differences" : "没有差异"}</p>}
  </section>;
}

const states = { pending: '待处理', accepted: '已采纳', rejected: '已驳回' };
const statesEn = { pending: "Pending", accepted: "Accepted", rejected: "Rejected" };

function DocumentReview({ kind, before, after, split, defaultDecisions, onReviewChange }: DocumentDiff & { split: boolean }) {
  const en = useLocale() === 'en-US';
  const { blocks, count } = useMemo(() => compareDocuments(kind, before, after), [kind, before, after]);
  const [decisions, setDecisions] = useState<readonly DiffDecision[]>(() =>
    defaultDecisions?.length === count ? defaultDecisions : Array(count).fill('pending'));
  const [open, setOpen] = useState(false);
  const resultId = useId();
  const review = useMemo(() => mergeReview(blocks, decisions), [blocks, decisions]);

  function decide(value: DiffDecision, index?: number) {
    const next = decisions.map((current, i) => {
      if (index === undefined) return value;
      if (i !== index) return current;
      return current === value ? 'pending' : value;
    });
    setDecisions(next);
    onReviewChange?.(mergeReview(blocks, next));
  }

  if (!count) return <p>{en ? "No differences" : "没有差异"}</p>;
  return <>
    <div className="rw-review-tools">
      <span role="status">{en ? "Pending " : "待处理 "}{review.pending} / {count}</span>
      <div role="group" aria-label={en ? "Bulk actions" : "批量操作"}>
        <Button size="sm" variant="secondary" onClick={() => decide('accepted')}>{en ? "Accept all" : "全部采纳"}</Button>
        <Button size="sm" variant="secondary" onClick={() => decide('rejected')}>{en ? "Reject all" : "全部驳回"}</Button>
        <Button size="sm" variant="quiet" onClick={() => decide('pending')}>{en ? "Reset" : "重置"}</Button>
      </div>
    </div>
    <div className="rw-review-blocks">
      {split && <div className="rw-review-pair rw-review-labels"><span>{en ? "Original" : "原文"}</span><span>{en ? "Proposed" : "建议修改"}</span></div>}
      {blocks.map((block, i) => {
        const index = block.index;
        const body = kind === 'code' ? <CodeLines block={block} split={split}/> : <TextLines block={block} split={split}/>;
        if (index === undefined) return <div key={i} className="rw-review-context">{body}</div>;
        const decision = decisions[index];
        const label = (en ? "Change " : '第 ') + (index + 1) + (en ? " " : ' 段');
        return <div key={i} role="group" aria-label={label} className="rw-review-hunk" data-decision={decision}>
          <div className="rw-review-heading">
            <strong>{label} · {(en ? statesEn : states)[decision]}</strong>
            <Button size="sm" variant="secondary" aria-pressed={decision === 'accepted'}
              onClick={() => decide('accepted', index)}>{en ? "Accept" : "采纳"}</Button>
            <Button size="sm" variant="secondary" aria-pressed={decision === 'rejected'}
              onClick={() => decide('rejected', index)}>{en ? "Reject" : "驳回"}</Button>
          </div>
          {body}
        </div>;
      })}
    </div>
    <div className="rw-review-footer">
      <small>{review.pending ? (en ? "Pending changes keep the original text" : '待处理段落保留原文') : (en ? "All changes reviewed" : '已处理全部修改')}</small>
      <Button size="sm" variant="secondary" aria-expanded={open} aria-controls={resultId}
        onClick={() => setOpen(!open)}>{open ? (en ? "Hide merged result" : '收起合并结果') : (en ? "View merged result" : '查看合并结果')}</Button>
    </div>
    <div id={resultId} hidden={!open}>
      {open && <CodeBlock label={en ? "Merged result" : "合并结果"} copyLabel={en ? "Copy result" : "复制结果"} code={review.result}/>}
    </div>
  </>;
}

const CodeLines = memo(function CodeLines({ block, split }: { block: DiffBlock; split: boolean }) {
  const en = useLocale() === 'en-US';
  const { before, after, oldStart, newStart, index } = block;
  const changed = index !== undefined;
  function line(text: string | undefined, offset: number, side: 'old' | 'new') {
    if (text === undefined) return <div aria-hidden="true"/>;
    const old = side === 'old';
    const number = (old ? oldStart : newStart) + offset;
    const opposite = (old ? after : before)[offset];
    const value = text.replace(/[\r\n]+$/, '');
    const ending = text.slice(value.length);
    return <div key={side + offset} className="rw-review-line" data-side={changed ? side : undefined}>
      <span>{number}</span><span>{changed ? old ? '−' : '+' : ''}</span>
      <code>{value}{changed && opposite?.replace(/[\r\n]+$/, '') === value &&
        <small> {ending === '\r\n' ? 'CRLF' : ending === '\n' ? 'LF' : ending === '\r' ? 'CR' : (en ? "No newline" : '无换行')}</small>}</code>
    </div>;
  }
  if (split) return Array.from({ length: Math.max(before.length, after.length) }, (_, i) =>
    <div key={i} className="rw-review-pair">{line(before[i], i, 'old')}{line(after[i], i, 'new')}</div>);
  return <>{before.map((text, i) => line(text, i, 'old'))}{changed && after.map((text, i) => line(text, i, 'new'))}</>;
});

const TextLines = memo(function TextLines({ block, split }: { block: DiffBlock; split: boolean }) {
  const before = block.before.join('');
  const after = block.after.join('');
  const spans = useMemo(() => block.index === undefined ? [block] : wordDiff(before, after), [block, before, after]);
  function render(side?: 'old' | 'new') {
    return <div className="rw-review-text">{spans.map((span, i) =>
      span.index === undefined ? span.before.join('') : <Fragment key={i}>
        {side !== 'new' && span.before.length > 0 && <del>{span.before.join('')}</del>}
        {side !== 'old' && span.after.length > 0 && <ins>{span.after.join('')}</ins>}
      </Fragment>)}</div>;
  }
  return split ? <div className="rw-review-pair">{render('old')}{render('new')}</div> : render();
});
