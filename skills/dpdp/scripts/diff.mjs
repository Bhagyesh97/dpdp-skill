#!/usr/bin/env node
// Says what a change adds: new personal data, third parties and leads. No network, no dependencies; runs only git,
// and only for --base. Like scan.mjs, it never prints a matched value and every result is a LEAD to confirm.
//   node diff.mjs [dir] --base <git ref> [--format md|json|github] [--fail-on high|medium|low]
//   node diff.mjs --from base.json --to head.json [--format ...] [--fail-on ...]      (files from scan.mjs --format json)
import { execFileSync } from 'node:child_process';
import { readFileSync, existsSync, lstatSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, basename } from 'node:path';
import { scan, DATA } from './scan.mjs';

export function compare(base, head) {
  const added = key => Object.entries(head[key]).filter(([k]) => !Object.hasOwn(base[key], k));
  const byFp = r => { const m = new Map(); for (const f of r.findings) if (f.file) (m.get(f.fp) ?? m.set(f.fp, []).get(f.fp)).push(f); return m; };
  // Multiset by fingerprint, so a moved or renamed line is not new. Which copy is "the new one": a file the base did not have it in first, then the last in the file.
  const was = byFp(base), now = byFp(head), fresh = new Set();
  for (const [fp, list] of now) {
    const old = was.get(fp) || [], files = new Set(old.map(f => f.file)), n = Math.max(0, list.length - old.length);
    [...list].sort((a, b) => files.has(a.file) - files.has(b.file) || b.line - a.line).slice(0, n).forEach(f => fresh.add(f));
  }
  const newData = added('inventory').map(([name, files]) => ({ name, highRisk: !!DATA[name]?.[1], files }));
  const newVendors = added('vendors').map(([name, files]) => ({ name, files }));
  const newLeads = head.findings.filter(f => fresh.has(f));
  const newGaps = head.findings.filter(f => !f.file && !base.findings.some(b => !b.file && b.id === f.id));
  const fixed = [...was].reduce((sum, [fp, list]) => sum + Math.max(0, list.length - (now.get(fp)?.length || 0)), 0);
  return { newData, newVendors, newLeads, newGaps, fixed, empty: !(newData.length || newVendors.length || newLeads.length || newGaps.length) };
}

