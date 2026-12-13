# GF Topografías Colombia: sitio web

Una sola página con la propuesta B "Terreno": fondo blanco, verdes de terreno, curvas de nivel suaves y tarjetas redondeadas.
Se publica con GitHub Pages en https://eonxxx.github.io/GF-Topcol/

## Qué hay

- `index.html`: la página: inicio con curvas de nivel, servicios, entregables y contacto (WhatsApp, correo y, en celular, llamar). En celular hay una barra fija abajo con WhatsApp y Llamar.
- `terminos.html`, `privacidad.html` y `cookies.html`: documentos legales (versión 1.0 del 11-12-2026). Se generan con `python3 -I herramientas/paginas.py`, que también hace `404.html`. Si cambias un documento, sube la versión ahí y en `js/contacto.js`.
- `landing/`: solo redirige al inicio (la página vieja ya no existe).
- `css/`: `tokens.css` (colores, letras, medidas), `base.css` (reglas comunes) y `sitio.css` (la página).
- La página no usa JavaScript. Los íconos van dibujados dentro del HTML: teléfono, correo y flecha de Lucide (licencia ISC) y el logo de WhatsApp.
- `fonts/`: Sora (títulos) e Inter (texto), recortadas y servidas desde el sitio (licencia OFL).
- `herramientas/`: `paginas.py` genera las páginas legales y la 404, `og.html` + `og.cjs` hacen la imagen para compartir, `versionar.cjs` sella `?v=` en CSS y JS, `registro-consentimientos.gs` es el código de la hoja de registro.

## Cambiar algo

- Número de WhatsApp (`573204164329`) y correo (`gftopcol@gmail.com`): búscalos en `index.html`, `privacidad.html` y `404.html`.
- Después de tocar CSS o JS: `node herramientas/versionar.cjs`.
- Pruebas: `npm install` y luego `npm test` (contenido, la página en el navegador y accesibilidad).

## Reglas del contenido

- Ubicación pública: solo "Colombia".
- Términos: GNSS RTK, fotogrametría, ortomosaico.
- Nada de cifras, clientes o testimonios inventados.

## Formulario de contacto y registro de autorizaciones

Los botones de WhatsApp y correo abren un formulario corto: nombre, servicio, municipio y detalles opcionales. Tiene dos casillas separadas, sin marcar, una para los términos y otra para la política de privacidad, cada una con su enlace. Sin las dos no se abre WhatsApp ni el correo. "Llamar" sigue siendo directo.

Cada aceptación queda guardada de dos formas:

1. **En el mensaje de la persona**: el texto incluye "Acepto los términos y condiciones (versión …) y la política de privacidad (versión …)", la fecha y una referencia como `GF-20261211-AB12CD`. Guarda esos chats y correos (copia de seguridad de WhatsApp activada).
2. **En una hoja de Google** (opcional, recomendado), con la hora del servidor de Google y un sello encadenado que deja ver si alguien cambió o borró una fila.

### Activar la hoja de registro (una sola vez, unos 5 minutos)

1. Entra a Google Drive con la cuenta donde quieras guardar el registro y crea una hoja de cálculo llamada "Registro de autorizaciones". Esa cuenta no se muestra en el sitio.
2. En la hoja: **Extensiones > Apps Script**. Borra lo que haya y pega todo el contenido de `herramientas/registro-consentimientos.gs`. Guarda.
3. **Implementar > Nueva implementación > Tipo: Aplicación web**. "Ejecutar como": *Yo*. "Quién tiene acceso": *Cualquier persona*. Implementar y autorizar.
4. Copia la URL que termina en `/exec` y pégala en `js/contacto.js`, en `const REGISTRO_URL = window.GF_REGISTRO_URL || 'AQUÍ';`. Corre `node herramientas/versionar.cjs` y sube el cambio.
5. Para comprobar el registro en cualquier momento: en Apps Script, elige la función `verificarCadena` y pulsa **Ejecutar**.

No edites las filas a mano: el sello lo detectaría.
