export interface DirectoryRow { id: string; model: string; region: string; requests: number; latency: number }

let records: DirectoryRow[] | undefined;
export function selectPage(params: URLSearchParams) {
  records ??= Array.from({ length: 10000 }, (_, i) => ({
    id: String(i+1), model: ['Atlas','Birch','Cedar','Delta'][i%4] + '-' + String(i+1).padStart(5,'0'),
    region: ['华东','华南','华北'][i%3], requests: 12000 + i * 4177 % 40000, latency: 112 + i * 43 % 280,
  }));
  const q = (params.get('q') ?? '').toLowerCase().trim();
  const region = params.get('region');
  const page = Math.max(1, Math.floor(Number(params.get('page'))) || 1);
  const size = Math.min(100, Math.max(1, Math.floor(Number(params.get('size'))) || 10));
  const column = params.get('column');
  const direction = params.get('direction') === 'descending' ? -1 : 1;
  const rows = records.filter(r => (!region || r.region === region) && r.model.toLowerCase().includes(q));
  if (column === 'requests' || column === 'latency' || column === 'model') rows.sort((a,b) =>
    direction * (a[column] === b[column] ? 0 : a[column] < b[column] ? -1 : 1));
  return { total: rows.length, rows: rows.slice((page-1)*size, page*size) };
}
