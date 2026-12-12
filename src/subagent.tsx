'use client';
import { useLocale } from './locale.js';
import { useId, useState, type ReactNode } from 'react';
import { Badge } from './surfaces.js';
import { Button } from './button.js';
import { classes } from './theme.js';

const statuses = {queued:['等待分派','neutral'],running:['执行中','info'],done:['已交付','success'],failed:['未完成','danger'],cancelled:['已取消','neutral']} as const;
const statusesEn = {queued:["Waiting",'neutral'],running:["Running",'info'],done:["Delivered",'success'],failed:["Incomplete",'danger'],cancelled:["Cancelled",'neutral']} as const;
export type SubagentState = keyof typeof statuses;
export interface SubagentProps {
  title: string;
  agent: string;
  state: SubagentState;
  assignment: ReactNode;
  result?: ReactNode;
  details?: ReactNode;
  actions?: ReactNode;
  className?: string;
}

/** Represents one delegated execution. Scheduling, retries and results are application-owned. */
export function Subagent({title, agent, state, assignment, result, details, actions, className}: SubagentProps) {
  const en = useLocale() === 'en-US';
  const titleId=useId(), panelId=useId();
  const [open,setOpen]=useState(false);
  const [label,tone]=(en ? statusesEn : statuses)[state];
  return <section className={classes('rw-subagent',className)} aria-labelledby={titleId}>
    <div className="rw-ai-observation-head"><strong id={titleId}>{title}</strong><Badge tone={tone}>{label}</Badge></div>
    <div className="rw-subagent-actor">{en ? "Agent: " : "执行者："}{agent}</div>
    <div>{assignment}</div>
    {result != null && <div className="rw-subagent-result"><strong>{en ? "Receipt" : "交付回执"}</strong>{result}</div>}
    {(details != null || actions != null) && <div className="rw-ai-observation-actions">
      {details != null && <Button size="sm" variant="secondary" className="rw-ai-observation-toggle"
        aria-controls={panelId} aria-expanded={open} onClick={()=>setOpen(value=>!value)}>{open ? (en ? "− Hide execution log" : '− 收起执行记录') : (en ? "+ Show execution log" : '+ 查看执行记录')}</Button>}
      {actions}
    </div>}
    {details != null && <div className="rw-subagent-detail" id={panelId} hidden={!open}>{details}</div>}
  </section>;
}
