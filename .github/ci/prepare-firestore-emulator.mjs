import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { createReadStream, lstatSync, mkdirSync, readFileSync, unlinkSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { spawnSync } from 'node:child_process';
import { pathToFileURL } from 'node:url';

// Pinned Firebase CLI 14.22.0 upstream downloadableEmulatorInfo.json.
export const firestore = Object.freeze({
  cli: '14.22.0', version: '1.19.8', file: 'cloud-firestore-emulator-v1.19.8.jar',
  size: 63634791, sha256: '9d43599ed6151199e8d604dc87fac51218e49e5f3a48519b1ae560bbe5e3382d',
});
const stat = path => { try { return lstatSync(path); } catch (e) { if (e.code === 'ENOENT') return null; throw e; } };

export async function verifyFile(path, { size, sha256 }) {
  const info = stat(path);
  if (!info || !info.isFile() || info.isSymbolicLink() || info.size !== size) return false;
  const hash = createHash('sha256');
  for await (const chunk of createReadStream(path)) hash.update(chunk);
  return hash.digest('hex') === sha256;
}

export async function ensureEmulator({ directory, artifact, download }) {
  mkdirSync(directory, { recursive: true });
  const dir = lstatSync(directory);
  assert.ok(dir.isDirectory() && !dir.isSymbolicLink(), 'Unsafe emulator cache directory');
  assert.match(artifact.file, /^[a-z0-9.-]+\.jar$/);
  const path = join(directory, artifact.file);
  if (await verifyFile(path, artifact)) return 'verified-cache-hit';
  const stale = stat(path);
  if (stale) {
    assert.ok(stale.isFile() || stale.isSymbolicLink(), 'Unsafe emulator cache entry');
    unlinkSync(path);
  }
  await download();
  assert.ok(await verifyFile(path, artifact), 'Downloaded Firestore emulator failed SHA-256 or size verification');
  return stale ? 'invalid-cache-replaced' : 'verified-download';
}

export function assertCli(root) {
  const pkg = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8'));
  assert.equal(pkg.name, 'firebase-tools');
  assert.equal(pkg.version, firestore.cli, 'Unexpected Firebase CLI version');
  const meta = JSON.parse(readFileSync(join(root, 'lib/emulator/downloadableEmulatorInfo.json'), 'utf8')).firestore;
  assert.equal(meta.version, firestore.version);
  assert.equal(meta.downloadPathRelativeToCacheDir, firestore.file);
  assert.equal(meta.expectedSize, firestore.size);
  assert.equal(meta.expectedChecksumSHA256, firestore.sha256);
}

async function main() {
  assert.equal(process.argv.length, 3, 'Supply the installed firebase-tools directory');
  const root = resolve(process.argv[2]);
  assertCli(root);
  assert.ok(process.env.FIREBASE_EMULATORS_PATH, 'Require isolated emulator cache directory');
  const directory = resolve(process.env.FIREBASE_EMULATORS_PATH);
  const env = { ...process.env, FIREBASE_EMULATORS_PATH: directory, CI: 'true', FIREBASE_CLI_DISABLE_UPDATE_CHECK: 'true' };
  for (const key of ['GOOGLE_APPLICATION_CREDENTIALS', 'FIREBASE_TOKEN', 'GOOGLE_CLOUD_PROJECT', 'GCLOUD_PROJECT', 'GCP_PROJECT']) delete env[key];
  const started = Date.now();
  const result = await ensureEmulator({ directory, artifact: firestore, download: () => {
    const child = spawnSync(process.execPath, [join(root, 'lib/bin/firebase.js'), 'setup:emulators:firestore', '--non-interactive'], { env, stdio: 'inherit' });
    if (child.error) throw child.error;
    assert.equal(child.status, 0, 'Firebase emulator download failed');
  } });
  console.log(JSON.stringify({ component: 'firestore-emulator', cli: firestore.cli, version: firestore.version, result, seconds: (Date.now() - started) / 1000 }));
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) await main();
