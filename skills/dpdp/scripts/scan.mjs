#!/usr/bin/env node
// Finds personal data and DPDP-relevant code patterns. Reads files only: no network, no dependencies,
// and it never prints a matched identifier value. Every result is a LEAD for a human or agent to confirm.
//   node scan.mjs [dir] [--format md|json|sarif] [--fail-on high|medium|low]
// Suppress one line with a comment containing:  dpdp-ignore: <reason>
import { readdirSync, readFileSync, lstatSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { join, relative, extname, basename } from 'node:path';

const SKIP_DIR = new Set(['node_modules', '.git', 'dist', 'build', 'out', '.next', '.nuxt', 'vendor', 'venv', '.venv', '__pycache__', 'target', 'coverage', '.terraform', 'Pods', '.gradle', '.idea', 'bower_components']);
const EXT = new Set('.js .jsx .ts .tsx .mjs .cjs .vue .svelte .py .rb .php .java .kt .kts .swift .go .rs .cs .dart .sql .prisma .graphql .html .htm .ejs .hbs .erb .blade .twig .json .yaml .yml .tf .toml .xml .properties .md .txt .env .sh'.split(' '));
const DOC = new Set(['.md', '.txt']);
const MAX = 1_000_000;

// name -> [regex over snake_case text, high-risk?]
export const DATA = {
  'Aadhaar': [/\b(aadhaar|aadhar|adhaar|uidai)(_|\b)/, true],
  'PAN': [/\bpan_(no|num|number|card)\b|\b(user|customer|kyc)_pan\b|^\s*["'`]?pan["'`]?\s*[:?]|^\s*["'`]?pan["'`]?\s+(varchar|text|char|string)/, true],
  'Passport / voter ID / driving licence': [/\b(passport|voter_id|epic_no|driving_licen[cs]e|dl_number)(_|\b)/, true],
  'Bank / card / UPI': [/\b(account_number|bank_account|ifsc|card_number|cvv|upi_id|vpa)\b/, true],
  'Health': [/\b(diagnosis|diagnoses|prescription|medical_history|medical_record|symptoms?|blood_group|abha|health_id)(_|\b)/, true],
  'Biometric': [/\b(fingerprint_(data|template)|face_embedding|faceprint|iris|voiceprint|biometrics?)(_|\b)/, true],
  'Caste / religion / orientation': [/\b(caste|religion|sexual_orientation)\b/, true],
  'Child or guardian': [/\b(parent|guardian)_(name|phone|mobile|email|consent)\b|\b(student|child)_(name|dob|email|phone)\b|\bis_minor\b/, true],
  'Date of birth': [/\b(dob|date_of_birth|birth_?date|birthday)\b/, false],
  'Email': [/\b(email|e_mail|email_address)\b/, false],
  'Phone': [/\b(phone|phone_number|mobile|mobile_no|mobile_number|whatsapp_number|msisdn)\b/, false],
  'Name': [/\b(first_name|last_name|full_name|customer_name|user_name)\b/, false],
  'Address': [/\b(street_address|home_address|shipping_address|billing_address|address_line_?\d?|pincode|pin_code)\b/, false],
  'Location': [/\b(latitude|longitude|geo_?location|gps_coordinates|live_location)\b/, false],
  'Device / IP': [/\b(ip_address|device_id|advertising_id|gaid|idfa|android_id|imei)\b/, false],
};
// Every name here needs a section in references/vendors.md; a test checks it.
export const VENDORS = {
  'Google Analytics / Tag Manager': /googletagmanager|google-analytics|\bgtag\(|react-ga/, 'Firebase': /firebase\/analytics|firebase_analytics|firebase-analytics|FirebaseAnalytics/,
  'Meta Pixel / SDK': /\bfbq\(|connect\.facebook\.net|facebook-android-sdk|FBSDK/, 'Mixpanel': /mixpanel/i, 'Amplitude': /@amplitude\/|amplitude\.(init|track|getInstance)/, 'Segment': /@segment\/|analytics\.identify\(/,
  'Hotjar': /hotjar/i, 'Microsoft Clarity': /clarity\.ms|react-microsoft-clarity/, 'PostHog': /posthog/i, 'CleverTap': /clevertap/i, 'MoEngage': /moengage/i, 'WebEngage': /webengage/i, 'AppsFlyer': /appsflyer/i, 'Branch': /react-native-branch|branch-sdk/,
  'Sentry': /@sentry\/|sentry_sdk/, 'OpenAI': /require\(["']openai["']\)|\bfrom ["']openai["']|import openai|from openai|api\.openai\.com/, 'Anthropic': /@anthropic-ai\/|import anthropic|from anthropic|api\.anthropic\.com/, 'Google Gemini': /@google\/genai|@google\/generative-ai|google\.generativeai/,
  'Razorpay': /razorpay/i, 'Stripe': /\bstripe\b/i, 'Twilio': /twilio/i, 'MSG91': /msg91/i, 'SendGrid': /sendgrid/i, 'Intercom': /intercom/i, 'Freshworks': /freshchat|freshdesk/i,
};
const PROTECTED = /encrypt|cipher|_enc\b|hash|token|mask|redact|vault|kms|last_?4|last_?four|verified|status|consent|bytea/i;
const CONSENTISH = /consent|agree|accept|terms|privacy|marketing|newsletter|promo|updates|offers|whatsapp|opt/i;

// Drops the prose in string literals but keeps interpolated expressions, so log("no email found") is not a lead.
const codeOnly = s => s.replace(/`[^`]*`/g, m => (m.match(/\$\{[^}]*\}/g) || []).join(' ')).replace(/(["'])(?:(?!\1|\{).)*\1/g, '');
const snake = s => s.replace(/([a-z0-9])([A-Z])/g, '$1_$2').replace(/-/g, '_').toLowerCase();

// Verhoeff check digit, so random 12-digit numbers are not reported as Aadhaar.
const D = [[0,1,2,3,4,5,6,7,8,9],[1,2,3,4,0,6,7,8,9,5],[2,3,4,0,1,7,8,9,5,6],[3,4,0,1,2,8,9,5,6,7],[4,0,1,2,3,9,5,6,7,8],[5,9,8,7,6,0,4,3,2,1],[6,5,9,8,7,1,0,4,3,2],[7,6,5,9,8,2,1,0,4,3],[8,7,6,5,9,3,2,1,0,4],[9,8,7,6,5,4,3,2,1,0]];
const P = [[0,1,2,3,4,5,6,7,8,9],[1,5,7,6,2,8,3,0,9,4],[5,8,0,3,7,9,6,1,4,2],[8,9,1,6,0,4,3,5,2,7],[9,4,5,3,1,2,6,8,7,0],[4,2,8,6,5,7,3,9,0,1],[2,7,9,3,8,0,6,4,1,5],[7,0,4,6,9,1,3,2,5,8]];
export const verhoeff = n => [...n].reverse().reduce((c, d, i) => D[c][P[i % 8][+d]], 0) === 0;
const hasAadhaar = l => [...l.matchAll(/(?<![\d.])([2-9]\d{3})([ -]?)(\d{4})\2(\d{4})(?![\d.])/g)].some(m => new Set(m[1] + m[3] + m[4]).size > 2 && verhoeff(m[1] + m[3] + m[4]));

// id, severity, citation, title, fix, test(line, snakeLine, ctx)
const RULES = [
  ['DPDP001', 'high', 's.8(5), r.6(1)(a)', 'Aadhaar-like or PAN-like value committed to the repository', 'Remove it, purge history if it is real, and use synthetic data',
    l => hasAadhaar(l) || /\b[A-Z]{3}[PCHFATBLJG][A-Z]\d{4}[A-Z]\b/.test(l)],
  ['DPDP002', 'high', 's.8(5), r.6(1)(a)', 'High-risk field appears to be stored without encryption, masking or tokenisation', 'Encrypt at field level or store a token; keep only what the purpose needs',
    (l, s, c) => c.storage && !/^\s*(--|\/\/|#|\*|\/\*|- )/.test(l) && Object.values(DATA).some(([re, hi]) => hi && re.test(s)) && !PROTECTED.test(l) && /varchar|text|char|string|charfield|column\(|number|int/i.test(l)],
  ['DPDP003', 'high', 's.8(5), r.6(1)(c)', 'Personal data may be written to logs', 'Log an internal ID, or redact before logging',
    (l, s) => /\b(console\.(log|info|debug|warn|error)|(logger|logging|log)\.(info|debug|warn|warning|error|d|i|e|v)|print(ln)?|NSLog|Log\.[dievw]|fmt\.Print\w*|System\.out\.print\w*)\s*\(/.test(l) && (Object.values(DATA).some(([re]) => re.test(codeOnly(s))) || /\b(req\.body|request\.(json|data|form)|JSON\.stringify\((user|customer|patient|student)\))/.test(l))],
  ['DPDP004', 'high', 's.6(1)', 'Consent control appears pre-selected', 'Start unticked: consent needs a clear affirmative action',
    (l, s, c) => /type=["']checkbox["']|<Checkbox|<Switch|CheckboxListTile|SwitchListTile/.test(c.near) && /\b(defaultChecked(?!=\{false)|checked(?==["']?(checked|true)|=\{true\}|\s*\/?>|\s+[a-z])|value:\s*true)/.test(l) && CONSENTISH.test(c.near)
      || /\b\w*(consent|opt_?in|marketing|newsletter)\w*\b.{0,30}(default\(?\s*["']?true|default\s*=\s*true|useState\(true\))|(consent|optIn|marketing|newsletter)\w*,\s*set\w+\]\s*=\s*useState(<boolean>)?\(true\)/i.test(l)],
  ['DPDP005', 'medium', 's.6(1), s.5(1)', 'Consent may be implied or bundled into terms', 'Accepting terms of service this way can be fine; consent to use personal data cannot. Ask separately for each purpose, next to an itemised notice',
    l => /by (signing up|continuing|registering|using (this|our)|clicking|proceeding|creating an account)[^.]{0,80}(agree|consent|accept)/i.test(l)],
  ['DPDP006', 'high', 's.2(f), s.9', 'Age threshold below 18', 'In India a child is anyone under 18; route under-18s to verifiable parental consent',
    (l, s) => /\bage\w*\s*(<|<=|>=|>)\s*(13|14|15|16)\b|\b(min|minimum)_age\b\D{0,12}(13|14|15|16)\b|(at least|above|over|under)\s+(13|14|16)\s+years/i.test(s)],
  ['DPDP007', 'medium', 's.8(5), r.6(1)(a)', 'Personal data in a URL or in browser storage', 'Send it in the request body; keep tokens in HttpOnly cookies',
    (l, s) => /(local_storage|session_storage|async_storage)\.set_item\([^)]*(?<![a-z])(email|phone|mobile|aadhaar|pan|dob|user|profile)(?![a-z])/.test(s) || /[?&](email|phone|mobile|aadhaar|pan|dob)=\s*(\$\{|["']\s*\+|\{|%s)/i.test(l)],
  ['DPDP008', 'high', 's.8(5), r.6(1)(b)', 'Storage or transport protection appears to be switched off', 'Block public access; require verified TLS',
    l => /public-read|["']allUsers["']|block_public_acls\s*=\s*false|sslmode=disable|verify\s*=\s*False|rejectUnauthorized:\s*false|usesCleartextTraffic="true"|NSAllowsArbitraryLoads|publicly_accessible\s*=\s*true|storage_encrypted\s*=\s*false/.test(l)],
  ['DPDP009', 'medium', 'r.6(1)(e), r.8(3)', 'Log retention set below one year', 'Keep processing and access logs for at least one year (CERT-In separately requires 180 days, held in India)',
    l => { const m = l.match(/retention(_in)?_?days["']?\s*[:=]\s*(\d+)/i); return m && +m[2] > 0 && +m[2] < 365; }],
  ['DPDP010', 'high', 's.8(5), r.6(1)(a)', 'Weak password hashing', 'Use argon2id, scrypt or bcrypt',
    l => /(md5|sha1|sha256)\s*\(?.{0,30}passw|passw.{0,40}(md5|sha1)\b/i.test(l)],
  ['DPDP011', 'high', 's.8(5), r.6(1)(b)', 'Route returns or changes a person by ID with no visible login or ownership check', 'Take the ID from the session, or check that the caller may see this record',
    (l, s, c) => /\b(app|router|server|api)\.(get|put|patch|delete)\(\s*["'`][^"'`]*\b(users?|customers?|patients?|students?|members?|employees?|accounts?|profiles?|orders?)\/:\w+[^"'`]*["'`]\s*,\s*(async\s*)?(function\s*)?\(?\s*(req|_req|request|ctx|c)\b/i.test(l) && !/auth|session|req\.user|current_?user|permission|owner|forbidden/i.test(c.near)],
];
// Capabilities the law expects; reported when no trace is found anywhere.
const CAPS = [
  ['DPDP101', 'high', 's.6(4), s.6(6)', 'consent withdrawal', /withdraw|revoke_?consent|consent_?revo|opt_?out|unsubscribe/i],
  ['DPDP102', 'high', 's.6(10)', 'a consent record tied to a notice version', /notice_?version|consent_?(record|log|ledger|event|receipt|artefact|artifact|version|history)/i],
  ['DPDP103', 'high', 's.8(7), s.12(3)', 'erasure of a person\'s data', /delete_?(my_?)?(account|user|profile|customer)|erase|erasure|anonymi[sz]e|right_to_delete/i],
  ['DPDP104', 'medium', 's.11(1)', 'an access summary or export', /data_?export|export_?(my_?)?data|download_?(my_?)?data|access_?request|data_?summary/i],
  ['DPDP105', 'medium', 's.8(10), s.13, r.14(3)', 'a grievance channel', /grievance/i],
  ['DPDP106', 'low', 's.14, r.14(4)', 'nomination', /nominee|nomination|nominate/i],
  ['DPDP107', 'medium', 's.8(6), r.7', 'a breach runbook', /breach_?(runbook|response|notif|plan|intimation)|incident_?response/i],
  ['DPDP108', 'medium', 's.5(3), s.6(3)', 'notice in Eighth Schedule languages', /["'`\/_.{,\s](hi|bn|ta|te|mr|gu|kn|ml|pa|ur)([-_]IN)?["'`]?\s*[:\]]\s*["'`{\[]|["'\/](hi|ta|te|bn|mr)([-_]IN)?(\.json|["'])|hindi/i],
];

// Identifies a lead by rule and line text only, so it survives a moved line or a renamed file.
const fingerprint = (id, l) => createHash('sha1').update(`${id}|${l.trim().replace(/\s+/g, ' ')}`).digest('hex').slice(0, 12);

export function scan(root) {
  const files = [], inventory = {}, vendors = {}, findings = [], skipped = [];
  (function walk(d) {
    for (const e of readdirSync(d, { withFileTypes: true })) {
      const p = join(d, e.name);
      if (e.isSymbolicLink()) continue;
      if (e.isDirectory()) { if (!SKIP_DIR.has(e.name)) walk(p); continue; }
      if (!EXT.has(extname(e.name).toLowerCase()) && !/^(\.env|Dockerfile)/.test(e.name)) continue;
      if (/\.min\.|(package-lock|pnpm-lock|composer\.lock)/.test(e.name)) continue;
      if (lstatSync(p).size > MAX) { skipped.push(relative(root, p)); continue; }
      files.push(p);
    }
  })(root);
  const seen = Object.fromEntries(CAPS.map(c => [c[0], false]));
  for (const p of files) {
    const rel = relative(root, p).replace(/\\/g, '/'), ext = extname(p).toLowerCase(), doc = DOC.has(ext);
    const text = readFileSync(p, 'utf8'); if (text.includes('\0')) continue;
    let st;
    for (const [id, , , , re] of CAPS) if (!seen[id] && (re.test(rel) || re.test(text) || re.test(st ??= snake(text)))) seen[id] = true;
    const lines = text.split(/\r?\n/);
    const isTest = /(^|\/)(tests?|__tests__|spec|fixtures?|mocks?|examples?)\//i.test(rel) || /\.(test|spec)\./.test(rel);
    const fileStorage = ext === '.sql' || ext === '.prisma' || /(^|\/)(models?|entities|entity|schemas?|migrations?)(\/|\.|$)/i.test(rel);
    const ddl = /create table|mongoose|new Schema|sqlalchemy|models\.Model|@Entity|pgTable|ActiveRecord/i.test(text);
    lines.forEach((l, i) => {
      if (l.length > 2000 || /dpdp-ignore:\s*\S/.test(l) || /dpdp-ignore:\s*\S/.test(lines[i - 1] || '') && /^\s*(\/\/|#|--|<!--|\/\*|\{\/\*)/.test(lines[i - 1])) return;
      const s = snake(l);
      if (!doc) {
        for (const [name, [re]] of Object.entries(DATA)) if (re.test(s)) (inventory[name] ??= new Set()).add(rel);
        for (const [name, re] of Object.entries(VENDORS)) if (re.test(l)) (vendors[name] ??= new Set()).add(rel);
      }
      const ctx = { storage: (fileStorage || ddl) && !doc, get near() { return lines.slice(Math.max(0, i - 3), i + 4).join(' '); } };
      for (const [id, sev, cite, title, fix, test] of RULES) {
        if (doc && id !== 'DPDP001') continue;
        if (test(l, s, ctx)) findings.push({ id, severity: isTest && sev === 'high' ? 'low' : sev, cite, title, fix, file: rel, line: i + 1, test: isTest || undefined, fp: fingerprint(id, l) });
      }
    });
  }
  const hasData = Object.keys(inventory).length > 0;
  if (hasData) for (const [id, sev, cite, what] of CAPS) if (!seen[id]) findings.push({ id, severity: sev, cite, title: `No trace of ${what}`, fix: 'Confirm it is missing (it may live in another repository or a vendor), then build it', file: null, line: null });
  const order = { high: 0, medium: 1, low: 2 };
  findings.sort((a, b) => order[a.severity] - order[b.severity] || a.id.localeCompare(b.id) || String(a.file).localeCompare(String(b.file)) || a.line - b.line);
  const flat = o => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, [...v]]));
  return { filesScanned: files.length, skippedLarge: skipped, inventory: flat(inventory), vendors: flat(vendors), findings };
}

function toMd(r) {
  const o = [`# DPDP scan: leads to confirm`, '', `${r.filesScanned} files read, ${r.findings.length} leads. A lead is a pattern match, not a violation, and a clean scan is not compliance.`, ''];
  const list = v => v.slice(0, 5).join(', ') + (v.length > 5 ? ` (+${v.length - 5} more)` : '');
  o.push('## Personal data found', '', '| Data | Where |', '|---|---|', ...Object.entries(r.inventory).map(([k, v]) => `| ${k}${DATA[k][1] ? ' **(high risk)**' : ''} | ${list(v)} |`), '');
  o.push('## Third parties that may receive it', '', '| Vendor | Where |', '|---|---|', ...Object.entries(r.vendors).map(([k, v]) => `| ${k} | ${list(v)} |`), '');
  o.push('## Leads', '', '| Severity | ID | Where | What | Law | Fix |', '|---|---|---|---|---|---|', ...r.findings.map(f => `| ${f.severity} | ${f.id} | ${f.file ? `${f.file}:${f.line}` : 'whole repo'} | ${f.title}${f.test ? ' (test file)' : ''} | ${f.cite} | ${f.fix} |`));
  if (r.skippedLarge.length) o.push('', `Not read (over 1 MB): ${r.skippedLarge.join(', ')}`);
  return o.join('\n');
}
function toSarif(r) {
  const defs = [...RULES.map(([id, , cite, title]) => ({ id, title, cite })), ...CAPS.map(([id, , cite, what]) => ({ id, cite, title: `No trace of ${what}` }))];
  return { $schema: 'https://json.schemastore.org/sarif-2.1.0.json', version: '2.1.0', runs: [{ tool: { driver: { name: 'dpdp-skill', rules: defs.map(d => ({ id: d.id, shortDescription: { text: d.title }, help: { text: `DPDP ${d.cite}` } })) } },
    results: r.findings.filter(f => f.file).map(f => ({ ruleId: f.id, level: { high: 'error', medium: 'warning', low: 'note' }[f.severity], message: { text: `${f.title}. ${f.fix}. (${f.cite})` }, locations: [{ physicalLocation: { artifactLocation: { uri: encodeURI(f.file) }, region: { startLine: f.line } } }], partialFingerprints: { 'dpdp/v1': f.fp } })) }] };
}

if (process.argv[1] && basename(process.argv[1]) === 'scan.mjs') {
  const a = process.argv.slice(2), opt = n => { const i = a.indexOf('--' + n); return i < 0 ? undefined : a.splice(i, 2)[1]; };
  const format = opt('format') || 'md', failOn = opt('fail-on'), dir = a[0] || '.';
  const levels = ['high', 'medium', 'low'];
  if (!['md', 'json', 'sarif'].includes(format) || failOn && !levels.includes(failOn)) { console.error('Usage: scan.mjs [dir] [--format md|json|sarif] [--fail-on high|medium|low]'); process.exit(2); }
  const r = scan(dir);
  console.log(format === 'md' ? toMd(r) : JSON.stringify(format === 'json' ? r : toSarif(r), null, 2));
  if (failOn && r.findings.some(f => levels.indexOf(f.severity) <= levels.indexOf(failOn))) process.exitCode = 1;
}
