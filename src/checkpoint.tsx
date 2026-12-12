'use client';
import { useLocale } from './locale.js';
import { useId, useRef, useState, type ReactNode } from 'react';
import { Button } from './button.js';
import { Dialog } from './dialog.js';
import { Badge } from './surfaces.js';
import { classes } from './theme.js';

export interface CheckpointProps {
  title: string;
  description?: ReactNode;
  /** Describe what this restore changes before the user confirms it. */
  impact: ReactNode;
  /** Owns the actual restore. Reject to show a safe, retryable error. */
  onRestore: () => void | Promise<void>;
  disabledReason?: string;
  version?: string;
  current?: boolean;
  inactive?: boolean;
  diff?: ReactNode;
  className?: string;
}

type Stage = 'confirm' | 'restoring' | 'failed' | 'restored';

export function Checkpoint({title, description, impact, onRestore, disabledReason, className,
  version, current, inactive, diff}: CheckpointProps) {
  const en = useLocale() === 'en-US';
  const titleId = useId();
  const diffId = useId();
  const [showDiff, setShowDiff] = useState(false);
  const pointRef = useRef<HTMLElement>(null);
  const cancelRef = useRef<HTMLButtonElement>(null);
  const pending = useRef(false);
  const [open, setOpen] = useState(false);
  const [stage, setStage] = useState<Stage>('confirm');
  const [receipt, setReceipt] = useState<ReactNode>();

  async function restore() {
    if (pending.current || current || disabledReason || stage === 'restored') return;
    pending.current = true;
    setStage('restoring');
    try {
      await onRestore();
      // The parent may already be showing the restored version. Keep the confirmed comparison.
      setReceipt(impact);
      setStage('restored');
    } catch {
      setStage('failed');
    } finally {
      pending.current = false;
    }
  }

  const name = version ? version + ' ' + title : title;
  const trigger = version ? (en ? "Restore this version" : '回退到此点') : (en ? "View restore" : '查看恢复');
  return <section ref={pointRef} tabIndex={version ? -1 : undefined}
    className={classes('rw-checkpoint', className)} aria-labelledby={titleId}
    data-version={version} data-inactive={inactive || undefined} aria-current={current ? 'step' : undefined}>
    <div className="rw-checkpoint-copy">
      <strong id={titleId}>{version && <code>{version} </code>}{title}</strong>
      {description && <div>{description}</div>}
      {disabledReason && <div>{disabledReason}</div>}
      <div role="status">{current ? (en ? "Current version" : '当前版本') : inactive ? (en ? "Previous version" : '历史版本') :
        !version && stage === 'restored' && !open && <Badge tone="success">{en ? "Restored" : "已恢复"}</Badge>}</div>
    </div>
    <div className="rw-checkpoint-buttons">
    {diff && <Button size="sm" variant="quiet" aria-controls={diffId} aria-expanded={showDiff}
      onClick={() => setShowDiff(!showDiff)}>{showDiff ? (en ? "Hide diff" : '收起 Diff') : (en ? "View diff" : '查看 Diff')}</Button>}
    <Dialog.Root open={open} onOpenChange={(next, details) => {
      if (!next && pending.current) { details.cancel(); return; }
      if (next && !disabledReason) setStage('confirm');
      setOpen(next);
    }}>
      <Dialog.Trigger render={<Button variant="secondary" size={version ? 'sm' : 'md'}/>}
        disabled={!!disabledReason || current} aria-label={trigger + (en ? ': ' : '：') + name}>{trigger}</Dialog.Trigger>
      <Dialog.Content initialFocus={cancelRef} finalFocus={current ? pointRef : undefined} className="rw-checkpoint-dialog">
        <header className="rw-checkpoint-heading">
          <Dialog.Title>{stage === 'restored' ? (en ? "Restored “" : '已恢复到「') + name + (en ? '”' : '」') : (en ? "Restore “" : '恢复到「') + name + (en ? '”?' : '」？')}</Dialog.Title>
          <Dialog.Description>{stage === 'restored' ? (en ? "Changes from this restore." : '本次恢复的变更如下。') : (en ? "Your task will change only after confirmation." : '确认前不会更改当前任务。')}</Dialog.Description>
        </header>
        <div className="rw-checkpoint-impact">{stage === 'restored' ? receipt : impact}</div>
        <div role="status">
          {stage === 'restoring' && (en ? "Restoring…" : '正在恢复，请稍候。')}
          {stage === 'restored' && (en ? "Checkpoint restored." : '已恢复到此检查点。')}
        </div>
        {stage === 'failed' && <p role="alert">{en ? "Could not verify the restore. Check the task and retry." : "未能确认恢复结果，请检查任务状态后重试。"}</p>}
        <div className="rw-checkpoint-actions">
          <Dialog.Close render={<Button ref={cancelRef} variant="secondary" />} aria-disabled={stage === 'restoring'}>
            {stage === 'restored' ? (en ? "Close" : '关闭') : (en ? "Cancel" : '取消')}
          </Dialog.Close>
          <Button variant="danger" aria-disabled={stage === 'restoring' || stage === 'restored' || !!disabledReason}
            onClick={() => { void restore(); }}>
            {stage === 'restored' ? (en ? "Restored" : '已恢复') : stage === 'restoring' ? (en ? "Restoring" : '恢复中') : stage === 'failed' ? (en ? "Retry restore" : '重试恢复') : (en ? "Confirm restore" : '确认恢复')}
          </Button>
        </div>
      </Dialog.Content>
    </Dialog.Root>
    </div>
    {diff && <div className="rw-checkpoint-diff" id={diffId} hidden={!showDiff}>{showDiff && diff}</div>}
  </section>;
}
