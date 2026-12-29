// Writes www/licenses/notices-app.json and notices-web.json from what actually ships.
// Run with `npm run notices` after changing dependencies or fonts, then commit the output.
// Needs no network: it reads node_modules, the Gradle cache and www/index.html.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import zlib from 'node:zlib';
import crypto from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const root = path.resolve(import.meta.dirname, '..');
const at = (...p) => path.join(root, ...p);
const read = f => fs.readFileSync(f, 'utf8');
const fail = msg => { console.error('gen-notices: ' + msg); process.exit(1); };
const byName = (a, b) => (a.name < b.name ? -1 : a.name > b.name ? 1 : 0);

// Verbatim official texts, kept in www/licenses.
const TEXTS = {
  'GPL-3.0': '3972dc9744f6499f0f9b2dbf76696f2ae7ad8af9b23dde66d6af86c9dfb36986',
  'Apache-2.0': 'cfc7749b96f63bd31c3c42b5c471bf756814053e847c10f3eb003417bc523d30',
  'MIT': '508a77d2e7b51d98adeed32648ad124b7b30241a8e70b2e72c99f92d8e5874d1',
  'OFL-1.1': 'ebc109078c06f79af74cf2b27454c262830d12a65749f0e2bf25d1ac1db7a02a',
  'CC0-1.0': 'a2010f343487d3f7618affe54f789f5487602331c0a8d03f49e9a7c547cf0499',
};
for (const [id, sum] of Object.entries(TEXTS)) {
  const got = crypto.createHash('sha256').update(fs.readFileSync(at('www/licenses', id + '.txt'))).digest('hex');
  if (!got.startsWith(sum)) fail(`${id}.txt does not match the recorded checksum`);
}
const squash = s => s.replace(/\s+/g, ' ').trim();

/* ---------- Android libraries on the release runtime classpath ---------- */
const sdk = process.env.ANDROID_HOME || path.join(os.homedir(), 'Android/Sdk');
const tree = execFileSync(at('android/gradlew'),
  ['-q', '--offline', ':app:dependencies', '--configuration', 'releaseRuntimeClasspath'],
  { cwd: at('android'), encoding: 'utf8', env: { ...process.env, ANDROID_HOME: sdk } });
if (/ FAILED$/m.test(tree)) fail('Gradle could not resolve every dependency');

