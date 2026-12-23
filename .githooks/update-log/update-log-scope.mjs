import { execFileSync } from 'node:child_process';

// This repository is never left out of the update log.
export function excludesRepository() {
  return false;
}

export function excludesWorkingRepository(name, cwd) {
  let remotes = '';
  try {
    remotes = execFileSync('git', ['config', '--get-regexp', '^remote\\..*\\.url$'], {
      cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'],
    });
  } catch { /* Name-based exclusions also work in repositories without remotes. */ }
  return excludesRepository(name, remotes);
}
