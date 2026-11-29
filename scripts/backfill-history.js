#!/usr/bin/env node
// One-off: rebuild `previousNames` and `removedBanks` in data/banks.json by replaying
// every git revision of the file, applying the same rules as scripts/fetch.js.
// `removedAt` is the commit date of the first revision where the bank was missing.

import { execFileSync } from 'child_process';
import { readFileSync, writeFileSync } from 'fs';
import { fileURLToPath } from 'url';
import { dirname, resolve } from 'path';
import { applyHistory, withManualPreviousNames } from './history.js';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const FILE = 'data/banks.json';
const git = (...args) => execFileSync('git', ['-C', ROOT, ...args], { encoding: 'utf8', maxBuffer: 1 << 28 });

const revisions = git('log', '--reverse', '--format=%H %cI', '--', FILE).trim().split('\n');
let state = null;
for (const line of revisions) {
    const [rev, date] = line.split(' ');
    const snapshot = JSON.parse(git('show', `${rev}:${FILE}`));
    state = applyHistory(state, snapshot.banks, new Date(date).toISOString());
}

const current = JSON.parse(readFileSync(resolve(ROOT, FILE), 'utf8'));
Object.assign(current, applyHistory(state, current.banks, current.updatedAt));
const manual = JSON.parse(readFileSync(resolve(ROOT, 'data/manual-previous-names.json'), 'utf8'));
current.banks = withManualPreviousNames(current.banks, manual);
writeFileSync(resolve(ROOT, FILE), JSON.stringify(current, null, 2) + '\n', 'utf8');

const renamed = current.banks.filter((b) => b.previousNames.length);
console.log(`Replayed ${revisions.length} revisions.`);
console.log(`${renamed.length} banks with previous names:`);
for (const b of renamed) console.log(`  ${b.id} ${b.name}  previousNames=${JSON.stringify(b.previousNames)}`);
console.log(`${current.removedBanks.length} removed banks:`);
for (const b of current.removedBanks) console.log(`  ${b.removedAt} ${b.id} ${b.name}`);
