'use client';
import { useEffect, useRef, useState } from 'react';
import { DataTable, type DataTableProps, type DataTableSort } from './data-table.js';
import { Pagination } from './pagination.js';
import { useLocale } from './locale.js';

export interface TableQuery {
  page: number;
  pageSize: number;
  sort?: DataTableSort;
  filters: Readonly<Record<string, string>>;
  signal: AbortSignal;
}
export interface TablePage<T> { rows: readonly T[]; total: number }
export type ServerDataTableProps<T> = Omit<DataTableProps<T>,
  'rows' | 'sort' | 'onSortChange' | 'loading' | 'error' | 'onRetry'> & {
    load: (query: TableQuery) => Promise<TablePage<T>>;
    filters?: TableQuery['filters'];
    initialPageSize?: number;
    pageSizeOptions?: readonly number[];
    initialSort?: DataTableSort;
    refreshKey?: number | string;
  };

export function ServerDataTable<T>({ load, filters = {}, initialPageSize = 20, initialSort,
  refreshKey, pageSizeOptions, ...table }: ServerDataTableProps<T>) {
  const en = useLocale() === 'en-US';
  const key = JSON.stringify(filters, Object.keys(filters).sort());
  const [query, setQuery] = useState({ key, page: 1, pageSize: initialPageSize, sort: initialSort, retry: 0 });
  const [result, setResult] = useState<TablePage<T>>();
  const [failed, setFailed] = useState(false);
  const loader = useRef(load);
  useEffect(() => { loader.current = load; }, [load]);
  if (key !== query.key) setQuery({ ...query, key, page: 1 });
  const { page, pageSize, sort } = query;
  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;
    setResult(undefined);
    setFailed(false);
    async function request() {
      try {
        const data = await loader.current({ page, pageSize, sort, filters: JSON.parse(query.key), signal });
        if (signal.aborted) return;
        if (!Number.isSafeInteger(data.total) || data.total < 0 || !Array.isArray(data.rows)) throw Error();
        const last = Math.max(1, Math.ceil(data.total / pageSize));
        if (page > last) setQuery({ ...query, page: last });
        else setResult(data);
      } catch {
        if (!signal.aborted) setFailed(true);
      }
    }
    void request();
    return () => controller.abort();
  }, [query, refreshKey]);
  return <>
    <DataTable<T> filtered={Object.values(filters).some(Boolean)} {...table} rows={result?.rows ?? []}
      loading={!result && !failed} error={failed ? (en ? 'Request failed' : '请求失败') : undefined}
      onRetry={() => setQuery({ ...query, retry: query.retry + 1 })}
      sort={sort} onSortChange={next => setQuery({ ...query, page: 1, sort: next })}/>
    {result && <Pagination total={result.total} page={page} pageSize={pageSize} pageSizeOptions={pageSizeOptions}
      onPageChange={next => setQuery({ ...query, page: next })} showQuickJumper
      onPageSizeChange={size => setQuery({ ...query, page: 1, pageSize: size })}/>}
  </>;
}
