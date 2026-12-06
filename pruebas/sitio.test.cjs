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

test('la calculadora muestra el lote de ejemplo', async () => {
  const { p } = await pagina();
  assert.equal(await leer(p, '#r-area'), '2.655,41');
  assert.equal(await leer(p, '#r-per'), '201,31');
  assert.equal(await leer(p, '#r-ha'), '0,2655');
  assert.equal(await p.locator('#r-lados tr').count(), 5);
  await p.close();
});

test('la calculadora recalcula al escribir y avisa los problemas', async () => {
  const { p } = await pagina();
  const caja = p.locator('#coordenadas');
  await caja.fill('0 0\n100 0\n100 100\n0 100');
  assert.equal(await leer(p, '#r-area'), '10.000,00');
  assert.equal(await leer(p, '#r-ha'), '1,0000');
  assert.equal(await p.locator('#calc-svg .c-lote').count(), 1);
  await caja.fill('0 0\n100 100\n100 0\n0 100');
  assert.match(await leer(p, '#calc-aviso'), /se cruzan/);
  assert.equal(await p.locator('#calc-svg .c-lote.cruza').count(), 1);
  await caja.fill('0 0\nhola 5\n100 0');
  assert.match(await leer(p, '#calc-aviso'), /línea 2/);
  assert.match(await leer(p, '#calc-aviso'), /al menos 3/);
  await p.getByRole('button', { name: 'Borrar' }).click();
  assert.equal(await leer(p, '#r-area'), '0,00');
  await p.getByRole('button', { name: 'Cargar ejemplo' }).click();
  assert.equal(await leer(p, '#r-area'), '2.655,41');
  await p.close();
});

test('"Cotizar" en un servicio lo deja elegido en el formulario', async () => {
  const { p } = await pagina();
  await p.locator('[data-servicio="Fotogrametría"]').click();
  assert.equal(await p.locator('#f-servicio').inputValue(), 'Fotogrametría');
  await p.close();
});

test('el formulario arma el mensaje de WhatsApp', async () => {
  const { p } = await pagina();
  await p.evaluate(() => { window.__abiertas = []; window.open = (u) => { window.__abiertas.push(u); return {}; }; });
  await p.selectOption('#f-servicio', 'Loteo y linderos');
  await p.fill('#f-ubicacion', 'Vereda El Alto');
  await p.fill('#f-area', '2 hectáreas');
  await p.fill('#f-detalles', 'Para la escritura.');
  await p.getByRole('button', { name: 'Enviar por WhatsApp' }).click();
  const [url] = await p.evaluate(() => window.__abiertas);
  const u = new URL(url);
  assert.equal(u.origin + u.pathname, 'https://wa.me/573204164329');
  assert.equal(u.searchParams.get('text'), 'Hola, GF Topografías. Quiero cotizar: Loteo y linderos.\nPredio: Vereda El Alto.\nÁrea aproximada: 2 hectáreas.\nPara la escritura.');
  await p.close();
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

test('sin JavaScript se ve el aviso de la calculadora', async () => {
  const ctx = await nav.newContext({ javaScriptEnabled: false });
  const p = await ctx.newPage();
  await p.goto(srv.url);
  assert.equal(await p.locator('.sin-js').isVisible(), true);
  await ctx.close();
});
