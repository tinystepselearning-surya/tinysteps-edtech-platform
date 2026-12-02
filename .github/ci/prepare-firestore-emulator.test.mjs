import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdtempSync, mkdirSync, rmSync, writeFileSync, readFileSync, symlinkSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { assertCli, ensureEmulator, firestore } from './prepare-firestore-emulator.mjs';

const bytes = Buffer.from('fictional emulator fixture');
const artifact = { file: 'fixture.jar', size: bytes.length, sha256: createHash('sha256').update(bytes).digest('hex') };
function fixture(t) {
  const directory = mkdtempSync(join(tmpdir(), 'edx-emulator-test-'));
  t.after(() => rmSync(directory, { recursive: true, force: true }));
  const path = join(directory, artifact.file);
  return { directory, path, artifact, download: () => writeFileSync(path, bytes) };
}
test('cold download and verified warm cache', async t => {
  const f = fixture(t);
  assert.equal(await ensureEmulator(f), 'verified-download');
  assert.equal(await ensureEmulator({ ...f, download: () => assert.fail('unexpected download') }), 'verified-cache-hit');
});
test('same-size corruption cannot pass the digest gate', async t => {
  const f = fixture(t);
  writeFileSync(f.path, Buffer.alloc(bytes.length));
  assert.equal(await ensureEmulator(f), 'invalid-cache-replaced');
  assert.deepEqual(readFileSync(f.path), bytes);
});
test('wrong-size cache is replaced', async t => {
  const f = fixture(t);
  writeFileSync(f.path, 'bad');
  assert.equal(await ensureEmulator(f), 'invalid-cache-replaced');
});
test('symlink is replaced without touching its target', async t => {
  const f = fixture(t), target = join(f.directory, 'target.jar');
  writeFileSync(target, 'do not modify');
  symlinkSync(target, f.path);
  assert.equal(await ensureEmulator(f), 'invalid-cache-replaced');
  assert.equal(readFileSync(target, 'utf8'), 'do not modify');
});
test('bad download and download failure are blocking', async t => {
  const f = fixture(t);
  await assert.rejects(ensureEmulator({ ...f, download: () => writeFileSync(f.path, 'bad') }), /failed SHA-256/);
  await assert.rejects(ensureEmulator({ ...f, download: () => { throw Error('network failure'); } }), /network failure/);
});
test('unsafe cache directory or non-file entry is blocking', async t => {
  const f = fixture(t);
  mkdirSync(f.path);
  await assert.rejects(ensureEmulator(f), /Unsafe emulator cache entry/);
  const target = join(f.directory, 'real'); mkdirSync(target);
  const link = join(f.directory, 'link'); symlinkSync(target, link);
  await assert.rejects(ensureEmulator({ ...f, directory: link }), /Unsafe emulator cache directory/);
});
test('installed CLI and upstream emulator metadata must match exact pins', t => {
  const f = fixture(t), root = f.directory;
  const pkg = join(root, 'package.json'), meta = join(root, 'lib/emulator/downloadableEmulatorInfo.json');
  mkdirSync(join(root, 'lib/emulator'), { recursive: true });
  writeFileSync(pkg, JSON.stringify({ name: 'firebase-tools', version: firestore.cli }));
  const good = { version: firestore.version, downloadPathRelativeToCacheDir: firestore.file, expectedSize: firestore.size, expectedChecksumSHA256: firestore.sha256 };
  writeFileSync(meta, JSON.stringify({ firestore: good }));
  assert.doesNotThrow(() => assertCli(root));
  writeFileSync(meta, JSON.stringify({ firestore: { ...good, expectedChecksumSHA256: '0'.repeat(64) } }));
  assert.throws(() => assertCli(root));
  writeFileSync(pkg, JSON.stringify({ name: 'firebase-tools', version: '15.37.0' }));
  assert.throws(() => assertCli(root), /Unexpected Firebase CLI version/);
});
