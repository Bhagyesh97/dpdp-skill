#!/usr/bin/env node
// Look up and verify citations against the bundled gazette text. No dependencies, no network.
//   node law.mjs show "s.8(5)" "r.7"     print the provision(s), with children
//   node law.mjs search "seventy-two"    find provisions containing a phrase
//   node law.mjs check report.md ...     fail if a cited provision does not exist or a quote is not verbatim
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const refs = join(dirname(fileURLToPath(import.meta.url)), '../references');
export const law = new Map();
for (const f of ['law-act.md', 'law-rules.md'])
  for (const line of readFileSync(join(refs, f), 'utf8').split(/\r?\n/)) {
    const m = line.match(/^\[([^\]]+)\]\s*(.*)$/);
    if (m) law.set(m[1], m[2]);
  }

// "Section 8 (5)", "sec. 8(5)", "§8(5)", "Rule 7(2)" -> "s.8(5)", "r.7(2)"
export const normalise = c => c.trim().replace(/^(sections?|sec\.?|ss?\.?|§)\s*(?=\d)/i, 's.').replace(/^(rules?|rr?\.?)\s*(?=\d)/i, 'r.').replace(/\s+(?=\()/g, '');
const isChild = (k, c) => k === c || k.startsWith(c + '(') || k.startsWith(c + ' ');
export const exists = c => [...law.keys()].some(k => isChild(k, c));
export const show = c => [...law].filter(([k]) => isChild(k, c));

const squash = s => s.replace(/[“”]/g, '"').replace(/[‘’]/g, "'").replace(/[*_`]/g, '').replace(/\s+/g, ' ').trim().toLowerCase();

// Other statutes use the same "section N" form; skip a citation when one is named right after or before it.
const OTHER = /\b(IT Act|Information Technology|SPDI|GDPR|CERT-In|Companies Act|Contract Act|RTI|Right to Information|Consumer Protection|PMLA|Income|Aadhaar Act|Telecom|TRAI|GST|Labour|Evidence|BSA|CGST|Art\.|Article)\b/i;
const CITE = /(?<![\w.])(?:(?:sections?|sec\.|ss?\.|§)\s*|(?:rules?|r\.)\s*)\d{1,3}(?:\s?\((?:\d{1,2}|[a-z]{1,4}|[A-Z])\))*/gi;

export function check(text) {
  const bad = []; let cites = 0, quotes = 0;
  text.split(/\r?\n/).forEach((line, i) => {
    for (const m of line.matchAll(CITE)) {
      if (OTHER.test(line.slice(Math.max(0, m.index - 45), m.index + m[0].length + 45))) continue;
      cites++; const c = normalise(m[0]);
      if (!exists(c)) bad.push({ line: i + 1, problem: `no such provision: ${m[0].trim()}` });
    }
    // A quotation is statutory when a citation introduces it (s.8(5): "...") or directly follows it ("..." (s.8(5))).
    for (const q of line.matchAll(/["“]([^"“”]*)["”]/g)) {
      if (q[1].length < 20) continue;
      const before = [...line.slice(0, q.index).matchAll(CITE)].at(-1), rest = line.slice(q.index + q[0].length);
      const gap = before && line.slice(before.index + before[0].length, q.index);
      const after = rest.match(new RegExp('^[\\s.,;]*[(\\[]?\\s*(' + CITE.source + ')', 'i'));
      const c = after ? after[1] : before && /^\s*(says|requires|provides|states|reads|defines|:|,|-|—|\()?[\s:,]*$/i.test(gap) ? before[0] : null;
      if (!c || OTHER.test(line.slice(Math.max(0, q.index - 60), q.index)) || !exists(normalise(c))) continue;
      quotes++;
      const text = squash(show(normalise(c)).map(([, t]) => t).join(' '));
      const parts = squash(q[1]).split(/\s*(?:\.\.\.|…|\[[^\]]*\])\s*/).map(p => p.replace(/[.,;:]+$/, '')).filter(Boolean);
      if (!parts.every(p => text.includes(p))) bad.push({ line: i + 1, problem: `quote is not the text of ${normalise(c)}: "${q[1].slice(0, 80)}"` });
    }
  });
  return { bad, cites, quotes };
}

if (process.argv[1] && fileURLToPath(import.meta.url).toLowerCase() === process.argv[1].replace(/\//g, process.platform === 'win32' ? '\\' : '/').toLowerCase()) {
  const [cmd, ...args] = process.argv.slice(2);
  if (cmd === 'show' && args.length) {
    for (const a of args) { const r = show(normalise(a)); if (!r.length) { console.error(`No such provision: ${a}`); process.exitCode = 1; } for (const [k, t] of r) console.log(`[${k}] ${t}`); }
  } else if (cmd === 'search' && args.length) {
    const q = squash(args.join(' ')); let n = 0;
    for (const [k, t] of law) if (squash(t).includes(q)) { console.log(`[${k}] ${t}`); n++; }
    if (!n) { console.error('No match'); process.exitCode = 1; }
  } else if (cmd === 'check' && args.length) {
    for (const f of args) {
      const { bad, cites, quotes } = check(readFileSync(f, 'utf8'));
      for (const b of bad) console.log(`${f}:${b.line}: ${b.problem}`);
      console.log(`${f}: ${cites} citations, ${quotes} statutory quotes, ${bad.length} problem(s)`);
      if (bad.length) process.exitCode = 1;
    }
    console.log('Note: this proves the provision exists, not that it supports the claim. Read it.');
  } else { console.error('Usage: law.mjs show <cite...> | search <phrase> | check <file...>'); process.exitCode = 2; }
}
