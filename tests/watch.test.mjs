import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { formFields, parseReleases, isRelevant, months, run } from '../tools/watch-law.mjs';

const sha = s => createHash('sha256').update(s).digest('hex');
const A = 'https://www.meity.gov.in/a.pdf', B = 'https://www.meity.gov.in/b.pdf';
const sources = { documents: [
  { title: 'Act', file: 'sources/a.pdf', url: A, sha256: sha('%PDF-a') },
  { title: 'Rules', file: 'sources/b.pdf', url: B, sha256: sha('%PDF-b') },
] };
const anchor = (id, title) => `<li><a title='${title}' href='/PressReleaseDetail.aspx?PRID=${id}' target='_blank'>x</a></li>`;
const listPage = anchor(1, 'DPDP Rules &amp; the Board') + anchor(2, 'Draft Data Protection framework') + anchor(3, 'Semiconductor plant approved');
const selected = '<option selected="selected" value="1323">Ministry of Electronics &amp; IT</option>';

// A fake of the two government sites and the GitHub issues API. Records every request.
function fake({ pdfs = {}, releases = listPage, ministry = selected, issues = [], createStatus = 201 } = {}) {
  const calls = [];
  const fetch = async (url, init = {}) => {
    const method = init.method ?? 'GET';
    calls.push({ url, method, init });
    if (url.startsWith('https://api.github.com/')) {
      if (method === 'GET') return new Response(JSON.stringify(issues));
      return new Response(JSON.stringify(createStatus === 201 ? { number: 7 } : { message: 'Forbidden' }), { status: createStatus });
    }
    if (url === A) return new Response(pdfs[A] ?? '%PDF-a');
    if (url === B) return new Response(pdfs[B] ?? '%PDF-b');
    if (method === 'GET') return new Response('<input type="hidden" name="__VIEWSTATE" id="__VIEWSTATE" value="abc" />');
    return new Response(ministry + releases);
  };
  const github = () => calls.filter(c => c.url.startsWith('https://api.github.com/'));
  const created = () => github().filter(c => c.method === 'POST').map(c => JSON.parse(c.init.body));
  return { fetch, calls, github, created };
}
const go = (f, extra = {}) => run({ fetch: f.fetch, today: '2026-12-27', state: {}, sources, token: 't', repo: 'o/r', ...extra });

