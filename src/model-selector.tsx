'use client';

import { useLocale } from './locale.js';
import { useRef, useState, type ReactNode } from 'react';
import { Badge } from './surfaces.js';
import { Button } from './button.js';
import { Combobox } from './combobox.js';
import { Dialog } from './dialog.js';

export interface ModelOption {
  id: string;
  label: string;
  provider?: string;
  capabilities?: readonly string[];
  unavailableReason?: string;
  keywords?: readonly string[];
}
export interface ModelSelectorProps {
  items: readonly ModelOption[];
  /** The application owns the selection independently of the current page. */
  value: ModelOption | null;
  onValueChange: (option: ModelOption) => void;
  /** Set for server-filtered items; query and pagination stay application-owned. */
  onQueryChange?: (query: string) => void;
  loading?: boolean;
  error?: string;
  onRetry?: () => void;
  footer?: ReactNode;
  disabled?: boolean;
  label?: string;
  searchLabel?: string;
  emptyMessage?: string;
}

const match = (option: ModelOption, query: string) => {
  const haystack = [option.label, option.provider, ...option.capabilities ?? [], ...option.keywords ?? []]
    .join(' ').toLocaleLowerCase();
  return query.trim().toLocaleLowerCase().split(/\s+/u).every(token => haystack.includes(token));
};

export function ModelSelector({
  items, value, onValueChange, onQueryChange, loading, error, onRetry, footer, disabled, label,
  searchLabel, emptyMessage,
}: ModelSelectorProps) {
  const en = useLocale() === 'en-US';
  if (label === undefined) label = en ? "Select model" : '选择模型';
  if (searchLabel === undefined) searchLabel = en ? "Search models" : '搜索模型';
  if (emptyMessage === undefined) emptyMessage = en ? "No matching models." : '没有匹配的模型。';
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const input = useRef<HTMLInputElement>(null);

  function changeQuery(next: string) {
    setQuery(next);
    onQueryChange?.(next);
  }

  function changeOpen(next: boolean) {
    setOpen(next);
    if (!next) changeQuery('');
  }

  return <Dialog.Root open={open} onOpenChange={changeOpen}>
    <Dialog.Trigger disabled={disabled} className="rw-model-trigger">
      {value ? <><span>{label}{en ? ': ' : '：'}{value.label}</span>{value.unavailableReason && <Badge tone="warning">{en ? "Unavailable" : "当前不可用"}</Badge>}</> : label}
    </Dialog.Trigger>
    <Dialog.Content initialFocus={input} className="rw-model-selector">
      <div className="rw-model-header">
        <Dialog.Title>{label}</Dialog.Title>
        <Dialog.Close render={<Button size="sm" variant="quiet" />} aria-label={en ? "Close model selector" : "关闭模型选择"}>×</Dialog.Close>
      </div>
      <Dialog.Description>{value ? (value.unavailableReason ?? (en ? "Current model: " : '当前模型：') + value.label + (en ? '.' : '。')) : (en ? "Search by model, provider or capability." : '按模型、供应方或能力搜索。')}</Dialog.Description>
      <Combobox.Root<ModelOption> inline open={open} autoHighlight filter={onQueryChange ? null : match}
        items={loading || error ? [] : items} value={value} inputValue={query} itemToStringLabel={item => item.label}
        isItemEqualToValue={(a,b) => a.id === b.id}
        onInputValueChange={(next, details) => {
          if (details.reason === 'input-change' || details.reason === 'input-clear') changeQuery(next);
        }} onValueChange={option => {
          if (option && !loading && !error && !option.unavailableReason) {
            onValueChange(option);
            changeOpen(false);
          }
        }}>
        <Combobox.Input ref={input} aria-label={searchLabel} placeholder={searchLabel} />
        {loading ? <p role="status">{en ? "Loading models…" : "正在加载模型…"}</p> : error ? <p role="alert">{error}</p>
          : <Combobox.Empty>{emptyMessage}</Combobox.Empty>}
        <Combobox.List className="rw-model-options">
          {(item: ModelOption) => <Combobox.Item key={item.id} value={item} disabled={Boolean(item.unavailableReason)} className="rw-model-option">
            <div><strong>{item.label}</strong>{item.provider && <small>{item.provider}</small>}</div>
            {!!item.capabilities?.length && <div className="rw-model-capabilities">{item.capabilities.map(capability => <Badge key={capability}>{capability}</Badge>)}</div>}
            {item.unavailableReason && <small>{item.unavailableReason}</small>}
          </Combobox.Item>}
        </Combobox.List>
      </Combobox.Root>
      {error && onRetry && <Button variant="secondary" onClick={onRetry}>{en ? "Reload" : "重新加载"}</Button>}
      {!error && footer}
    </Dialog.Content>
  </Dialog.Root>;
}
