// Testes de fumaça do site. Rodar: node --test tests/
// Usa o Playwright já instalado e serve a pasta site/ localmente.
// Para testar o site publicado: SITE_URL=https://... node --test tests/
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require('playwright');

const ROOT = path.join(__dirname, '..', 'site');
const WA = 'https://wa.me/5548996039758';
const WA_ESCRITORIO = 'https://wa.me/5548936180662';
const TYPES = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.xml': 'application/xml', '.txt': 'text/plain' };

let server, browser, base;

before(async () => {
  if (process.env.SITE_URL) {
    base = process.env.SITE_URL.replace(/\/$/, '');
  } else {
    server = http.createServer((req, res) => {
      let p = decodeURIComponent(new URL(req.url, 'http://x').pathname);
      if (p.endsWith('/')) p += 'index.html';
      const f = path.join(ROOT, path.normalize(p));
      if (!f.startsWith(ROOT) || !fs.existsSync(f)) { res.writeHead(404); return res.end('404'); }
      res.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream' });
      fs.createReadStream(f).pipe(res);
    });
    await new Promise((r) => server.listen(0, '127.0.0.1', r));
    base = `http://127.0.0.1:${server.address().port}`;
  }
  browser = await chromium.launch();
});

after(async () => {
  await browser?.close();
  server?.close();
});

async function open(width = 1366, height = 800) {
  const page = await browser.newPage({ viewport: { width, height } });
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error' && !/fonts\.(googleapis|gstatic)/.test(m.text())) errors.push(m.text()); });
  page.on('requestfailed', (r) => { if (!/fonts\.(googleapis|gstatic)/.test(r.url())) errors.push('falhou: ' + r.url()); });
  await page.goto(base + '/', { waitUntil: 'load' });
  return { page, errors };
}

test('carrega sem erros e todas as imagens aparecem', async () => {
  const { page, errors } = await open();
  await page.evaluate(async () => {
    for (const img of document.images) { img.loading = 'eager'; }
    await Promise.all([...document.images].map((i) => i.complete ? null : new Promise((r) => { i.onload = i.onerror = r; })));
  });
  const broken = await page.$$eval('img:not(dialog img)', (imgs) => imgs.filter((i) => !i.naturalWidth).map((i) => i.getAttribute('src')));
  assert.deepEqual(broken, []);
  assert.deepEqual(errors, []);
  await page.close();
});

test('SEO: título, descrição e dados de empresa local', async () => {
  const { page } = await open();
  assert.match(await page.title(), /Modelos para fundição/);
  assert.match(await page.title(), /Criciúma/);
  const desc = await page.getAttribute('meta[name="description"]', 'content');
  assert.ok(desc && desc.length > 80 && desc.length <= 160, 'descrição entre 80 e 160 caracteres');
  const ld = JSON.parse(await page.textContent('script[type="application/ld+json"]'));
  assert.equal(ld['@type'], 'LocalBusiness');
  assert.equal(ld.telephone, '+55-48-99603-9758');
  assert.equal(ld.address.addressLocality, 'Criciúma');
  assert.equal(await page.locator('h1').count(), 1);
  await page.close();
});

test('não cita scanner 3D', async () => {
  const { page } = await open();
  const text = (await page.textContent('body')).toLowerCase();
  assert.ok(!text.includes('scanner'), 'texto não pode falar de scanner');
  await page.close();
});

test('no celular nada vaza para os lados', async () => {
  const { page } = await open(390, 844);
  const { sw, iw } = await page.evaluate(() => ({ sw: document.documentElement.scrollWidth, iw: window.innerWidth }));
  assert.ok(sw <= iw, `scrollWidth ${sw} > ${iw}`);
  await page.close();
});

