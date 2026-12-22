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
    assert.ok(h.startsWith(WA), h);
    const t = new URL(h).searchParams.get('text');
    if (t !== null) assert.match(t, /orçamento/i);
  }
  assert.equal(await page.locator('a.whatsapp-flutuante').count(), 1);
  await page.close();
});

test('carrossel anda com as setas e para nas pontas', async () => {
  const { page } = await open(900, 800);
  const track = page.locator('[data-carrossel] .trilho');
  assert.equal(await page.isDisabled('[data-carrossel] .seta-anterior'), true, 'seta da esquerda desativada no início');
  const before = await track.evaluate((el) => el.scrollLeft);
  await page.click('[data-carrossel] .seta-proxima');
  await page.waitForTimeout(700);
  const after = await track.evaluate((el) => el.scrollLeft);
  assert.ok(after > before, 'rolou para a direita');
  for (let i = 0; i < 10 && await page.isEnabled('[data-carrossel] .seta-proxima'); i++) {
    await page.click('[data-carrossel] .seta-proxima');
    await page.waitForTimeout(500);
  }
  assert.equal(await page.isDisabled('[data-carrossel] .seta-proxima'), true, 'seta da direita desativa no fim');
  assert.equal(await page.isEnabled('[data-carrossel] .seta-anterior'), true, 'seta da esquerda ativa no fim');
  assert.equal(await page.locator('[data-carrossel] .trilho img').count(), 4);
  await page.close();
});

test('clicar numa foto abre ampliada e Esc fecha', async () => {
  const { page } = await open();
  await page.click('[data-carrossel] .trilho button >> nth=0');
  await page.waitForSelector('dialog.ampliada[open]');
  const src = await page.getAttribute('dialog.ampliada img', 'src');
  assert.ok(src && src.includes('peca-'), src);
  await page.keyboard.press('Escape');
  await page.waitForSelector('dialog.ampliada:not([open])', { state: 'attached' });
  await page.close();
});

test('fotos mantêm a proporção e não ficam gigantes', async () => {
  for (const [w, h] of [[1366, 800], [390, 844]]) {
    const { page } = await open(w, h);
    const sizes = await page.$$eval('.trilho img, .sobre-foto', (imgs) => imgs.map((i) => {
      const r = i.getBoundingClientRect();
      return { cls: i.className, w: r.width, h: r.height };
    }));
    for (const s of sizes) {
      if (s.cls !== 'sobre-foto') assert.ok(Math.abs(s.h / s.w - 0.75) < 0.02, `carrossel fora de 4:3 em ${w}px: ${JSON.stringify(s)}`);
      assert.ok(s.h <= 600, `foto alta demais em ${w}px: ${JSON.stringify(s)}`);
    }
    await page.close();
  }
});

test('contato traz telefone do escritório, e-mails e diferenciais passados pelo cliente', async () => {
  const { page } = await open(1366, 800);
  const contato = await page.textContent('#contato');
  assert.match(contato, /\(48\) 3618-0662/);
  assert.match(contato, /modelacaomodelar@hotmail\.com/);
  assert.match(contato, /modelacaomodelar@gmail\.com/);
  const topo = await page.textContent('.destaque');
  assert.match(topo, /dimensional/i);
  assert.match(topo, /estoque/i);
  const ld = JSON.parse(await page.textContent('script[type="application/ld+json"]'));
  assert.equal(ld.email, 'modelacaomodelar@hotmail.com');
  await page.close();
});

test('capa mostra só a marca, e o site não expõe o maquinário', async () => {
  const { page } = await open(1366, 800);
  const capa = page.locator('.topo');
  assert.equal(await capa.locator('img.logo').count(), 1);
  assert.equal(await capa.locator('ul').count(), 0);
  const logo = await capa.locator('img.logo').boundingBox();
  assert.ok(logo.width >= 500, `logo pequena demais na capa: ${logo.width}px`);
  const texto = (await page.textContent('body')).toLowerCase();
  for (const m of ['router', 'cnc', 'desengrossadeira', 'plaina', 'tupia', 'serra fita', 'serra circular', 'lixadeira', 'prensa', 'furadeira', 'meia-esquadria']) {
    assert.ok(!texto.includes(m), `site não pode citar a máquina: ${m}`);
  }
  await page.close();
});

test('"Quem somos" vem logo depois da capa, com texto próprio (não copiado do Instagram)', async () => {
  const { page } = await open(1366, 800);
  const depois = await page.$eval('header.topo', (h) => h.nextElementSibling.id);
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
