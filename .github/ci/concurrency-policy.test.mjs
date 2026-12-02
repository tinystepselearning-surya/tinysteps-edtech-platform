import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';

const root = new URL('../workflows/', import.meta.url);
const approved = new Set(["admissions-smart-demo","ci-development-impact","tg-eapcet-academy","tg-eapcet-search","tg-eapcet-test-centre","tg-eapcet-visuals"]);
const condition = "github.event_name == 'pull_request' && github.event.pull_request.draft == true && github.event.pull_request.base.ref == 'main' && github.event.pull_request.head.repo.full_name == github.repository && startsWith(github.head_ref, 'dev/') && github.run_attempt == 1";
const read = name => readFileSync(new URL(name, root), 'utf8');
const files = readdirSync(root).filter(name => /\.ya?ml$/.test(name));
const policyBlock = name => 'concurrency:\n'
  + '  group: ${{ ' + condition + " && format('edx-ci-dev-" + name + "-pr-{0}', github.event.pull_request.number) || format('edx-ci-retain-" + name + "-{0}-{1}', github.run_id, github.run_attempt) }}\n"
  + '  cancel-in-progress: ${{ ' + condition + ' }}\n';

// Static contract checks over repository YAML, not a substitute for Actions runtime acceptance.
test('only reviewed preview workflows use cancellation', () => {
  for (const name of approved) assert.ok(files.includes(name + '.yml'), name);
  for (const file of files) {
    const name = file.replace(/\.ya?ml$/, '');
    const content = read(file);
    const concurrency = content.match(/^\s*concurrency\s*:/gm) ?? [];
    const cancellation = content.match(/^\s*cancel-in-progress\s*:/gm) ?? [];
    if (approved.has(name)) {
      assert.equal(concurrency.length, 1, file);
      assert.equal(cancellation.length, 1, file);
      assert.ok(content.includes(policyBlock(name)), file);
    } else {
      assert.equal(concurrency.length, 0, 'Review new concurrency before enabling: ' + file);
      assert.equal(cancellation.length, 0, 'Protected workflow: ' + file);
    }
  }
});
test('draft cancellation is scoped by PR, branch, repository, event and first attempt', () => {
  for (const name of approved) {
    const content = read(name + '.yml');
    assert.ok(content.includes('  cancel-in-progress: ${{ ' + condition + ' }}'), name);
    assert.ok(content.includes("format('edx-ci-dev-" + name + "-pr-{0}', github.event.pull_request.number)"), name);
    assert.ok(content.includes("format('edx-ci-retain-" + name + "-{0}-{1}', github.run_id, github.run_attempt)"), name);
  }
});
test('approved workflows rerun when a PR becomes ready, and keep existing default PR events', () => {
  for (const name of approved) {
    const content = read(name + '.yml');
    assert.ok(content.includes('  pull_request:\n    types: [opened, synchronize, reopened, ready_for_review]\n'), name);
  }
});
