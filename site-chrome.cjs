const { readdirSync, readFileSync, writeFileSync } = require('node:fs');
const { join } = require('node:path');

const home = 'index.html';
const catalog = 'tours.html';
const logo = 'assets/mahaan-tours-logo.png';
const services = [
  ['custom.html', 'Custom holidays'],
  ['pilgrimage.html', 'Pilgrimage tours'],
  ['accommodation.html', 'Accommodation'],
  ['tickets.html', 'Ticket bookings'],
];

function link(page, url, label, className) {
  const href = url.startsWith(`${page}#`) ? url.slice(page.length) : url;
  const css = className ? ` class="${className}"` : '';
  const current = page === url ? ' aria-current="page"' : '';
  return `<a href="${href}"${css}${current}>${label}</a>`;
}

function brand(page, compact = false) {
  const image = `<img src="${logo}" alt="${compact ? '' : 'Mahaan Tours'}" width="1024" height="1024"${compact ? '' : ' loading="lazy"'}>`;
  const label = compact ? `<span class="way-logo-symbol" aria-hidden="true">${image}</span><span class="way-wordmark-name">Mahaan <span>Tours</span></span>` : image;
  return link(page, page === home ? '#site-top' : home, label, compact ? 'way-wordmark' : 'way-logo-full');
}

function header(page, isJourney) {
  const journeyLink = isJourney ? ' data-current-section' : '';
  const plan = page === home ? '#plan-your-trip' : 'custom.html#enquire';
  return `  <header class="site-header way-header">
    <div class="scroll-tracker" aria-hidden="true"></div>
    <div class="header-row way-shell">
      ${brand(page, true)}
      <button type="button" class="menu-toggle way-menu" aria-controls="site-nav" aria-expanded="false" hidden>Menu</button>
      <nav id="site-nav" class="way-nav" aria-label="Main navigation">
        <div class="way-nav-chapters">
          <span${journeyLink}>${link(page, catalog, 'The journeys')}</span>
          ${link(page, `${home}#our-way`, 'Our way')}
          <details class="way-nav-services" data-service-menu>
            <summary>Travel services</summary>
            <div class="way-nav-panel">
              ${services.map(([url, text]) => link(page, url, text)).join('\n              ')}
            </div>
          </details>
          ${link(page, 'about.html', 'About')}
          ${link(page, 'contact.html', 'Contact')}
        </div>
        ${link(page, plan, 'Plan your trip <span aria-hidden="true">↗</span>', 'way-nav-cta')}
      </nav>
    </div>
  </header>`;
}

function footer(page) {
  const explore = [
    [catalog, 'The journeys'], [`${home}#our-way`, 'Our way'],
    [`${home}#destination-notes`, 'Destination notes'], [`${home}#good-to-know`, 'Good to know'],
  ];
  return `  <footer class="site-footer way-footer">
    <div class="home-shell way-footer-inner">
      <div class="way-footer-top">
        <div class="way-footer-contact">${brand(page)}<p>Ahmedabad, Gujarat</p><a href="mailto:info@mahaantours.com">info@mahaantours.com</a></div>
        <div><p class="home-kicker">Explore</p><nav aria-label="Explore Mahaan">${explore.map(([url, text]) => link(page, url, text)).join('')}</nav></div>
        <div><p class="home-kicker">Travel services</p><nav aria-label="Mahaan travel services">${[...services, ['contact.html', 'Contact us']].map(([url, text]) => link(page, url, text)).join('')}</nav></div>
      </div>
      <span class="way-footer-mark" aria-hidden="true">Mahaan.</span>
      <div class="way-footer-bottom">
        <span>Mahaan Tours · Ahmedabad</span>
        <a href="#site-top">Back to top ↑</a>
      </div>
    </div>
  </footer>`;
}

const checksOnly = process.argv.includes('--check');
const pages = readdirSync(__dirname).filter((name) => name.endsWith('.html'));
for (const page of pages) {
  const file = join(__dirname, page);
  const original = readFileSync(file, 'utf8');
  if (!/<body class="wayfarer-ui\b/.test(original)) continue;

  const sections = [
    [/^  <header\b[^\r\n]*class="site-header way-header[^\r\n]*>[\s\S]*?^  <\/header>/m, header(page, original.includes('wayfarer-ui way-journey'))],
    [/^  <footer\b[^\r\n]*class="site-footer way-footer[^\r\n]*>[\s\S]*?^  <\/footer>/m, footer(page)],
  ];
  const newline = original.includes('\r\n') ? '\r\n' : '\n';
  let updated = original
    .replace(/(<body class="wayfarer-ui[^"]*")(?: id="site-top")?/, '$1 id="site-top"')
    .replace(/<main id="main"(?: tabindex="-1")?>/, '<main id="main" tabindex="-1">');
  for (const [pattern, markup] of sections) {
    if (!pattern.test(updated)) throw new Error(`Shared header or footer missing in ${page}`);
    updated = updated.replace(pattern, () => markup.replaceAll('\n', newline));
  }
  if (updated === original) continue;
  if (checksOnly) {
    process.exitCode = 1;
    console.error(`${page} needs npm run sync:layout`);
  } else {
    writeFileSync(file, updated);
  }
}
