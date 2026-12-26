// Run from the repository root. Only Node built-ins and Git are needed.
const {execFileSync, spawnSync} = require('node:child_process');
const {readFileSync, existsSync} = require('node:fs');
const {createHash} = require('node:crypto');
const path = require('node:path').posix;
const {Script} = require('node:vm');
const assert = require('node:assert/strict');

const files = new Set(execFileSync('git', ['ls-files', '--cached', '--others', '--exclude-standard', '-z'],
  {encoding: 'utf8'}).split('\0').filter(f => f && existsSync(f)));
const read = f => readFileSync(f, 'utf8');
const three = 'projects/mini-games/Cybertruck-Game/vendor/three.min.js';
assert.equal(createHash('sha256').update(readFileSync(three)).digest('hex'),
  '170c6789f43217c96b3170f4b42fafe135de7f7cd48497a4218f9757ee1d49fa',
  'Review the Three.js build and its license before updating this checksum');

function reference(file, url, link = false) {
  if (url.startsWith('#') || /^data:image\//i.test(url)) return;
  if (link && /^https:\/\//i.test(url)) return;
  assert.ok(!/^(?:[a-z]+:|[\\/])|[\r\n\t]/i.test(url), file + ' needs a relative asset or HTTPS link');
  let target = path.join(path.dirname(file), decodeURIComponent(url.split(/[?#]/)[0]));
  if (target.endsWith('/')) target += 'index.html';
  assert.ok(files.has(target), file + ' has a missing file reference to ' + target);
}

const tests = [];
for (const file of files) {
  assert.doesNotMatch(file, /(^|\/)(?:\.DS_Store|\.env(?!\.example$)(?:\..*)?|\.private|node_modules|id_rsa|id_ed25519|about-portrait\.jpg)(\/|$)|\.(?:key|pfx|p12|pem|bak|log|tmp|pyc)$/i);
  if (file === three || !/\.(?:[cm]?js|json|css|html|svg|txt|md|py|ya?ml)$/i.test(file)) continue;
  const source = read(file);
  // Report only the path, never a matching credential or its surrounding text.
  if (/-----BEGIN (?:[A-Z0-9 ]+ )?PRIVATE KEY-----|(?:gh[pousr]_|github_pat_)[A-Za-z0-9_]{30,}|AKIA[A-Z0-9]{16}|\bsk-[a-zA-Z0-9_-]{32,}/.test(source)) {
    throw Error('Check for sensitive material in ' + file);
  }
  if (/\/tests\/.*\.[cm]?js$|\.test\.[cm]?js$/.test(file)) tests.push('./' + file);
  if (file.endsWith('.js')) {
    new Script(source, {filename: file});
    assert.ok(!/\beval\s*\(|\bnew\s+Function\s*\(|\bdocument\.write(?:ln)?\s*\(/.test(source),
      'Review dynamic code in ' + file);
  }
  if (file.endsWith('.json')) JSON.parse(source);
  if (/\.(?:html|svg)$/.test(file)) {
    assert.ok(!/<(?:iframe|object|embed|base)\b|<[^>]+\son[a-z]+\s*=|<meta\b[^>]+http-equiv=["']?refresh/i.test(source),
      'Review active markup in ' + file);
    if (file.endsWith('.svg')) assert.ok(!/<(?:script|foreignObject)\b/i.test(source), file);
    for (const [, tag, attrs] of source.matchAll(/<([\w:-]+)\b([^>]*)>/g)) {
      if (tag === 'script') assert.match(attrs, /\bsrc\s*=/, 'Move inline scripts to local files in ' + file);
      for (const [, url] of attrs.matchAll(/\b(?:src|href|poster)\s*=\s*["']([^"']+)["']/gi)) {
        reference(file, url, tag === 'a');
        if (tag === 'a' && /^https:/i.test(url)) {
          assert.ok(/name="referrer" content="no-referrer"/.test(source), 'Set a referrer policy on ' + file);
        }
      }
    }
  }
  if (file.endsWith('.css')) {
    assert.ok(!/@import\b/i.test(source), 'Review imported styles in ' + file);
    for (const [, url] of source.matchAll(/\burl\(\s*["']?([^"')\s]+)/gi)) reference(file, url);
  }
}
const folder = 'projects/mini-games/';
const catalog = [...read(folder + 'index.html').matchAll(/class="project-card" href="([^"]+)"/g)]
  .map(([, href]) => path.join(folder, href));
const home = read('index.html');
const shelf = home.match(/id="about"[\s\S]*?class="[^"]*\bai-adventures\b[^"]*"[\s\S]*?<ul\b[^>]*>([\s\S]*?)<\/ul>/);
assert.ok(catalog.length && shelf, 'Missing game links');
const games = [...shelf[1].matchAll(/<a\b[^>]*href="([^"]+)"/g)].map(([, href]) => href);
assert.deepEqual(games, catalog, 'About Me must match the Mini Games catalog, newest game first');
assert.equal(new Set(games).size, games.length, 'Duplicate game in About Me');
assert.ok(home.includes('All ' + games.length + ' games'), 'Update the game count on the homepage');
console.log('Checked files, links, local assets, Three.js and all homepage game listings.');
assert.ok(tests.length, 'Missing test files');
const result = spawnSync(process.execPath, ['--test', ...tests.sort()], {stdio: 'inherit'});
if (result.error) throw result.error;
process.exitCode = result.status ?? 1;
