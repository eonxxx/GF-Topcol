#!/usr/bin/env node
/* Sella ?v=<hash> en los enlaces a CSS y JS para que el navegador no use copias viejas.
   Uso: node herramientas/versionar.cjs            → escribe los sellos
        node herramientas/versionar.cjs --comprobar → falla si algún sello está desactualizado */
'use strict';
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const RAIZ = path.resolve(__dirname, '..');
const PAGINAS = ['index.html', 'privacidad.html', '404.html'];
const comprobar = process.argv.includes('--comprobar');

const huella = (...archivos) => {
  const h = crypto.createHash('sha256');
  for (const a of archivos) h.update(fs.readFileSync(path.join(RAIZ, a)));
  return h.digest('hex').slice(0, 10);
};

// 1. Los @import de la hoja principal
const imports = { 'css/tokens.css': huella('css/tokens.css'), 'css/base.css': huella('css/base.css') };
const hojaRuta = path.join(RAIZ, 'css/sitio.css');
const hojaVieja = fs.readFileSync(hojaRuta, 'utf8');
const hojaNueva = hojaVieja.replace(/@import url\("\.\/(tokens|base)\.css(?:\?v=[0-9a-f]+)?"\);/g,
  (_, n) => `@import url("./${n}.css?v=${imports['css/' + n + '.css']}");`);

// 2. Los enlaces de cada página (la hoja principal se sella después de sellar sus @import)
const sellos = {
  'css/tokens.css': () => imports['css/tokens.css'],
  'css/base.css': () => imports['css/base.css'],
  'css/sitio.css': () => crypto.createHash('sha256').update(hojaNueva).digest('hex').slice(0, 10),
  'js/geometria.js': () => huella('js/geometria.js'),
  'js/sitio.js': () => huella('js/sitio.js'),
};
const malos = [];
if (hojaNueva !== hojaVieja) { malos.push('css/sitio.css (@import)'); if (!comprobar) fs.writeFileSync(hojaRuta, hojaNueva); }
for (const pagina of PAGINAS) {
  const ruta = path.join(RAIZ, pagina);
  const vieja = fs.readFileSync(ruta, 'utf8');
  let nueva = vieja;
  for (const [archivo, calc] of Object.entries(sellos)) {
    const re = new RegExp('((?:href|src)="(?:/GF-Topcol/)?' + archivo.replace(/[.]/g, '\\.') + ')(?:\\?v=[0-9a-f]+)?"', 'g');
    nueva = nueva.replace(re, `$1?v=${calc()}"`);
  }
  if (nueva !== vieja) { malos.push(pagina); if (!comprobar) fs.writeFileSync(ruta, nueva); }
}
if (comprobar && malos.length) { console.error('Sellos desactualizados en: ' + malos.join(', ') + '. Corre: node herramientas/versionar.cjs'); process.exit(1); }
console.log(comprobar ? 'Sellos al día.' : (malos.length ? 'Sellado: ' + malos.join(', ') : 'Nada que sellar.'));
