#!/usr/bin/env node
import { existsSync, lstatSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import * as components from '../dist/index.js';

const [action, ...args] = process.argv.slice(2);
const names = Object.keys(components).filter(name => /^[A-Z]/.test(name));
if (!action || action === '--help') {
  console.log('wild-ui list | add Button Card [--dry-run] | migrate Button Card [--dry-run]');
} else if (action === 'list') {
  console.log(names.join('\n'));
} else {
  const dry = args.includes('--dry-run');
  const selected = [...new Set(args.filter(arg => arg !== '--dry-run'))];
  if (!['add','migrate'].includes(action) || !selected.length || selected.some(name => !names.includes(name)))
    throw Error('Choose add or migrate and one or more names from wild-ui list.');
  const dir = join('src','ui');
  for (const path of ['src', dir]) {
    if (existsSync(path) && !lstatSync(path).isDirectory()) throw Error('Expected a directory: ' + path);
  }
  for (const name of selected) {
    const file = join(dir, name + '.ts');
    const body = "export { " + name + " } from 'wild-ui';\n";
    if (existsSync(file)) {
      if (!lstatSync(file).isFile()) throw Error('Expected a regular file: ' + file);
      const current = readFileSync(file, 'utf8').trim();
      if (current === body.trim()) continue;
      // Only upgrade an exact one-line legacy facade. Never rewrite arbitrary application source.
      const legacy = /^export \{ (\w+) \} from ['"]wild-ui\/dist\/[\w-]+\.js['"];?$/.exec(current);
      if (action !== 'migrate' || legacy?.[1] !== name) throw Error('Refusing to overwrite ' + file);
      if (!dry) writeFileSync(file, body);
    } else {
      if (action === 'migrate') continue;
      if (!dry) {
        mkdirSync(dir,{ recursive: true });
        writeFileSync(file, body, { flag: 'wx' });
      }
    }
    console.log(dry ? 'Would update' : 'Updated', file);
  }
}
