'use client';
import { useLocale } from './locale.js';
import {useEffect,useRef,useState,type ComponentPropsWithoutRef} from 'react';
import {ThemedSelect,type ThemedSelectProps} from './themed-select.js';

export interface NativeSelectProps extends Omit<ThemedSelectProps,'name'|'value'|'defaultValue'> {
  name:string; form?:string; value?:string; defaultValue?:string;
  onNativeChange?:ComponentPropsWithoutRef<'select'>['onChange'];
}
export function NativeSelect({name,form,value,defaultValue='',onNativeChange,onValueChange,required,disabled,options,error,...props}:NativeSelectProps){
  const en = useLocale() === 'en-US';
  const [internal,setInternal]=useState(defaultValue),[invalid,setInvalid]=useState(false);
  const field=useRef<HTMLSelectElement>(null), trigger=useRef<HTMLButtonElement>(null);
  const available=(candidate:string)=>options.some(option=>option.value===candidate&&!option.disabled)?candidate:'';
  const selected=available(value??internal), resetValue=available(defaultValue);
  function update(next:string){
    if(value===undefined)setInternal(next);
    setInvalid(false);
    onValueChange?.(next||null);
  }
  useEffect(()=>{
    const owner=field.current?.form;
    const handle=(event:Event)=>queueMicrotask(()=>{
      if(event.defaultPrevented)return;
      if(value===undefined){setInternal(defaultValue);if(field.current)field.current.value=resetValue;}
      else if(field.current)field.current.value=selected;
      setInvalid(false);
    });
    owner?.addEventListener('reset',handle);
    return ()=>owner?.removeEventListener('reset',handle);
  },[form,value,defaultValue,resetValue,selected]);
  return <div className="rw-native-adapter">
    <ThemedSelect {...props} ref={trigger} error={error??(invalid?(en ? "Choose a valid option." : '请选择一个有效选项。'):undefined)}
      disabled={disabled} options={options} value={selected||null}
      onValueChange={next=>{
        if(field.current){field.current.value=next??'';field.current.dispatchEvent(new Event('change',{bubbles:true}));}
        else update(next??'');
      }}/>
    <select ref={field} className="rw-sr-only" aria-hidden="true" tabIndex={-1}
      name={name} form={form} required={required} disabled={disabled} value={selected}
      onChange={event=>{onNativeChange?.(event);update(event.currentTarget.value);}}
      onInvalid={event=>{event.preventDefault();setInvalid(true);trigger.current?.focus();}}>
      <option value=""></option>
      {options.map(option=><option key={option.value} value={option.value} disabled={option.disabled}>{option.label}</option>)}
    </select>
  </div>;
}