function toMd(d) {
  if (d.empty) return 'No new personal data, vendors or leads in this change.' + (d.fixed ? ` ${d.fixed} earlier lead(s) no longer appear.` : '');
  const o = ['## DPDP check: what this change adds', '', 'A lead is a pattern match to confirm, not a violation.'];
  // File names come from untrusted pull requests: a code span stops @mentions, links and HTML from rendering in a comment.
  const path = f => '`' + f.replace(/[\r\n]+/g, ' ').replace(/`/g, "'") + '`', cell = f => path(f).replace(/\|/g, '\\|');
  const list = v => v.slice(0, 3).map(path).join(', ') + (v.length > 3 ? ` (+${v.length - 3} more)` : '');
  if (d.newData.length) o.push('', '### New kinds of personal data', '', ...d.newData.map(x => `- ${x.name}${x.highRisk ? ' **(high risk)**' : ''}: ${list(x.files)}`), '',
    'For each of these:', '',
    '- [ ] Is it named in the notice, with its purpose? (s.5(1), r.3(a), r.3(b))',
    '- [ ] Is there consent, or a listed legitimate use, for it? (s.6(1), s.7(a) to (i))',
    '- [ ] When is it erased? (s.8(7), s.12(3))',
    '- [ ] Is it added to the data map? (good practice; it feeds the access summary, s.11(1))');
  if (d.newVendors.length) o.push('', '### New third parties', '', ...d.newVendors.map(x => `- ${x.name}: ${list(x.files)}`), '',
    'For each of these:', '',
    '- [ ] Is there a valid contract with it as your processor? (s.8(2), r.6(1)(f))',
    '- [ ] You remain responsible for what it does with the data (s.8(1))',
    '- [ ] Where does the data go? Check any transfer outside India (s.16, r.15)', '',
    'Each has a [fact sheet](https://github.com/Bhagyesh97/dpdp-skill/blob/main/skills/dpdp/references/vendors.md): regions, how to delete or export one person, and where its contract is.');
  if (d.newLeads.length) o.push('', '### New leads', '', '| Severity | ID | Where | What | Law | Fix |', '|---|---|---|---|---|---|',
    ...d.newLeads.map(f => `| ${f.severity} | ${f.id} | ${cell(f.file)} line ${f.line} | ${f.title}${f.test ? ' (test file)' : ''} | ${f.cite} | ${f.fix} |`));
  if (d.newGaps.length) o.push('', '### Not found in this code', '', 'It may live in another repository or with a vendor.', '', ...d.newGaps.map(f => `- ${f.title} (${f.cite})`));
  if (d.fixed > 0) o.push('', `${d.fixed} earlier lead(s) no longer appear.`);
  o.push('', 'Fix these with the free [dpdp skill](https://github.com/Bhagyesh97/dpdp-skill): ask your coding agent to "run a DPDP audit on this change".');
  return o.join('\n');
}

// GitHub workflow commands. File names come from untrusted pull requests, so everything is escaped.
function toGithub(d) {
  const msg = s => String(s).replace(/%/g, '%25').replace(/\r/g, '%0D').replace(/\n/g, '%0A');
  const prop = s => msg(s).replace(/:/g, '%3A').replace(/,/g, '%2C');
  const lines = (kind, list) => list.slice(0, 10).map(f => `::${kind} file=${prop(f.file)},line=${prop(f.line)},title=${prop(`${f.id} ${f.title}`)}::${msg(`${f.fix} (${f.cite})`)}`);
  return [...lines('warning', d.newLeads.filter(f => f.severity !== 'low')), ...lines('notice', d.newLeads.filter(f => f.severity === 'low'))].join('\n');
}

// Scans dir as it is now, and the same sub-path of ref in a temporary worktree that is always removed.
function scanAgainst(dir, ref) {
  // Hooks are off: core.hooksPath may point inside the work tree, which a pull request controls.
  const git = (...args) => execFileSync('git', ['-C', dir, '-c', 'core.hooksPath=/dev/null', ...args], { encoding: 'utf8', stdio: 'pipe' }).replace(/\r?\n$/, '');
  const prefix = git('rev-parse', '--show-prefix'); // dir relative to the repo top, as git itself resolves it
  const commit = git('rev-parse', '--verify', '--end-of-options', `${ref}^{commit}`);
  const tmp = mkdtempSync(join(tmpdir(), 'dpdp-base-'));
  try {
    git('worktree', 'add', '--detach', tmp, commit);
    const old = join(tmp, prefix);
    const base = existsSync(old) && lstatSync(old).isDirectory() ? scan(old) : { inventory: {}, vendors: {}, findings: [] };
    return [base, scan(dir)];
  } finally {
    try { git('worktree', 'remove', '--force', tmp); } catch { /* it was never added */ }
    rmSync(tmp, { recursive: true, force: true });
  }
}

if (process.argv[1] && basename(process.argv[1]) === 'diff.mjs') {
  const usage = 'Usage: diff.mjs [dir] --base <git ref> | --from base.json --to head.json  [--format md|json|github] [--fail-on high|medium|low]';
  const a = process.argv.slice(2), opt = n => { const i = a.indexOf('--' + n); return i < 0 ? undefined : a.splice(i, 2)[1] ?? ''; };
  const ref = opt('base'), from = opt('from'), to = opt('to'), format = opt('format') ?? 'md', failOn = opt('fail-on');
  const levels = ['high', 'medium', 'low'];
  const modeOk = ref !== undefined ? ref && from === undefined && to === undefined && a.length <= 1 : from && to && !a.length;
  if (!modeOk || a.some(x => x.startsWith('-')) || !['md', 'json', 'github'].includes(format) || failOn !== undefined && !levels.includes(failOn)) { console.error(usage); process.exit(2); }
  try {
    const [base, head] = ref ? scanAgainst(a[0] || '.', ref) : [from, to].map(f => JSON.parse(readFileSync(f, 'utf8')));
    const d = compare(base, head);
    const out = format === 'json' ? JSON.stringify(d, null, 2) : format === 'md' ? toMd(d) : toGithub(d);
    if (out) console.log(out);
    // Only leads on lines of this change can fail a build; whole-repo gaps are information.
    if (failOn && d.newLeads.some(f => levels.indexOf(f.severity) <= levels.indexOf(failOn))) process.exitCode = 1;
  } catch (e) {
    console.error(`diff.mjs: ${String(e.stderr || e.message).trim().split(/\r?\n/).filter(Boolean).at(-1)}`);
    process.exitCode = 2;
  }
}
