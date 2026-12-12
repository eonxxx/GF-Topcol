/* GF Topografías Colombia: formulario de contacto con aceptación de términos y política de privacidad.
   Antes de abrir WhatsApp o el correo, la persona acepta dos casillas separadas. La aceptación queda:
   1) en su propio mensaje (con referencia, fecha y versiones), y
   2) en el registro de autorizaciones (hoja de Google), si REGISTRO_URL está configurado.
   Este archivo no guarda nada en el navegador: ni cookies ni almacenamiento local. */
(function () {
  'use strict';

  const WHATSAPP = '573204164329';
  const CORREO = 'gftopcol@gmail.com';
  const VERSION_TERMINOS = '1.0 del 11-12-2026';
  const VERSION_PRIVACIDAD = '1.0 del 11-12-2026';
  // Dirección de la aplicación web de Google Apps Script que guarda el registro (ver LEEME.md).
  const REGISTRO_URL = window.GF_REGISTRO_URL || 'https://script.google.com/macros/s/AKfycbwrRtEKZkcXfTKNBAo1vURk_uwYY1VmTXqZjxYXsEs1k3XuisII0SniyvKEv4fSDbsZww/exec';

  const dialogo = document.getElementById('dialogo-contacto');
  const form = document.getElementById('form-contacto');
  if (!dialogo || !form || typeof dialogo.showModal !== 'function') return; // sin soporte: los enlaces directos siguen funcionando

  const error = document.getElementById('dlg-error');
  const textoBoton = form.querySelector('#dlg-enviar span');
  const iconoBoton = form.querySelector('#dlg-enviar use');
  let canal = 'whatsapp';

  function abrir(nuevoCanal) {
    canal = nuevoCanal;
    textoBoton.textContent = canal === 'correo' ? 'Continuar al correo' : 'Continuar a WhatsApp';
    iconoBoton.setAttribute('href', canal === 'correo' ? '#i-correo' : '#i-wa');
    error.textContent = '';
    dialogo.showModal();
    form.querySelector('#c-nombre').focus();
  }

  document.addEventListener('click', function (ev) {
    const a = ev.target.closest('[data-contacto]');
    if (a) { ev.preventDefault(); abrir(a.dataset.contacto); return; }
    if (ev.target.closest('[data-cerrar]')) dialogo.close();
  });
  // clic fuera del cuadro lo cierra
  dialogo.addEventListener('click', function (ev) { if (ev.target === dialogo) dialogo.close(); });

  function referencia(fecha) {
    const az = new Uint8Array(4); crypto.getRandomValues(az);
    const sufijo = Array.from(az, function (b) { return b.toString(36).padStart(2, '0'); }).join('').slice(0, 6).toUpperCase();
    const p = function (n) { return String(n).padStart(2, '0'); };
    return 'GF-' + fecha.getFullYear() + p(fecha.getMonth() + 1) + p(fecha.getDate()) + '-' + sufijo;
  }

  function fechaLocal(fecha) {
    return fecha.toLocaleString('es-CO', { dateStyle: 'short', timeStyle: 'short' }).replace(/\.$/, '');
  }

  form.addEventListener('submit', function (ev) {
    ev.preventDefault();
    const d = new FormData(form);
    const nombre = String(d.get('nombre') || '').trim();
    const servicio = String(d.get('servicio') || '').trim();
    const municipio = String(d.get('municipio') || '').trim();
    const mensaje = String(d.get('mensaje') || '').trim();
    const terminos = form.querySelector('#c-terminos').checked;
    const privacidad = form.querySelector('#c-privacidad').checked;

    const faltan = [];
    if (!nombre) faltan.push('tu nombre');
    if (!servicio) faltan.push('el servicio');
    if (!municipio) faltan.push('el municipio');
    if (faltan.length) { error.textContent = 'Falta ' + (faltan.length > 1 ? faltan.slice(0, -1).join(', ') + ' y ' + faltan[faltan.length - 1] : faltan[0]) + '.'; form.querySelector(!nombre ? '#c-nombre' : !servicio ? '#c-servicio' : '#c-municipio').focus(); return; }
    if (!terminos || !privacidad) {
      error.textContent = 'Para continuar, marca las dos casillas: términos y condiciones y política de privacidad.';
      form.querySelector(!terminos ? '#c-terminos' : '#c-privacidad').focus();
      return;
    }
    error.textContent = '';

    const ahora = new Date();
    const ref = referencia(ahora);
    const aceptacion = 'Acepto los términos y condiciones (versión ' + VERSION_TERMINOS + ') y la política de privacidad (versión ' + VERSION_PRIVACIDAD + ') de GF Topografías Colombia. Fecha: ' + fechaLocal(ahora) + '. Ref: ' + ref + '.';
    const lineas = ['Hola, GF Topografías. Soy ' + nombre + '.', 'Quiero cotizar: ' + servicio + '.', 'Municipio del predio: ' + municipio + '.'];
    if (mensaje) lineas.push(mensaje);
    lineas.push('', aceptacion);
    const texto = lineas.join('\n');

    if (REGISTRO_URL) {
      const registro = {
        ref: ref,
        fecha_navegador: ahora.toISOString(),
        canal: canal,
        nombre: nombre,
        servicio: servicio,
        municipio: municipio,
        acepta_terminos: terminos,
        version_terminos: VERSION_TERMINOS,
        acepta_privacidad: privacidad,
        version_privacidad: VERSION_PRIVACIDAD,
        texto_casillas: 'Acepto los términos y condiciones | Acepto la política de privacidad',
        pagina: location.href.split('#')[0],
        navegador: navigator.userAgent
      };
      const cuerpo = JSON.stringify(registro);
      const porBaliza = function () {
        try { if (navigator.sendBeacon) navigator.sendBeacon(REGISTRO_URL, new Blob([cuerpo], { type: 'text/plain;charset=utf-8' })); } catch (e) { /* el mensaje igual lleva la aceptación */ }
      };
      try {
        fetch(REGISTRO_URL, { method: 'POST', mode: 'no-cors', keepalive: true, headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: cuerpo }).catch(porBaliza);
      } catch (e) { porBaliza(); }
    }

    dialogo.close();
    if (canal === 'correo') {
      window.location.href = 'mailto:' + CORREO + '?subject=' + encodeURIComponent('Cotización: ' + servicio + ' (' + ref + ')') + '&body=' + encodeURIComponent(texto);
    } else {
      const url = 'https://wa.me/' + WHATSAPP + '?text=' + encodeURIComponent(texto);
      const ventana = window.open(url, '_blank');
      if (ventana) ventana.opener = null;
      else window.location.href = url;
    }
  });
})();
