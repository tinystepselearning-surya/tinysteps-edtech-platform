import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

// Existing verification workflows only. Live production observation stays separate.
export const workflows = Object.freeze([
  'academy-combined-rehearsal', 'academy-integration-rehearsal', 'academy-responsive',
  'academy-unified-provisional-release', 'academy-unified-public',
  'admissions-academic-publication', 'admissions-emulator-review', 'admissions-hosting-release',
  'admissions-integrated-emulator', 'admissions-multibrand', 'admissions-review',
  'admissions-smart-demo', 'ap-integrated-release-rehearsal', 'ci-development-impact',
  'tg-eapcet-academy', 'tg-eapcet-search', 'tg-eapcet-test-centre', 'tg-eapcet-visuals', 'verify', 'ga01-analytics',
]);
const expr = value => '${{ ' + value + ' }}';
const marker = 'Require exact selected commit for manual verification';
const headExpr = expr('github.event.pull_request.head.sha || github.sha');
const headOnly = expr('github.event.pull_request.head.sha');
const manualInputs = name => '  workflow_dispatch:\n    inputs:\n      expected_head:\n        description: Exact 40-character development commit to verify\n        required: true\n        type: string\n' + (name === 'ci-development-impact' ? '      expected_base:\n        description: Exact current main commit for impact comparison\n        required: true\n        type: string\n' : '');

export function transform(name, source) {
  assert.ok(workflows.includes(name), 'Workflow is not in the reviewed recovery scope');
  assert.ok(source.includes('on:\n') && source.includes('\npermissions:\n'), 'Unexpected workflow layout: ' + name);
  assert.ok(!source.includes(marker) && !source.includes('      expected_head:'), 'Already prepared or changed: ' + name);
  let result = source.includes('  workflow_dispatch:\n')
    ? source.replace('  workflow_dispatch:\n', manualInputs(name))
    : source.replace('\npermissions:\n', '\n' + manualInputs(name) + 'permissions:\n');
  // PR merge-evidence is intentionally PR-only; do not change its checkout or status semantics.
  const boundary = name === 'verify' ? result.indexOf('  merge-evidence:\n') : result.length;
  assert.ok(boundary > 0, 'Missing EDX job boundary');
  let body = result.slice(0, boundary), tail = result.slice(boundary);
  let count = 0;
  body = body.replace(/(^      - uses: actions\/checkout@v4\n        with:\n(?:^          [^\n]+\n)+)/gm, block => {
    if (block.includes('          path: admin\n')) {
      assert.equal(name, 'admissions-integrated-emulator');
      assert.ok(block.includes('ref: 0aa806ba4ffd28df95cb23853d41e49ac6a3e34f'), 'Pinned admin reference changed');
      return block;
    }
    count++;
    const workingDirectory = block.includes('          path: public\n') ? '        working-directory: public\n' : '';
    if (block.includes('          ref: ' + headOnly + '\n')) block = block.replace(headOnly, headExpr);
    else if (!block.includes('          ref: ')) block = block.replace('        with:\n', '        with:\n          ref: ' + expr('github.sha') + '\n');
    else assert.ok(block.includes('          ref: ' + headExpr + '\n'), 'Unexpected checkout reference: ' + name);
    return block + '      - name: ' + marker + '\n'
      + '        if: ' + expr("github.event_name == 'workflow_dispatch'") + '\n'
      + workingDirectory + '        shell: bash\n        env:\n'
      + '          CI_MANUAL_EXPECTED_HEAD: ' + expr('github.event.inputs.expected_head') + '\n'
      + (name === 'ci-development-impact' ? '          CI_MANUAL_EXPECTED_BASE: ' + expr('github.event.inputs.expected_base') + '\n' : '')
      + '        run: |\n          set -euo pipefail\n          [[ "$GITHUB_REF_TYPE" == branch ]]\n'
      + '          [[ "$CI_MANUAL_EXPECTED_HEAD" =~ ^[a-f0-9]{40}$ ]]\n'
      + '          [[ "$CI_MANUAL_EXPECTED_HEAD" == "$GITHUB_SHA" && "$(git rev-parse HEAD)" == "$CI_MANUAL_EXPECTED_HEAD" ]]\n'
      + (name === 'ci-development-impact' ? '          [[ "$CI_MANUAL_EXPECTED_BASE" =~ ^[a-f0-9]{40}$ ]]\n          git merge-base --is-ancestor "$CI_MANUAL_EXPECTED_BASE" "$CI_MANUAL_EXPECTED_HEAD"\n' : '')
      + '          printf "Manual verification source: %s\\n" "$CI_MANUAL_EXPECTED_HEAD"\n';
  });
  assert.equal(count, name === 'admissions-review' ? 2 : 1, 'Unexpected checkout count: ' + name);
  if (name === 'ap-integrated-release-rehearsal') {
    assert.ok(body.includes('AP_SHA: ' + headOnly));
    body = body.replace('AP_SHA: ' + headOnly, 'AP_SHA: ' + headExpr);
  }
  if (name === 'ci-development-impact') {
    assert.ok(body.includes('CI_BASE_SHA: ' + expr('github.event.pull_request.base.sha')));
    body = body.replace('CI_BASE_SHA: ' + expr('github.event.pull_request.base.sha'), 'CI_BASE_SHA: ' + expr('github.event.pull_request.base.sha || github.event.inputs.expected_base'));
    body = body.replace('CI_HEAD_SHA: ' + headOnly, 'CI_HEAD_SHA: ' + headExpr);
  }
  body = body.replaceAll('GA01_EXPECTED_HEAD: ' + headOnly, 'GA01_EXPECTED_HEAD: ' + headExpr);
  result = body + tail;
  // Prove all previous actions and run commands remain in their original order.
  const commandLines = value => value.split('\n').filter(l => /^\s+(?:- run:|run:|- uses:|uses:)/.test(l));
  const before = commandLines(source), after = commandLines(result);
  let cursor = 0;
  for (const line of after) if (line === before[cursor]) cursor++;
  assert.equal(cursor, before.length, 'An existing action or command changed: ' + name);
  assert.equal(after.length, before.length + count, 'Unexpected additional commands: ' + name);
  return result;
}

