// Compiles move/, runs its unit tests and writes lib/contract.json for the /setup page.
// Usage: npm run move
//
// The Sui framework is downloaded once as an archive into .cache/ (one request)
// rather than file by file, which runs into GitHub's anonymous rate limit.
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import {
  MovePackageFetcher, initMovePackageBuilder, prepareMovePackagePublish, testMovePackage,
} from '@zktx.io/sui-move-builder/full';

class ArchiveFetcher extends MovePackageFetcher {
  root(gitUrl, rev) {
    const repo = gitUrl.match(/github\.com[/:]([\w.-]+\/[\w-]+)/)[1];
    if (!/^[\w./-]+$/.test(rev)) throw new Error(`Unexpected revision: ${rev}`);
    const dir = join('.cache', `${repo}-${rev}`.replaceAll('/', '_'));
    if (!existsSync(dir)) {
      console.log(`Downloading ${repo}@${rev}`);
      mkdirSync('.cache', { recursive: true });
      const tar = `${dir}.tar.gz`;
      execFileSync('curl', ['-fsSL', '-o', tar, `https://codeload.github.com/${repo}/tar.gz/${rev}`]);
      mkdirSync(dir);
      execFileSync('tar', ['-xzf', tar, '-C', dir, '--strip-components=1', '--wildcards', '*/crates/sui-framework/packages/*']);
    }
    return dir;
  }
  async fetch(gitUrl, rev, subdir = '') {
    const base = join(this.root(gitUrl, rev), subdir);
    const out = {};
    for (const entry of readdirSync(base, { recursive: true, withFileTypes: true })) {
      if (!entry.isFile() || !/\.(move|toml|lock)$/.test(entry.name)) continue;
      const path = join(entry.parentPath, entry.name);
      out[path.slice(base.length + (base.endsWith('/') ? 0 : 1))] = readFileSync(path, 'utf8');
    }
    return out;
  }
  async fetchFile(gitUrl, rev, path) {
    const file = join(this.root(gitUrl, rev), path);
    return existsSync(file) ? readFileSync(file, 'utf8') : null;
  }
  getResolvedSha(_url, rev) { return /^[0-9a-f]{40}$/.test(rev) ? rev : undefined; }
}

const files = { 'Move.toml': readFileSync('move/Move.toml', 'utf8') };
for (const dir of ['sources', 'tests'])
  for (const f of readdirSync(`move/${dir}`)) files[`${dir}/${f}`] = readFileSync(`move/${dir}/${f}`, 'utf8');

const input = { files, network: 'testnet', fetcher: new ArchiveFetcher() };
await initMovePackageBuilder();

const test = await testMovePackage(input);
if ('error' in test) throw new Error(test.error);
console.log(test.output);
if (!test.passed) process.exit(1);

const built = await prepareMovePackagePublish(input);
if ('error' in built) throw new Error(built.error);
if (built.warnings) console.log(built.warnings);
mkdirSync('lib', { recursive: true });
writeFileSync('lib/contract.json', JSON.stringify({ modules: built.modules, dependencies: built.dependencies }, null, 2) + '\n');
console.log(`Wrote lib/contract.json (${built.modules.length} module)`);
