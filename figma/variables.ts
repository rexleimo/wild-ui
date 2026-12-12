import { exportTokens, importTokens } from '../src/theme-config';

type RGB = { r: number; g: number; b: number; a?: number };
type Value = RGB | number | string;
type Kind = 'COLOR' | 'FLOAT' | 'STRING';
interface Collection { id: string; name: string; defaultModeId: string }
interface Variable {
  name: string;
  variableCollectionId: string;
  resolvedType: Kind;
  valuesByMode: Record<string, Value>;
  setValueForMode: (mode: string, value: Value) => void;
}
interface VariableAPI {
  getLocalVariableCollectionsAsync: () => Promise<Collection[]>;
  getLocalVariablesAsync: () => Promise<Variable[]>;
  createVariableCollection: (name: string) => Collection;
  createVariable: (name: string, collection: Collection, kind: Kind) => Variable;
}

const group = 'Wild UI';
const kinds: Record<string, Kind> = { brand: 'COLOR', radius: 'FLOAT', shadow: 'FLOAT', font: 'STRING' };

export async function syncVariables(api: VariableAPI, json?: string) {
  const config = json === undefined ? undefined : importTokens(JSON.parse(json));
  const groups = (await api.getLocalVariableCollectionsAsync()).filter(c => c.name === group);
  if (groups.length > 1) throw Error('存在多个 Wild UI 变量集合');
  if (!groups.length && !config) throw Error('请先导入设计变量');
  const collection = groups[0] ?? api.createVariableCollection(group);
  const mode = collection.defaultModeId;
  const variables = new Map((await api.getLocalVariablesAsync())
    .filter(v => v.variableCollectionId === collection.id).map(v => [v.name, v]));
  for (const [key, kind] of Object.entries(kinds)) {
    const variable = variables.get(key);
    if (variable && (variable.resolvedType !== kind ||
      (typeof variable.valuesByMode[mode] === 'object' && 'type' in (variable.valuesByMode[mode] as object))))
      throw Error('变量类型不匹配或使用了别名 ' + key);
  }
  if (config) {
    const [r,g,b] = config.brand.slice(1).match(/../g)!.map(channel => parseInt(channel,16)/255);
    const values: Record<string, Value> = { ...config, brand: { r,g,b } };
    for (const [key, kind] of Object.entries(kinds)) {
      const variable = variables.get(key) ?? api.createVariable(key, collection, kind);
      variable.setValueForMode(mode, values[key]);
    }
    return exportTokens(config);
  }
  const read = (key: string) => variables.get(key)?.valuesByMode[mode];
  const color = read('brand') as RGB;
  if (!color || (color.a !== undefined && color.a !== 1)) throw Error('品牌色必须是不透明色');
  const brand = '#' + [color.r,color.g,color.b].map(c => Math.round(c*255).toString(16).padStart(2,'0')).join('');
  return exportTokens(importTokens({
    brand: { value: brand }, radius: { value: read('radius') + 'px' },
    shadow: { value: read('shadow') + 'px' }, font: { value: read('font') },
  }));
}
