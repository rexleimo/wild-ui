import { useEffect, useRef, useState } from 'react';
import { AgentPanel, Button, Card, createChatStream, StreamingMarkdown, type AIChatRequest,
  type AgentTask, type ToolState } from '../src';
import { Lab } from './lab-shell';
import { MediaInput, type LabFile } from './media-input';

const templates = [
  { category: '运维', name: '分析延迟', body: '分析 {{模型}} 的 P95 延迟，列出三个优先检查项。' },
  { category: '运维', name: '上线检查', body: '为 {{模型}} 制定上线前检查清单。' },
  { category: '写作', name: '提炼摘要', body: '面向 {{受众}} 总结附件内容，给出下一步建议。' },
];
const key = 'wild-ui:prompts:v1';
function Templates({ apply }: { apply: (prompt: string) => void }) {
  const [favorites, setFavorites] = useState<string[]>(() => {
    try {
      const data = JSON.parse(localStorage.getItem(key) || '[]');
      return Array.isArray(data) ? data.filter(x => typeof x === 'string') : [];
    } catch { return []; }
  });
  const [category, filter] = useState('全部');
  const [selected, select] = useState(templates[0]);
  const [variables, set] = useState<Record<string,string>>({});
  const names = [...new Set(Array.from(selected.body.matchAll(/{{(.+?)}}/g), m => m[1]))];
  const options = templates.filter(t => category === '全部' || t.category === category ||
    category === '收藏' && favorites.includes(t.name));
  return <details>
    <summary>提示词模板库</summary>
    <div className="lab-actions">
      <select className="rw-input" aria-label="模板分类" value={category} onChange={e => filter(e.target.value)}>
        {['全部','运维','写作','收藏'].map(c => <option key={c}>{c}</option>)}
      </select>
      {options.map(t => <span key={t.name}>
        <Button size="sm" variant="secondary" aria-pressed={selected === t} onClick={() => select(t)}>{t.name}</Button>
        <Button size="sm" variant="quiet" aria-label={'收藏' + t.name} aria-pressed={favorites.includes(t.name)}
          onClick={() => {
            const next = favorites.includes(t.name) ? favorites.filter(x => x !== t.name) : [...favorites, t.name];
            setFavorites(next);
            try { localStorage.setItem(key, JSON.stringify(next)); } catch { /* In-memory favorites. */ }
          }}>{favorites.includes(t.name) ? '★' : '☆'}</Button>
      </span>)}
      {!options.length && '尚未收藏模板'}
    </div>
    <p>{selected.body}</p>
    <div className="lab-actions">
      {names.map(name => <label key={name}>{name}<input className="rw-input" value={variables[name] ?? ''}
        onChange={e => set({ ...variables, [name]: e.target.value })}/></label>)}
      <Button disabled={names.some(name => !variables[name]?.trim())}
        onClick={() => apply(selected.body.replace(/{{(.+?)}}/g, (_, name) => variables[name]))}>填入提问</Button>
    </div>
  </details>;
}

async function* simulate(index: number, prompt: string, file?: LabFile) {
  const parts = index === 0 ? ['**检查清单**\n\n', '1. 对齐请求时间窗口。\n', '2. 按区域比较延迟。\n', '3. 核对最近部署。']
    : ['**建议先看流量变化。**\n\n', '对照最近一小时和昨日同期，', '再拆分排队与推理时间。'];
  yield '问题 · ' + prompt + '\n\n';
  if (file) yield '附件 · ' + file.name + '（模拟模式不分析附件）\n\n';
  for (const part of parts) {
    await new Promise(resolve => setTimeout(resolve, index ? 600 : 450));
    yield part;
  }
}

interface Answer { id: string; title: string; state: ToolState; content: string }
export default function AiLab() {
  const [prompt, edit] = useState('如何排查模型响应变慢？');
  const [models, rename] = useState(['Atlas','Birch']);
  const [live, connect] = useState(false);
  const [file, change] = useState<LabFile>();
  const [pending, setPending] = useState(false);
  const [answers, update] = useState<Answer[]>([]);
  const active = useRef<AbortController | null>(null);
  useEffect(() => () => active.current?.abort(), []);
  const busy = answers.some(a => a.state === 'running');
  const tasks: AgentTask[] = answers.map(({ id, title, state, content }) =>
    ({ id, title, state, output: content ? content.length + ' 字符' : undefined }));
  const status = (state: ToolState) => tasks.some(task => task.state === state);
  function stop() {
    active.current?.abort();
    update(old => old.map(a => a.state === 'running' ? { ...a, state: 'cancelled' } : a));
  }
  function run() {
    const controller = new AbortController();
    active.current = controller;
    const { signal } = controller;
    const request: AIChatRequest = { signal, attempt: 1, messages: [{ role: 'user', content: prompt,
      attachments: file?.text ? [{ id: 'file', name: file.name, content: file.text }] : undefined }] };
    update(models.map((title,i) => ({ title, id: String(i), state: 'running', content: '' })));
    models.forEach(async (model, index) => {
      function patch(state: ToolState, delta = '') {
        if (!signal.aborted) update(old => old.map((a,i) => i === index ? { ...a, state, content: a.content + delta } : a));
      }
      try {
        const stream = live ? createChatStream({ model, media: file?.media ? [file.media] : [] })(request)
          : simulate(index, prompt, file);
        for await (const chunk of stream) {
          if (signal.aborted) return;
          patch('running', chunk);
        }
        patch('success');
      } catch { patch('error'); }
    });
  }
  return <Lab title="模型对比" mark="AI WORKSPACE">
    <Card className="system-example">
      <div className="lab-actions"><a href="#/patterns/ai-workbench/code">代码助手与会话历史 ↗</a>
        <label><input type="checkbox" checked={live} disabled={busy} onChange={e => connect(e.target.checked)}/>使用同源模型服务</label>
      </div>
      <small>{live ? '点击发送后，提问和附件将分别交给两个模型。请先配置 /api/chat/completions 并填写模型 ID。'
        : '默认使用两组本地模拟回答，提问和附件不会上传。'}</small>
      <Templates apply={edit}/>
      <div className="lab-pair">{models.map((model,i) => <label key={i}>模型 {i+1}
        <input className="rw-input" value={model} disabled={busy}
          onChange={e => rename(models.map((m,j) => i === j ? e.target.value : m))}/></label>)}</div>
      <label>共同提问<textarea rows={3} className="rw-input" value={prompt} onChange={e => edit(e.target.value)}/></label>
      <MediaInput {...{ file, change, pending, setPending }}/>
      <Button disabled={busy || pending || !prompt.trim() || models.some(m => !m.trim()) || models[0] === models[1]}
        onClick={run}>{live ? '发送到两个模型' : '开始模拟对比'}</Button>
    </Card>
    {!!tasks.length && <>
      <div className="lab-pair">{answers.map(a => <Card key={a.id}>
        <h2>{a.title}</h2><StreamingMarkdown markdown={a.content} streaming={a.state === 'running'}/>
        {a.state === 'error' && <p role="alert">请求失败，请检查同源代理、模型名称与输入格式。</p>}
      </Card>)}</div>
      <Card><AgentPanel title="执行进度" onStop={busy ? stop : undefined}
        tasks={[{ id: 'run', title: '并行推理', state: busy ? 'running' : status('error') ? 'error' :
          status('cancelled') ? 'cancelled' : 'success', children: tasks }]}/></Card>
    </>}
  </Lab>;
}
