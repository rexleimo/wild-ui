'use client';
import { useLocale } from './locale.js';
import {useId,useRef,useState,type FormEvent,type ReactNode} from 'react';
import {Button} from './button.js';
import {RadioGroup} from './radio-group.js';

export type QuestionnaireAnswers=Readonly<Record<string,string>>;
export interface Question {
  id:string; label:string; description?:ReactNode;
  options:readonly {value:string;label:string; disabled?: boolean}[];
  required?:boolean; when?:(answers:QuestionnaireAnswers)=>boolean;
}
export interface QuestionnaireProps {
  label:string; questions:readonly Question[]; onSubmit:(value:QuestionnaireAnswers)=>void;
  defaultAnswers?:QuestionnaireAnswers; empty?:ReactNode;
}
export function Questionnaire({label,questions,onSubmit,defaultAnswers={},empty}:QuestionnaireProps){
  const en = useLocale() === 'en-US';
  if (empty === undefined) empty = en ? "No questions" : '暂无问题';
  const [answers,setAnswers]=useState(defaultAnswers),[step,setStep]=useState(0),[activeId,setActiveId]=useState<string>(),[submitted,setSubmitted]=useState(false);
  const [error,setError]=useState(false);
  const heading=useRef<HTMLHeadingElement>(null), id=useId();
  const visible=questions.filter(question=>question.when?.(answers)??true);
  const at=visible.findIndex(question=>question.id===activeId);
  const current=at>=0?at:Math.min(step,Math.max(0,visible.length-1));
  const question=visible[current];
  const last=current===visible.length-1;
  const valid=(q:Question)=>q.options.some(option=>!option.disabled&&option.value===answers[q.id]);
  function move(next:number){
    setActiveId(visible[next]?.id);
    setStep(next);
    setError(false);
    heading.current?.focus();
  }
  function submit(event:FormEvent<HTMLFormElement>){
    event.preventDefault();if(!question||submitted)return;
    if(question.required&&!valid(question)){setError(true);return;}
    if(!last){move(current+1);return;}
    const unanswered=visible.findIndex(q=>q.required&&!valid(q));
    if(unanswered>=0){move(unanswered);setError(true);return;}
    onSubmit(Object.fromEntries(visible.flatMap(q=>valid(q)?[[q.id,answers[q.id]]]:[])));
    setSubmitted(true);
    heading.current?.focus();
  }
  return <form className="rw-questionnaire" aria-label={label} onSubmit={submit}>
    <h3 ref={heading} tabIndex={-1}>{submitted?(en ? "Submitted" : '已提交问卷'):label}</h3>
    {submitted?<p role="status">{en ? "Answers recorded." : "答案已记录。"}</p>:question?<><p>{en ? "Question " : "第 "}{current+1} / {visible.length}{en ? " " : " 题"}</p>
      {question.description&&<div>{question.description}</div>}
      <RadioGroup key={question.id} name={id+'-'+question.id} label={question.label} options={question.options}
        required={question.required} value={valid(question)?answers[question.id]:''} error={error?(en ? "Answer this question first." : '请先回答这一题。'):undefined}
        onValueChange={value=>{setActiveId(question.id);setError(false);setAnswers(previous=>({...previous,[question.id]:value}));}}/>
      <footer><Button variant="secondary" disabled={current===0} onClick={()=>move(current-1)}>{en ? "Previous" : "上一题"}</Button>
      <Button type="submit">{last?(en ? "Submit" : '提交问卷'):(en ? "Next" : '下一题')}</Button></footer>
    </>:<p role="status">{empty}</p>}
  </form>;
}
