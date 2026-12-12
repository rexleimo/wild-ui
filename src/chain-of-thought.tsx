'use client';
import { useLocale } from './locale.js';
import { useId, useState, type ReactNode } from 'react';
import { Badge } from './surfaces.js';
import { Button } from './button.js';
import { classes } from './theme.js';

const statuses = {pending:['待开始','neutral'],running:['进行中','info'],done:['已记录','success'],blocked:['受阻','danger']} as const;
const statusesEn = {pending:["Pending",'neutral'],running:["In progress",'info'],done:["Recorded",'success'],blocked:["Blocked",'danger']} as const;
export type WorkflowEventState = keyof typeof statuses;
export interface WorkflowEvent { id: string; title: string; state: WorkflowEventState; evidence?: ReactNode; time?: string }
export interface ChainOfThoughtProps {
  title: string;
  /** Only observable, user-visible actions and evidence. Never raw/private model reasoning. */
  events: readonly WorkflowEvent[];
  defaultOpen?: boolean;
  className?: string;
}

export function ChainOfThought({title, events, defaultOpen=false, className}: ChainOfThoughtProps) {
  const en = useLocale() === 'en-US';
  const buttonId=useId(), panelId=useId();
  const [open,setOpen]=useState(defaultOpen);
  return <section className={classes('rw-workflow-events',className)} aria-labelledby={buttonId}>
    <Button id={buttonId} variant="secondary" className="rw-ai-observation-toggle rw-workflow-trigger"
      aria-controls={panelId} aria-expanded={open} onClick={()=>setOpen(value=>!value)}>
      <span>{title}</span><span className="rw-workflow-meta">{events.length}{en ? " items " : " 项 "}<span aria-hidden="true">{open?'−':'+'}</span></span>
    </Button>
    <div id={panelId} hidden={!open} className="rw-workflow-panel">
      {events.length===0 ? <div className="rw-ai-observation-empty">{en ? "No public events yet." : "暂无公开执行记录。"}</div> :
        <ol role="list" aria-label={title + (en ? " details" : '明细')}>{events.map((event,index)=>{
          const [label,tone]=(en ? statusesEn : statuses)[event.state];
          return <li key={event.id}>
            <span className="rw-workflow-meta" aria-hidden="true">{String(index+1).padStart(2,'0')}</span>
            <div className="rw-workflow-event">
              <div className="rw-ai-observation-head"><strong>{event.title}</strong><Badge tone={tone}>{label}</Badge>
                {event.time && <span className="rw-workflow-meta">{event.time}</span>}</div>
              {event.evidence != null && <div className="rw-workflow-evidence">{event.evidence}</div>}
            </div>
          </li>;
        })}</ol>}
    </div>
  </section>;
}
