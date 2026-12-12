'use client';
import { useLocale } from './locale.js';
import type { ReactNode } from 'react';
import { Button } from './button.js';

export interface AttachmentItemProps {
  name: string;
  media?: ReactNode;
  detail?: ReactNode;
  state?: 'ready' | 'uploading' | 'error' | 'done';
  progress?: number;
  onRemove?: () => void;
  onRetry?: () => void;
}
const labels = { ready: '待发送', uploading: '上传中', error: '上传失败', done: '已上传' };
const labelsEn = { ready: "Ready", uploading: "Uploading", error: "Upload failed", done: "Uploaded" };

export function AttachmentItem({name, media, detail, state = 'ready', progress, onRemove, onRetry}: AttachmentItemProps) {
  const en = useLocale() === 'en-US';
  const percent = progress !== undefined && Number.isFinite(progress) ? Math.min(100, Math.max(0, progress)) : undefined;
  return <li className="rw-attachment-item" data-state={state}>
    <span className="rw-attachment-media">{media ?? <svg aria-hidden="true" width="18" height="18" viewBox="0 0 18 18" fill="none" stroke="currentColor" strokeWidth="1.4"><path d="M4 2.5h6l4 4v9H4z M10 2.5v4h4 M6.5 10h5 M6.5 12.5h5" /></svg>}</span>
    <span className="rw-attachment-info"><strong>{name}</strong><small>{detail}{detail && ' · '}{(en ? labelsEn : labels)[state]}</small>
      {state === 'uploading' && <progress max={100} value={percent} aria-label={name + (en ? " Upload progress" : ' 上传进度')} />}
    </span>
    {state === 'error' && onRetry && <Button size="sm" variant="quiet" onClick={onRetry} aria-label={(en ? "Retry " : '重试 ') + name}>{en ? "Retry" : "重试"}</Button>}
    {onRemove && <Button size="sm" variant="quiet" onClick={onRemove} aria-label={(en ? "Remove " : '移除 ') + name}>×</Button>}
  </li>;
}
