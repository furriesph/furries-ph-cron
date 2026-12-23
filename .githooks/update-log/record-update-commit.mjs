#!/usr/bin/env node
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { basename, dirname, resolve } from 'node:path';
import { excludesWorkingRepository } from './update-log-scope.mjs';
import { insertCommitEntry, manilaDateTime } from './update-commit-log.mjs';

const updatesPath = 'src/content/updates.md';

function git(args, cwd = process.cwd()) {
  return execFileSync('git', args, { cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim();
}

if (process.env.FPH_SKIP_UPDATE_LOG === '1' || process.env.FPH_RECORDING_UPDATE_LOG === '1') {
  process.exit(0);
}

const repoRoot = git(['rev-parse', '--show-toplevel']);
// In a worktree the folder name is not the repository's name, and the docs
// checkout sits beside the main checkout, not beside the worktree.
const mainCheckout = dirname(resolve(repoRoot, git(['rev-parse', '--git-common-dir'], repoRoot)));
const repoName = basename(mainCheckout);
if (excludesWorkingRepository(repoName, repoRoot)) process.exit(0);

const docsRoot = repoName === 'docs.furries.ph' ? repoRoot : resolve(mainCheckout, '..', 'docs.furries.ph');
const updatesFile = resolve(docsRoot, updatesPath);
if (!existsSync(updatesFile)) {
  console.warn(`Furries PH update log recorder could not find ${updatesFile}.`);
  process.exit(0);
}

const fullHash = git(['rev-parse', 'HEAD'], repoRoot);
const shortHash = git(['rev-parse', '--short=8', 'HEAD'], repoRoot);
const subject = git(['log', '-1', '--pretty=%s'], repoRoot).replace(/\s+/g, ' ').trim();
// The commit's own timestamp (ISO 8601 with offset), shown in Philippine time.
const { date, time } = manilaDateTime(git(['log', '-1', '--pretty=%cI'], repoRoot));

const before = readFileSync(updatesFile, 'utf8');
const after = insertCommitEntry(before, { date, time, repo: repoName, shortHash, subject, fullHash });
if (after === before) process.exit(0);
writeFileSync(updatesFile, after);
console.log(`Recorded ${repoName} commit ${shortHash} (${date} ${time} PHT) in ${updatesPath}.`);
