import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';

const git = (...args) => execFileSync('git', args, { encoding: 'utf8' }).trim();
const sha = git('rev-parse', 'HEAD');
const pkg = JSON.parse(git('show', 'HEAD:package.json'));
const file = '.github/workflows/publish-npm.yml';
const workflow = readFileSync(file, 'utf8');
const pinned = workflow.match(/ref: ([a-f0-9]{40})/);
const previous = workflow.match(/p.version !== "([\d.]+-rc\.\d+)"/);
if (!pinned || !previous || pkg.name !== 'wild-ui' || !/^\d+\.\d+\.\d+-rc\.\d+$/.test(pkg.version))
  throw Error('Expected the reviewed Wild UI candidate workflow and a committed rc version');
const changes = workflow.replaceAll(pinned[1], sha).replaceAll(previous[1], pkg.version);
console.log('Candidate', pkg.version, sha, 'previous', previous[1], pinned[1]);
if (process.argv.includes('--write')) {
  if (git('status','--porcelain')) throw Error('Commit the candidate first');
  if (previous[1] === pkg.version) throw Error('Use a new rc version');
  git('merge-base','--is-ancestor',pinned[1],sha);
  writeFileSync(file, changes);
  console.log('Review the workflow diff before merging to main.');
}
