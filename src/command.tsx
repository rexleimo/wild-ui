'use client';
import { useLocale } from './locale.js';
import { useEffect, useRef, useState } from 'react';
import { Combobox } from './combobox.js';
import { Dialog } from './dialog.js';

export interface CommandItem {
  id: string;
  label: string;
  description?: string;
  keywords?: readonly string[];
  disabled?: boolean;
}
export interface CommandProps {
  label: string;
  items: readonly CommandItem[];
  onSelect: (item: CommandItem) => void;
  triggerLabel?: string;
  searchLabel?: string;
  emptyLabel?: string;
  shortcut?: boolean;
}

function matches(item: CommandItem, query: string) {
  const text = [item.label, item.description, ...(item.keywords ?? [])].join(' ').toLowerCase();
  return query.trim().toLowerCase().split(/\s+/u).every(token => text.includes(token));
}

export function Command({label,items,onSelect,triggerLabel,searchLabel,emptyLabel,shortcut=false}: CommandProps) {
  const en = useLocale() === 'en-US';
  if (triggerLabel === undefined) triggerLabel = en ? "Open command menu" : '打开命令面板';
  if (searchLabel === undefined) searchLabel = en ? "Search commands" : '搜索命令';
  if (emptyLabel === undefined) emptyLabel = en ? "No matching commands" : '没有匹配的命令';
  const [open,setOpen] = useState(false);
  const [query,setQuery] = useState('');
  const input = useRef<HTMLInputElement>(null);
  const changeOpen = (next: boolean) => { setOpen(next); if (!next) setQuery(''); };

  useEffect(() => {
    if (!shortcut) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.defaultPrevented || event.isComposing || event.repeat || event.altKey || event.shiftKey ||
          !(event.ctrlKey || event.metaKey) || event.key.toLowerCase() !== 'k') return;
      event.preventDefault();
      event.stopPropagation();
      setOpen(true);
    };
    window.addEventListener('keydown',onKey,true);
    return () => window.removeEventListener('keydown',onKey,true);
  },[shortcut]);

  return <Dialog.Root open={open} onOpenChange={changeOpen}>
    <Dialog.Trigger aria-keyshortcuts={shortcut ? 'Control+K Meta+K' : undefined}>{triggerLabel}
      {shortcut && <kbd className="rw-command-key" aria-hidden="true">Ctrl / ⌘ K</kbd>}
    </Dialog.Trigger>
    <Dialog.Content className="rw-command" initialFocus={input}>
      <div className="rw-command-header">
        <Dialog.Title>{label}</Dialog.Title>
        <Dialog.Close aria-label={en ? "Close command menu" : "关闭命令面板"}>×</Dialog.Close>
      </div>
      <Combobox.Root<CommandItem> inline open={open} autoHighlight items={items} filter={matches} value={null}
        inputValue={query} onInputValueChange={setQuery} itemToStringLabel={item=>item.label}
        onValueChange={item=>{ if (item && !item.disabled) {changeOpen(false); onSelect(item);} }}>
        <Combobox.Input ref={input} aria-label={searchLabel} placeholder={searchLabel} className="rw-command-input" />
        <Combobox.Empty className="rw-command-empty">{emptyLabel}</Combobox.Empty>
        <Combobox.List className="rw-command-list">
          {(item: CommandItem) => <Combobox.Item key={item.id} value={item} disabled={item.disabled} className="rw-command-option">
            <strong>{item.label}</strong>{item.description && <small>{item.description}</small>}
          </Combobox.Item>}
        </Combobox.List>
      </Combobox.Root>
    </Dialog.Content>
  </Dialog.Root>;
}
