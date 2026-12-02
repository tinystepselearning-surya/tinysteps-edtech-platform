import { execFileSync } from 'node:child_process';
import { appendFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

const handler = 'infrastructure/admissions/public-enquiry/functions/handler.mjs';
const boundaryPaths = new Set([
  handler,
  'tests/admissions-public-online-enquiry.test.mjs',
  'scripts/admissions-enquiry-routing-stage.mjs',
  'scripts/verify-admissions-online-enquiry-emulator.mjs',
  'docs/architecture/EDX_CF_R13_ROUTING_STAGE.md',
]);

// Advisory only. A candidate is not permission to skip an existing check.
export function classify(entries) {
  const full = reason => ({ profile: 'full', reason, releaseChecksUnchanged: true });
  if (!Array.isArray(entries) || entries.length === 0) return full('empty-or-unavailable-diff');
  if (entries.some(e => !e || e.status !== 'M' || !boundaryPaths.has(e.path))) return full('unknown-shared-or-structural-change');
  if (!entries.some(e => e.path === handler)) return full('no-reviewed-boundary-change');
  return { profile: 'enquiry-boundary', reason: 'reviewed-handler-and-companion-paths', releaseChecksUnchanged: true };
}

export function parseDiff(raw) {
  if (raw === '') return [];
  const fields = raw.split('\0');
  if (fields.pop() !== '' || fields.length % 2 !== 0) throw new Error('Invalid NUL-delimited diff');
  const entries = [];
  for (let i = 0; i < fields.length; i += 2) {
    if (!/^[A-Z][0-9]*$/.test(fields[i]) || !fields[i + 1]) throw new Error('Invalid status or path');
    entries.push({ status: fields[i], path: fields[i + 1] });
  }
  return entries;
}

export function inspect(base, head, git = args => execFileSync('git', args, { encoding: 'utf8', maxBuffer: 16 * 1024 * 1024 })) {
  try {
    if (![base, head].every(s => typeof s === 'string' && /^[a-f0-9]{40}$/.test(s))) throw new Error('Invalid commit SHA');
    if (git(['rev-parse', 'HEAD']).trim() !== head) throw new Error('Checkout does not match PR head');
    const entries = parseDiff(git(['diff', '--name-status', '-z', '--no-renames', `${base}...${head}`, '--']));
    return { ...classify(entries), base, head, changedPaths: entries };
  } catch {
    return { profile: 'full', reason: 'diff-or-checkout-unavailable', releaseChecksUnchanged: true };
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const result = inspect(process.env.CI_BASE_SHA, process.env.CI_HEAD_SHA);
  if (process.env.GITHUB_OUTPUT) appendFileSync(process.env.GITHUB_OUTPUT, `profile=${result.profile}\n`);
  console.log(JSON.stringify(result, null, 2));
}
