'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('path');
const { chromium } = require('playwright');
const { iniciar } = require('./servidor.cjs');

const AXE = require.resolve('axe-core/axe.min.js');
let srv, nav;
test.before(async () => { srv = await iniciar(); nav = await chromium.launch(); });
test.after(async () => { await nav?.close(); await srv?.cerrar(); });

async function pagina(ruta = '', opciones = {}) {
  const p = await nav.newPage({ viewport: { width: 1280, height: 800 }, ...opciones });
  const errores = [];
  p.on('pageerror', (e) => errores.push(e.message));
  p.on('console', (m) => { if (m.type() === 'error') errores.push(m.text()); });
  const r = await p.goto(srv.url + ruta, { waitUntil: 'networkidle' });
  return { p, r, errores };
}
const leer = (p, sel) => p.locator(sel).textContent();

test('el inicio carga sin errores, con la letra y el plano', async () => {
  const { p, r, errores } = await pagina();
  assert.equal(r.status(), 200);
  assert.deepEqual(errores, []);
  assert.equal(await p.evaluate(() => document.fonts.check('600 40px "Archivo"') && document.fonts.check('400 16px "IBM Plex Sans"')), true);
  assert.equal(await p.locator('.inicio-figura svg.terreno').count(), 1);
  await p.close();
});

test('en celular todo va en una sola columna', async () => {
  const { p } = await pagina('', { viewport: { width: 375, height: 800 } });
  const columnas = await p.evaluate(() => ['.inicio-grilla', '.seccion-cabeza', '.servicios', '.contacto-grilla', '.pie-grilla']
    .map((s) => [s, getComputedStyle(document.querySelector(s)).gridTemplateColumns.split(' ').length]));
  for (const [s, n] of columnas) assert.equal(n, 1, s);
  await p.close();
});

test('en computador no se ve "Llamar" ni la barra fija; en celular sí', async () => {
  const { p } = await pagina();
  assert.equal(await p.locator('a[href^="tel:"].boton:visible').count(), 0);
  assert.equal(await p.locator('.barra-movil').isVisible(), false);
  assert.equal(await p.locator('.canal a[href^="mailto:gftopcol@gmail.com"]').isVisible(), true);
  await p.close();
  const ctx = await nav.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  const m = await ctx.newPage();
  await m.goto(srv.url, { waitUntil: 'networkidle' });
  assert.equal(await m.locator('.barra-movil').isVisible(), true);
  assert.equal(await m.locator('.barra-movil a[href^="tel:"]').isVisible(), true);
  assert.equal(await m.locator('.canal a[href^="tel:"]').isVisible(), true);
  const ancho = await m.evaluate(() => document.documentElement.scrollWidth);
  assert.ok(ancho <= 390, `mide ${ancho}px`);
  await ctx.close();
});

test('no hay desbordes horizontales en celular, tableta y escritorio', async () => {
  for (const ruta of ['', 'privacidad.html', 'no-existe']) {
    for (const width of [320, 375, 768, 1024, 1440]) {
      const { p } = await pagina(ruta, { viewport: { width, height: 800 } });
      const ancho = await p.evaluate(() => document.documentElement.scrollWidth);
      assert.ok(ancho <= width, `/${ruta} a ${width}px mide ${ancho}px`);
      await p.close();
    }
  }
});

test('accesibilidad (axe) sin fallas en las tres páginas', async () => {
  for (const ruta of ['', 'privacidad.html', 'no-existe']) {
    const { p } = await pagina(ruta);
    await p.addScriptTag({ path: AXE });
    const fallas = await p.evaluate(async () => (await window.axe.run(document, { runOnly: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice'] })).violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`));
    assert.deepEqual(fallas, [], `/${ruta}`);
    await p.close();
  }
});

test('la página 404 responde 404 y conserva el estilo', async () => {
  const { p, r, errores } = await pagina('carpeta/que/no/existe');
  assert.equal(r.status(), 404);
  assert.deepEqual(errores.filter((e) => !/status of 404/.test(e)), [], 'solo la página misma puede dar 404');
  assert.equal(await p.locator('h1').textContent(), 'Esta página no existe');
  assert.equal(await p.evaluate(() => getComputedStyle(document.querySelector('.barra')).position), 'sticky');
  await p.close();
});

test('/landing/ lleva al inicio', async () => {
  const { p } = await pagina('landing/');
  await p.waitForURL(srv.url);
  assert.equal(await p.locator('h1').count(), 1);
  await p.close();
});

