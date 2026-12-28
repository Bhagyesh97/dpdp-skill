import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, existsSync, mkdtempSync, mkdirSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';
import { law, exists, normalise, check } from '../skills/dpdp/scripts/law.mjs';
import { status, breach } from '../skills/dpdp/scripts/clock.mjs';
import { scan, verhoeff, VENDORS } from '../skills/dpdp/scripts/scan.mjs';
import { execFileSync } from 'node:child_process';
import { compare } from '../skills/dpdp/scripts/diff.mjs';

const root = fileURLToPath(new URL('..', import.meta.url));
const skill = join(root, 'skills/dpdp');
const read = p => readFileSync(join(skill, p), 'utf8');

test('statute text is complete', () => {
  for (let i = 1; i <= 44; i++) assert.ok(exists(`s.${i}`), `s.${i}`);
  for (let i = 1; i <= 23; i++) assert.ok(exists(`r.${i}`), `r.${i}`);
  for (const c of ['s.2(zb)', 's.7(i)', 's.8(11)', 's.17(5)', 's.40(2)(z)', 'r.6(1)(g)', 'r.7(2)(b)(vi)', 'r.14(5)']) assert.ok(law.has(c), c);
  assert.ok(!exists('s.45')); assert.ok(!exists('s.8(12)')); assert.ok(!exists('r.24'));
});
test('later amendments and corrigenda are folded in', () => {
  assert.match(law.get('s.9(1)'), /a child or of a person with disability/);
  assert.match(law.get('s.10(2)(c)(ii)'), /^periodic data audit/);
  assert.match(law.get('r.23(1)'), /given in such order\./);
  assert.match(law.get('r.1(4)'), /in the Official Gazette/);
});
test('key provisions carry the expected words', () => {
  assert.match(law.get('s.2(f)'), /eighteen years/);
  assert.match(law.get('r.7(2)(b)'), /seventy-two hours/);
  assert.match(law.get('r.8(3)'), /minimum period of one year/);
  assert.match(law.get('r.14(3)'), /not exceeding ninety days/);
  assert.match(law.get('Schedule item 1'), /two hundred and fifty crore/);
});
test('citation checker', () => {
  assert.equal(normalise('Section 8 (5)'), 's.8(5)');
  assert.equal(check('Under s.8(5) and Rule 7(2) do this').bad.length, 0);
  assert.equal(check('Under Section 47 you must').bad.length, 1);
  assert.equal(check('IT Act section 43A and GDPR s.99 differ').bad.length, 0);
  assert.equal(check('s.2(f): "an individual who has not completed the age of eighteen years"').bad.length, 0);
  assert.equal(check('s.2(f): "an individual who has not completed the age of thirteen years"').bad.length, 1);
  assert.equal(check('"an individual who has not completed the age of eighteen years" (s.8(5))').bad.length, 1, 'right words, wrong provision');
});
test('citation checker leaves years and other statutes alone', () => {
  const bad = t => check(t).bad.map(b => b.problem.replace('no such provision: ', ''));
  for (const t of ['The IT Rules 2021 apply to platforms.', 'The DPDP Rules 2025 and the SPDI Rules 2011', 'Under the IT Rules, 2021, rule 3(1)(b) differs.'])
    assert.deepEqual(bad(t), [], t);
  const far = ' and this sentence is long enough to put the name out of reach of the citation, ';
  assert.deepEqual(bad(`The RTI Act has changed${far}\nso section 8(1)(j) now covers all personal information, and section 19(8) stays.`), []);
  assert.deepEqual(bad('# RTI Act\n\nSection 8(1)(j) now covers all personal information.'), []);
  // and still catches invented provisions
  assert.deepEqual(bad('Section 8(1)(j) of this Act'), ['Section 8(1)(j)'], 'RTI Act not named');
  assert.deepEqual(bad(`The RTI Act has changed${far}and s.47 applies.`), ['s.47'], 'the RTI Act has 31 sections');
  assert.deepEqual(bad('The RTI Act has changed.\n\nUnder s.8(12) you must'), ['s.8(12)'], 'another paragraph');
  assert.deepEqual(bad('It rules out s.99'), ['s.99']);
  assert.deepEqual(bad('Under rule 202 and rule 24 you must'), ['rule 202', 'rule 24']);
});
test('every document in the skill cites real provisions', () => {
  const files = ['SKILL.md', 'assets/schema.sql', ...readdirSync(join(skill, 'references')).filter(f => f.endsWith('.md') && !f.startsWith('law-')).map(f => 'references/' + f), ...readdirSync(join(skill, 'assets/templates')).map(f => 'assets/templates/' + f)];
  for (const f of files) assert.deepEqual(check(read(f)).bad, [], f);
});
test('citations inside the scanner are real', () => {
  for (const m of read('scripts/scan.mjs').matchAll(/'((?:[sr]\.\d+[^' ]*(?:, )?)+)'/g)) for (const c of m[1].split(', ')) assert.ok(exists(c), c);
});
test('files mentioned in SKILL.md exist', () => {
  for (const m of read('SKILL.md').matchAll(/`((?:references|assets|scripts)\/[\w./-]*)`/g)) assert.ok(existsSync(join(skill, m[1])), m[1]);
});
test('frontmatter fits the Agent Skills limits', () => {
  const [, name, desc] = read('SKILL.md').match(/^---\r?\nname: (.+)\r?\ndescription: (.+)\r?\n/);
  assert.equal(name, 'dpdp'); assert.ok(desc.length <= 1024, `description is ${desc.length}`); assert.ok(!/: /.test(desc), 'unquoted YAML must not contain ": "');
});
test('every vendor the scanner knows has a complete fact sheet', () => {
  const text = read('references/vendors.md').replace(/\r\n/g, '\n');
  const sections = new Map(text.split(/^## /m).slice(1).map(s => [s.slice(0, s.indexOf('\n')).trim(), s]));
  const sheets = [...sections].filter(([, s]) => /^- \*\*Receives/m.test(s));
  assert.deepEqual(sheets.map(([n]) => n).sort(), Object.keys(VENDORS).sort());
  const fields = ['Receives', 'Region', 'Delete one person', 'Not covered by that delete', 'Export one person', 'Contract', 'Sub-processors', 'India'];
  for (const [name, s] of sheets) {
    assert.deepEqual([...s.matchAll(/^- \*\*([^:*]+):\*\*/gm)].map(m => m[1]), fields, `${name}: fields and their order`);
    assert.match(s, /^Checked: 20\d\d-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/m, `${name}: Checked date`);
    assert.match(s, /^Sources:.*https:\/\//m, `${name}: Sources link`);
    const slug = name.toLowerCase().replace(/[^a-z0-9 -]/g, '').replace(/ /g, '-');
    assert.ok(text.includes(`(#${slug})`), `${name}: missing from the table of contents`);
  }
});
test('legal clock', () => {
  assert.deepEqual(status('2027-05-12').map(p => p.inForce), [true, true, false]);
  assert.deepEqual(status('2027-05-13').map(p => p.inForce), [true, true, true]);
  const b = breach('2027-06-01T09:30+05:30');
  assert.equal(b.certIn, '2027-06-01 15:30 IST'); assert.equal(b.board, '2027-06-04 09:30 IST'); assert.ok(b.dpdpInForce);
  assert.equal(breach('2026-12-27T00:00Z').dpdpInForce, false);
  assert.throws(() => breach('2027-06-01T09:30'));
});
test('scanner finds the planted problems', () => {
  const r = scan(join(root, 'tests/fixtures/leaky-app')), ids = new Set(r.findings.map(f => f.id));
  for (const id of ['DPDP002', 'DPDP003', 'DPDP004', 'DPDP005', 'DPDP006', 'DPDP007', 'DPDP008', 'DPDP009', 'DPDP011', 'DPDP101', 'DPDP102', 'DPDP103', 'DPDP105']) assert.ok(ids.has(id), id);
  assert.deepEqual(Object.keys(r.vendors).sort(), ['Mixpanel', 'OpenAI']);
});
test('scanner stays quiet on a clean app', () => {
  assert.deepEqual(scan(join(root, 'tests/fixtures/clean-app')).findings, []);
});
test('scanner ignores patterns that were false alarms in real projects', () => {
  const dir = mkdtempSync(join(tmpdir(), 'dpdp-'));
  const ids = (name, body) => { rmSync(dir, { recursive: true, force: true }); mkdirSync(join(dir, 'migrations'), { recursive: true }); writeFileSync(join(dir, name), body); return scan(dir).findings.filter(f => f.file).map(f => f.id); };
  assert.deepEqual(ids('a.ts', 'z-index:999999999999;'), []);
  assert.deepEqual(ids('migrations/a.sql', 'ALTER TABLE "Team" ADD COLUMN "parentId" INTEGER;'), []);
  assert.deepEqual(ids('a.ts', 'log.debug(`Cancelled awaiting payment email for ${bookingId}`);'), []);
  assert.deepEqual(ids('a.ts', 'const allUsers = users'), []);
  assert.deepEqual(ids('a.ts', 'sessionStorage.setItem(`nav-expansion-${n}`, x)'), []);
  assert.deepEqual(ids('a.ts', "app.get('/users/:id', requireAuth, (req, res) => {"), []);
  // and still catches the real thing
  assert.deepEqual(ids('a.ts', 'log.info(`signup ${user.email}`)'), ['DPDP003']);
  assert.deepEqual(ids('a.tf', 'member = "allUsers"'), ['DPDP008']);
  assert.deepEqual(ids('a.ts', "localStorage.setItem('user', JSON.stringify(u))"), ['DPDP007']);
  assert.deepEqual(ids('a.ts', "app.get('/api/users/:id', async (req, res) => {"), ['DPDP011']);
  assert.deepEqual(ids('migrations/a.sql', 'guardian_phone VARCHAR(20)'), ['DPDP002']);
  rmSync(dir, { recursive: true, force: true });
});
test('Aadhaar check digit', () => {
  assert.ok(verhoeff('2363')); assert.ok(!verhoeff('2364'));   // published Verhoeff example: 236 has check digit 3
});
test('data map template is a well-formed CSV', () => {
  const cols = l => l.replace(/"[^"]*"/g, 'x').split(',').length, lines = read('assets/templates/data-map.csv').trim().split(/\r?\n/);
  assert.equal(new Set(lines.map(cols)).size, 1);
});
test('official PDFs match their recorded hashes', () => {
  for (const d of JSON.parse(read('references/sources.json')).documents) assert.equal(createHash('sha256').update(readFileSync(join(root, d.file))).digest('hex'), d.sha256, d.file);
});

const diffScript = join(skill, 'scripts/diff.mjs');
const fixture = n => scan(join(root, 'tests/fixtures', n));
const node = (...args) => execFileSync(process.execPath, args, { encoding: 'utf8' });
const temp = () => mkdtempSync(join(tmpdir(), 'dpdp-'));
const LEAK = 'log.info(`signup ${user.email}`)\n';
const jsonFiles = (dir, base, head) => ['--from', base, '--to', head].map((x, i) => { if (i % 2 === 0) return x; const p = join(dir, `${i}.json`); writeFileSync(p, JSON.stringify(x)); return p; });

test('compare reports what a change adds, and nothing against itself', () => {
  const leaky = fixture('leaky-app'), d = compare(fixture('clean-app'), leaky);
  assert.ok(d.newData.length && d.newVendors.length && d.newLeads.length); assert.equal(d.empty, false);
  const same = compare(leaky, leaky);
  assert.equal(same.empty, true); assert.equal(same.fixed, 0);
});
test('a moved or renamed line is not new, a copied one is', () => {
  const a = temp(), b = temp();
  try {
    writeFileSync(join(a, 'a.ts'), LEAK);
    writeFileSync(join(b, 'renamed.ts'), '\n\n\n  ' + LEAK);
    assert.deepEqual(compare(scan(a), scan(b)).newLeads, []);
    writeFileSync(join(b, 'copy.ts'), LEAK);
    const d = compare(scan(a), scan(b));
    assert.deepEqual(d.newLeads.map(f => f.id), ['DPDP003']);
    assert.equal(compare(scan(b), scan(a)).fixed, 1);
  } finally { for (const d of [a, b]) rmSync(d, { recursive: true, force: true }); }
});
test('--base compares the work tree with a commit and removes its worktree', () => {
  const repo = temp();
  const git = (...args) => execFileSync('git', ['-C', repo, ...args], { encoding: 'utf8', stdio: 'pipe' });
  try {
    git('init'); git('config', 'user.name', 'test'); git('config', 'user.email', 'test@example.invalid');
    writeFileSync(join(repo, 'ok.ts'), 'export const a = 1;\n');
    git('add', '.'); git('-c', 'commit.gpgsign=false', 'commit', '-m', 'clean');
    mkdirSync(join(repo, 'app'));
    writeFileSync(join(repo, 'app/leak.ts'), LEAK);
    for (const [dir, file] of [[repo, 'app/leak.ts'], [join(repo, 'app'), 'leak.ts']]) {   // the second path is not in the base
      const d = JSON.parse(node(diffScript, dir, '--base', 'HEAD', '--format', 'json'));
      assert.deepEqual(d.newLeads.map(f => f.file), [file]);
    }
    assert.throws(() => execFileSync(process.execPath, [diffScript, repo, '--base', 'no-such-ref'], { stdio: 'pipe' }), e => e.status === 2);
    assert.equal(git('worktree', 'list').trim().split(/\r?\n/).length, 1);
  } finally { rmSync(repo, { recursive: true, force: true }); }
});
test('--format github escapes file names and --fail-on sets the exit code', () => {
  const dir = temp(), none = { inventory: {}, vendors: {}, findings: [] };
  try {
    const lead = (severity, n) => ({ id: 'DPDP003', severity, cite: 's.8(5)', title: 'T', fix: 'F', file: 'a,b:c%\n.ts', line: n, fp: severity + n });
    const head = { ...none, findings: [...Array.from({ length: 12 }, (_, i) => lead('high', i + 1)), lead('low', 20)] };
    const args = jsonFiles(dir, none, head);
    const out = node(diffScript, ...args, '--format', 'github').trim().split(/\r?\n/);
    assert.equal(out.length, 11);
    for (const l of out) assert.match(l, /^::(warning|notice) file=a%2Cb%3Ac%25%0A\.ts,line=\d+,title=DPDP003 T::F \(s\.8\(5\)\)$/);
    assert.ok(node(diffScript, ...args).includes('| `a,b:c% .ts` line 1 |'));   // a code span, so nothing in a file name renders
    assert.throws(() => execFileSync(process.execPath, [diffScript, ...args, '--fail-on', 'high'], { stdio: 'pipe' }), e => e.status === 1);
    assert.throws(() => execFileSync(process.execPath, [diffScript, '--from', 'x'], { stdio: 'pipe' }), e => e.status === 2);
  } finally { rmSync(dir, { recursive: true, force: true }); }
});
test('citations in the compare report are real', () => {
  const dir = temp();
  try {
    const md = join(dir, 'report.md');
    writeFileSync(md, node(diffScript, ...jsonFiles(dir, fixture('clean-app'), fixture('leaky-app'))));
    assert.match(node(join(skill, 'scripts/law.mjs'), 'check', md), /: [1-9]\d* citations, \d+ statutory quotes, 0 problem\(s\)/);
  } finally { rmSync(dir, { recursive: true, force: true }); }
});
