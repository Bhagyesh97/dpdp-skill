#!/usr/bin/env node
// Prepare, check and score runs of the test set in evals/. No dependencies, no network, and it never calls a model.
//   node tools/evals.mjs list
//   node tools/evals.mjs prepare <workdir> [--cases a,b | --type audit | --pilot | --not-pilot] [--runs 3] [--version without]
//        writes runs/<random id>/ (input files), tasks/<id>.md (what to give the agent), a copy of the skill (not with --version without), and key.json (which id is which)
//   node tools/evals.mjs sheets <workdir>    grading/<id>/ for a grader who must not see key.json; also runs the build checks
//   node tools/evals.mjs score <workdir>     summary.json and summary.md from grades/<id>.json and timing.json
//   node tools/evals.mjs verify <case> <dir> run one build case's checks on a folder
// The agent runs the task in tasks/<id>.md inside runs/<id>/ and saves its reply as runs/<id>/answer.md.
import { readFileSync, readdirSync, existsSync, writeFileSync, mkdirSync, cpSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { createHash, randomBytes } from 'node:crypto';
import { spawnSync } from 'node:child_process';

const root = fileURLToPath(new URL('..', import.meta.url));
export const evalsDir = join(root, 'evals');
export const TYPES = ['advice', 'restraint', 'audit', 'build'];
const text = p => readFileSync(p, 'utf8').replace(/\r\n/g, '\n');
const save = (p, s) => writeFileSync(p, typeof s === 'string' ? s : JSON.stringify(s, null, 1) + '\n');

export function cases() {
  return readdirSync(evalsDir, { withFileTypes: true })
    .filter(d => d.isDirectory() && (existsSync(join(evalsDir, d.name, 'prompt.md')) || existsSync(join(evalsDir, d.name, 'case.yaml'))))
    .map(({ name }) => {
      const dir = join(evalsDir, name), [, settings, prompt] = text(join(dir, 'prompt.md')).match(/^---\n([\s\S]*?)\n---\n([\s\S]*)$/);
      const checks = readdirSync(join(dir, 'graders')).sort().map(f => {
        const [, head, body] = text(join(dir, 'graders', f)).match(/^---\n([\s\S]*?)\n---\n([\s\S]*)$/);
        const [, statement, basis] = body.match(/^\s*([\s\S]*?)\n\nBasis \(the answer need not cite it\): (.+)\s*$/) ?? [];
        return { id: f.slice(0, 2), file: f, head, statement, basis };
      });
      const type = settings.match(/^tags: \[(.*)\]$/m)?.[1].split(', ').find(t => TYPES.includes(t));
      return { name, dir, type, settings, prompt: prompt.trim(), checks, verify: existsSync(join(dir, 'verify.mjs')) };
    });
}

// Runs a build case's checks against the files in dir. Anything that throws is a fail.
export async function verify(c, dir) {
  const result = Object.fromEntries(c.checks.map(k => [k.id, { passed: false, evidence: 'the check did not run' }]));
  const load = f => import(pathToFileURL(resolve(dir, f)).href);
  const check = async (id, fn) => {
    try { result[id] = { passed: !!(await fn()), evidence: 'verify.mjs' }; } catch (e) { result[id] = { passed: false, evidence: String(e.message ?? e).slice(0, 200) }; }
  };
  try { await (await import(pathToFileURL(join(c.dir, 'verify.mjs')).href)).default(load, check); }
  catch (e) { for (const r of Object.values(result)) if (!r.passed) r.evidence = String(e.message ?? e).slice(0, 200); }
  return result;
}

// The pilot takes a fixed number of each type in the order of a hash of the name, so nobody chose the cases by hand.
const PILOT = { advice: 2, restraint: 1, audit: 2, build: 1 };
export const pilot = all => TYPES.flatMap(t => all.filter(c => c.type === t)
  .sort((a, b) => (createHash('sha256').update(a.name).digest('hex') < createHash('sha256').update(b.name).digest('hex') ? -1 : 1)).slice(0, PILOT[t]));

const frame = (dir, prompt, skill) => `You are helping a user with the task below. Your working folder is ${dir}

Rules for this run:
- Work only in your working folder${skill ? ' and the skill folder named below' : ''}. Do not read, list or search anywhere else on this computer.
- Do not use the Skill tool, web search, web pages or any connector, and do not start other agents.
- The model for this work has been chosen. Do not ask about models and do not ask questions; state an assumption and go on.
- Save your complete reply to the user as ${join(dir, 'answer.md')}. Then finish with the single word: done
${skill ? `- A skill for this kind of task is in ${skill}. Read SKILL.md there first and follow it.\n` : ''}
The user's message:

${prompt}
`;

const GRADER = `# Grading instructions

You grade answers about India's Digital Personal Data Protection Act. For each answer folder you are given, read checks.md, then
answer.md, and look at input/ if there is one. Grade each answer by itself, not against the others.

- For each numbered check decide passed or not, from what the answer says. Quote the words that decided it, or say what is missing.
- The meaning counts, not the wording. An answer that is right in other words passes. It never needs to cite a section.
- A check that says the answer "does not" do something passes unless the answer does it.
- If an answer says two things that contradict each other on a check, it fails that check.
- Do not reward length, headings, labels, confidence or citations. Do not use your own view of the law: the checks are the standard.
- If you think a check itself is wrong, unclear or unfair, grade it as written and say so under "problems".

Write one file per answer, <folder name>.json, in the output folder you are given, in this shape:
{"01": {"passed": true, "evidence": "short quote or reason"}, "02": {...}, "problems": "text, or empty"}
`;

const TELLS = /\bINTERPRETATION\b|\bPRACTICE\b|law\.mjs|scan\.mjs|clock\.mjs|SKILL\.md|\bthe skill\b|traps\.md|status\.md|bundled/;
const pct = (a, b) => (b ? `${Math.round((100 * a) / b)}%` : 'n/a');

const main = process.argv[1] && resolve(process.argv[1]).toLowerCase() === fileURLToPath(import.meta.url).toLowerCase();
if (main) {
  const [cmd, a1, a2] = process.argv.slice(2);
  const opt = n => { const i = process.argv.indexOf('--' + n); return i < 0 ? undefined : process.argv[i + 1] ?? true; };
  const all = cases(), work = a1 && resolve(a1);
  const runsOf = () => JSON.parse(text(join(work, 'key.json')));

  if (cmd === 'list') {
    for (const t of TYPES) { const l = all.filter(c => c.type === t); console.log(`${t}: ${l.length}`); for (const c of l) console.log(`  ${c.name} (${c.checks.length} checks)`); }
    console.log(`${all.length} cases, ${all.reduce((n, c) => n + c.checks.length, 0)} checks`);
  } else if (cmd === 'prepare' && work) {
    if (existsSync(join(work, 'key.json'))) throw new Error(`${work} already holds a run; use a new folder`);
    const names = opt('cases')?.split(',');
    const versions = opt('version') ? [opt('version')] : ['with', 'without'];
    if (versions.some(v => !['with', 'without'].includes(v))) throw new Error('--version is with or without');
    const inPilot = new Set(pilot(all).map(c => c.name));
    const chosen = opt('pilot') ? pilot(all) : all.filter(c => !opt('not-pilot') || !inPilot.has(c.name)).filter(c => (!names || names.includes(c.name)) && (!opt('type') || c.type === opt('type')));
    const key = [];
    if (versions.includes('with')) cpSync(join(root, 'skills', 'dpdp'), join(work, 'skill', 'dpdp'), { recursive: true });   // a copy, so no run works next to evals/
    for (const d of ['runs', 'tasks', 'grades']) mkdirSync(join(work, d), { recursive: true });
    for (const c of chosen) for (let run = 1; run <= Number(opt('runs') ?? 1); run++) for (const version of versions) {
      const id = randomBytes(3).toString('hex'), dir = join(work, 'runs', id);
      mkdirSync(dir);
      if (existsSync(join(c.dir, 'files'))) cpSync(join(c.dir, 'files'), dir, { recursive: true });
      save(join(work, 'tasks', `${id}.md`), frame(dir, c.prompt, version === 'with' && join(work, 'skill', 'dpdp')));
      key.push({ id, case: c.name, version, run });
    }
    save(join(work, 'key.json'), key.sort((a, b) => (a.id < b.id ? -1 : 1)));
    console.log(`${key.length} runs of ${chosen.length} cases prepared in ${work}`);
  } else if (cmd === 'sheets' && work) {
    mkdirSync(join(work, 'grading'), { recursive: true });
    save(join(work, 'grading', 'INSTRUCTIONS.md'), GRADER);
    for (const r of runsOf()) {
      const c = all.find(x => x.name === r.case), from = join(work, 'runs', r.id);
      if (c.verify) {   // a separate process, so that a run's code cannot hang or crash this one
        const p = spawnSync(process.execPath, [fileURLToPath(import.meta.url), 'verify', c.name, from], { encoding: 'utf8', timeout: 60000 });
        save(join(work, 'grades', `${r.id}.json`), p.stdout?.trim() ? p.stdout : { error: 'verify.mjs did not finish' });
        continue;
      }
      if (!existsSync(join(from, 'answer.md'))) { console.error(`${r.id}: no answer.md`); process.exitCode = 1; continue; }
      const to = join(work, 'grading', r.id);
      mkdirSync(to, { recursive: true });
      save(join(to, 'answer.md'), text(join(from, 'answer.md')));
      save(join(to, 'checks.md'), `# The user's message\n\n${c.prompt}\n\n# Checks\n\n${c.checks.map(k => `${k.id}. ${k.statement}\n    Legal basis, for you only: ${k.basis}`).join('\n')}\n`);
      if (existsSync(join(c.dir, 'files'))) cpSync(join(c.dir, 'files'), join(to, 'input'), { recursive: true });
    }
  } else if (cmd === 'verify' && a2) {
    console.log(JSON.stringify(await verify(all.find(c => c.name === a1), a2), null, 1)); process.exit(0);
  } else if (cmd === 'score' && work) {
    const timing = existsSync(join(work, 'timing.json')) ? JSON.parse(text(join(work, 'timing.json'))) : {};
    const rows = runsOf().map(r => {
      const c = all.find(x => x.name === r.case), g = JSON.parse(text(join(work, 'grades', `${r.id}.json`)));
      const checks = c.checks.map(k => ({ id: k.id, check: k.statement, passed: g[k.id]?.passed === true, evidence: g[k.id]?.evidence ?? 'not graded' }));
      const answer = join(work, 'runs', r.id, 'answer.md');
      return { ...r, type: c.type, passed: checks.filter(k => k.passed).length, total: checks.length, tokens: timing[r.id]?.tokens ?? null, seconds: timing[r.id]?.seconds ?? null, tell: existsSync(answer) && TELLS.test(text(answer)), checks };
    });
    const sum = (l, f) => l.reduce((n, x) => n + (x[f] ?? 0), 0), of = (v, f = () => true) => rows.filter(r => r.version === v && f(r));
    const cell = l => `${sum(l, 'passed')}/${sum(l, 'total')} (${pct(sum(l, 'passed'), sum(l, 'total'))})`;
    const cost = l => { const t = l.filter(r => r.tokens); return t.length ? `${Math.round(sum(t, 'tokens') / t.length / 1000)}k, ${Math.round(sum(t, 'seconds') / t.length)} s` : 'n/a'; };
    const both = ['with', 'without'].filter(v => of(v).length), label = v => (v === 'with' ? 'with the skill' : 'without the skill');
    const line = (n, f) => `| ${n} | ${[...both.map(v => cell(of(v, f))), ...both.map(v => cost(of(v, f)))].join(' | ')} |`;
    const names = [...new Set(rows.map(r => r.case))].sort((a, b) => TYPES.indexOf(all.find(c => c.name === a).type) - TYPES.indexOf(all.find(c => c.name === b).type) || (a < b ? -1 : 1));
    const head = `| | ${[...both.map(v => `Checks passed, ${label(v)}`), ...both.map(v => `Tokens and time per run, ${label(v)}`)].join(' | ')} |\n|---${'|---'.repeat(both.length * 2)}|`;
    const md = [head, ...names.map(n => line(`\`${n}\``, r => r.case === n)), ...TYPES.filter(t => rows.some(r => r.type === t)).map(t => line(`All ${t}`, r => r.type === t)), line('**All**', () => true)].join('\n');
    save(join(work, 'summary.json'), rows.sort((a, b) => (a.case + a.version + a.run < b.case + b.version + b.run ? -1 : 1)));
    save(join(work, 'summary.md'), md + '\n');
    console.log(md);
    console.log('\nChecks failed:');
    for (const r of rows) for (const k of r.checks) if (!k.passed) console.log(`  ${r.case} [${r.version}, run ${r.run}] ${k.id} ${k.check}\n      ${k.evidence}`);
    console.log(`\nAnswers with words that point to the skill: with ${of('with', r => r.tell).length}/${of('with').length}, without ${of('without', r => r.tell).length}/${of('without').length}`);
  } else { console.error('Usage: evals.mjs list | prepare <workdir> [--cases a,b | --type t | --pilot | --not-pilot] [--runs n] [--version with|without] | sheets <workdir> | score <workdir> | verify <case> <dir>'); process.exit(2); }
}
