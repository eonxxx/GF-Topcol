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
  for (const ruta of ['', 'terminos.html', 'privacidad.html', 'cookies.html', 'no-existe']) {
    for (const width of [320, 375, 768, 1024, 1440]) {
      const { p } = await pagina(ruta, { viewport: { width, height: 800 } });
      const ancho = await p.evaluate(() => document.documentElement.scrollWidth);
      assert.ok(ancho <= width, `/${ruta} a ${width}px mide ${ancho}px`);
      await p.close();
    }
  }
});

test('accesibilidad (axe) sin fallas en todas las páginas', async () => {
  for (const ruta of ['', 'terminos.html', 'privacidad.html', 'cookies.html', 'no-existe']) {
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


async function conDialogo(ruta = '') {
  const { p, errores } = await pagina(ruta);
  await p.evaluate(() => {
    window.__abiertas = []; window.__beacons = [];
    window.open = (u) => { window.__abiertas.push(u); return {}; };
    navigator.sendBeacon = (u, b) => { b.text().then((x) => window.__beacons.push([u, x])); return true; }; window.fetch = (u, o) => { window.__beacons.push([u, o.body]); return Promise.resolve(new Response('')); };
  });
  return { p, errores };
}

test('WhatsApp abre el formulario y no deja seguir sin las dos casillas', async () => {
  const { p } = await conDialogo();
  await p.locator('.inicio [data-contacto="whatsapp"]').click();
  await assert.doesNotReject(p.locator('#dialogo-contacto[open]').waitFor());
  await p.fill('#c-nombre', 'Ana Pérez');
  await p.selectOption('#c-servicio', 'Loteo y linderos');
  await p.fill('#c-municipio', 'Un municipio');
  await p.check('#c-terminos');
  await p.getByRole('button', { name: 'Continuar a WhatsApp' }).click();
  assert.match(await p.locator('#dlg-error').textContent(), /dos casillas/);
  assert.deepEqual(await p.evaluate(() => window.__abiertas), []);
  await p.uncheck('#c-terminos'); await p.check('#c-privacidad');
  await p.getByRole('button', { name: 'Continuar a WhatsApp' }).click();
  assert.deepEqual(await p.evaluate(() => window.__abiertas), []);
  await p.close();
});

test('con las dos casillas, el mensaje lleva la aceptación y queda el registro', async () => {
  const { p } = await conDialogo();
  await p.evaluate(() => { window.GF_REGISTRO_URL = 'x'; });
  await p.reload({ waitUntil: 'networkidle' });
  await p.evaluate(() => {
    window.__abiertas = []; window.__beacons = [];
    window.open = (u) => { window.__abiertas.push(u); return {}; };
    navigator.sendBeacon = (u, b) => { b.text().then((x) => window.__beacons.push([u, x])); return true; }; window.fetch = (u, o) => { window.__beacons.push([u, o.body]); return Promise.resolve(new Response('')); };
  });
  // el registro solo se activa si la dirección está configurada; aquí se prueba el armado del mensaje
  await p.locator('.canal [data-contacto="whatsapp"]').click();
  await p.fill('#c-nombre', 'Ana Pérez');
  await p.selectOption('#c-servicio', 'Loteo y linderos');
  await p.fill('#c-municipio', 'Un municipio');
  await p.check('#c-terminos'); await p.check('#c-privacidad');
  await p.getByRole('button', { name: 'Continuar a WhatsApp' }).click();
  const [url] = await p.evaluate(() => window.__abiertas);
  const u = new URL(url);
  assert.equal(u.origin + u.pathname, 'https://wa.me/573204164329');
  const texto = u.searchParams.get('text');
  assert.match(texto, /Soy Ana Pérez\.\nQuiero cotizar: Loteo y linderos\.\nMunicipio del predio: Un municipio\./);
  assert.match(texto, /Acepto los términos y condiciones \(versión 1\.0 del 11-12-2026\) y la política de privacidad \(versión 1\.0 del 11-12-2026\)/);
  assert.match(texto, /Ref: GF-\d{8}-[A-Z0-9]{6}\./);
  assert.equal(await p.locator('#dialogo-contacto[open]').count(), 0);
  assert.equal(await p.evaluate(() => document.cookie), '');
  assert.equal(await p.evaluate(() => localStorage.length + sessionStorage.length), 0);
  await p.close();
});

test('el registro se envía con todos los campos cuando está configurado', async () => {
  const p = await nav.newPage({ viewport: { width: 1280, height: 800 } });
  await p.addInitScript(() => {
    window.GF_REGISTRO_URL = 'https://registro.example/exec';
    window.__abiertas = []; window.__beacons = [];
    window.open = (u) => { window.__abiertas.push(u); return {}; };
    navigator.sendBeacon = (u, b) => { b.text().then((x) => window.__beacons.push([u, x])); return true; }; window.fetch = (u, o) => { window.__beacons.push([u, o.body]); return Promise.resolve(new Response('')); };
  });
  await p.goto(srv.url, { waitUntil: 'networkidle' });
  await p.locator('.canal [data-contacto="correo"]').click();
  assert.equal((await p.locator('#dlg-enviar').textContent()).trim(), 'Continuar al correo');
  await p.fill('#c-nombre', 'Ana');
  await p.selectOption('#c-servicio', 'Levantamiento topográfico');
  await p.fill('#c-municipio', 'Un municipio');
  await p.check('#c-terminos'); await p.check('#c-privacidad');
  await p.evaluate(() => { window.__ir = null; Object.defineProperty(window, 'location', { configurable: true, value: { href: location.href, set href(v) { window.__ir = v; }, get href() { return 'http://local/'; } } }); }).catch(() => {});
  await p.getByRole('button', { name: 'Continuar al correo' }).click();
  await p.waitForFunction(() => window.__beacons.length === 1);
  const [[url, cuerpo]] = await p.evaluate(() => window.__beacons);
  assert.equal(url, 'https://registro.example/exec');
  const r = JSON.parse(cuerpo);
  assert.equal(r.canal, 'correo');
  assert.equal(r.acepta_terminos, true); assert.equal(r.acepta_privacidad, true);
  assert.equal(r.version_terminos, '1.0 del 11-12-2026'); assert.equal(r.version_privacidad, '1.0 del 11-12-2026');
  assert.match(r.ref, /^GF-\d{8}-[A-Z0-9]{6}$/);
  for (const k of ['fecha_navegador', 'nombre', 'servicio', 'municipio', 'texto_casillas', 'pagina', 'navegador']) assert.ok(r[k], k);
  await p.close();
});

test('el formulario también funciona desde las páginas legales', async () => {
  const { p } = await conDialogo('terminos.html');
  await p.locator('.pie [data-contacto="whatsapp"]').click();
  await assert.doesNotReject(p.locator('#dialogo-contacto[open]').waitFor());
  await p.keyboard.press('Escape');
  assert.equal(await p.locator('#dialogo-contacto[open]').count(), 0);
  await p.close();
});
