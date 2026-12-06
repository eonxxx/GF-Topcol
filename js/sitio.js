/* GF Topografías Colombia: calculadora de área y formulario a WhatsApp. */
(function () {
  'use strict';
  const WHATSAPP = '573204164329';
  const G = window.Geometria;
  const $ = function (s) { return document.querySelector(s); };
  const NS = 'http://www.w3.org/2000/svg';
  const EJEMPLO = '1000\t1000\n1048,4\t1008,2\n1052,9\t1052,75\n1011,1\t1061,3\n998,6\t1040,4';

  function cifra(n, dec) {
    return n.toLocaleString('es-CO', { minimumFractionDigits: dec, maximumFractionDigits: dec });
  }

  function el(nombre, attrs, texto) {
    const e = document.createElementNS(NS, nombre);
    for (const k in attrs) e.setAttribute(k, attrs[k]);
    if (texto != null) e.textContent = texto;
    return e;
  }

  /* ---------- calculadora ---------- */
  const entrada = $('#coordenadas');
  const svg = $('#calc-svg');

  function dibujar(pts, cruza) {
    svg.replaceChildren();
    const W = 600, H = 420, M = 48;
    let cruces = '';
    for (let x = 60; x < W; x += 60) for (let y = 60; y < H; y += 60) cruces += 'M' + (x - 5) + ' ' + y + 'h10M' + x + ' ' + (y - 5) + 'v10';
    svg.append(el('path', { class: 'c-reticula', d: cruces }));
    if (pts.length < 3) {
      svg.append(el('text', { class: 'c-vacio', x: W / 2, y: H / 2, 'text-anchor': 'middle' }, 'Faltan vértices'));
      return;
    }
    const es = pts.map(function (p) { return p[0]; }), ns = pts.map(function (p) { return p[1]; });
    const e0 = Math.min.apply(null, es), e1 = Math.max.apply(null, es);
    const n0 = Math.min.apply(null, ns), n1 = Math.max.apply(null, ns);
    const k = Math.min((W - 2 * M) / ((e1 - e0) || 1), (H - 2 * M) / ((n1 - n0) || 1));
    const ox = (W - (e1 - e0) * k) / 2, oy = (H - (n1 - n0) * k) / 2;
    const xy = pts.map(function (p) { return [ox + (p[0] - e0) * k, H - oy - (p[1] - n0) * k]; });
    svg.append(el('polygon', { class: 'c-lote' + (cruza ? ' cruza' : ''), points: xy.map(function (q) { return q[0].toFixed(1) + ',' + q[1].toFixed(1); }).join(' ') }));
    const cx = xy.reduce(function (s, q) { return s + q[0]; }, 0) / xy.length;
    const cy = xy.reduce(function (s, q) { return s + q[1]; }, 0) / xy.length;
    const mostrarEtiquetas = xy.length <= 40;
    svg.append(el('path', { class: 'c-vertice', d: xy.map(function (q) { return 'M' + (q[0] - 6).toFixed(1) + ' ' + (q[1] - 6).toFixed(1) + 'l12 12M' + (q[0] + 6).toFixed(1) + ' ' + (q[1] - 6).toFixed(1) + 'l-12 12'; }).join('') }));
    xy.forEach(function (q, i) {
      if (!mostrarEtiquetas) return;
      const dx = q[0] - cx, dy = q[1] - cy, d = Math.hypot(dx, dy) || 1;
      const tx = q[0] + dx / d * 20, ty = q[1] + dy / d * 20 + 5;
      svg.append(el('text', { class: 'c-etq', x: tx.toFixed(1), y: ty.toFixed(1), 'text-anchor': dx < -2 ? 'end' : dx > 2 ? 'start' : 'middle' }, 'V' + (i + 1)));
    });
  }

  function calcular() {
    const leido = G.leerCoordenadas(entrada.value);
    const r = G.medir(leido.puntos);
    const avisos = [];
    if (leido.malas.length) avisos.push('No pudimos leer ' + (leido.malas.length === 1 ? 'la línea ' : 'las líneas ') + leido.malas.join(', ') + ': revisa que tengan Este y Norte.');
    if (!r) {
      if (entrada.value.trim()) avisos.push('Faltan vértices: necesitas al menos 3.');
      $('#r-area').textContent = '0,00';
      $('#r-ha').textContent = '0,0000';
      $('#r-per').textContent = '0,00';
      $('#r-n').textContent = String(leido.puntos.length);
      $('#r-lados').replaceChildren();
    } else {
      if (r.cruza) avisos.push('Los lados se cruzan: revisa el orden de los vértices. El área no es confiable así.');
      $('#r-area').textContent = cifra(r.area, 2);
      $('#r-ha').textContent = cifra(r.area / 10000, 4);
      $('#r-per').textContent = cifra(r.perimetro, 2);
      $('#r-n').textContent = String(leido.puntos.length);
      $('#r-lados').replaceChildren.apply($('#r-lados'), r.lados.map(function (l) {
        const tr = document.createElement('tr');
        [['V' + (l.i + 1) + ' a V' + (l.j + 1), ''], [cifra(l.distancia, 2), 'num'], [G.aDMS(l.azimut), 'num']].forEach(function (c) {
          const td = document.createElement('td');
          td.textContent = c[0];
          if (c[1]) td.className = c[1];
          tr.append(td);
        });
        return tr;
      }));
    }
    $('#calc-aviso').textContent = avisos.join(' ');
    dibujar(leido.puntos, r && r.cruza);
  }

  if (entrada && svg && G) {
    entrada.addEventListener('input', calcular);
    document.addEventListener('click', function (ev) {
      const b = ev.target.closest('[data-calc]');
      if (!b) return;
      entrada.value = b.dataset.calc === 'ejemplo' ? EJEMPLO : '';
      calcular();
      entrada.focus();
    });
    calcular();
  }

  /* ---------- servicios → formulario ---------- */
  const servicio = $('#f-servicio');
  document.addEventListener('click', function (ev) {
    const a = ev.target.closest('[data-servicio]');
    if (a && servicio) servicio.value = a.dataset.servicio;
  });

  /* ---------- formulario → WhatsApp ---------- */
  const form = $('#formulario');
  if (form) {
    form.addEventListener('submit', function (ev) {
      ev.preventDefault();
      const d = new FormData(form);
      const lineas = ['Hola, GF Topografías. Quiero cotizar: ' + d.get('servicio') + '.'];
      const ubicacion = String(d.get('ubicacion') || '').trim();
      const area = String(d.get('area') || '').trim();
      const detalles = String(d.get('text') || '').trim();
      if (ubicacion) lineas.push('Predio: ' + ubicacion + '.');
      if (area) lineas.push('Área aproximada: ' + area + '.');
      if (detalles) lineas.push(detalles);
      const url = 'https://wa.me/' + WHATSAPP + '?text=' + encodeURIComponent(lineas.join('\n'));
      const ventana = window.open(url, '_blank');
      if (ventana) ventana.opener = null;
      else window.location.href = url;
    });
  }
})();