test('links do WhatsApp apontam para o número certo, com mensagem codificada', async () => {
  const { page } = await open();
  const hrefs = await page.$$eval('a[href*="wa.me"]', (as) => as.map((a) => a.href));
  assert.ok(hrefs.length >= 3, 'pelo menos 3 links de WhatsApp');
  for (const h of hrefs) {
    assert.ok(h.startsWith(WA) || h.startsWith(WA_ESCRITORIO), h);
    const t = new URL(h).searchParams.get('text');
    if (t !== null) assert.match(t, /orçamento/i);
  }
  assert.equal(await page.locator('a.whatsapp-flutuante').count(), 1);
  await page.close();
});

test('ícone flutuante do WhatsApp abre o número do escritório', async () => {
  const { page } = await open(390, 800);
  const menu = page.locator('#wa-menu');
  assert.equal(await menu.isVisible(), false);
  await page.click('a.whatsapp-flutuante');
  assert.equal(await menu.isVisible(), true);
  const hrefs = await menu.locator('a').evaluateAll((as) => as.map((a) => a.href));
  assert.equal(hrefs.length, 1);
  assert.ok(hrefs[0].startsWith(WA_ESCRITORIO));
  assert.match(await menu.innerText(), /Escritório \/ Orçamento/);
  await page.keyboard.press('Escape');
  assert.equal(await menu.isVisible(), false);
  await page.close();
});

test('galeria mostra os 21 trabalhos com legenda', async () => {
  const { page } = await open(1366, 800);
  assert.equal(await page.locator('.galeria figure:not([aria-hidden])').count(), 21);
  const legendas = await page.$$eval('.galeria figure:not([aria-hidden]) figcaption', (f) => f.map((x) => x.textContent.trim()));
  assert.equal(legendas.length, 21);
  for (const l of legendas) assert.ok(l.length > 5, 'legenda vazia');
  await page.close();
});

test('carrossel passa sozinho, sem setas, mesmo com o mouse em cima', async () => {
  const { page } = await open(1366, 800);
  await page.locator('#trabalhos').scrollIntoViewIfNeeded();
  await page.hover('.carrossel');
  const x = () => page.$eval('.galeria', (g) => new DOMMatrix(getComputedStyle(g).transform).m41);
  const a = await x();
  await page.waitForTimeout(1500);
  assert.ok((await x()) < a - 5, 'carrossel parado');
  assert.equal(await page.locator('.car-seta, .car-pontos').count(), 0);
  assert.equal(await page.locator('.galeria .slide:not([aria-hidden])').count(), 21);
  await page.close();
});

test('clicar numa foto abre ampliada e Esc fecha', async () => {
  const { page } = await open();
  await page.click('.galeria button >> nth=0', { force: true });
  await page.waitForSelector('dialog.ampliada[open]');
  const src = await page.getAttribute('dialog.ampliada img', 'src');
  assert.ok(src && src.includes('trabalho-'), src);
  await page.keyboard.press('Escape');
  await page.waitForSelector('dialog.ampliada:not([open])', { state: 'attached' });
  await page.close();
});

test('fotos mantêm a proporção e não ficam gigantes', async () => {
  for (const [w, h] of [[1366, 800], [390, 844]]) {
    const { page } = await open(w, h);
    await page.evaluate(() => document.querySelectorAll('.galeria img').forEach((i) => { i.loading = 'eager'; }));
    await page.waitForFunction(() => [...document.querySelectorAll('.galeria img')].every((i) => i.complete && i.naturalWidth > 0), null, { timeout: 15000 });
    const sizes = await page.$$eval('.galeria img', (imgs) => imgs.map((i) => {
      const r = i.getBoundingClientRect();
      return { w: r.width, h: r.height, nat: i.naturalHeight / i.naturalWidth };
    }));
    for (const s of sizes) {
      assert.ok(Math.abs(s.h / s.w - s.nat) < 0.02, `foto distorcida em ${w}px: ${JSON.stringify(s)}`);
      assert.ok(s.h <= 600, `foto alta demais em ${w}px: ${JSON.stringify(s)}`);
    }
    await page.close();
  }
});

