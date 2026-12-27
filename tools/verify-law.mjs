#!/usr/bin/env node
// Maintainer check: compares the generated law files with an uncropped extraction of the gazette PDFs, word by word.
// Prints words that appear more often in our text than in the PDF (invented) and PDF words we do not have (dropped).
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const words = s => s.toLowerCase().replace(/[“”"‘’'`]/g, '').split(/[^\p{L}\p{N}]+/u).filter(Boolean);
const bag = w => w.reduce((m, x) => m.set(x, (m.get(x) || 0) + 1), new Map());
for (const [pdf, f, l, md] of [['dpdp-act-2023.pdf', 1, 21, 'law-act.md'], ['dpdp-rules-2025-gsr846.pdf', 24, 41, 'law-rules.md']]) {
  const raw = bag(words(execFileSync('pdftotext', ['-f', f, '-l', l, '-layout', '-enc', 'UTF-8', join(root, 'sources', pdf), '-'].map(String), { encoding: 'utf8', maxBuffer: 1e8 })));
  const ours = bag(words(readFileSync(join(root, 'skills/dpdp/references', md), 'utf8').split(/\r?\n/).filter(x => x.startsWith('[')).map(x => x.replace(/^\[[^\]]*\]/, '')).join(' ')));
  const diff = (a, b) => [...a].map(([w, n]) => [w, n - (b.get(w) || 0)]).filter(x => x[1] > 0).map(([w, n]) => n > 1 ? `${w}x${n}` : w);
  console.log(`== ${md}\ninvented: ${diff(ours, raw).join(' ') || 'none'}\ndropped: ${diff(raw, ours).join(' ')}`);
}
