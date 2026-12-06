/* GF Topografías Colombia: el formulario de contacto arma el mensaje y abre WhatsApp. */
(function () {
  'use strict';
  const WHATSAPP = '573204164329';
  const form = document.querySelector('#formulario');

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
