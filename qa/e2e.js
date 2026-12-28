// End-to-end + responsive QA for the Brief & Build site.
// usage: node e2e.js <baseUrl> <outDir>
const { chromium } = require('playwright');
const fs = require('fs');
const BASE = process.argv[2] || 'http://localhost:3100';
const OUT = process.argv[3] || './qa';
fs.mkdirSync(OUT, { recursive: true });

const results = [];
const ok = (name, pass, detail = '') => { results.push({ name, pass, detail }); console.log(`${pass ? 'PASS' : 'FAIL'}  ${name}${detail ? '  — ' + detail : ''}`); };
const IGNORE = /va\.vercel-scripts|vercel-insights|_vercel\/insights|TUNNEL|status of 400/;

function watch(page, bag) {
  page.on('console', (m) => { if (m.type() === 'error' && !IGNORE.test(m.text())) bag.push('console: ' + m.text().slice(0, 200)); });
  page.on('pageerror', (e) => bag.push('pageerror: ' + e.message.slice(0, 200)));
  page.on('requestfailed', (r) => { if (!IGNORE.test(r.url())) bag.push('requestfailed: ' + r.url()); });
  page.on('response', (r) => { if (r.status() >= 400 && !IGNORE.test(r.url()) && !r.url().includes('/api/lead')) bag.push(`http ${r.status()}: ${r.url()}`); });
}

async function scrollThrough(page) {
  const H = await page.evaluate(() => document.documentElement.scrollHeight);
  for (let y = 0; y < H; y += 300) { await page.evaluate((v) => window.scrollTo(0, v), y); await page.waitForTimeout(60); }
  await page.waitForTimeout(1200);
  await page.evaluate(() => window.scrollTo(0, 0)); await page.waitForTimeout(300);
}

async function layoutAudit(page, mobile) {
  return page.evaluate((mobile) => {
    const vw = document.documentElement.clientWidth;
    const clipped = (el) => { for (let a = el.parentElement; a; a = a.parentElement) { const cs = getComputedStyle(a); if (cs.overflowX !== 'visible' || cs.position === 'fixed') return true; } return false; };
    const visible = (el) => { const r = el.getBoundingClientRect(); const cs = getComputedStyle(el); return r.width > 0 && r.height > 0 && cs.visibility !== 'hidden' && cs.display !== 'none'; };
    const overflow = [...document.querySelectorAll('body *')].filter((el) => visible(el) && el.getBoundingClientRect().right > vw + 1 && !clipped(el)).slice(0, 5)
      .map((el) => `${el.tagName.toLowerCase()}.${String(el.className).slice(0, 60)}`);
    const tiny = [...document.querySelectorAll('body *')].filter((el) => visible(el) && [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim()) && parseFloat(getComputedStyle(el).fontSize) < 11.5 && !el.closest('[aria-hidden="true"],[aria-hidden=""]'))
      .slice(0, 6).map((el) => `${el.textContent.trim().slice(0, 30)} (${getComputedStyle(el).fontSize})`);
    const small = !mobile ? [] : [...document.querySelectorAll('a[href], button')].filter((el) => visible(el) && !el.closest('[aria-hidden="true"]')).filter((el) => { const r = el.getBoundingClientRect(); return r.height < 40 && r.width < 200 && el.closest('nav,header,footer,form,section'); })
      .slice(0, 8).map((el) => `${(el.textContent || el.getAttribute('aria-label') || '').trim().slice(0, 24)} ${Math.round(el.getBoundingClientRect().width)}x${Math.round(el.getBoundingClientRect().height)}`);
    // lazy pictures inside a hidden block are never downloaded on purpose (the story's stills while it moves)
    const images = [...document.images].filter((i) => !(i.loading === 'lazy' && i.getClientRects().length === 0)).filter((i) => !i.complete || i.naturalWidth === 0).map((i) => i.src);
    return { scrollWidth: document.documentElement.scrollWidth, vw, overflow, tiny, small, images };
  }, mobile);
}

