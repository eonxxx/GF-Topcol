/* GF Topografías Colombia: el formulario de contacto arma el mensaje y abre WhatsApp. */
(function () {
  'use strict';
  const WHATSAPP = '573204164329';
  const servicio = document.querySelector('#f-servicio');
  const form = document.querySelector('#formulario');

  // "Cotizar" en un servicio lo deja elegido en el formulario
  document.addEventListener('click', function (ev) {
    const a = ev.target.closest('[data-servicio]');
    if (a && servicio) servicio.value = a.dataset.servicio;
  });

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