const coords = new Map();
for (const line of tree.split('\n')) {
  const m = line.match(/--- ([\w.-]+):([\w.-]+)(?::([^\s{]+))?(?: -> (\S+))?/);
  if (m) coords.set(`${m[1]}:${m[2]}:${m[4] || m[3]}`, { group: m[1], artifact: m[2], version: m[4] || m[3] });
}

const cache = path.join(process.env.GRADLE_USER_HOME || path.join(os.homedir(), '.gradle'), 'caches/modules-2/files-2.1');
const cached = ({ group, artifact, version }) => {
  const dir = path.join(cache, group, artifact, version);
  if (!fs.existsSync(dir)) return [];
  return fs.readdirSync(dir).flatMap(h => fs.readdirSync(path.join(dir, h)).map(f => path.join(dir, h, f))).sort();
};

function zipEntries(buf) {
  let end = buf.length - 22;
  while (end >= 0 && buf.readUInt32LE(end) !== 0x06054b50) end--;
  if (end < 0) return [];
  const out = [];
  let p = buf.readUInt32LE(end + 16);
  for (let i = buf.readUInt16LE(end + 10); i > 0; i--) {
    const method = buf.readUInt16LE(p + 10), size = buf.readUInt32LE(p + 20), local = buf.readUInt32LE(p + 42);
    const n = buf.readUInt16LE(p + 28), skip = buf.readUInt16LE(p + 30) + buf.readUInt16LE(p + 32);
    const name = buf.toString('utf8', p + 46, p + 46 + n);
    const start = local + 30 + buf.readUInt16LE(local + 26) + buf.readUInt16LE(local + 28);
    out.push({ name, data: () => {
      const raw = buf.subarray(start, start + size);
      return method === 0 ? raw : zlib.inflateRawSync(raw);
    } });
    p += 46 + n + skip;
  }
  return out;
}

// NOTICE and LICENSE files inside an AAR or JAR, including jars nested in an AAR.
function legalFiles(buf, prefix = '') {
  return zipEntries(buf).flatMap(e => {
    if (e.name.endsWith('.jar')) return legalFiles(e.data(), prefix + e.name + '!');
    if (!/(^|\/)(NOTICE|LICEN[CS]E)[^/]*$/i.test(e.name)) return [];
    return [{ file: prefix + e.name, text: e.data().toString('utf8') }];
  });
}

function pom(c) {
  const file = cached(c).find(f => f.endsWith('.pom'));
  if (!file) fail(`no POM in the Gradle cache for ${c.group}:${c.artifact}:${c.version}`);
  const xml = read(file);
  const all = (block, tag) => [...block.matchAll(new RegExp(`<${tag}>\\s*([\\s\\S]*?)\\s*</${tag}>`, 'g'))].map(m => m[1]);
  const parent = all(xml, 'parent')[0];
  const up = parent && !all(xml, 'licenses').length
    ? pom({ group: all(parent, 'groupId')[0], artifact: all(parent, 'artifactId')[0], version: all(parent, 'version')[0] })
    : null;
  const own = xml.replace(/<(parent|dependencies|dependencyManagement|build|profiles)>[\s\S]*?<\/\1>/g, '');
  const authors = [...all(all(own, 'organization')[0] || '', 'name'),
    ...all(own, 'developer').flatMap(d => all(d, 'name').concat(all(d, 'organization')))];
  const without = own.replace(/<(licenses|developers|organization|scm)>[\s\S]*?<\/\1>/g, '');
  return {
    licenses: all(all(own, 'licenses')[0] || '', 'name').concat(up ? up.licenses : []),
    url: all(without, 'url')[0] || up?.url || '',
    authors: authors.length ? [...new Set(authors)] : up?.authors || [],
  };
}

const spdx = (name, who) => {
  if (/apache/i.test(name) && /2\.0|version 2/i.test(name)) return 'Apache-2.0';
  if (/^(the )?mit( license)?$/i.test(name)) return 'MIT';
  fail(`unknown or unapproved licence "${name}" in ${who}`);
};

const family = g =>
  g.startsWith('androidx.') ? 'AndroidX'
  : g.startsWith('org.jetbrains.kotlin') ? 'Kotlin libraries'
  : g === 'org.jetbrains' ? 'Java annotations'
  : g === 'com.google.guava' ? 'Guava'
  : g === 'org.jspecify' ? 'JSpecify'
  : g === 'org.apache.cordova' ? 'Apache Cordova'
  : g;

// Libraries whose POM names the licence only as "License". Each was checked against the LICENSE file
// in its own repository (read on 2026-12-22), and the exact copyright line is recorded here.
const CHECKED = {
  'io.ionic.libs:ionfilesystem-android': { license: 'MIT', copyright: ['Copyright (c) 2025 Ionic'],
    source: 'https://github.com/ionic-team/ion-android-filesystem/blob/main/LICENSE' },
};

const android = [];
for (const c of coords.values()) {
  const bin = cached(c).find(f => /\.(aar|jar)$/.test(f) && !/-(sources|javadoc)\.jar$/.test(f));
  if (!bin) {
    // Only BOMs and multiplatform parent modules ship no code of their own.
    const split = [...coords.values()].some(o => o.group === c.group && /^-(jvm|android)$/.test(o.artifact.slice(c.artifact.length)) && o.artifact.startsWith(c.artifact));
    if (c.artifact.endsWith('-bom') || split) continue;
    fail(`no library file in the Gradle cache for ${c.group}:${c.artifact}:${c.version}; build the app first`);
  }
  const who = `${c.group}:${c.artifact}`;
  const p = pom(c);
  if (!p.licenses.length) fail(`no licence declared for ${who}`);
  const checked = CHECKED[who];
  const license = checked ? checked.license : spdx(p.licenses[0], who);
  const files = legalFiles(fs.readFileSync(bin));
  // Keep every NOTICE, and any licence file that says more than the standard text.
  const standard = squash(read(at('www/licenses', license + '.txt')));
  const notices = files.filter(f => /notice/i.test(path.basename(f.file)) || !standard.startsWith(squash(f.text)));
  android.push({ family: family(c.group), license, name: who, version: c.version, url: p.url,
    copyright: checked ? checked.copyright : [], authors: p.authors, notices });
}

const settings = read(at('android/capacitor.settings.gradle')) + read(at('android/settings.gradle'));
if (settings.includes('capacitor-cordova-android-plugins') && !android.some(a => a.name === 'org.apache.cordova:framework'))
  fail('Cordova plugins are included but Apache Cordova is missing from the classpath list');

/* ---------- Capacitor modules that Gradle compiles from node_modules ---------- */
const capacitor = [...settings.matchAll(/projectDir = new File\('\.\.\/node_modules\/(@[\w-]+\/[\w-]+)\//g)].map(m => {
  const dir = at('node_modules', m[1]);
  const pkg = JSON.parse(read(path.join(dir, 'package.json')));
  const licence = read(path.join(dir, 'LICENSE'));
  if (pkg.license !== 'MIT') fail(`${m[1]} is ${pkg.license}, expected MIT`);
  if (!squash(licence).includes(squash(read(at('www/licenses/MIT.txt')).replace('MIT License', ''))))
    fail(`${m[1]} has a LICENSE that differs from MIT.txt`);
  const nf = fs.readdirSync(dir).filter(f => /^notice/i.test(f));
  return { family: 'Capacitor', license: 'MIT', name: m[1], version: pkg.version,
    url: 'https://capacitorjs.com', copyright: licence.split('\n').filter(l => /^Copyright /.test(l)),
    authors: [], notices: nf.map(f => ({ file: f, text: read(path.join(dir, f)) })) };
});
if (!capacitor.length) fail('no Capacitor modules found');

/* ---------- fonts embedded in the page (WOFF2 name table) ---------- */
const WOFF2_TAGS = ['cmap', 'head', 'hhea', 'hmtx', 'maxp', 'name', 'OS/2', 'post', 'cvt ', 'fpgm', 'glyf', 'loca'];
function fontNames(b) {
  const tables = b.readUInt16BE(12), packed = b.readUInt32BE(20);
  let p = 48;
  const base128 = () => { let v = 0, c; do { c = b[p++]; v = v * 128 + (c & 127); } while (c & 128); return v; };
  const list = [];
  for (let i = 0; i < tables; i++) {
    const flags = b[p++], index = flags & 63, version = flags >> 6;
    const tag = index === 63 ? b.toString('latin1', p, p += 4) : WOFF2_TAGS[index] || 'other';
    let length = base128();
    // glyf (index 10) and loca (11) are transformed by default; other tables only when marked.
    if (index === 10 || index === 11 ? version !== 3 : version !== 0) length = base128();
    list.push([tag, length]);
  }
  const data = zlib.brotliDecompressSync(b.subarray(p, p + packed));
  let off = 0, t;
  for (const [tag, length] of list) { if (tag === 'name') t = data.subarray(off, off + length); off += length; }
  const names = {};
  for (let i = 0; i < t.readUInt16BE(2); i++) {
    const r = 6 + i * 12;
    if (t.readUInt16BE(r) !== 3) continue;
    const start = t.readUInt16BE(4) + t.readUInt16BE(r + 10);
    names[t.readUInt16BE(r + 6)] = Buffer.from(t.subarray(start, start + t.readUInt16BE(r + 8))).swap16().toString('utf16le');
  }
  return names;
}

const page = read(at('www/index.html'));
const fonts = new Map();
for (const m of page.matchAll(/@font-face\{font-family:"([^"]+)";font-weight:(\d+)[^}]*?base64,([A-Za-z0-9+/=]+)/g)) {
  const names = fontNames(Buffer.from(m[3], 'base64'));
  if (!names[0] || !/OFL/i.test(names[14] || '')) fail(`${m[1]} ${m[2]} has no copyright or OFL link in its name table`);
  const f = fonts.get(m[1]) || { family: m[1], license: 'OFL-1.1', name: m[1], version: 'weights', weights: [],
    url: names[14], copyright: [], authors: [], notices: [] };
  f.weights.push(m[2]);
  if (!f.copyright.includes(names[0])) f.copyright.push(names[0]);
  fonts.set(m[1], f);
}
if (fonts.size !== (new Set(page.match(/@font-face\{font-family:"[^"]+"/g))).size) fail('an embedded font was not read');
const fontItems = [...fonts.values()].map(({ weights, ...f }) => ({ ...f, version: 'weights ' + weights.join(', ') }));

/* ---------- icon glyphs copied into the page ---------- */
const icons = require('simple-icons');
for (const i of [icons.siInstagram, icons.siFacebook])
  if (!page.includes(`d="${i.path}"`)) fail(`the ${i.title} glyph in index.html does not match simple-icons`);
const simple = { family: 'Simple Icons', license: 'CC0-1.0', name: 'Simple Icons (Instagram and Facebook glyphs)',
  version: JSON.parse(read(at('node_modules/simple-icons/package.json'))).version,
  url: 'https://simpleicons.org', copyright: [], authors: [], notices: [] };

/* ---------- output ---------- */
function write(file, items) {
  const groups = Object.keys(TEXTS).filter(id => items.some(i => i.license === id)).map(id => {
    const list = items.filter(i => i.license === id).sort(byName);
    return { license: id, text: id + '.txt', families: [...new Set(list.map(i => i.family))].sort(),
      items: list.map(({ family, license, ...rest }) => rest) };
  });
  fs.writeFileSync(at('www/licenses', file), JSON.stringify({ groups }, null, 1) + '\n');
  console.log(file + ': ' + groups.map(g => `${g.license} ${g.items.length}`).join(', '));
}
write('notices-app.json', [...android, ...capacitor, ...fontItems, simple]);
write('notices-web.json', [...fontItems, simple]);
