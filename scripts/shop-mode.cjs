// Run node scripts/shop-mode.cjs prelaunch or node scripts/shop-mode.cjs live.
// Review shop-live.json and the Central time clock in assets/js/shop-hours.js before opening.
const fs = require('node:fs');
const path = require('node:path');
const live = require('./shop-live.json');
const mode = process.argv[2];
if (!['prelaunch', 'live'].includes(mode)) throw Error('Choose prelaunch or live');
const pending = mode === 'prelaunch';
const placeholders = {
  status: live.status.replace('Shop hours', 'closed today'),
  schedule: live.schedule.replace(/<div id="weekly-hours">[\s\S]*$/,
    '<div id="weekly-hours" class="schedule-pending">hours - <mark>coming soon</mark></div></div>'),
  stand: 'hours - coming soon',
  profile: '<article class="about-profile profile-pending">coming<br>soon!</article>',
  estimate: ''
};
const pages = ['', 'about/', 'bike-shop/', 'events/', 'grit-fest/', 'programs/', 'store/', 'volunteer/'];
const remaining = new Set(Object.keys(live.prices));
const sections = new Set(Object.keys(placeholders));
const changes = pages.map(dir => {
  const file = path.join(__dirname, '..', dir, 'index.html');
  let html = fs.readFileSync(file, 'utf8');
  html = html.replace(/<!-- launch:(\w+) -->[\s\S]*?<!-- \/launch -->/g, (_, key) => {
    if (!sections.delete(key) || !live[key]) throw Error('Invalid launch section ' + key);
    return '<!-- launch:' + key + ' -->' + (pending ? placeholders[key] : live[key]) + '<!-- /launch -->';
  });
  const hours = /<span>(?:Hours:<br>[^<]+|hours -<br>coming soon)<\/span>/;
  if (!hours.test(html)) throw Error('Missing footer hours in ' + file);
  html = html.replace(hours, pending ? '<span>hours -<br>coming soon</span>' : '<span>Hours:<br>Wed–Sat, 11am–7pm</span>');
  if (dir === 'bike-shop/') {
    const prices = /((?:<dt>|<h3>|<summary><span>)([^<>]+?)(?:<\/dt><dd>| <span>|<\/span><span class="service-price">))([^<]+)/g;
    html = html.replace(prices, (_, prefix, service) => {
      if (!remaining.delete(service)) throw Error('Check price for ' + service);
      return prefix + (pending ? '$-' : live.prices[service]);
    });
    if (pending && /\$\d/.test(html)) throw Error('Unmasked price');
  }
  return {file, html};
});
if (remaining.size || sections.size) throw Error('Missing entries ' + [...remaining, ...sections]);
for (const {file, html} of changes) fs.writeFileSync(file, html);
console.log('Shop mode set to ' + mode);