test('watcher: months roll back over the year', () => {
  assert.deepEqual(months('2027-01-05'), [[12, 2026], [1, 2027]]);
  assert.deepEqual(months('2026-12-27'), [[11, 2026], [12, 2026]]);
});
test('watcher: parsing the press release page', () => {
  const html = anchor(10, 'Meity&#39;s Data &amp; AI note') + anchor(11, "Government's plan") + "<a title='Home' href='/x'>x</a>" + anchor(12, 'Last');
  assert.deepEqual(parseReleases(html), [{ id: '10', title: "Meity's Data & AI note" }, { id: '11', title: "Government's plan" }, { id: '12', title: 'Last' }]);
  assert.deepEqual(formFields('<input type="hidden" name="__X" id="__X" value="a&amp;b" /><input type="text" name="q" value="no" />'), { __X: 'a&b' });
});
test('watcher: relevance', () => {
  for (const t of ['DPDP Rules notified', 'Digital Personal Data Protection', 'Duties of a Data Fiduciary', 'Consent Managers to register']) assert.ok(isRelevant(t), t);
  for (const t of ['Semiconductor plant approved', 'Data centre policy', 'Consent of the Parliament']) assert.ok(!isRelevant(t), t);
});
test('watcher: opens issues for a changed PDF and a new release', async () => {
  const f = fake({ pdfs: { [B]: '%PDF-new' } });
  const r = await go(f, { state: { seen: ['pib:2'] } });
  const key = `changed:sources/b.pdf:${sha('%PDF-new').slice(0, 12)}`;
  assert.deepEqual(r.findings.map(x => [x.key, x.action]), [[key, 'opened #7'], ['pib:1', 'opened #7'], ['pib:2', 'already reported']]);
  const made = f.created();
  assert.equal(made.length, 2);
  assert.equal(made[1].title, 'Law watch: press release "DPDP Rules & the Board"');
  assert.deepEqual(made[1].labels, ['law-watch']);
  assert.match(made[1].body, /<!-- law-watch:pib:1 -->/);
  assert.match(made[1].body, /PressReleaseDetail\.aspx\?PRID=1\n/);
  assert.match(made[0].body, new RegExp(sha('%PDF-new')));
  assert.ok(r.state.seen.includes('pib:1') && r.state.seen.includes(key));
  assert.equal(r.state.last_ok, '2026-12-27');
  assert.equal(r.failed, false);
  for (const c of f.calls.filter(c => !c.url.includes('github'))) assert.equal(c.init.headers['user-agent'], 'Mozilla/5.0 (compatible; law-watch/1.0)');
  const form = new URLSearchParams(f.calls.find(c => c.method === 'POST' && c.url.includes('pib')).init.body);
  assert.equal(form.get('__VIEWSTATE'), 'abc');
  assert.equal(form.get('ctl00$ContentPlaceHolder1$ddlMinistry'), '1323');
  assert.equal(form.get('ctl00$ContentPlaceHolder1$ddlMonth'), '11');
});
test('watcher: an existing issue with the marker is not repeated', async () => {
  const f = fake({ releases: anchor(1, 'DPDP Rules'), issues: [{ state: 'closed', body: 'x\n<!-- law-watch:pib:1 -->' }] });
  const r = await go(f);
  assert.equal(f.created().length, 0);
  assert.deepEqual(r.state.seen, ['pib:1']);
});
test('watcher: an unreachable source is reported after two runs', async () => {
  const broken = () => fake({ ministry: '' });
  const first = await go(broken());
  assert.deepEqual(first.findings, []);
  assert.equal(first.state.hosts['www.pib.gov.in'].fails, 1);
  assert.equal(first.state.hosts['www.meity.gov.in'].fails, 0);
  assert.equal(first.state.last_ok, null);
  const sameDay = await go(broken(), { state: first.state });   // a re-run on the same day is not a second failure
  assert.deepEqual(sameDay.findings, []);
  assert.equal(sameDay.state.hosts['www.pib.gov.in'].fails, 1);
  const f = broken();
  const second = await go(f, { state: first.state, today: '2027-01-03' });
  assert.deepEqual(second.findings.map(x => x.key), ['blind:www.pib.gov.in']);
  assert.equal(f.created().length, 1);
  assert.ok(!second.state.seen.includes('blind:www.pib.gov.in'));
  const open = fake({ ministry: '', issues: [{ state: 'open', body: '<!-- law-watch:blind:www.pib.gov.in -->' }] });
  await go(open, { state: second.state });
  assert.equal(open.created().length, 0);
  const closed = fake({ ministry: '', issues: [{ state: 'closed', body: '<!-- law-watch:blind:www.pib.gov.in -->' }] });
  await go(closed, { state: second.state });
  assert.equal(closed.created().length, 1);
  const back = await go(fake(), { state: second.state });
  assert.deepEqual(back.state.hosts['www.pib.gov.in'], { last_ok: '2026-12-27', fails: 0 });
  assert.equal(back.state.last_ok, '2026-12-27');
});
test('watcher: a block page or an empty list is unreachable, not a finding', async () => {
  const r = await go(fake({ pdfs: { [A]: '<html>blocked</html>' }, releases: '' }), { mode: 'dry-run' });
  assert.deepEqual(r.findings, []);
  assert.match(r.report, /not a PDF/);
  assert.match(r.report, /no releases in either month/);
});
test('watcher: dry run and baseline never create issues', async () => {
  const state = { seen: ['pib:2'] };
  const dry = fake({ pdfs: { [B]: '%PDF-new' } });
  const d = await go(dry, { mode: 'dry-run', state });
  assert.equal(dry.github().length, 0);
  assert.deepEqual(d.state, { seen: ['pib:2'] });
  assert.match(d.report, /would open/);
  const base = fake({ pdfs: { [B]: '%PDF-new' } });
  const b = await go(base, { mode: 'baseline', state });
  assert.equal(base.github().length, 0);
  assert.deepEqual(b.state.seen, ['pib:2', `changed:sources/b.pdf:${sha('%PDF-new').slice(0, 12)}`, 'pib:1']);
});
test('watcher: a failed issue creation is retried next time', async () => {
  const r = await go(fake({ releases: anchor(1, 'DPDP Rules'), createStatus: 403 }));
  assert.equal(r.failed, true);
  assert.ok(!r.state.seen.includes('pib:1'));
  assert.match(r.errors[0], /403/);
});
