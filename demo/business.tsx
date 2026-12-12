import { useState } from 'react';
import { Button, Card, Cascader, Chart, Dashboard, Input, SchemaForm, ServerDataTable, StatCard,
  Steps, Timeline, Transfer, Tree, type DashboardItem, type Branch, type SchemaField, type SchemaValues,
  type TableQuery, type TablePage } from '../src';
import type { DirectoryRow } from './directory';
import { Lab } from './lab-shell';

const fields: SchemaField[] = [
  { name: 'name', label: '模型标识', type: 'text', required: true },
  { name: 'region', label: '所属区域', type: 'select', options: ['华东','华南','华北'], required: true },
  { name: 'limit', label: '启用限流', type: 'checkbox' },
  { name: 'rpm', label: '每分钟请求上限', type: 'number', min: 1, max: 100000, required: true,
    visibleWhen: { name: 'limit', equals: true } },
];
const groups: Branch[] = [
  { id: 'text', label: '语言模型', children: [{ id: 'atlas', label: 'Atlas' }, { id: 'birch', label: 'Birch' }] },
  { id: 'media', label: '多模态', load: async signal => {
    await new Promise(resolve => setTimeout(resolve, 500));
    signal.throwIfAborted();
    return [{ id: 'cedar', label: 'Cedar' }, { id: 'delta', label: 'Delta' }];
  } },
  { id: 'custom', label: '自定义' },
];

function Directory() {
  const [q, search] = useState('');
  const [region, setRegion] = useState('');
  const [local, setLocal] = useState(false);
  const [reload, refresh] = useState(0);
  async function load({ signal, page, pageSize, sort, filters }: TableQuery): Promise<TablePage<DirectoryRow>> {
    const params = new URLSearchParams({ ...filters, page: String(page), size: String(pageSize), ...sort });
    const result = await fetch('/api/wild-directory?' + params, { signal });
    if (result.status === 404 || result.headers.get('content-type')?.includes('text/html')) {
      const { selectPage } = await import('./directory');
      signal.throwIfAborted();
      setLocal(true);
      return selectPage(params);
    }
    if (!result.ok) throw Error();
    return result.json();
  }
  return <Card className="system-example">
    <div className="system-search">
      <h2>服务端表格</h2>
      <Input type="search" aria-label="搜索模型" placeholder="模型名称…" value={q} onChange={e => search(e.target.value)}/>
      <select className="rw-input" aria-label="筛选区域" value={region} onChange={e => setRegion(e.target.value)}>
        <option value="">所有区域</option>{fields[1].options!.map(r => <option key={r}>{r}</option>)}
      </select>
      <Button variant="secondary" onClick={() => refresh(reload+1)}>刷新</Button>
    </div>
    <small>{local ? '静态站点 · 本地模拟分页' : 'HTTP 分页 · 模拟数据'} · 点击列名排序，切换条件会取消前一次请求</small>
    <ServerDataTable<DirectoryRow> caption="模型请求明细" load={load} refreshKey={reload}
      filters={{ q, region }} responsive="cards" initialPageSize={10} pageSizeOptions={[10,20,50,100]}
      onClearFilters={() => { search(''); setRegion(''); }} getRowId={row => row.id} columns={[
        { id: 'model', header: '模型', rowHeader: true, sortable: true, cell: r => r.model },
        { id: 'region', header: '区域', cell: r => r.region },
        { id: 'requests', header: '请求量', sortable: true, cell: r => r.requests.toLocaleString() },
        { id: 'latency', header: 'P95 延迟', sortable: true, cell: r => r.latency + ' ms' },
      ]}/>
  </Card>;
}

function Setup() {
  const [step, go] = useState(0);
  const [saved, save] = useState<SchemaValues>({});
  const [members, select] = useState<string[]>([]);
  const [error, report] = useState('');
  const [events, log] = useState([{ id: '0', title: '初始化部署环境', time: '09:00', description: '华东 · 测试集群' }]);
  const roles = ['研发','运维','运营','财务'].map(label => ({ id: label, label }));
  return <div className="lab-pair">
    <Card className="system-example">
      <h2>模型接入</h2>
      <Steps labels={['基本信息','授权','完成']} current={step} error={error}/>
      {step === 0 ? <SchemaForm fields={fields} initialValues={saved} submitLabel="下一步"
        onSubmit={data => { save(data); go(1); }}/> :
        step === 1 ? <>
          <Transfer items={roles} value={members} onChange={ids => { select(ids); report(''); }}/>
          <div className="lab-actions">
            <Button variant="secondary" onClick={() => { go(0); report(''); }}>上一步</Button>
            <Button onClick={() => {
              if (!members.length) return report('至少选择一个团队');
              log([{ id: String(events.length), title: String(saved.name), time: new Date().toLocaleTimeString(),
                description: [saved.region, members.join('、'), saved.limit ? saved.rpm + ' RPM' : '不限流'].join(' · ') }, ...events]);
              go(2);
            }}>模拟部署</Button>
          </div>
        </> : <>
          <p role="status">已记录模拟部署，明细见操作记录。</p>
          <Button onClick={() => { go(0); save({}); select([]); }}>继续录入</Button>
        </>}
    </Card>
    <Card className="system-example"><h2>操作记录</h2><Timeline events={events}/></Card>
  </div>;
}

function Categories() {
  const [nodes, setNodes] = useState(groups);
  const [selection, select] = useState<string[]>([]);
  const [path, choose] = useState<string[]>([]);
  function reorder(items: readonly Branch[], from: string, to: string): Branch[] {
    const next = [...items];
    const i = items.findIndex(item => item.id === from);
    const j = items.findIndex(item => item.id === to);
    if (i >= 0 && j >= 0) next.splice(j,0,...next.splice(i,1));
    else return items.map(item => item.children ? { ...item, children: reorder(item.children, from, to) } : item);
    return next;
  }
  return <Card className="lab-pair">
    <section><h2>模型分类 · 已选 {selection.length}</h2><p>拖动同级节点排序，展开多模态加载数据。</p>
      <Tree nodes={nodes} label="模型分类" value={selection} onChange={select}
        onMove={(from,to) => setNodes(reorder(nodes,from,to))}/></section>
    <section><h2>级联选择</h2><p>依次选择模型类型和系列。</p>
      <Cascader label="分类" nodes={nodes} value={path} onChange={choose}/>
      <p><code>{path.join(' / ')}</code></p></section>
  </Card>;
}

const widgets: DashboardItem[] = [
  { id: 'requests', title: '流量', content: <StatCard label="今日请求" value="38,928" trend={[1,4,2,6,5,9,12]} change={12}/> },
  { id: 'latency', title: '响应', content: <StatCard label="P95 延迟" value="152 ms" trend={[8,3,6,4,7,1,2]} change={-6}/> },
  { id: 'chart', title: '分布', wide: true, content: <Chart label="各区域请求量"
    data={['华东','华南','华北'].map((label,i) => ({ id: label, label, value: [17500,13500,7928][i] }))}/> },
];
export default function Business() {
  const [items, setItems] = useState(widgets);
  return <Lab mark="OPERATIONS" title="模型服务管理台 · 业务组件">
    <Directory/><Setup/><Categories/>
    <h2>仪表盘</h2><Dashboard items={items} onChange={setItems}/>
  </Lab>;
}
