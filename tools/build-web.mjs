// Builds the website into dist/ from web/, www/index.html and the web licence files.
import { cpSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const at = p => fileURLToPath(new URL('../' + p, import.meta.url));
const fail = m => { console.error('build:web stopped: ' + m); process.exit(1); };

const { version } = JSON.parse(readFileSync(at('package.json'), 'utf8'));
const ver = /^const VER='([^']*)';/m.exec(readFileSync(at('www/index.html'), 'utf8'))?.[1];
if (ver !== version) fail(`const VER in www/index.html is ${ver ?? 'missing'}, but package.json says ${version}. Make them match.`);

// The website's licences only; the app-only notices stay out.
const LICENCES = ['GPL-3.0.txt', 'OFL-1.1.txt', 'CC0-1.0.txt', 'notices-web.json'];

rmSync(at('dist'), { recursive: true, force: true });
cpSync(at('web'), at('dist'), { recursive: true });
cpSync(at('www/index.html'), at('dist/index.html'));
mkdirSync(at('dist/licenses'));
for (const f of LICENCES) cpSync(at('www/licenses/' + f), at('dist/licenses/' + f));
writeFileSync(at('dist/version.json'), JSON.stringify({ version }) + '\n');
console.log(`Website ${version} built in dist/`);