test('menu do topo leva a cada seção', async () => {
  const { page } = await open(1366, 800);
  const alvos = await page.$$eval('.menu a[href^="#"]', (as) => as.map((a) => a.getAttribute('href')));
  assert.ok(alvos.length >= 5, 'menu com pelo menos 5 links');
  for (const h of alvos) assert.equal(await page.locator(h).count(), 1, `seção ${h} não existe`);
  await page.close();
});

test('sem formulário e sem faixa toda colorida (estilo padrão)', async () => {
  const { page } = await open(1366, 800);
  assert.equal(await page.locator('form, input, textarea, select').count(), 0, 'não pode ter campo de orçamento');
  const fundos = await page.$$eval('section, footer, header', (els) => els.map((e) => getComputedStyle(e).backgroundColor));
  for (const f of fundos) {
    const [r, g, b] = f.match(/\d+/g).map(Number);
    const sat = Math.max(r, g, b) - Math.min(r, g, b);
    assert.ok(sat < 40, `seção com fundo colorido: ${f}`);
  }
  await page.close();
});

test('contato traz telefone do escritório, e-mails e diferenciais passados pelo cliente', async () => {
  const { page } = await open(1366, 800);
  const contato = await page.textContent('#contato');
  assert.match(contato, /\(48\) 93618-0662/);
  assert.ok(await page.locator('#contato a[href^="https://wa.me/5548936180662"]').count() >= 1);
  assert.match(contato, /modelacaomodelar@hotmail\.com/);
  assert.match(contato, /modelacaomodelar@gmail\.com/);
  const topo = await page.textContent('#por-que');
  assert.match(topo, /dimensional/i);
  assert.match(topo, /estoque/i);
  const ld = JSON.parse(await page.textContent('script[type="application/ld+json"]'));
  assert.equal(ld.email, 'modelacaomodelar@hotmail.com');
  await page.close();
});

test('capa mostra a logo em destaque, e o site não expõe o maquinário', async () => {
  const { page } = await open(1366, 800);
  const capa = page.locator('.topo');
  assert.equal(await capa.locator('img.logo').count(), 1);
  const logo = await capa.locator('img.logo').boundingBox();
  assert.ok(logo.width >= 300, `logo pequena demais na capa: ${logo.width}px`);
  const texto = (await page.textContent('body')).toLowerCase();
  for (const m of ['desengrossadeira', 'plaina', 'tupia', 'serra fita', 'serra circular', 'lixadeira de disco', 'furadeira', 'meia-esquadria', 'meia esquadria']) {
    assert.ok(!texto.includes(m), `site não pode citar a máquina: ${m}`);
  }
  await page.close();
});

test('"Quem somos" vem logo depois da capa, com texto próprio (não copiado do Instagram)', async () => {
  const { page } = await open(1366, 800);
  const depois = await page.$eval('.topo', (h) => h.nextElementSibling.id);
  assert.equal(depois, 'quem-somos');
  const t = await page.textContent('#quem-somos');
  assert.match(t, /Quem somos/);
  assert.match(t, /nasceu da experiência de quem vive a modelação no dia a dia\. Fabricamos modelos para fundição/);
  assert.ok(!/década|funcionário|prestando serviço/.test(t), 'tirar a parte da década e do histórico');
  for (const frase of ['padrões elevados', 'ótimos acordos', 'maquinários apropriados', 'surgiu a oportunidade']) {
    assert.ok(!t.includes(frase), `trecho copiado do Instagram: ${frase}`);
  }
  await page.close();
});

test('"Quem somos" não mostra tempo de experiência', async () => {
  const { page } = await open(1366, 800);
  assert.ok(!/\b10\b|anos de experiência/.test(await page.textContent('#quem-somos')));
  await page.close();
});

test('site pede ao navegador para não escurecer as cores no modo escuro do celular', async () => {
  const { page } = await open(390, 800);
  assert.equal(await page.getAttribute('meta[name="color-scheme"]', 'content'), 'only light');
  assert.match(await page.evaluate(() => getComputedStyle(document.documentElement).colorScheme), /only/);
  await page.close();
});
