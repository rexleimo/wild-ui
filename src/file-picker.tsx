'use client';

import { useLocale } from './locale.js';
import { useRef, type ReactNode } from 'react';
import { Button } from './button.js';

export interface FilePickerProps {
  onSelect: (files: File[]) => void;
  accept?: string;
  multiple?: boolean;
  disabled?: boolean;
  label?: string;
  descriptionId?: string;
  renderTrigger?: (trigger: { open: () => void; disabled: boolean }) => ReactNode;
}

export function FilePicker({ onSelect, accept, multiple = false, disabled = false,
  label, descriptionId, renderTrigger }: FilePickerProps) {
  const en = useLocale() === 'en-US';
  if (label === undefined) label = en ? "Add attachment" : '添加附件';
  const input = useRef<HTMLInputElement>(null);
  const open = () => { if (!disabled) input.current?.click(); };
  return <>
    <input ref={input} type="file" hidden accept={accept} multiple={multiple} disabled={disabled}
      onChange={event => {
        const files = Array.from(event.currentTarget.files ?? []);
        event.currentTarget.value = '';
        if (files.length) onSelect(files);
      }} />
    {renderTrigger ? renderTrigger({ open, disabled }) :
      <Button variant="secondary" onClick={open} disabled={disabled} aria-describedby={descriptionId}>
        <span aria-hidden="true">＋</span>{label}
      </Button>}
  </>;
}
