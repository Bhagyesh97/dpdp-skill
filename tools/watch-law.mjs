#!/usr/bin/env node
// Maintainer tool: the law watcher. Checks official sources and opens a GitHub issue when something changes.
//   node tools/watch-law.mjs [--dry-run] [--baseline] [--state <path>] [--today YYYY-MM-DD]
// Without --dry-run or --baseline it needs GITHUB_TOKEN and GITHUB_REPOSITORY.
import { readFileSync, writeFileSync, appendFileSync, mkdirSync, existsSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { basename, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';

const UA = 'Mozilla/5.0 (compatible; law-watch/1.0)';
const PIB = 'https://www.pib.gov.in/allRel.aspx?reg=3&lang=1';
const MINISTRY = '1323'; // Electronics & IT
const RELEVANT = /personal data|DPDP|data protection|data fiduciar|consent manager/i;
const LABEL = 'law-watch';
const FOOTER = 'Opened automatically by the law watcher. It reports that something changed, not what it means.';
const TIMEOUT = 45_000;
const KEEP = 500;

const ENTITIES = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ' };
const decode = s => s.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (all, e) => {
  if (e[0] !== '#') return ENTITIES[e.toLowerCase()] ?? all;
  const n = /^#x/i.test(e) ? parseInt(e.slice(2), 16) : Number(e.slice(1));
  return n <= 0x10ffff ? String.fromCodePoint(n) : all;
});

export function formFields(html) {
  const fields = {};
  for (const [tag] of html.matchAll(/<input\b[^>]*>/gi)) {
    const attr = name => tag.match(new RegExp(`\\s${name}="([^"]*)"`, 'i'))?.[1];
    if (attr('type')?.toLowerCase() === 'hidden' && attr('name')) fields[attr('name')] = decode(attr('value') ?? '');
  }
  return fields;
}

export function parseReleases(html) {
  // The title may hold a bare apostrophe, so it ends at "' href=", not at the next quote.
  const link = /<a\s+title='((?:(?!<a\s)[\s\S])*?)'\s+href='\/PressReleaseDetail\.aspx\?PRID=(\d+)'/g;
  return [...html.matchAll(link)].map(m => ({ id: m[2], title: decode(m[1]).replace(/\s+/g, ' ').trim() }));
}

export const isRelevant = title => RELEVANT.test(title);

export function months(today) {
  const [year, month] = today.split('-').map(Number);
  return [month === 1 ? [12, year - 1] : [month - 1, year], [month, year]];
}

const why = e => e.cause?.code || (e.name === 'TimeoutError' ? 'timed out' : e.message);

async function get(fetch, url, init = {}) {
  const res = await fetch(url, { ...init, headers: { 'user-agent': UA, ...init.headers }, redirect: 'follow', signal: AbortSignal.timeout(TIMEOUT) });
  if (res.status !== 200) throw new Error(`HTTP ${res.status}`);
  return res;
}

async function checkDocument(fetch, doc) {
  const body = Buffer.from(await (await get(fetch, doc.url)).arrayBuffer());
  // A block or error page served with status 200 is not a changed law.
  if (body.subarray(0, 5).toString() !== '%PDF-') throw new Error('the response is not a PDF');
  return createHash('sha256').update(body).digest('hex');
}

async function pibMonth(fetch, [month, year]) {
  const first = await get(fetch, PIB);
  const cookie = (first.headers.getSetCookie?.() ?? []).map(c => c.split(';')[0]).join('; ');
  const form = new URLSearchParams(formFields(await first.text()));
  const set = {
    __EVENTTARGET: 'ctl00$ContentPlaceHolder1$ddlday',
    'ctl00$Bar1$ddlregion': '3',
    'ctl00$Bar1$ddlLang': '1',
    'ctl00$ContentPlaceHolder1$ddlMinistry': MINISTRY,
    'ctl00$ContentPlaceHolder1$ddlday': '0',
    'ctl00$ContentPlaceHolder1$ddlMonth': String(month),
    'ctl00$ContentPlaceHolder1$ddlYear': String(year),
  };
  for (const [k, v] of Object.entries(set)) form.set(k, v);
  const res = await get(fetch, PIB, { method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded', cookie, referer: PIB }, body: form.toString() });
  const html = await res.text();
  if (!html.includes(`<option selected="selected" value="${MINISTRY}">`)) throw new Error('the page did not select the ministry (layout changed or request blocked)');
  return parseReleases(html);
}

const issue = (key, title, lines) => ({ key, title, body: [...lines, '', `<!-- law-watch:${key} -->`, FOOTER].join('\n') });

const changedIssue = (doc, hash) => issue(`changed:${doc.file}:${hash.slice(0, 12)}`, `Law watch: ${doc.title} has changed`, [
  'An official PDF no longer matches the recorded hash.', '',
  `- URL: ${doc.url}`,
  `- Old SHA-256: \`${doc.sha256}\``,
  `- New SHA-256: \`${hash}\``, '',
  `What to do: download it and compare it with the copy in \`${doc.file}\`. If the law text changed, run \`tools/build-law.mjs\` and \`tools/verify-law.mjs\`, update \`sources.json\` and \`references/status.md\`, and release.`,
]);

const releaseIssue = ({ id, title }) => issue(`pib:${id}`, `Law watch: press release "${title.length > 120 ? title.slice(0, 119) + '…' : title}"`, [
  `https://www.pib.gov.in/PressReleaseDetail.aspx?PRID=${id}`, '',
  'What to do: read it. If it announces a notification, order, amendment, date or Board appointment, find the gazette PDF and update the skill. Otherwise close this issue.',
]);

const blindIssue = (host, fails, error) => issue(`blind:${host}`, `Law watch cannot reach ${host}`, [
  `The last ${fails} runs in a row failed to read \`${host}\`.`, '',
  `Last error: \`${error}\``, '',
  'Nothing from this source is being checked until this is fixed.',
]);

async function github(fetch, { token, repo }, path, body) {
  const res = await fetch(`https://api.github.com/repos/${repo}/issues${path}`, {
    method: body ? 'POST' : 'GET',
    headers: { authorization: `Bearer ${token}`, accept: 'application/vnd.github+json', 'x-github-api-version': '2022-11-28', 'user-agent': 'law-watch', ...(body && { 'content-type': 'application/json' }) },
    body: body && JSON.stringify(body),
    signal: AbortSignal.timeout(TIMEOUT),
  });
  if (!res.ok) throw new Error(`GitHub ${res.status}: ${(await res.text()).slice(0, 300)}`);
  return res.json();
}

async function markers(fetch, auth) {
  const all = new Set(), open = new Set();
  for (let page = 1; page <= 3; page++) {
    const list = await github(fetch, auth, `?labels=${LABEL}&state=all&per_page=100&page=${page}`);
    for (const i of list) for (const m of (i.body ?? '').matchAll(/<!-- law-watch:(.+?) -->/g)) {
      all.add(m[1]);
      if (i.state === 'open') open.add(m[1]);
    }
    if (list.length < 100) break;
  }
  return { all, open };
}

export async function run({ fetch, today, state = {}, sources, mode = 'run', token, repo }) {
  const rows = [], findings = [], errors = [], counts = [];
  const hostErrors = new Map(); // host -> last error, or null when every request succeeded
  const note = (what, host, result, error) => {
    rows.push({ what, host, result });
    hostErrors.set(host, error ?? hostErrors.get(host) ?? null);
  };

  for (const doc of sources.documents) { // one at a time: these are small public sites
    const host = new URL(doc.url).host;
    try {
      const hash = await checkDocument(fetch, doc);
      note(doc.title, host, hash === doc.sha256 ? 'same' : 'CHANGED');
      if (hash !== doc.sha256) findings.push(changedIssue(doc, hash));
    } catch (e) {
      note(doc.title, host, `unreachable: ${why(e)}`, why(e));
    }
  }

  const pibHost = new URL(PIB).host, releases = new Map();
  let read = 0, answered = 0;
  for (const [month, year] of months(today)) {
    const label = `${year}-${String(month).padStart(2, '0')}`, what = `Press releases, Ministry of Electronics & IT, ${label}`;
    try {
      const list = await pibMonth(fetch, [month, year]);
      answered++;
      read += list.length;
      for (const r of list) if (isRelevant(r.title)) releases.set(r.id, r);
      counts.push(`- ${label}: ${list.length} read, ${list.filter(r => isRelevant(r.title)).length} relevant`);
      note(what, pibHost, 'ok');
    } catch (e) {
      counts.push(`- ${label}: not read`);
      note(what, pibHost, `unreachable: ${why(e)}`, why(e));
    }
  }
  // This ministry publishes every week, so two empty months mean the list can no longer be parsed.
  if (answered === 2 && read === 0) note('Press release list', pibHost, 'unreachable: no releases in either month', 'no releases in either month (layout changed?)');
  for (const r of releases.values()) findings.push(releaseIssue(r));

  const hosts = { ...state.hosts };
  for (const [host, error] of hostErrors) {
    const before = hosts[host] ?? { last_ok: null, fails: 0 };
    // A failure counts once a day, so re-running by hand on a bad day does not look like two bad weeks.
    const again = state.last_run === today && before.fails > 0;
    hosts[host] = error === null ? { last_ok: today, fails: 0 } : { last_ok: before.last_ok, fails: before.fails + (again ? 0 : 1) };
    if (error !== null && hosts[host].fails >= 2) findings.push(blindIssue(host, hosts[host].fails, error));
  }

  const seen = new Set(state.seen ?? []);
  const remember = f => { if (!f.key.startsWith('blind:')) seen.add(f.key); };
  let known = null;
  if (mode === 'run' && findings.length) {
    try { known = await markers(fetch, { token, repo }); }
    catch (e) { errors.push(`Could not list issues, so none were opened. ${why(e)}`); }
  }
  for (const f of findings) {
    const blind = f.key.startsWith('blind:');
    if (!blind && seen.has(f.key)) f.action = 'already reported';
    else if (mode === 'dry-run') f.action = 'would open';
    else if (mode === 'baseline') { f.action = blind ? 'not opened (baseline)' : 'marked as seen (baseline)'; remember(f); }
    else if (!known) f.action = 'not opened: GitHub issue list failed';
    else if ((blind ? known.open : known.all).has(f.key)) { f.action = 'already reported'; remember(f); }
    else {
      try {
        const made = await github(fetch, { token, repo }, '', { title: f.title, body: f.body, labels: [LABEL] });
        f.action = `opened #${made.number}`;
        remember(f);
      } catch (e) {
        f.action = 'FAILED to open';
        errors.push(`Could not create the issue for ${f.key}. ${why(e)}`);
      }
    }
  }

  const allOk = [...hostErrors.values()].every(e => e === null);
  const next = mode === 'dry-run' ? state : { last_run: today, last_ok: allOk ? today : state.last_ok ?? null, hosts, seen: [...seen].slice(-KEEP) };
  const cell = s => String(s).replace(/\|/g, '\\|').replace(/\s+/g, ' ');
  const report = [
    `# Law watch, ${today}${mode === 'run' ? '' : ` (${mode})`}`, '',
    '| Source | Host | Result |', '|---|---|---|',
    ...rows.map(r => `| ${cell(r.what)} | ${r.host} | ${cell(r.result)} |`), '',
    '## Press releases', '', ...counts, '',
    '## Findings', '',
    ...(findings.length ? findings.map(f => `- ${f.title} (\`${f.key}\`): ${f.action}`) : ['None.']),
    ...(errors.length ? ['', '## Errors', '', ...errors.map(e => `- ${e.replace(/\s+/g, ' ')}`)] : []),
  ].join('\n');
  return { report, state: next, findings, errors, failed: errors.length > 0 };
}

async function main() {
  const { values: args } = parseArgs({ options: { 'dry-run': { type: 'boolean' }, baseline: { type: 'boolean' }, state: { type: 'string' }, today: { type: 'string' } } });
  const mode = args['dry-run'] ? 'dry-run' : args.baseline ? 'baseline' : 'run';
  const today = args.today ?? new Date().toISOString().slice(0, 10);
  if (!/^\d{4}-(0[1-9]|1[0-2])-\d{2}$/.test(today)) throw new Error('--today must be YYYY-MM-DD');
  const { GITHUB_TOKEN: token, GITHUB_REPOSITORY: repo, GITHUB_STEP_SUMMARY: summary } = process.env;
  if (mode === 'run' && !(token && repo)) throw new Error('set GITHUB_TOKEN and GITHUB_REPOSITORY, or use --dry-run or --baseline');
  const path = args.state ?? fileURLToPath(new URL('../docs/law-watch.json', import.meta.url));
  const state = existsSync(path) ? JSON.parse(readFileSync(path, 'utf8')) : {};
  const sources = JSON.parse(readFileSync(new URL('../skills/dpdp/references/sources.json', import.meta.url), 'utf8'));

  const result = await run({ fetch, today, state, sources, mode, token, repo });
  console.log(result.report);
  if (summary) appendFileSync(summary, result.report + '\n');
  for (const e of result.errors) console.error(e);
  if (mode !== 'dry-run') {
    mkdirSync(dirname(path), { recursive: true });
    writeFileSync(path, JSON.stringify(result.state, null, 2) + '\n');
  }
  if (result.failed) process.exitCode = 1;
}

if (process.argv[1] && basename(process.argv[1]) === 'watch-law.mjs') {
  main().catch(e => {
    console.error(`watch-law: ${e.message}`);
    process.exitCode = 2;
  });
}
