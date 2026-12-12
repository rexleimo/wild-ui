import type { ReactNode } from 'react';
import { LocaleProvider, Theme } from '../src';
import './system-demo.css';
import './labs.css';

export function Lab({ title, mark, children }: { title: string; mark: string; children: ReactNode }) {
  return <LocaleProvider locale="zh-CN"><Theme className="system-page wild-lab" wildness="wild">
    <main>
      <nav><a href="#/">← 组件文档</a><a href="#/patterns/model-admin">模型服务管理台</a>
        <a href="#/patterns/business">业务组件</a><a href="#/patterns/ai-lab">模型对比</a>
        <a href="#/patterns/playground">Playground</a></nav>
      <header><p>WILD UI / {mark}</p><h1>{title}</h1></header>
      {children}
    </main>
  </Theme></LocaleProvider>;
}
