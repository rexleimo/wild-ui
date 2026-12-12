'use client';
import { Button } from './button.js';
import { Progress } from './progress.js';
import { Tool, type ToolProps } from './tool.js';
import { useLocale } from './locale.js';

export interface AgentTask extends ToolProps { id: string; children?: readonly AgentTask[] }
export function AgentPanel({ title, tasks, onStop }: {
  title: string; tasks: readonly AgentTask[]; onStop?: () => void;
}) {
  const en = useLocale() === 'en-US';
  let total = 0;
  let completed = 0;
  function render(items: readonly AgentTask[]) {
    return <ol className="rw-agent-tasks">{items.map(({ id, children, ...tool }) => {
      if (!children?.length) {
        total++;
        if (tool.state === 'success') completed++;
      }
      return <li key={id}><Tool {...tool}/>{!!children?.length && render(children)}</li>;
    })}</ol>;
  }
  const tree = render(tasks);
  return <section aria-label={title}>
    <Progress label={title} value={total ? Math.round(100*completed/total) : 0}/>
    {tree}
    {onStop && <Button variant="danger" onClick={onStop}>{en ? 'Stop task' : '中断任务'}</Button>}
  </section>;
}
