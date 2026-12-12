'use client';
import { useLocale } from './locale.js';
import {useId,useRef,useState,type CSSProperties,type ReactNode} from 'react';
import {Button} from './button.js';

export type CarouselSlide={id:string;label:string;content:ReactNode};
export interface CarouselProps {
  label:string; slides:readonly CarouselSlide[]; index?:number; defaultIndex?:number;
  onIndexChange?:(index:number)=>void; previousLabel?:string; nextLabel?:string; empty?:ReactNode;
}
export function Carousel({label,slides,index,defaultIndex=0,onIndexChange,previousLabel,nextLabel,empty}:CarouselProps){
  const en = useLocale() === 'en-US';
  if (previousLabel === undefined) previousLabel = en ? "Previous slide" : '上一张';
  if (nextLabel === undefined) nextLabel = en ? "Next slide" : '下一张';
  if (empty === undefined) empty = en ? "Nothing to preview" : '没有可预览内容';
  const [internal,setInternal]=useState(defaultIndex);
  const source=index??internal;
  const current=Math.max(0,Math.min(slides.length-1,Number.isFinite(source)?Math.trunc(source):0));
  const slide=slides[current];
  function move(next:number){
    const target=Math.max(0,Math.min(slides.length-1,next));
    if(!slides.length||target===current)return;
    if(index===undefined)setInternal(target);
    onIndexChange?.(target);
  }
  return <section className="rw-carousel" aria-label={label} aria-roledescription="carousel" onKeyDown={event=>{
    if(event.target!==event.currentTarget||!['ArrowLeft','ArrowRight','Home','End'].includes(event.key))return;
    event.preventDefault();
    const rtl=getComputedStyle(event.currentTarget).direction==='rtl';
    move(event.key==='Home'?0:event.key==='End'?slides.length-1:current+(event.key==='ArrowRight'!==rtl?1:-1));
  }} tabIndex={slides.length?0:undefined}>
    {slide?<><div key={slide.id} className="rw-carousel-slide" role="group" aria-roledescription="slide" aria-label={slide.label}>{slide.content}</div>
    <div className="rw-carousel-controls"><Button size="sm" variant="secondary" disabled={current===0} onClick={()=>move(current-1)}>{previousLabel}</Button>
      <span role="status">{current+1} / {slides.length} · {slide.label}</span>
      <Button size="sm" variant="secondary" disabled={current===slides.length-1} onClick={()=>move(current+1)}>{nextLabel}</Button></div></>:<p role="status">{empty}</p>}
  </section>;
}

export interface ResizableProps {
  label:string; primary:ReactNode; secondary:ReactNode;
  value?:number; defaultValue?:number; min?:number; max?:number; onValueChange?:(value:number)=>void;
}
const clamp=(value:number,min:number,max:number)=>Math.round(Math.max(min,Math.min(max,value)));
export function Resizable({label,primary,secondary,value,defaultValue=50,min=25,max=75,onValueChange}:ResizableProps){
  const id=useId(), container=useRef<HTMLDivElement>(null), dragging=useRef<number|null>(null);
  const [internal,setInternal]=useState(defaultValue);
  const low=clamp(Number.isFinite(min)?min:25,1,99), high=clamp(Number.isFinite(max)?max:75,low,99);
  const source=value??internal;
  const current=clamp(Number.isFinite(source)?source:50,low,high);
  const update=(number:number)=>{
    const next=clamp(number,low,high);
    if(next===current)return;
    if(value===undefined)setInternal(next);
    onValueChange?.(next);
  };
  const direction=()=>container.current&&getComputedStyle(container.current).direction==='rtl'?-1:1;
  return <div ref={container} className="rw-resizable" style={{'--rw-split':current+'%'} as CSSProperties}>
    <div id={id} className="rw-resize-panel">{primary}</div>
    <div role="separator" aria-orientation="vertical" aria-label={label} aria-controls={id}
      aria-valuemin={low} aria-valuemax={high} aria-valuenow={current} aria-valuetext={current+'%'}
      tabIndex={0} className="rw-resize-handle"
      onKeyDown={event=>{
        const speed=event.shiftKey?10:2;
        const next=event.key==='Home'?low:event.key==='End'?high:event.key==='ArrowLeft'?current-speed*direction():event.key==='ArrowRight'?current+speed*direction():null;
        if(next!==null){event.preventDefault();update(next);}
      }}
      onPointerDown={event=>{
        if(event.button!==0||dragging.current!==null)return;
        dragging.current=event.pointerId;
        event.currentTarget.focus();event.currentTarget.setPointerCapture(event.pointerId);
      }}
      onPointerMove={event=>{
        if(dragging.current!==event.pointerId)return;
        const bounds=container.current?.getBoundingClientRect();
        if(!bounds?.width)return;
        const offset=direction()===1?event.clientX-bounds.left:bounds.right-event.clientX;
        update(offset/bounds.width*100);
      }}
      onLostPointerCapture={()=>{dragging.current=null;}}><span aria-hidden="true">⋮</span></div>
    <div className="rw-resize-panel">{secondary}</div>
  </div>;
}
