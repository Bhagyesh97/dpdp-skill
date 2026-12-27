import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, existsSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { cases, verify, evalsDir, TYPES } from '../tools/evals.mjs';
import { exists, law, check } from '../skills/dpdp/scripts/law.mjs';

const all = cases();
const text = p => readFileSync(p, 'utf8').replace(/\r\n/g, '\n');
const tree = d => readdirSync(d, { withFileTypes: true }).flatMap(e => (e.isDirectory() ? tree(join(d, e.name)) : [join(d, e.name)]));
// Law text is keyed by citation. The Third Schedule's table has no key of its own, so its heading counts too.
const NOTIFICATIONS = ['G.S.R. 843(E)'];   // commencement; the text is in sources/commencement-gsr843.pdf
const realBasis = b => exists(b) || law.has(b) || NOTIFICATIONS.includes(b) || (b === 'Third Schedule' && law.has('Third Schedule purposes'));

test('the test set has at least 30 cases and no type is more than half', () => {
  assert.ok(all.length >= 30, `${all.length} cases`);
  for (const t of TYPES) { const n = all.filter(c => c.type === t).length; assert.ok(n >= 3 && n <= all.length / 2, `${t}: ${n}`); }
});
test('every case folder has the layout that claude plugin eval reads', () => {
  for (const c of all) {
    assert.match(c.name, /^[a-z][a-z0-9-]*$/); assert.ok(c.name.startsWith(c.type + '-'), `${c.name}: tag and name disagree`);
    for (const l of c.settings.split('\n')) assert.match(l, /^(tags|max_turns|timeout_seconds|allowed_tools): \S/, c.name);
    assert.match(c.prompt, /Today is 28 December 2026\. Please do not browse the web/, `${c.name}: fixed date`);
    const yaml = text(join(c.dir, 'case.yaml')), files = join(c.dir, 'files');
    assert.match(yaml, new RegExp(`^schema_version: "1\\.1"\\nname: ${c.name}\\nexpected_outcome: \\|\\n  \\S.*\\n(context:\\n  scaffold_script: place-files\\.sh\\n)?$`), c.name);
    assert.equal(existsSync(files), /scaffold_script/.test(yaml), `${c.name}: files and scaffold_script go together`);
    if (!existsSync(files)) continue;
    assert.ok(existsSync(join(c.dir, 'place-files.sh')), c.name);
    const listed = c.prompt.match(/\nInput files: (.+)$/)[1].split(', ').sort();
    assert.deepEqual(listed, tree(files).map(f => f.slice(files.length + 1).replace(/\\/g, '/')).sort(), `${c.name}: files listed in the prompt`);
  }
});
test('every check is one statement with a legal basis that exists', () => {
  for (const c of all) {
    assert.ok(c.checks.length >= 3, `${c.name}: ${c.checks.length} checks`);
    c.checks.forEach((k, i) => {
      const at = `${c.name}/${k.file}`;
      assert.match(k.file, /^\d\d-[a-z0-9-]+\.md$/, at); assert.equal(Number(k.id), i + 1, `${at}: numbering`);
      assert.equal(k.head, 'type: llm\nfocus: trace\nweight: 1', at);
      assert.ok(k.statement && k.basis, `${at}: statement and basis`);
      for (const b of k.basis.split('; ')) assert.ok(realBasis(b), `${at}: ${b}`);
      assert.doesNotMatch(k.statement, /\bLAW\b|\bINTERPRETATION\b|\bPRACTICE\b|\bskill\b/, `${at}: must not reward the skill's own wording`);
    });
  }
});
test('citations in expected outcomes and checks pass law.mjs', () => {
  for (const c of all) for (const f of [join(c.dir, 'case.yaml'), ...c.checks.map(k => join(c.dir, 'graders', k.file))]) assert.deepEqual(check(text(f)).bad, [], f);
});
test('build checks fail on the starting files and pass on the reference solution', async () => {
  for (const c of all) {
    assert.equal(c.verify, c.type === 'build', `${c.name}: verify.mjs`);
    if (!c.verify) continue;
    const passed = async d => Object.values(await verify(c, join(c.dir, d))).map(r => r.passed);
    assert.ok((await passed('files')).every(p => !p), `${c.name}: starting files`);
    assert.ok((await passed('reference')).every(Boolean), `${c.name}: reference ${JSON.stringify(await verify(c, join(c.dir, 'reference')))}`);
  }
});
test('the test set stays small', () => {
  const bytes = tree(evalsDir).reduce((n, f) => n + statSync(f).size, 0);
  assert.ok(bytes < 3e6, `${bytes} bytes`);
});
