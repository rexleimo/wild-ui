import type { WildThemeStyle } from './theme.js';

const families = { system: 'system-ui, sans-serif', serif: 'var(--rw-serif)', mono: 'var(--rw-mono)' };
export interface ThemeConfig { brand: string; radius: number; shadow: number; font: keyof typeof families }

export function themeStyle(config: ThemeConfig): WildThemeStyle {
  const { brand, radius, shadow, font } = config;
  if (!/^#[\da-f]{6}$/i.test(brand) || !Number.isInteger(radius) || radius < 0 || radius > 24 ||
    !Number.isInteger(shadow) || shadow < 0 || shadow > 10 || !Object.prototype.hasOwnProperty.call(families, font)) throw Error('Invalid theme');
  const [r, g, b] = brand.slice(1).match(/../g)!.map(hex => {
    const x = parseInt(hex, 16) / 255;
    return x <= .04045 ? x / 12.92 : ((x + .055) / 1.055) ** 2.4;
  });
  const ink = .2126*r + .7152*g + .0722*b > .179 ? '#000' : '#fff';
  const depth = shadow ? shadow + 'px ' + shadow + 'px 0 var(--rw-frame)' : 'none';
  return { '--rw-accent': brand, '--rw-action-face': brand, '--rw-on-accent': ink, '--rw-action-ink': ink,
    '--rw-radius': radius + 'px', '--rw-panel-edge': depth, '--rw-action-key-shadow': depth,
    '--rw-shadow': depth, '--rw-font': families[font] };
}

/** Flat Tokens Studio JSON. Sizes use CSS pixels. */
export function exportTokens(config: ThemeConfig) {
  themeStyle(config);
  return {
    brand: { type: 'color', value: config.brand },
    radius: { type: 'borderRadius', value: config.radius + 'px' },
    shadow: { type: 'dimension', value: config.shadow + 'px' },
    font: { type: 'fontFamilies', value: config.font },
  };
}
export function importTokens(input: unknown): ThemeConfig {
  if (!input || typeof input !== 'object') throw Error('Invalid tokens');
  const read = (name: string) => {
    const token = (input as Record<string, { value?: unknown; $value?: unknown }>)[name];
    const value = token?.value ?? token?.$value;
    if (typeof value !== 'string') throw Error(name);
    return value;
  };
  const pixels = (name: string) => {
    const text = read(name);
    if (!/^\d+px$/.test(text)) throw Error(name);
    return parseInt(text, 10);
  };
  const result = { brand: read('brand'), font: read('font') as ThemeConfig['font'],
    radius: pixels('radius'), shadow: pixels('shadow') };
  themeStyle(result);
  return result;
}
