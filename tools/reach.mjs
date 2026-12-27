#!/usr/bin/env node
// Maintainer tool: can this machine reach the official sites, and do the hashed PDFs still match?
// Run by .github/workflows/reach.yml to learn what a scheduled job on GitHub's servers can see.
//   node tools/reach.mjs
import { readFileSync, appendFileSync } from 'node:fs';
import { createHash } from 'node:crypto';

const src = JSON.parse(readFileSync(new URL('../skills/dpdp/references/sources.json', import.meta.url), 'utf8'));
const UA = 'Mozilla/5.0 (compatible; law-watch/1.0)';
const targets = [
  ...src.documents.map(d => ({ what: d.title, url: d.url, sha256: d.sha256 })),
  ...src.documents.filter(d => d.egazette).map(d => ({ what: `e-Gazette copy: ${d.title}`, url: d.egazette })),
  { what: 'Board: home page', url: 'https://dpbi.gov.in/' },
  { what: 'Board: Act and Rules list', url: 'https://dpbi.gov.in/resource-category/dpdp-act-rules/' },
  { what: 'Board: notifications list', url: 'https://dpbi.gov.in/resource-category/notifications-other-documents/' },
  { what: 'Board: site data feed', url: 'https://dpbi.gov.in/wp-json/wp/v2/types' },
  { what: 'Ministry: documents page', url: 'https://www.meity.gov.in/documents/act-and-policies' },
  { what: 'e-Gazette: home page', url: 'https://egazette.gov.in/' },
  { what: 'Press Information Bureau: home page', url: 'https://www.pib.gov.in/' },
];

async function probe(t) {
  const started = Date.now();
  try {
    const res = await fetch(t.url, { headers: { 'user-agent': UA }, redirect: 'follow', signal: AbortSignal.timeout(45_000) });
    const body = Buffer.from(await res.arrayBuffer());
    const hash = t.sha256 ? (createHash('sha256').update(body).digest('hex') === t.sha256 ? 'same' : 'CHANGED') : '';
    return { ...t, ok: res.ok, status: res.status, bytes: body.length, hash, ms: Date.now() - started };
  } catch (e) {
    return { ...t, ok: false, status: e.cause?.code || e.name, bytes: 0, hash: '', ms: Date.now() - started };
  }
}

const rows = [];
for (const t of targets) rows.push(await probe(t)); // one at a time: these are small public sites
const host = u => new URL(u).host;
const md = [
  '# Reachability of official sources', '',
  `${rows.filter(r => r.ok).length} of ${rows.length} reached.`, '',
  '| Source | Host | Result | Bytes | Hash | Seconds |', '|---|---|---|---|---|---|',
  ...rows.map(r => `| ${r.what} | ${host(r.url)} | ${r.ok ? 'ok' : 'FAILED'} ${r.status} | ${r.bytes} | ${r.hash} | ${(r.ms / 1000).toFixed(1)} |`),
].join('\n');
console.log(md);
if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, md + '\n');