function main() {
  assert.deepEqual(process.argv.slice(2), ['--apply'], 'Use --apply in a clean repository checkout');
  const root = execFileSync('git', ['rev-parse', '--show-toplevel'], {encoding:'utf8'}).trim();
  assert.equal(execFileSync('git', ['status','--porcelain'], {cwd:root,encoding:'utf8'}), '', 'Require clean working tree');
  execFileSync('actionlint',['-version'],{stdio:'inherit'});
  const original = new Map(), updated = new Map();
  for (const name of workflows) {
    const path = join(root,'.github','workflows',name+'.yml');
    // GA01 was merged while the recovery work was in progress. Older checkout support is intentional.
    if (name === 'ga01-analytics' && !existsSync(path)) continue;
    const source = readFileSync(path,'utf8');
    original.set(path,source); updated.set(path,transform(name,source));
  }
  try {
    for (const [path,source] of updated) writeFileSync(path,source);
    // Full repository syntax, expression-context and reusable-workflow validation.
    // Disable optional external shell/python linters only; actionlint checks stay enabled.
    execFileSync('actionlint',['-shellcheck=','-pyflakes='],{cwd:root,stdio:'inherit'});
    execFileSync('git',['diff','--check'],{cwd:root,stdio:'inherit'});
    console.log('Validated '+updated.size+' existing workflow changes. Review and commit explicitly; no commit or push performed.');
  } catch(error) {
    for (const [path,source] of original) writeFileSync(path,source);
    throw error;
  }
}
if(process.argv[1]&&import.meta.url===pathToFileURL(resolve(process.argv[1])).href)main();
