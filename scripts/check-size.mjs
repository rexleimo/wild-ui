import { readFileSync, readdirSync } from 'node:fs';
import { gzipSync } from 'node:zlib';

for (const [extension, budget] of [['js', 96000], ['css', 36000]]) {
  const files = readdirSync('dist').filter(name => name.endsWith('.' + extension)).sort();
  if (!files.length) throw Error('Build the library first');
  const bytes = gzipSync(Buffer.concat(files.map(name => readFileSync('dist/' + name)))).length;
  console.log(extension + ' gzip ' + bytes + ' / ' + budget + ' bytes');
  if (bytes > budget) process.exitCode = 1;
}
