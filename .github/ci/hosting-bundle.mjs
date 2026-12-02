import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { cpSync, lstatSync, mkdirSync, readFileSync, readdirSync, writeFileSync, existsSync, appendFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { execFileSync } from 'node:child_process';

const modes = Object.freeze({
  academy: { mode: 'UNIFIED_STUDENT_PUBLIC_CANDIDATE_NO_DEPLOYMENT', site: 'tiny-steps-academy-7a886', workflow: '.github/workflows/academy-unified-public.yml' },
  'academy-full-learning': { mode: 'UNIFIED_FULL_LEARNING_PUBLIC_CANDIDATE_NO_DEPLOYMENT', site: 'tiny-steps-academy-7a886', workflow: '.github/workflows/academy-unified-public.yml' },
  admissions: { mode: 'INFORMATIONAL_HOSTING_CANDIDATE_ONLY', site: 'tiny-steps-admissions', workflow: '.github/workflows/admissions-hosting-release.yml' },
});
const digest = bytes => createHash('sha256').update(bytes).digest('hex');
const sha = /^[a-f0-9]{64}$/;
const read = path => { const s = lstatSync(path); assert.ok(s.isFile() && !s.isSymbolicLink(), 'Unsafe file: ' + path); return readFileSync(path); };
const json = path => JSON.parse(read(path).toString());
const directory = path => { const s = lstatSync(path); assert.ok(s.isDirectory() && !s.isSymbolicLink(), 'Unsafe directory: ' + path); };
const safe = path => typeof path === 'string' && path.length > 0 && !/[\\\x00-\x1f\x7f]/.test(path) && path.split('/').every(p => p && p !== '.' && p !== '..');

export function verifyFiles(root, files) {
  directory(root);
  assert.ok(Array.isArray(files) && files.length > 0, 'Missing file manifest');
  const expected = new Map();
  for (const f of files) {
    assert.ok(f && safe(f.path) && sha.test(f.sha256) && !expected.has(f.path), 'Invalid or duplicate manifest file');
    expected.set(f.path, f.sha256);
  }
  const seen = new Set();
  function walk(dir, prefix = '') {
    for (const name of readdirSync(dir)) {
      const path = join(dir, name), key = prefix + name, s = lstatSync(path);
      assert.ok(safe(key) && !s.isSymbolicLink(), 'Unsafe artifact entry: ' + key);
      if (s.isDirectory()) { walk(path, key + '/'); continue; }
      assert.ok(s.isFile() && expected.has(key), 'Unexpected artifact file: ' + key);
      assert.equal(digest(read(path)), expected.get(key), 'File digest mismatch: ' + key);
      seen.add(key);
    }
  }
  walk(root);
  assert.equal(seen.size, expected.size, 'Missing artifact files');
  return seen.size;
}

function identity({ site, head, repository, runId, runAttempt }) {
  assert.ok(Object.hasOwn(modes, site), 'Unknown Hosting candidate');
  assert.match(head, /^[a-f0-9]{40}$/);
  assert.match(repository, /^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/);
  assert.match(runId, /^[1-9][0-9]*$/);
  assert.match(runAttempt, /^[1-9][0-9]*$/);
  return { schema: 1, site, head, repository, runId, runAttempt, producer: modes[site].workflow };
}
function validateContents({ site, head }, root) {
  const manifest = json(join(root, 'manifest.json'));
  const config = json(join(root, 'hosting-config.json'));
  const search = json(join(root, 'search-report.json'));
  assert.equal(manifest.sourceHead, head, 'Stale manifest');
  assert.equal(manifest.mode, modes[site].mode, 'Incompatible build variant');
  assert.equal(manifest.deployAuthorized, false, 'Unexpected deployment authority');
  assert.deepEqual(Object.keys(config), ['hosting'], 'Unexpected configuration scope');
  assert.equal(config.hosting.site, modes[site].site, 'Incorrect Hosting target');
  assert.equal(config.hosting.public, site === 'admissions' ? 'release-evidence/admissions-hosting-release/site' : 'site', 'Unexpected Hosting root');
  const count = verifyFiles(join(root, 'site'), manifest.files);
  assert.equal(search.sourceHead, head, 'Stale search evidence');
  assert.equal(search.site, site === 'admissions' ? 'admissions' : 'academy', 'Wrong search evidence');
  assert.equal(search.manifestFilesVerified, count, 'Search verification count mismatch');
  assert.equal(search.sitemapHash, digest(read(join(root, 'site', 'sitemap.xml'))), 'Sitemap evidence mismatch');
  assert.equal(search.robotsHash, digest(read(join(root, 'site', 'robots.txt'))), 'Robots evidence mismatch');
  return { files: count, manifestSha256: digest(read(join(root, 'manifest.json'))), configSha256: digest(read(join(root, 'hosting-config.json'))), searchSha256: digest(read(join(root, 'search-report.json'))) };
}

export function pack({ source, config, destination, ...context }) {
  const id = identity(context);
  directory(source);
  assert.ok(!existsSync(destination), 'Require a new bundle directory');
  // Validate source tree before copying; never copy unmanifested material.
  const manifest = json(join(source, 'manifest.json'));
  verifyFiles(join(source, 'site'), manifest.files);
  mkdirSync(destination, { recursive: true });
  cpSync(join(source, 'site'), join(destination, 'site'), { recursive: true, errorOnExist: true, force: false });
  for (const name of ['manifest.json', 'search-report.json']) writeFileSync(join(destination, name), read(join(source, name)), { flag: 'wx' });
  writeFileSync(join(destination, 'hosting-config.json'), read(config), { flag: 'wx' });
  const descriptor = { ...id, ...validateContents(id, destination), deployAuthorized: false };
  const bytes = Buffer.from(JSON.stringify(descriptor, null, 2) + '\n');
  writeFileSync(join(destination, 'provenance.json'), bytes, { flag: 'wx' });
  return digest(bytes);
}

export function verify({ root, expectedDigest, ...context }) {
  const id = identity(context);
  directory(root);
  assert.deepEqual(readdirSync(root).sort(), ['hosting-config.json', 'manifest.json', 'provenance.json', 'search-report.json', 'site'], 'Unexpected bundle entries');
  assert.match(expectedDigest, sha, 'Missing trusted producer digest');
  const bytes = read(join(root, 'provenance.json'));
  assert.equal(digest(bytes), expectedDigest, 'Producer digest mismatch');
  const actual = JSON.parse(bytes.toString());
  const expected = { ...id, ...validateContents(id, root), deployAuthorized: false };
  assert.deepEqual(actual, expected, 'Bundle provenance mismatch');
  return actual;
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  const [command, site, first, second, third] = process.argv.slice(2);
  const context = { site, head: process.env.CI_EXPECTED_HEAD, repository: process.env.GITHUB_REPOSITORY, runId: process.env.GITHUB_RUN_ID, runAttempt: process.env.GITHUB_RUN_ATTEMPT };
  assert.equal(execFileSync('git', ['rev-parse', 'HEAD'], { encoding: 'utf8' }).trim(), context.head, 'Incorrect consumer/producer checkout');
  if (command === 'pack') {
    const bundleDigest = pack({ ...context, source: first, config: second, destination: third });
    assert.ok(process.env.GITHUB_OUTPUT, 'Missing producer output destination');
    appendFileSync(process.env.GITHUB_OUTPUT, `bundle_digest=${bundleDigest}\n`);
    console.log(JSON.stringify({ site, bundleDigest, deployAuthorized: false }));
  } else if (command === 'verify') {
    console.log(JSON.stringify(verify({ ...context, root: first, expectedDigest: process.env.CI_BUNDLE_DIGEST }), null, 2));
  } else throw Error('Unknown bundle operation');
}
