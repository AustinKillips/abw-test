const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
const output = path.join(root, 'dist');
// dist is generated output; rebuild it so removed artwork cannot ship accidentally.
fs.rmSync(output, { recursive: true, force: true });
fs.mkdirSync(output, { recursive: true });
const routes = ['index.html', 'about/index.html', 'bike-shop/index.html', 'events/index.html', 'grit-fest/index.html', 'programs/index.html', 'store/index.html', 'volunteer/index.html'];
// The social preview uses an absolute URL, outside the relative asset scan.
const queue = [...routes, 'assets/data/events.json', 'assets/logos/abw-share.png'];
const visited = new Set();
const missing = new Set();
while (queue.length) {
  const relative = queue.shift();
  if (visited.has(relative)) continue;
  visited.add(relative);
  const source = path.join(root, relative);
  if (!fs.existsSync(source)) { missing.add(relative); continue; }
  const target = path.join(output, relative);
  fs.mkdirSync(path.dirname(target), { recursive: true });
  fs.copyFileSync(source, target);
  if (/\.(html|css|js|json)$/.test(relative)) {
    const text = fs.readFileSync(source, 'utf8');
    const refs = relative.endsWith('.css')
      ? /url\(["'](\.{1,2}\/[^"']+)["']\)/g
      : /["']((?:\.{0,2}\/)*assets\/[^"']+)["']/g;
    for (const match of text.matchAll(refs)) {
      const ref = decodeURIComponent(match[1].split(/[?#]/)[0]);
      // HTML and JS use site paths, CSS URLs resolve from the stylesheet.
      const asset = relative.endsWith('.css') ? path.join(path.dirname(relative), ref)
        : ref.replace(/^(?:\.{0,2}\/)+/, '');
      if (asset.startsWith('assets/') && !asset.endsWith('/')) queue.push(asset);
    }
  }
}
// A WIP link should stay out of search results.
fs.writeFileSync(path.join(output, 'robots.txt'), 'User-agent: *\nDisallow: /\n');
fs.writeFileSync(path.join(output, '_headers'), '/*\n  X-Robots-Tag: noindex, nofollow\n');
console.log(`Built ${visited.size - missing.size} public files.`);
if (missing.size) throw new Error('Missing references: ' + [...missing].join('\n'));
