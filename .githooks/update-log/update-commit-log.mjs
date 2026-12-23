// Shared writer for the "## Commit Log" section of src/content/updates.md.
//
// Every line records when the commit actually happened, in Philippine time:
//   ### 2026-12-18
//
//   - `00:24` `partners-api` `4571476a` - Retire flat short links <!-- full hash -->
//
// Days are newest first and lines inside a day are newest first, so the log
// reads in the order things happened no matter when a hook ran.

export const updateLogTimeZone = 'Asia/Manila';
export const updateLogTimeZoneLabel = 'PHT';

const sectionHeading = '## Commit Log';
const sectionIntro = 'This section is updated by local workspace hooks so each Furries PH workspace commit has a public trace. Times are Philippine time (PHT) when each commit was made.';
const dayPattern = /^### (\d{4}-\d{2}-\d{2})\s*$/;
const linePattern = /^- (?:`(\d{2}:\d{2})` )?`([^`]+)` `([0-9a-f]{7,40})` - (.*?)(?: <!-- ([0-9a-f]{40}) -->)?\s*$/;

/** Date and minute of an instant in Philippine time, e.g. { date: '2026-12-18', time: '00:24' }. */
export function manilaDateTime(value) {
  const parts = Object.fromEntries(new Intl.DateTimeFormat('en-CA', {
    timeZone: updateLogTimeZone,
    year: 'numeric', month: '2-digit', day: '2-digit',
    hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
  }).formatToParts(new Date(value)).map((part) => [part.type, part.value]));
  return { date: `${parts.year}-${parts.month}-${parts.day}`, time: `${parts.hour}:${parts.minute}` };
}

export function formatCommitLine({ time, repo, shortHash, subject, fullHash }) {
  const clock = time ? `\`${time}\` ` : '';
  const trace = fullHash ? ` <!-- ${fullHash} -->` : '';
  return `- ${clock}\`${repo}\` \`${shortHash}\` - ${subject.replace(/\s+/g, ' ').trim()}${trace}`;
}

/** Parse the section into days of entries. Lines that are not commit entries are dropped. */
export function parseCommitLog(section) {
  const days = new Map();
  let day = null;
  for (const raw of section.split(/\r?\n/)) {
    const dayMatch = raw.match(dayPattern);
    if (dayMatch) {
      day = dayMatch[1];
      if (!days.has(day)) days.set(day, []);
      continue;
    }
    // Older hook runs could glue two entries onto one line; split them back apart.
    for (const piece of raw.split(/(?<=-->)\s*(?=- `)/)) {
      const match = piece.match(linePattern);
      if (!match || !day) continue;
      const [, time, repo, shortHash, subject, fullHash] = match;
      days.get(day).push({ time: time ?? '', repo, shortHash, subject, fullHash: fullHash ?? '' });
    }
  }
  return days;
}

export function renderCommitLog(days) {
  const out = [sectionHeading, '', sectionIntro, ''];
  for (const date of [...days.keys()].sort().reverse()) {
    const seen = new Set();
    const entries = days.get(date).filter((entry) => {
      const key = entry.fullHash || `${entry.repo} ${entry.shortHash}`;
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });
    if (!entries.length) continue;
    // Stable sort: newest time first; untimed entries keep their order after timed ones.
    entries.sort((a, b) => (b.time || '').localeCompare(a.time || ''));
    out.push(`### ${date}`, '', ...entries.map(formatCommitLine), '');
  }
  return `${out.join('\n')}\n`;
}

function sectionBounds(markdown) {
  const start = markdown.search(/^## Commit Log\s*$/m);
  if (start === -1) return null;
  const rest = markdown.slice(start + sectionHeading.length);
  const next = rest.search(/\n## (?!#)/);
  return { start, end: next === -1 ? markdown.length : start + sectionHeading.length + next + 1 };
}

/**
 * Add one commit to the log. `entry` is { date, time, repo, shortHash, subject, fullHash }.
 * Returns the markdown unchanged when the commit is already recorded.
 */
export function insertCommitEntry(markdown, entry) {
  let bounds = sectionBounds(markdown);
  if (!bounds) {
    const separator = markdown.endsWith('\n') ? '\n' : '\n\n';
    markdown = `${markdown}${separator}${sectionHeading}\n`;
    bounds = sectionBounds(markdown);
  }
  const section = markdown.slice(bounds.start, bounds.end);
  const days = parseCommitLog(section);
  const already = [...days.values()].flat().some((item) =>
    (entry.fullHash && item.fullHash === entry.fullHash)
    || (item.repo === entry.repo && item.shortHash === entry.shortHash));
  if (already) return markdown;
  if (!days.has(entry.date)) days.set(entry.date, []);
  days.get(entry.date).push(entry);
  const tail = markdown.slice(bounds.end);
  return `${markdown.slice(0, bounds.start)}${renderCommitLog(days)}${tail ? `\n${tail.replace(/^\n+/, '')}` : ''}`;
}
