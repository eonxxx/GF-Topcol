'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');

const RAIZ = path.resolve(__dirname, '..');
const PAGINAS = ['index.html', 'terminos.html', 'privacidad.html', 'cookies.html', '404.html'];
const LEGALES = ['terminos.html', 'privacidad.html', 'cookies.html'];
const leer = (f) => fs.readFileSync(path.join(RAIZ, f), 'utf8');
const texto = (html) => html.replace(/<script[\s\S]*?<\/script>/g, '').replace(/<style[\s\S]*?<\/style>/g, '').replace(/<[^>]+>/g, ' ');
const PUBLICOS = [...PAGINAS, 'landing/index.html', 'site.webmanifest', 'sitemap.xml', 'js/contacto.js', 'LEEME.md'].filter((f) => fs.existsSync(path.join(RAIZ, f)));

test('no hay ubicaciones precisas: solo "Colombia"', () => {
  const lugares = /Tauramena|Casanare|Yopal|Villavicencio|del Meta|Boyac[aá]|Bogot[aá]|Cundinamarca|Arauca|Chaparral|Tolima|Ibagu[eé]|Medell[ií]n|Antioquia|Cali\b|Barranquilla|Santander|Bucaramanga|Huila|Neiva/;
  for (const f of PUBLICOS) assert.doesNotMatch(leer(f), lugares, f);
});

test('usa los términos correctos', () => {
  for (const f of PUBLICOS) {
    const t = leer(f);
    assert.doesNotMatch(t, /GPS\s*RTK/i, `${f}: es GNSS RTK`);
    assert.doesNotMatch(t, /levantamiento con dron/i, `${f}: es fotogrametría`);
    assert.doesNotMatch(t, /ortofoto/i, `${f}: es ortomosaico`);
  }
});

test('el único correo público es el de la empresa', () => {
  for (const f of PUBLICOS) {
    const correos = [...leer(f).matchAll(/[\w.+-]+@[\w-]+(?:\.[\w-]+)+/g)].map((m) => m[0].toLowerCase());
    for (const c of correos) assert.equal(c, 'gftopcol@gmail.com', f);
  }
  assert.match(leer('index.html'), /href="mailto:gftopcol@gmail\.com/);
  assert.match(leer('privacidad.html'), /gftopcol@gmail\.com/);
});

test('el WhatsApp es siempre el de la empresa', () => {
  for (const f of PAGINAS) {
    for (const m of leer(f).matchAll(/wa\.me\/(\d+)/g)) assert.equal(m[1], '573204164329', f);
  }
});

test('el arranque del <head> es idéntico en todas las páginas', () => {
  const arranques = PAGINAS.map((f) => (leer(f).match(/<script>document\.documentElement[^<]*<\/script>/) || [])[0]);
  assert.ok(arranques[0], 'index.html no tiene el arranque');
  for (const a of arranques) assert.equal(a, arranques[0]);
});

test('cada página tiene título, descripción, idioma y un solo h1', () => {
  for (const f of PAGINAS) {
    const t = leer(f);
    assert.match(t, /<html lang="es-CO">/, f);
    assert.match(t, /<title>[^<]{10,}<\/title>/, f);
    assert.match(t, /<meta name="description" content="[^"]{40,}">/, f);
    assert.equal((t.match(/<h1[\s>]/g) || []).length, 1, f);
  }
});

test('los sellos ?v= están al día', () => {
  execFileSync(process.execPath, [path.join(RAIZ, 'herramientas/versionar.cjs'), '--comprobar'], { stdio: 'pipe' });
});

test('el texto visible no usa rayas ni cifras inventadas', () => {
  for (const f of PAGINAS) {
    const t = texto(leer(f));
    assert.doesNotMatch(t, /[–—]/, `${f}: raya en el texto`);
    assert.doesNotMatch(t, /\d+\s*\+?\s*(clientes|proyectos|años de experiencia)|testimonio/i, `${f}: cifra o testimonio`);
  }
});

test('/landing/ redirige al inicio', () => {
  const t = leer('landing/index.html');
  assert.match(t, /http-equiv="refresh" content="0; url=\.\.\/"/);
  assert.match(t, /name="robots" content="noindex"/);
});

test('el sitemap solo lista páginas que existen', () => {
  for (const m of leer('sitemap.xml').matchAll(/<loc>https:\/\/eonxxx\.github\.io\/GF-Topcol\/([^<]*)<\/loc>/g)) {
    assert.ok(fs.existsSync(path.join(RAIZ, m[1] || 'index.html')), m[1]);
  }
});

const principal = (f) => { const t = leer(f); return t.slice(t.indexOf('<main'), t.indexOf('</main>')); };

test('los documentos legales existen, tienen versión y fecha, y están enlazados desde el pie', () => {
  for (const f of LEGALES) {
    assert.match(principal(f), /Versión \d+\.\d+\. Vigente desde el \d+ de \w+ de \d{4}/, f);
    for (const g of PAGINAS) assert.match(leer(g), new RegExp('href="(/GF-Topcol/)?' + f.replace('.', '\\.') + '"'), `${g} enlaza ${f}`);
  }
});

test('en los documentos legales el único contacto del responsable es el correo', () => {
  for (const f of LEGALES) {
    const m = principal(f);
    assert.doesNotMatch(m, /320\s?416\s?4329|573204164329|tel:/, f);
    assert.match(m, /gftopcol@gmail\.com/, f);
  }
});

test('la política de privacidad tiene el contenido mínimo del Decreto 1377 de 2013', () => {
  const m = principal('privacidad.html');
  for (const r of [/Responsable/, /Para qué los usamos/, /Tus derechos/, /Cómo ejercer tus derechos/, /10 días hábiles/, /15 días hábiles/, /Vigente desde/, /base de datos estará vigente/, /fuera de Colombia/]) assert.match(m, r);
});

test('el formulario tiene dos casillas separadas, sin marcar, con enlace a cada documento', () => {
  for (const f of PAGINAS) {
    const t = leer(f);
    assert.match(t, /<input id="c-terminos" name="terminos" type="checkbox" required>/, f);
    assert.match(t, /<input id="c-privacidad" name="privacidad" type="checkbox" required>/, f);
    assert.doesNotMatch(t, /type="checkbox"[^>]*checked/, f);
    assert.match(t, /Acepto los<\/label>\s*<a href="(\/GF-Topcol\/)?terminos\.html"/, f);
    assert.match(t, /Acepto la<\/label>\s*<a href="(\/GF-Topcol\/)?privacidad\.html"/, f);
  }
});

test('el formulario pide solo lo necesario: nada de teléfono, correo ni documento', () => {
  const t = leer('index.html');
  const dlg = t.slice(t.indexOf('<dialog'), t.indexOf('</dialog>'));
  const nombres = [...dlg.matchAll(/name="([^"]+)"/g)].map((m) => m[1]);
  assert.deepEqual(nombres, ['nombre', 'servicio', 'municipio', 'mensaje', 'terminos', 'privacidad']);
});

test('el sitio no usa cookies ni almacenamiento del navegador', () => {
  for (const f of ['js/contacto.js', ...PAGINAS]) assert.doesNotMatch(leer(f), /document\.cookie|localStorage|sessionStorage|indexedDB|googletagmanager|google-analytics|fonts\.googleapis/, f);
});
