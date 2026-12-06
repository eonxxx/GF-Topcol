/* Geometría del lote: leer coordenadas, área, perímetro, lados y azimuts.
   Sirve en el navegador (window.Geometria) y en Node (require) para las pruebas. */
(function (raiz, fabrica) {
  const api = fabrica();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else raiz.Geometria = api;
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  // "1.048,4" → 1048.4 · "1048,4" → 1048.4 · "1,048.4" → 1048.4 · "4.900.000" → 4900000
  function aNumero(texto) {
    let t = String(texto).trim().replace(/\s/g, '');
    if (!/^[-+]?[\d.,]+$/.test(t) || !/\d/.test(t)) return NaN;
    const puntos = (t.match(/\./g) || []).length;
    const comas = (t.match(/,/g) || []).length;
    if (puntos && comas) {
      const decimal = t.lastIndexOf(',') > t.lastIndexOf('.') ? ',' : '.';
      const miles = decimal === ',' ? '.' : ',';
      t = t.split(miles).join('').replace(decimal, '.');
    } else if (comas) {
      t = comas === 1 ? t.replace(',', '.') : t.split(',').join('');
    } else if (puntos > 1) {
      t = t.split('.').join('');
    }
    const n = Number(t);
    return Number.isFinite(n) ? n : NaN;
  }

  function partir(linea) {
    if (/[\t;]/.test(linea)) return linea.split(/[\t;]+/);
    const porEspacio = linea.trim().split(/\s+/);
    if (porEspacio.length > 1) return porEspacio;
    return linea.split(',');
  }

  // Devuelve { puntos: [[este, norte], ...], malas: [números de línea que no se pudieron leer] }
  function leerCoordenadas(texto) {
    const puntos = [];
    const malas = [];
    String(texto || '').split(/\r?\n/).forEach(function (linea, i) {
      if (!linea.trim() || !/\d/.test(linea)) return;
      const piezas = partir(linea).map(function (p) { return p.trim(); }).filter(Boolean);
      let valores = piezas.map(aNumero);
      if (valores.length && Number.isNaN(valores[0])) { valores = valores.slice(1); }
      else if (valores.length >= 3) { valores = valores.slice(1); }
      if (valores.length < 2 || Number.isNaN(valores[0]) || Number.isNaN(valores[1])) { malas.push(i + 1); return; }
      puntos.push([valores[0], valores[1]]);
    });
    if (puntos.length > 3) {
      const a = puntos[0], b = puntos[puntos.length - 1];
      if (a[0] === b[0] && a[1] === b[1]) puntos.pop();
    }
    return { puntos: puntos, malas: malas };
  }

  function seCruzan(p1, p2, p3, p4) {
    function lado(a, b, c) { return (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]); }
    const d1 = lado(p3, p4, p1), d2 = lado(p3, p4, p2), d3 = lado(p1, p2, p3), d4 = lado(p1, p2, p4);
    return ((d1 > 0 && d2 < 0) || (d1 < 0 && d2 > 0)) && ((d3 > 0 && d4 < 0) || (d3 < 0 && d4 > 0));
  }

  function azimut(a, b) {
    return (Math.atan2(b[0] - a[0], b[1] - a[1]) * 180 / Math.PI + 360) % 360;
  }

  // { area, perimetro, lados: [{ i, j, distancia, azimut }], cruza } o null con menos de 3 vértices
  function medir(pts) {
    const p = (pts || []).filter(function (q) { return q && Number.isFinite(q[0]) && Number.isFinite(q[1]); });
    const n = p.length;
    if (n < 3) return null;
    let doble = 0, perimetro = 0;
    const lados = [];
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n;
      doble += p[i][0] * p[j][1] - p[j][0] * p[i][1];
      const d = Math.hypot(p[j][0] - p[i][0], p[j][1] - p[i][1]);
      perimetro += d;
      lados.push({ i: i, j: j, distancia: d, azimut: azimut(p[i], p[j]) });
    }
    let cruza = false;
    for (let a = 0; a < n && !cruza; a++) {
      for (let b = a + 1; b < n; b++) {
        if (b === a + 1 || (a === 0 && b === n - 1)) continue;
        if (seCruzan(p[a], p[(a + 1) % n], p[b], p[(b + 1) % n])) { cruza = true; break; }
      }
    }
    return { area: Math.abs(doble) / 2, perimetro: perimetro, lados: lados, cruza: cruza };
  }

  // 45.2084722 → "45° 12′ 30,5″"
  function aDMS(grados) {
    let total = Math.round((((grados % 360) + 360) % 360) * 36000);
    if (total >= 360 * 36000) total = 0;
    const g = Math.floor(total / 36000);
    const m = Math.floor((total % 36000) / 600);
    const s = (total % 600) / 10;
    return g + '° ' + String(m).padStart(2, '0') + '′ ' + s.toFixed(1).replace('.', ',').padStart(4, '0') + '″';
  }

  return { aNumero: aNumero, leerCoordenadas: leerCoordenadas, medir: medir, aDMS: aDMS };
});
