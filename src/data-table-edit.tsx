'use client';

import { useRef, useState, type ComponentPropsWithoutRef } from 'react';
import { useLocale } from './locale.js';
import { Tooltip } from './tooltip.js';

type EditableCellProps = ComponentPropsWithoutRef<'td'> & {
  rowHeader?: boolean;
  value: string;
  numeric: boolean;
  label: string;
  onCommit: (value: string) => void | Promise<void>;
};

export function EditableCell({ rowHeader, value, numeric, label, onCommit, children, ...props }: EditableCellProps) {
  const zh = useLocale() === 'zh-CN';
  const Cell = rowHeader ? 'th' : 'td';
  const [initial, setInitial] = useState<string>();
  const [pending, setPending] = useState<string>();
  const [error, setError] = useState<{ message: string; restoreFocus: boolean }>();
  const trigger = useRef<HTMLButtonElement>(null);
  const composing = useRef(false);
  const canceled = useRef(false);
  const editing = initial !== undefined;
  const saving = pending !== undefined;

  function start() {
    if (saving || editing) return;
    composing.current = canceled.current = false;
    setError(undefined);
    setInitial(value);
  }

  // Blur is the single exit point, including when Enter or Escape returns focus to the pencil.
  async function finish(next: string) {
    setInitial(undefined);
    if (canceled.current || next === initial) return;
    setPending(next);
    try {
      await onCommit(next);
    } catch (reason) {
      setError({
        message: reason instanceof Error && reason.message ? reason.message : zh ? '无法保存修改。' : 'Could not save changes.',
        restoreFocus: trigger.current?.ownerDocument.activeElement === trigger.current,
      });
    } finally {
      setPending(undefined);
    }
  }

  const pencil = <button type="button" className="rw-cell-pencil" ref={trigger} aria-label={label}
    tabIndex={editing ? -1 : 0} aria-disabled={saving || undefined} onClick={start}>
    <svg aria-hidden="true" width="14" height="14" viewBox="0 0 16 16" fill="none"
      stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round">
      <path d="M2 14l1-4 8.5-8.5 3 3L6 13zM9.5 3.5l3 3"/>
    </svg>
  </button>;

  return <Cell {...props} scope={rowHeader ? 'row' : undefined} className="rw-editable-cell"
    data-editing={editing || undefined} data-invalid={Boolean(error) || undefined} aria-busy={saving || undefined}
    aria-label={value || undefined}
    onDoubleClick={event => {
      if ((event.target as Element).closest('input,button,a,select,textarea,[contenteditable]')) return;
      start();
    }}>
    <span className="rw-cell-value">{pending ?? children}</span>
    {error ? <Tooltip.Root open onOpenChange={(open, details) => {
      if (!open && (details.reason === 'escape-key' || details.reason === 'outside-press')) setError(undefined);
    }}>
      <Tooltip.Trigger render={pencil} autoFocus={error.restoreFocus} />
      <Tooltip.Content side="bottom" className="rw-cell-error"><span role="alert">{error.message}</span></Tooltip.Content>
    </Tooltip.Root> : pencil}
    {editing && <input className="rw-input rw-cell-input" aria-label={label} defaultValue={initial}
      inputMode={numeric ? 'numeric' : undefined} autoFocus onFocus={event => event.currentTarget.select()}
      onCompositionStart={() => { composing.current = true; }}
      onCompositionEnd={() => { composing.current = false; }}
      onBlur={event => { void finish(event.currentTarget.value); }}
      onKeyDown={event => {
        if (event.key !== 'Enter' && event.key !== 'Escape') return;
        event.stopPropagation();
        if (composing.current || event.nativeEvent.isComposing || event.keyCode === 229) return;
        event.preventDefault();
        canceled.current = event.key === 'Escape';
        trigger.current?.focus({ preventScroll: true });
      }} />}
  </Cell>;
}
