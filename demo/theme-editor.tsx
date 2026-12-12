import { useState } from 'react';
import { Button, exportTokens, importTokens, type ThemeConfig } from '../src';

const defaults: ThemeConfig = { brand: '#af3422', radius: 4, shadow: 3, font: 'system' };

export function ThemeEditor({ en, config = defaults, change }: {
  en: boolean; config?: ThemeConfig; change: (next?: ThemeConfig) => void;
}) {
  const [error, setError] = useState(false);
  const json = JSON.stringify(exportTokens(config), null, 2);
  return <details className="system-theme">
    <summary>{en ? 'Customize theme' : '定制主题'}</summary>
    <div className="system-settings">
      <label>{en ? 'Brand' : '品牌色'} <input type="color" value={config.brand}
        onChange={e => change({ ...config, brand: e.target.value })}/></label>
      {(['radius','shadow'] as const).map(key => <label key={key}>{key === 'radius'
        ? (en ? 'Radius' : '圆角') : (en ? 'Shadow' : '阴影')} · {config[key]} px
        <input type="range" min={0} max={key === 'radius' ? 24 : 10} value={config[key]}
          onChange={e => change({ ...config, [key]: e.target.valueAsNumber })}/></label>)}
      <label>{en ? 'Font' : '字体'} <select className="rw-input" value={config.font}
        onChange={e => change({ ...config, font: e.target.value as ThemeConfig['font'] })}>
        <option value="system">System</option><option value="serif">Serif</option><option value="mono">Mono</option>
      </select></label>
    </div>
    <div className="system-settings">
      <Button size="sm" onClick={() => { setError(false); change(); }}>{en ? 'Restore defaults' : '恢复默认'}</Button>
      <a download="wild.tokens.json" href={'data:application/json;charset=utf-8,' + encodeURIComponent(json)}>
        {en ? 'Export tokens' : '导出设计变量'}</a>
      <label>{en ? 'Import tokens' : '导入设计变量'} <input type="file" accept=".json" onChange={async e => {
        const file = e.target.files?.[0];
        e.target.value = '';
        if (!file) return;
        try {
          if (file.size > 65536) throw Error();
          change(importTokens(JSON.parse(await file.text())));
          setError(false);
        } catch { setError(true); }
      }}/></label>
    </div>
    {error && <p role="alert">{en ? 'Invalid tokens file' : '变量文件格式或范围不正确'}</p>}
  </details>;
}
