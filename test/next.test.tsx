import { afterEach, expect, test, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { renderToString } from 'react-dom/server';
import { AIChat, LocaleProvider, Message, SchemaForm, ServerDataTable, Tool, Tree,
  createChatStream, exportTokens, importTokens, parseFields, themeStyle, type TablePage,
  type TableQuery, type ThemeConfig } from '../src';
import { syncVariables } from '../figma/variables';
import { readArchive } from '../demo/session-store';
import { selectPage } from '../demo/directory';

afterEach(() => { cleanup(); sessionStorage.clear(); });

test('theme token round trip preserves readable text and rejects untrusted values', () => {
  const config: ThemeConfig = { brand: '#ffffff', radius: 7, shadow: 0, font: 'mono' };
  const tokens = exportTokens(config);
  expect(importTokens(tokens)).toEqual(config);
  expect(themeStyle(config)['--rw-action-ink']).toBe('#000');
  expect(themeStyle({ ...config, brand: '#000000' })['--rw-action-ink']).toBe('#fff');
  for (const key of Object.keys(tokens)) {
    expect(() => importTokens({ ...tokens, [key]: { value: 'url(https://invalid.example)' } })).toThrow();
  }
});

test('locale changes defaults on SSR and during a conversation without touching user data', () => {
  const tree = (locale: 'en-US' | 'zh-CN') => <LocaleProvider locale={locale}>
    <Message role="assistant" status="stopped">Original</Message>
    <Tool title="Probe" state="running"/>
  </LocaleProvider>;
  expect(renderToString(tree('en-US'))).not.toMatch(/\p{Script=Han}/u);
  expect(renderToString(tree('zh-CN'))).toContain('运行中');
  const chat = (locale: 'en-US' | 'zh-CN') => <LocaleProvider locale={locale}>
    <AIChat stream={async function* () { yield 'sample'; }} contextWindow={1024}/>
  </LocaleProvider>;
  const view = render(chat('zh-CN'));
  fireEvent.change(screen.getByRole('textbox', { name: '消息' }), { target: { value: '你好' } });
  view.rerender(chat('en-US'));
  expect((screen.getByRole('textbox', { name: 'Message' }) as HTMLTextAreaElement).value).toBe('你好');
  expect(screen.getByRole('button', { name: 'Send' })).toBeTruthy();
});

test('server table aborts on filter changes, ignores late success and retries', async () => {
  const calls: { query: TableQuery; resolve: (data: TablePage<string>) => void; reject: () => void }[] = [];
  const load = (query: TableQuery) => new Promise<TablePage<string>>((resolve, reject) => calls.push({ query, resolve, reject }));
  const tree = (q: string) => <LocaleProvider locale="en-US"><ServerDataTable<string>
    caption="Records" filters={{ q }} load={load} columns={[{ id: 'value', header: 'Name', cell: row => row }]}
    getRowId={row => row}/></LocaleProvider>;
  const view = render(tree('a'));
  view.rerender(tree('b'));
  expect(calls[0].query.signal.aborted).toBe(true);
  await act(async () => calls[1].reject());
  fireEvent.click(screen.getByRole('button', { name: 'Retry' }));
  await act(async () => calls[2].resolve({ total: 1, rows: ['new'] }));
  await act(async () => calls[0].resolve({ total: 1, rows: ['stale'] }));
  expect(screen.queryByText('stale')).toBeNull();
  expect(screen.getByText('new')).toBeTruthy();
  view.unmount();
  expect(calls[2].query.signal.aborted).toBe(true);
});

test('directory sorts the filtered dataset before slicing and bounds page size', () => {
  const page = selectPage(new URLSearchParams('q=Atlas&size=999&column=model&direction=descending'));
  expect(page.total).toBe(2500);
  expect(page.rows.length).toBe(100);
  expect(page.rows[0].model).toBe('Atlas-09997');
});

test('schema rejects ambiguous fields, excludes hidden descendants and returns typed values', async () => {
  const fields = parseFields([{ name: 'enabled', label: 'Enabled', type: 'checkbox' },
    { name: 'n', label: 'Count', type: 'number', visibleWhen: { name: 'enabled', equals: true } },
    { name: 'child', label: 'Child', type: 'text', visibleWhen: { name: 'n', equals: 3 } }]);
  for (const invalid of [[fields[0],fields[0]], [fields[1]], [{ ...fields[0],name: 'constructor' }], [null]])
    expect(() => parseFields(invalid)).toThrow();
  const submit = vi.fn();
  render(<SchemaForm fields={fields} initialValues={{ enabled: true, n: 3, child: 'hidden' }} onSubmit={submit}/>);
  expect(screen.getByLabelText('Child')).toBeTruthy();
  fireEvent.click(screen.getByLabelText('Enabled'));
  expect(screen.queryByLabelText('Child')).toBeNull();
  fireEvent.click(screen.getByText('保存'));
  await waitFor(() => expect(submit).toHaveBeenCalledWith({ enabled: false }));
});

test('tree retries failed lazy nodes and filters visible branches', async () => {
  const load = vi.fn().mockRejectedValueOnce(Error()).mockResolvedValueOnce([{ id: 'a', label: 'Child' }]);
  render(<Tree nodes={[{ id: 'r', label: 'Root', load }]} value={[]} label="Tree" onChange={() => {}}/>);
  fireEvent.click(screen.getByRole('button', { name: 'Root' }));
  fireEvent.click(await screen.findByText('重试'));
  await screen.findByText('Child');
  fireEvent.change(screen.getByRole('searchbox'), { target: { value: 'invalid' } });
  expect(screen.getByText('无匹配节点')).toBeTruthy();
});

test('corrupt or actionable snapshots cannot be restored as code conversations', () => {
  for (const raw of ['{', '{"sessions":[]}', JSON.stringify({ active: '7', sessions: [{ id: '7',
    session: { draft: { text: '' }, turns: [{ prompt: { text: '' }, selected: 0, answers: [
      { parts: [{ id: 'x', type: 'confirmation', requestId: 'admin' }] }] }] } }] })]) {
    sessionStorage.setItem('wild-ui:code:v1',raw);
    expect(readArchive().active).toBe('1');
  }
});

test('provider handles split UTF-8, CRLF, comments and truncated output', async () => {
  async function collect(end: string) {
    const bytes = new TextEncoder().encode(': heartbeat\r\n\r\ndata: {"choices":[{"delta":{"content":"你好"}}]}\r\n\r\n' + end);
    const stream = createChatStream({ model: 'sample', request: async () =>
      new Response(new ReadableStream({ start(controller) {
        for (const byte of bytes) controller.enqueue(Uint8Array.of(byte));
        controller.close();
      } }), { headers: { 'content-type':'text/event-stream' } }) });
    let output = '';
    for await (const text of stream({ signal: new AbortController().signal, attempt: 1, messages: [] })) output += text;
    return output;
  }
  expect(await collect('data: [DONE]')).toBe('你好');
  await expect(collect('')).rejects.toThrow('Incomplete');
});


test('Figma variable exchange only updates the named collection and round trips design tokens', async () => {
  type API = Parameters<typeof syncVariables>[0];
  const variables: Awaited<ReturnType<API['getLocalVariablesAsync']>> = [];
  const groups: Awaited<ReturnType<API['getLocalVariableCollectionsAsync']>> = [];
  const api: API = {
    getLocalVariablesAsync: async () => variables,
    getLocalVariableCollectionsAsync: async () => groups,
    createVariableCollection(name) {
      const group = { name, id: 'group', defaultModeId: 'light' };
      groups.push(group);
      return group;
    },
    createVariable(name, collection, resolvedType) {
      const variable: typeof variables[number] = { name, resolvedType, variableCollectionId: collection.id,
        valuesByMode: {}, setValueForMode(mode, value) { this.valuesByMode[mode] = value; } };
      variables.push(variable);
      return variable;
    },
  };
  const tokens = exportTokens({ brand: '#b41013', radius: 7, shadow: 3, font: 'system' });
  await syncVariables(api, JSON.stringify(tokens));
  expect(await syncVariables(api)).toEqual(tokens);
  await syncVariables(api, JSON.stringify(tokens));
  expect(variables).toHaveLength(4);
  expect(groups).toHaveLength(1);
  await expect(syncVariables(api, '{}')).rejects.toThrow();
  expect(await syncVariables(api)).toEqual(tokens);
});
