import { useState, type ReactNode } from 'react';
import { Button, Card, Input, SchemaForm, parseFields, type ButtonProps } from '../src';
import { Lab } from './lab-shell';

const samples = {
  JSX: '<Card>\n  <h2>发布模型</h2>\n  <p>选择一个操作</p>\n  <Input placeholder="模型名称" />\n  <Button variant="primary">发布</Button>\n  <Button variant="outline">取消</Button>\n</Card>',
  JSON: JSON.stringify([
    { name: 'model', label: '模型名称', type: 'text', required: true },
    { name: 'region', label: '区域', type: 'select', options: ['华东','华南'] },
    { name: 'log', label: '记录日志', type: 'checkbox' },
    { name: 'limit', label: '保留天数', type: 'number', min: 1, visibleWhen: { name: 'log', equals: true } },
  ], null, 2),
};

// A small, non-executable JSX grammar. Never pass through arbitrary tags, props or expressions.
function preview(source: string, action: (text: string) => void): ReactNode {
  const code = source.trim();
  if (!code.startsWith('<Card>') || !code.endsWith('</Card>')) throw Error();
  return <Card className="system-example">{code.slice(6,-7).trim().split('\n').map((raw, i) => {
    const line = raw.trim();
    if (!line) return null;
    const heading = line.match(/^<(h2|p)>([^<{}]*)<\/\1>$/);
    if (heading) return heading[1] === 'h2' ? <h2 key={i}>{heading[2]}</h2> : <p key={i}>{heading[2]}</p>;
    const input = line.match(/^<Input placeholder="([^"]+)"\s*\/>$/);
    if (input) return <Input key={i} aria-label={input[1]} placeholder={input[1]}/>;
    const button = line.match(/^<Button(?: variant="(primary|secondary|outline|quiet|danger|ghost|link)")?>([^<{}]+)<\/Button>$/);
    if (!button) throw Error();
    return <Button key={i} variant={button[1] as ButtonProps['variant']} onClick={() => action(button[2])}>{button[2]}</Button>;
  })}</Card>;
}

export default function Playground() {
  const [mode, select] = useState<keyof typeof samples>('JSX');
  const [source, edit] = useState(samples);
  const [result, show] = useState('');
  let view: ReactNode;
  try {
    view = mode === 'JSX' ? preview(source.JSX, show) :
      <SchemaForm key={source.JSON} fields={parseFields(JSON.parse(source.JSON))}
        onSubmit={values => show(JSON.stringify(values, null, 2))}/>;
  } catch {
    view = <p role="alert">请检查标签、属性或字段格式。可重置为原始示例。</p>;
  }
  return <Lab title="组件 Playground" mark="LIVE PREVIEW">
    <div className="lab-actions">
      {(['JSX','JSON'] as const).map(item => <Button variant={mode === item ? 'primary' : 'secondary'}
        aria-pressed={mode === item} key={item} onClick={() => { select(item); show(''); }}>{item}</Button>)}
      <Button variant="quiet" onClick={() => { edit({ ...source, [mode]: samples[mode] }); show(''); }}>重置示例</Button>
    </div>
    <small>{mode === 'JSX' ? '在 Card 内每行填写一个 h2、p、Input 或 Button，支持示例属性。不会执行 JavaScript。'
      : '修改 SchemaForm 字段数组，支持 text、number、date、select、checkbox、textarea 和 visibleWhen。'}</small>
    <div className="lab-pair">
      <label>{mode} 源码<textarea spellCheck={false} rows={18} className="rw-input lab-editor" value={source[mode]}
        maxLength={20000} onChange={e => { edit({ ...source, [mode]: e.target.value }); show(''); }}/></label>
      <section><h2>实时预览</h2>{view}<output>{result}</output></section>
    </div>
  </Lab>;
}