(async () => {
  const browser = await chromium.launch();

  // ---------- A. responsive sweep ----------
  const widths = [[1920, 1080, false], [1440, 900, false], [1024, 768, false], [768, 1024, true], [390, 844, true], [360, 780, true], [320, 640, true]];
  for (const [w, h, mobile] of widths) {
    const ctx = await browser.newContext({ viewport: { width: w, height: h }, isMobile: mobile, hasTouch: mobile });
    const page = await ctx.newPage(); const bag = []; watch(page, bag);
    await page.goto(BASE + '/', { waitUntil: 'networkidle' }); await page.waitForTimeout(2200);
    await page.screenshot({ path: `${OUT}/w${w}-hero.png` });
    await scrollThrough(page);
    await page.screenshot({ path: `${OUT}/w${w}-full.png`, fullPage: true });
    const a = await layoutAudit(page, mobile);
    ok(`[${w}px] no horizontal overflow`, a.scrollWidth <= a.vw && a.overflow.length === 0, a.overflow.join(' | ') || `scrollWidth ${a.scrollWidth}`);
    ok(`[${w}px] no text under 11.5px`, a.tiny.length === 0, a.tiny.join(' | '));
    if (mobile) ok(`[${w}px] tap targets >= 40px tall`, a.small.length === 0, a.small.join(' | '));
    ok(`[${w}px] images load`, a.images.length === 0, a.images.join(' | '));
    ok(`[${w}px] no console/page/network errors`, bag.length === 0, bag.slice(0, 4).join(' | '));
    await ctx.close();
  }

  // ---------- B. desktop interactions ----------
  {
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    const page = await ctx.newPage(); const bag = []; watch(page, bag);
    await page.goto(BASE + '/', { waitUntil: 'networkidle' }); await page.waitForTimeout(1500);

    // meta + icons
    const meta = await page.evaluate(() => ({
      title: document.title, desc: document.querySelector('meta[name=description]')?.content,
      og: document.querySelector('meta[property="og:image"]')?.content,
      icons: [...document.querySelectorAll('link[rel~=icon],link[rel=apple-touch-icon]')].map((l) => l.getAttribute('href')),
      h1: document.querySelectorAll('h1').length, lang: document.documentElement.lang,
    }));
    ok('title set', /Brief & Build/.test(meta.title), meta.title);
    ok('meta description set', (meta.desc || '').length > 60, (meta.desc || '').slice(0, 80));
    ok('one <h1>', meta.h1 === 1, String(meta.h1));
    ok('html lang', meta.lang === 'en', meta.lang);
    ok('favicon + icon.svg + apple icon linked', meta.icons.length >= 3, meta.icons.join(', '));
    for (const path of ['/favicon.ico', '/icon.svg', '/apple-icon.png', '/images/og.png', '/robots.txt', '/sitemap.xml']) {
      const r = await page.request.get(BASE + path); ok(`GET ${path} 200`, r.status() === 200, String(r.status()));
    }

    // personal-details scan of rendered HTML + client JS
    const html = await page.content();
    const scripts = await page.evaluate(() => [...document.scripts].map((s) => s.src).filter(Boolean));
    let js = '';
    for (const s of scripts) { try { js += await (await page.request.get(s)).text(); } catch {} }
    const textOnly = await page.evaluate(() => document.body.innerText);
    ok('no personal name in visible text', !/rudra|sharma/i.test(textOnly));
    ok('no location in visible text', !/jaipur|india|delhi/i.test(textOnly));
    ok('no personal email shown as text', !/@gmail\.com/i.test(textOnly));
    const jsHits = (js.replace(/rudrasharma93511@gmail\.com/gi, '').match(/rudra[a-z_]*/gi) || []);
    ok('no personal name in client scripts (besides contact email)', jsHits.length === 0, [...new Set(jsHits)].slice(0, 5).join(', '));
    ok('no people-helped / page-view counter', !/people helped|page views/i.test(textOnly));

    // logo
    const logo = page.locator('header a[href="#top"] svg');
    ok('logo mark in nav', (await logo.count()) === 1);
    ok('logo mark in footer', (await page.locator('footer a[href="#top"] svg').count()) === 1);

    // nav links land under the nav
    for (const [href, id] of [['#services', 'services'], ['#studio', 'studio'], ['#process', 'process']]) {
      await page.mouse.wheel(0, -200); await page.waitForTimeout(600); // the nav hides on the way down, as designed
      await page.locator(`header nav a[href="${href}"]`).first().click(); await page.waitForTimeout(1400);
      const top = await page.evaluate((id) => Math.round(document.getElementById(id).getBoundingClientRect().top), id);
      ok(`nav ${href} scrolls to section`, top >= -2 && top <= 120, `top ${top}`);
    }
    await page.mouse.wheel(0, -200); await page.waitForTimeout(600);
    await page.locator('header a[href="#top"]').click();
    // the page is long since the paper story, so give the smooth scroll up to 4s to arrive
    await page.waitForFunction(() => scrollY < 5, null, { timeout: 4000 }).catch(() => {});
    ok('logo link returns to top', (await page.evaluate(() => scrollY)) < 5, String(await page.evaluate(() => scrollY)));

    // brief row -> sheet: focus, trap, esc, return focus
    await page.locator('#start-here').scrollIntoViewIfNeeded(); await page.waitForTimeout(900);
    const row = page.locator('#start-here ol button').first();
    await row.click(); await page.waitForTimeout(700);
    ok('brief row opens sheet', (await page.locator('[role=dialog]').count()) === 1);
    ok('focus moves to Close', (await page.evaluate(() => document.activeElement?.textContent?.trim())) === 'Close');
    for (let i = 0; i < 6; i++) await page.keyboard.press('Tab');
    ok('focus stays inside sheet', await page.evaluate(() => !!document.activeElement.closest('[role=dialog]')));
    await page.keyboard.press('Escape'); await page.waitForTimeout(600);
    ok('Esc closes sheet', (await page.locator('[role=dialog]').count()) === 0);
    ok('focus returns to opener', await page.evaluate(() => document.activeElement?.closest('#start-here ol') !== null));
    ok('page scroll unlocked after close', (await page.evaluate(() => getComputedStyle(document.documentElement).overflow)) !== 'hidden');

    // sheet CTA -> form prefilled at step 2
    await row.click(); await page.waitForTimeout(700);
    const cta = page.locator('[role=dialog] button').filter({ hasNotText: 'Close' }).last();
    const ctaText = (await cta.textContent()).trim();
    await cta.click(); await page.waitForTimeout(1800);
    const formTop = await page.evaluate(() => Math.round(document.getElementById('start').getBoundingClientRect().top));
    ok(`sheet CTA "${ctaText}" closes sheet`, (await page.locator('[role=dialog]').count()) === 0);
    ok('sheet CTA scrolls to form', formTop >= -2 && formTop <= 140, `top ${formTop}`);
    ok('form pre-filled to step 2', /Step 2 of 4/i.test(await page.locator('#start').innerText()));

    // services list + figure panel
    await page.locator('#services').scrollIntoViewIfNeeded(); await page.waitForTimeout(800);
    await page.locator('#services ul button').first().click(); await page.waitForTimeout(700);
    ok('service row opens sheet', (await page.locator('[role=dialog]').count()) === 1, await page.locator('[role=dialog] h3').textContent());
    await page.mouse.click(10, 450); await page.waitForTimeout(600);
    ok('backdrop click closes sheet', (await page.locator('[role=dialog]').count()) === 0);

    // studio card
    await page.locator('#studio').scrollIntoViewIfNeeded(); await page.waitForTimeout(800);
    await page.locator('#studio ul button').nth(2).click(); await page.waitForTimeout(700);
    ok('studio card opens sheet', (await page.locator('[role=dialog]').count()) === 1, await page.locator('[role=dialog] h3').textContent());
    await page.keyboard.press('Escape'); await page.waitForTimeout(500);

    // form: full flow incl. validation
    await page.reload({ waitUntil: 'networkidle' }); await page.waitForTimeout(800);
    await page.locator('#start').scrollIntoViewIfNeeded(); await page.waitForTimeout(800);
    const next = page.locator('#start button', { hasText: /^Next/ });
    ok('step 1 Next disabled until a need is chosen', await next.isDisabled());
    await page.locator('#start button', { hasText: 'Website / web app' }).click();
    ok('step 1 Next enabled after choice', await next.isEnabled());
    await next.click(); await page.waitForTimeout(400);
    ok('step 2 Next disabled while empty', await next.isDisabled());
    await page.locator('#start textarea').fill('We run a small clinic and need online booking with reminders.');
    await next.click(); await page.waitForTimeout(400);
    await page.locator('#start button', { hasText: 'Back' }).click(); await page.waitForTimeout(400);
    ok('Back keeps typed details', (await page.locator('#start textarea').inputValue()).includes('clinic'));
    await next.click(); await page.waitForTimeout(400);
    await page.locator('#start button', { hasText: 'This week' }).click(); await next.click(); await page.waitForTimeout(400);
    await page.locator('#start input[autocomplete=name]').fill('QA Tester');
    await page.locator('#start input[type=email]').fill('not-an-email@');
    await page.locator('#start button', { hasText: /^Send/ }).click(); await page.waitForTimeout(1200);
    const err = await page.locator('#start [role=alert]').textContent().catch(() => '');
    ok('invalid email shows a clear error', /email/i.test(err || ''), err);
    await page.locator('#start input[type=email]').fill('qa@example.com');
    await page.locator('#start button', { hasText: /^Send/ }).click(); await page.waitForTimeout(1500);
    ok('valid submission shows success', /Got it/.test(await page.locator('#start').innerText()));

    // easter egg
    await page.locator('body').click({ position: { x: 5, y: 5 } });
    await page.keyboard.type('whoami'); await page.waitForTimeout(500);
    const egg = await page.locator('[role=dialog][aria-label=whoami]').count();
    ok('whoami easter egg opens', egg === 1);
    if (egg) { ok('easter egg has no personal details', !/rudra|sharma|jaipur/i.test(await page.locator('[aria-label=whoami]').innerText())); await page.keyboard.press('Escape'); }

    ok('desktop run: no console/page/network errors', bag.length === 0, bag.slice(0, 4).join(' | '));
    await ctx.close();
  }

  // ---------- C. mobile interactions ----------
  {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
    const page = await ctx.newPage(); const bag = []; watch(page, bag);
    await page.goto(BASE + '/', { waitUntil: 'networkidle' }); await page.waitForTimeout(1500);
    await page.getByRole('button', { name: 'Menu' }).tap(); await page.waitForTimeout(400);
    ok('mobile menu opens', (await page.locator('#mobile-menu').count()) === 1);
    await page.screenshot({ path: `${OUT}/m-menu.png` });
    await page.locator('#mobile-menu a[href="#process"]').tap(); await page.waitForTimeout(1500);
    const top = await page.evaluate(() => Math.round(document.getElementById('process').getBoundingClientRect().top));
    ok('mobile menu link scrolls to section and closes', (await page.locator('#mobile-menu').count()) === 0 && top >= -2 && top <= 140, `top ${top}`);
    await page.locator('#start-here ol button').nth(1).tap(); await page.waitForTimeout(800);
    await page.screenshot({ path: `${OUT}/m-sheet.png` });
    const sheetBox = await page.locator('[role=dialog]').boundingBox();
    ok('mobile sheet fits the screen', sheetBox && sheetBox.width <= 390 && sheetBox.y >= 0, JSON.stringify(sheetBox));
    await page.getByRole('button', { name: 'Close' }).first().tap(); await page.waitForTimeout(600);
    ok('mobile sheet closes', (await page.locator('[role=dialog]').count()) === 0);
    ok('mobile run: no console/page/network errors', bag.length === 0, bag.slice(0, 4).join(' | '));
    await ctx.close();
  }

  // ---------- D. reduced motion + no JS ----------
  {
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' });
    const page = await ctx.newPage(); const bag = []; watch(page, bag);
    await page.goto(BASE + '/', { waitUntil: 'networkidle' }); await page.waitForTimeout(1500);
    ok('reduced motion: no hydration/console errors', bag.length === 0, bag.slice(0, 3).join(' | '));
    await ctx.close();
    const nojs = await browser.newContext({ viewport: { width: 1440, height: 900 }, javaScriptEnabled: false });
    const p2 = await nojs.newPage(); await p2.goto(BASE + '/', { waitUntil: 'networkidle' });
    const hidden = await p2.evaluate(() => [...document.querySelectorAll('main section h2')].filter((h) => { let e = h; while (e) { if (parseFloat(getComputedStyle(e).opacity) < 0.1) return true; e = e.parentElement; } return false; }).length);
    ok('without JavaScript, section headings are visible', hidden === 0, `${hidden} hidden`);
    await p2.screenshot({ path: `${OUT}/nojs.png`, fullPage: false });
    await nojs.close();
  }

  // ---------- E. 404, APIs, admin ----------
  {
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    const page = await ctx.newPage();
    const r404 = await page.goto(BASE + '/this-page-does-not-exist', { waitUntil: 'networkidle' });
    ok('unknown URL returns 404', r404.status() === 404, String(r404.status()));
    await page.screenshot({ path: `${OUT}/404.png` });
    ok('404 page links back home', (await page.locator('a[href="/"]').count()) > 0);

    const api = page.request;
    let r = await api.post(BASE + '/api/lead', { data: {} });
    ok('lead API rejects empty body (4xx)', r.status() >= 400 && r.status() < 500, String(r.status()));
    r = await api.post(BASE + '/api/lead', { data: { need: 'Data', details: 'x', name: 'A', email: 'bad', sessionId: 's' } });
    ok('lead API rejects invalid email', r.status() === 400 && /invalid_email/.test(await r.text()), String(r.status()));
    r = await api.post(BASE + '/api/lead', { data: { need: 'Data', details: 'bot', name: 'Bot', email: 'bot@example.com', website: 'http://spam', sessionId: 's' } });
    ok('lead API: honeypot does not error', r.status() < 500, String(r.status()));
    r = await api.post(BASE + '/api/track', { data: { name: 'page_view', path: '/', visitorId: 'qa', sessionId: 'qa', timestamp: Date.now(), device: 'desktop', testMode: true } });
    ok('track API accepts a valid event', r.status() < 300, String(r.status()));
    r = await api.post(BASE + '/api/track', { data: { name: 'not_a_real_event' } });
    ok('track API rejects an unknown event', r.status() >= 400 && r.status() < 500, String(r.status()));
    r = await api.get(BASE + '/api/analytics/summary');
    ok('analytics summary requires login', r.status() === 401 || r.status() === 403, String(r.status()));

    await page.goto(BASE + '/admin/analytics', { waitUntil: 'networkidle' });
    await page.locator('input[type=password]').fill('wrong-password'); await page.keyboard.press('Enter'); await page.waitForTimeout(1200);
    ok('admin: wrong password shows error', (await page.locator('input[type=password]').count()) === 1 && /incorrect|invalid|wrong/i.test(await page.locator('body').innerText()), (await page.locator('body').innerText()).slice(0, 80));
    await page.locator('input[type=password]').fill('test-pass-123'); await page.keyboard.press('Enter'); await page.waitForTimeout(2500);
    ok('admin: correct password opens dashboard', /analytics dashboard/i.test(await page.locator('body').innerText()));
    await page.screenshot({ path: `${OUT}/admin.png` });
    const out = page.getByRole('button', { name: /sign out/i });
    if (await out.count()) { await out.click(); await page.waitForTimeout(1500); ok('admin: sign out returns to login', (await page.locator('input[type=password]').count()) === 1); }
    await ctx.close();
  }

  await browser.close();
  const failed = results.filter((r) => !r.pass);
  console.log(`\n${results.length - failed.length}/${results.length} passed`);
  fs.writeFileSync(`${OUT}/results.json`, JSON.stringify(results, null, 1));
})();
