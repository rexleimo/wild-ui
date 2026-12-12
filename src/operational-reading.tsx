'use client';
import { useLocale } from './locale.js';
import {useId,type CSSProperties,type ReactNode} from 'react';
import {Button} from './button.js';
import {Marker} from './content-primitives.js';
import {SeriesPlot, type SeriesPlotProps} from './series-plot.js';

export interface BubbleProps {
  author:string; children:ReactNode; align?:'start'|'end'; time?:string; dateTime?:string;
  status?:string; actions?:ReactNode;
}
export function Bubble({author,children,align='start',time,dateTime,status,actions}:BubbleProps){
  return <article className="rw-bubble" aria-label={author} data-align={align}>
    <header><strong>{author}</strong>{time&&<time dateTime={dateTime}>{time}</time>}</header>
    <div className="rw-bubble-copy">{children}</div>
    {(status||actions)&&<footer><span role="status">{status}</span>{actions}</footer>}
  </article>;
}

export interface MessageNoticeProps {
  title:string; children:ReactNode; tone?:'neutral'|'success'|'warning'|'danger';
  metadata?:ReactNode; actions?:ReactNode; onDismiss?:()=>void; dismissLabel?:string;
}
export function MessageNotice({title,children,tone='neutral',metadata,actions,onDismiss,dismissLabel}:MessageNoticeProps){
  const en = useLocale() === 'en-US';
  if (dismissLabel === undefined) dismissLabel = en ? "Dismiss notification" : '收起通知';
  return <article aria-label={title} data-tone={tone} className="rw-message-notice">
    <header><strong>{title}</strong>{onDismiss&&<Button size="sm" variant="quiet" aria-label={dismissLabel} onClick={onDismiss}>×</Button>}</header>
    <div>{children}</div>{metadata&&<small>{metadata}</small>}{actions&&<footer>{actions}</footer>}
  </article>;
}

export type ChartDatum={id:string;label:string;value:number};
interface BarChartProps {
  type?:'bar';
  label:string; data:readonly ChartDatum[]; unit?:string; empty?:ReactNode;
  formatValue?:(value:number)=>string;
  /** A shared upper bound for comparing views. Larger readings expand the scale. */
  max?:number;
}
export type ChartProps = BarChartProps | SeriesPlotProps;

function ReadingTrack({start=0,length,state}: {start?:number;length:number;state?:TraceSpan['status']}) {
  return <span aria-hidden="true" className="rw-chart-track" data-state={state}>
    <span className="rw-chart-fill" style={{'--rw-reading-start':start+'%','--rw-reading-width':length+'%'} as CSSProperties}/>
  </span>;
}

function ReadingAxis({limit,format}: {limit:number;format:(value:number)=>string}) {
  return <div className="rw-reading-scale" aria-hidden="true">
    <span>{format(0)}</span><span>{format(limit/2)}</span><span>{format(limit)}</span>
  </div>;
}

export function Chart(props:ChartProps){
  const en = useLocale() === 'en-US';
  const title=useId();
  if('series' in props) return <SeriesPlot {...props}/>;
  const {label,data,unit='',empty=(en ? "No data" : '暂无数据'),formatValue=value=>String(value),max}=props;
  const valid=data.filter(row=>Number.isFinite(row.value)&&row.value>=0);
  const maximum=valid.reduce((maximum,row)=>Math.max(maximum,row.value),typeof max==='number'&&Number.isFinite(max)?Math.max(0,max):0);
  return <figure className="rw-chart" aria-labelledby={title}><figcaption id={title}>{label}</figcaption>
    {valid.length===0?<p role="status">{empty}</p>:<>
      <div className="rw-chart-axis" aria-hidden="true"><ReadingAxis limit={maximum} format={formatValue}/><span>{unit}</span></div>
      <ul aria-label={label}>
      {valid.map(row=><li key={row.id}><span>{row.label}</span>
        <ReadingTrack length={maximum?row.value/maximum*100:0}/>
        <span>{formatValue(row.value)}{unit&&' '+unit}</span>
      </li>)}
      </ul>
    </>}
  </figure>;
}

export type TraceSpan={id:string;label:string;start:number;duration:number;status:'ok'|'error'|'pending';details?:ReactNode;children?:readonly TraceSpan[]};
export interface TraceProps { label:string; spans:readonly TraceSpan[]; empty?:ReactNode; unit?:string; }
const state={ok:['成功','success'],error:['失败','danger'],pending:['等待','neutral']} as const;
const stateEn={ok:["Success",'success'],error:["Failed",'danger'],pending:["Waiting",'neutral']} as const;
function SpanTree({spans,total,unit,depth=0}:{spans:readonly TraceSpan[];total:number;unit:string;depth?:number}){
  const en = useLocale() === 'en-US';
  return <ol className="rw-trace-tree">{spans.map(span=>{
    const start=Number.isFinite(span.start)?Math.max(0,span.start):0;
    const duration=Number.isFinite(span.duration)?Math.max(0,span.duration):0;
    return <li key={span.id}><details>
      <summary style={{'--rw-trace-indent':Math.min(depth,6)*.5+'rem'} as CSSProperties}><strong>{span.label}</strong><Marker tone={(en ? stateEn : state)[span.status][1]}>{(en ? stateEn : state)[span.status][0]}</Marker>
      <ReadingTrack start={Math.min(100,start/total*100)} length={Math.min(100,duration/total*100)} state={span.status}/>
      <span>{duration} {unit}</span></summary>
      <div className="rw-trace-detail">
        <div className="rw-trace-notes"><p>{en ? "Offset " : "偏移 "}{start} {unit}{en ? " · Duration " : " · 持续 "}{duration} {unit}</p>{span.details}</div>
        {span.children?.length?<SpanTree spans={span.children} total={total} unit={unit} depth={depth+1}/>:null}
      </div>
    </details></li>;
  })}</ol>;
}
const traceEnd=(spans:readonly TraceSpan[]):number=>spans.reduce((end,span)=>Math.max(end,
  (Number.isFinite(span.start)?Math.max(0,span.start):0)+(Number.isFinite(span.duration)?Math.max(0,span.duration):0),traceEnd(span.children??[])),1);
export function Trace({label,spans,empty,unit='ms'}:TraceProps){
  const en = useLocale() === 'en-US';
  if (empty === undefined) empty = en ? "No records" : '暂无记录';
  const total=traceEnd(spans);
  return <section aria-label={label} className="rw-trace">{spans.length?<>
    <div className="rw-trace-axis" aria-hidden="true"><ReadingAxis limit={total} format={value=>String(Math.round(value))}/><span>{unit}</span></div>
    <SpanTree spans={spans} total={total} unit={unit}/>
  </>:<p role="status">{empty}</p>}</section>;
}
