# GF Topografías Colombia: sitio web

Una sola página con estilo técnico de ingeniería: fondo azul noche, líneas finas y el dorado del logo.
Se publica con GitHub Pages en https://eonxxx.github.io/GF-Topcol/

## Qué hay

- `index.html`: la página: inicio con el modelo de terreno, servicios y contacto (WhatsApp, correo y, en celular, llamar). En celular hay una barra fija abajo con WhatsApp y Llamar.
- `privacidad.html` y `404.html`: tratamiento de datos y página no encontrada.
- `landing/`: solo redirige al inicio (la página vieja ya no existe).
- `css/`: `tokens.css` (colores, letras, medidas), `base.css` (reglas comunes) y `sitio.css` (la página).
- La página no usa JavaScript. Los íconos van dibujados dentro del HTML: teléfono, correo y flecha de Lucide (licencia ISC) y el logo de WhatsApp.
- `fonts/`: Archivo (títulos), IBM Plex Sans (texto) e IBM Plex Mono (medidas), recortadas y servidas desde el sitio (licencia OFL).
- `herramientas/`: `terreno.py` dibuja el modelo de terreno del inicio, `insertar-terreno.py` lo mete en la página, `og.html` + `og.cjs` hacen la imagen para compartir, `versionar.cjs` sella `?v=` en CSS y JS.

## Cambiar algo

- Número de WhatsApp (`573204164329`) y correo (`gftopcol@gmail.com`): búscalos en `index.html`, `privacidad.html` y `404.html`.
- Después de tocar CSS o JS: `node herramientas/versionar.cjs`.
- Pruebas: `npm install` y luego `npm test` (contenido, la página en el navegador y accesibilidad).

## Reglas del contenido

- Ubicación pública: solo "Colombia".
- Términos: GNSS RTK, fotogrametría, ortomosaico.
- Nada de cifras, clientes o testimonios inventados.
