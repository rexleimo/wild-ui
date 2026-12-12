'use client';
import { useLocale } from './locale.js';
import { useId, useState } from 'react';
import { Button } from './button.js';

export type FileTreeNode =
  | { id: string; label: string; kind: 'folder'; children: readonly FileTreeNode[] }
  | { id: string; label: string; kind: 'file'; disabled?: boolean };

export interface FileTreeProps {
  nodes: readonly FileTreeNode[];
  label?: string;
  selectedId?: string | null;
  onSelect: (file: Extract<FileTreeNode,{kind:'file'}>) => void;
  defaultExpanded?: readonly string[];
  expanded?: readonly string[];
  onExpandedChange?: (ids: string[]) => void;
}

type BranchProps = Pick<FileTreeProps,'selectedId'|'onSelect'> & {
  node: FileTreeNode;
  expanded: ReadonlySet<string>;
  toggle: (id: string) => void;
};
function Branch({node,expanded,toggle,selectedId,onSelect}: BranchProps) {
  const groupId = useId();
  if (node.kind === 'file') return <li>
    <Button variant="quiet" disabled={node.disabled} className="rw-file-tree-row rw-file-tree-file" aria-pressed={selectedId===node.id}
      onClick={()=>onSelect(node)}><span aria-hidden="true">▤</span><span>{node.label}</span></Button>
  </li>;

  const open = expanded.has(node.id);
  return <li>
    <Button variant="secondary" className="rw-file-tree-row rw-file-tree-folder" aria-expanded={open} aria-controls={groupId}
      onClick={()=>toggle(node.id)}>
      <svg className="rw-file-tree-sign" viewBox="0 0 16 16" width="16" height="16" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round">
        <path d="M4 8h8"/><path className="rw-file-tree-stem" d="M8 4v8"/>
      </svg>
      <span>{node.label}</span>
    </Button>
    <ul id={groupId} hidden={!open} role="list">
      {open && node.children.map(child=><Branch key={child.id} node={child}
        expanded={expanded} toggle={toggle} selectedId={selectedId} onSelect={onSelect}/>)}
    </ul>
  </li>;
}

/** A nested disclosure list. File reads, permissions and selected content are application-owned. */
export function FileTree({nodes,label,selectedId,onSelect,defaultExpanded,expanded,onExpandedChange}:FileTreeProps) {
  const en = useLocale() === 'en-US';
  if (label === undefined) label = en ? "Files" : '文件目录';
  const [local,setLocal]=useState(()=>new Set(defaultExpanded));
  const openIds=expanded?new Set(expanded):local;
  function toggle(id:string) {
    const next=new Set(openIds);
    if(next.has(id))next.delete(id);else next.add(id);
    if(!expanded)setLocal(next);
    onExpandedChange?.([...next]);
  }
  return <ul role="list" aria-label={label} className="rw-file-tree">
    {nodes.map(node=><Branch key={node.id} node={node} expanded={openIds} toggle={toggle} selectedId={selectedId} onSelect={onSelect}/>)}
  </ul>;
}
