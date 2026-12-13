# Genera las páginas secundarias (términos, privacidad, cookies y 404) con el mismo encabezado,
# pie y formulario de contacto de index.html. Uso: python3 -I herramientas/paginas.py
import pathlib, re

RAIZ = pathlib.Path(__file__).resolve().parent.parent
VIGENCIA = '11 de diciembre de 2026'
VERSION = '1.0'

HEAD = '''<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{titulo}</title>
<meta name="description" content="{desc}">
{extra}<meta name="theme-color" content="#ffffff">
<link rel="icon" href="{b}favicon.ico" sizes="32x32">
<link rel="icon" href="{b}img/favicon.svg" type="image/svg+xml">
<link rel="apple-touch-icon" href="{b}img/apple-touch-icon.png">
<link rel="manifest" href="{b}site.webmanifest">
<link rel="preload" href="{b}fonts/sora.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="{b}fonts/inter.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="{b}css/tokens.css" as="style">
<link rel="preload" href="{b}css/base.css" as="style">
<script>document.documentElement.classList.add('js');</script>
<link rel="stylesheet" href="{b}css/sitio.css">'''


def piezas():
    s = (RAIZ / 'index.html').read_text(encoding='utf-8')
    sprite = s[s.index('<svg class="sprite"'):s.index('</svg>\n', s.index('<svg class="sprite"')) + 6]
    cab = s[s.index('<header class="barra">'):s.index('</header>') + 9]
    pie = s[s.index('<footer class="pie">'):s.index('</footer>') + 9]
    dlg = s[s.index('<dialog'):s.index('</dialog>') + 9]
    return sprite, cab, pie, dlg


def adaptar(html, b):
    r = b or './'
    html = html.replace('href="./"', f'href="{r}"')
    for anc in ('#servicios', '#cotizar'):
        html = html.replace(f'href="{anc}"', f'href="{r}{anc}"')
    for pag in ('terminos.html', 'privacidad.html', 'cookies.html'):
        html = html.replace(f'href="{pag}"', f'href="{b}{pag}"')
    return html.replace('src="img/', f'src="{b}img/')


def pagina(nombre, titulo, desc, cuerpo, b='', extra=''):
    sprite, cab, pie, dlg = piezas()
    canon = '' if nombre == '404.html' else f'<link rel="canonical" href="https://eonxxx.github.io/GF-Topcol/{nombre}">\n'
    html = ('<!doctype html>\n<html lang="es-CO">\n<head>\n'
            + HEAD.format(titulo=titulo, desc=desc, extra=canon + extra, b=b)
            + '\n</head>\n<body>\n' + sprite + '\n<a class="saltar" href="#contenido">Saltar al contenido</a>\n\n'
            + adaptar(cab, b) + '\n\n' + cuerpo.strip() + '\n\n' + adaptar(pie, b) + '\n\n'
            + adaptar(dlg, b) + f'\n<script src="{b}js/contacto.js" defer></script>\n</body>\n</html>\n')
    (RAIZ / nombre).write_text(html, encoding='utf-8')


def documento(h1, lead, indice, secciones):
    idx = ''.join(f'<a href="#{i}">{t}</a>' for i, t, _ in secciones) if indice else ''
    cuerpo = ''.join(f'\n    <h2 id="{i}">{t}</h2>\n{c.strip()}\n' for i, t, c in secciones)
    return f'''<main id="contenido" class="hoja container">
  <h1>{h1}</h1>
  <p class="lead">{lead}</p>
  <p class="hoja-version">Versión {VERSION}. Vigente desde el {VIGENCIA}.</p>
  {'<nav class="hoja-indice" aria-label="Contenido">' + idx + '</nav>' if idx else ''}
  <div class="hoja-cuerpo">{cuerpo}  </div>
</main>'''


CORREO = '<a href="mailto:gftopcol@gmail.com">gftopcol@gmail.com</a>'

# ---------------------------------------------------------------- términos y condiciones
TERMINOS = [
 ('quienes', '1. Quiénes somos', f'''
    <p>Este sitio es de GF Topografías Colombia, empresa de topografía en Colombia (en adelante, "nosotros"). Para cualquier asunto relacionado con estos términos puedes escribirnos a {CORREO}.</p>'''),
 ('objeto', '2. Para qué sirve este sitio', '''
    <p>El sitio informa sobre nuestros servicios de topografía y te permite pedirnos una cotización por WhatsApp, correo o llamada. No vendemos ni cobramos nada a través del sitio.</p>'''),
 ('aceptacion', '3. Aceptación', '''
    <p>Al usar el formulario de contacto, marcas una casilla para aceptar estos términos y otra, separada, para aceptar la <a href="privacidad.html">política de privacidad</a>. Guardamos la fecha, la hora, la versión de cada documento y una referencia de esa aceptación. Puedes navegar por el sitio sin aceptar nada.</p>'''),
 ('cotizaciones', '4. Cotizaciones y servicios', '''
    <ul>
      <li>Una cotización es una propuesta: no nos obliga a ti ni a nosotros hasta que ambos la aceptemos por escrito (un mensaje o un correo sirven).</li>
      <li>El valor y el plazo dependen de la información que nos des y de las condiciones reales del predio. Si en campo encontramos algo distinto, te avisamos antes de seguir.</li>
      <li>Las condiciones de cada trabajo (alcance, entregables, forma de pago y plazos) se acuerdan con cada cliente.</li>
    </ul>'''),
 ('uso', '5. Uso correcto del sitio', '''
    <ul>
      <li>Danos información verdadera y solo tus propios datos, o los de alguien que te haya autorizado.</li>
      <li>No uses el sitio para fines ilegales, para enviar publicidad no pedida ni para intentar dañarlo.</li>
    </ul>'''),
 ('contenido', '6. Contenido del sitio', '''
    <p>Los textos son información general sobre nuestros servicios; no son una asesoría técnica, jurídica ni catastral para tu caso. Las ilustraciones son dibujos de referencia y no muestran proyectos reales.</p>'''),
 ('propiedad', '7. Propiedad intelectual', '''
    <p>El nombre, el logo, los textos y las ilustraciones de este sitio son de GF Topografías Colombia y no se pueden copiar ni usar con fines comerciales sin nuestro permiso. Las fuentes tipográficas (Sora e Inter) se usan bajo la licencia SIL Open Font License 1.1, y algunos íconos vienen de Lucide (licencia ISC). WhatsApp y Gmail son marcas de sus dueños; solo las mencionamos para indicar cómo contactarnos.</p>'''),
 ('terceros', '8. Servicios de terceros', '''
    <p>Cuando eliges WhatsApp o el correo, sales de este sitio y pasas a esos servicios, que tienen sus propios términos y políticas. No controlamos su funcionamiento.</p>'''),
 ('responsabilidad', '9. Disponibilidad y responsabilidad', '''
    <p>Procuramos que el sitio funcione y que la información esté al día, pero puede tener pausas o errores. No respondemos por daños causados por fallas técnicas ajenas a nosotros ni por el uso indebido del sitio. Nada de esto limita los derechos que te da la ley como consumidor (Ley 1480 de 2011).</p>'''),
 ('datos', '10. Datos personales y cookies', '''
    <p>Tratamos tus datos según nuestra <a href="privacidad.html">política de privacidad</a>, conforme a la Ley 1581 de 2012. Este sitio no usa cookies; lo explicamos en la <a href="cookies.html">política de cookies</a>.</p>'''),
 ('cambios', '11. Cambios', '''
    <p>Podemos actualizar estos términos. Publicaremos aquí la nueva versión con su fecha. La versión que aceptaste queda registrada con tu aceptación.</p>'''),
 ('ley', '12. Ley aplicable', f'''
    <p>Estos términos se rigen por las leyes de Colombia. Si tienes un desacuerdo, escríbenos primero a {CORREO} para buscar una solución directa.</p>'''),
]

# ---------------------------------------------------------------- política de privacidad
PRIVACIDAD = [
 ('responsable', '1. Responsable del tratamiento', f'''
    <ul>
      <li><strong>Responsable:</strong> GF Topografías Colombia.</li>
      <li><strong>País:</strong> Colombia.</li>
      <li><strong>Correo para asuntos de datos personales:</strong> {CORREO}</li>
    </ul>
    <p>Esta política cumple la Ley 1581 de 2012 y el Decreto 1377 de 2013, hoy incluido en el Decreto Único 1074 de 2015.</p>'''),
 ('datos', '2. Qué datos tratamos', '''
    <p>Solo pedimos lo necesario para cotizar:</p>
    <table>
      <thead><tr><th scope="col">Dato</th><th scope="col">De dónde sale</th><th scope="col">Para qué</th></tr></thead>
      <tbody>
        <tr><td>Nombre</td><td>Formulario de contacto</td><td>Saber con quién hablamos</td></tr>
        <tr><td>Servicio de interés</td><td>Formulario de contacto</td><td>Preparar la cotización</td></tr>
        <tr><td>Municipio del predio</td><td>Formulario de contacto</td><td>Calcular desplazamiento y plazos</td></tr>
        <tr><td>Detalles que quieras contarnos (opcional)</td><td>Formulario, WhatsApp o correo</td><td>Entender el trabajo</td></tr>
        <tr><td>Número de celular o correo</td><td>Lo vemos cuando nos escribes o llamas</td><td>Responderte</td></tr>
        <tr><td>Registro de tu aceptación: referencia, fecha y hora, canal elegido, versiones aceptadas, página y tipo de navegador</td><td>Formulario de contacto</td><td>Poder demostrar tu autorización, como exige la ley</td></tr>
      </tbody>
    </table>
    <p>No pedimos datos sensibles (salud, origen, creencias, biométricos) ni datos de niños, niñas o adolescentes. El formulario no pide tu número ni tu correo: los conocemos solo si decides escribirnos o llamarnos.</p>
    <p>Si después contratas un trabajo, pediremos aparte los datos necesarios para el contrato y la factura, como tu documento de identidad, y los datos del predio.</p>'''),
 ('finalidades', '3. Para qué los usamos', '''
    <ul>
      <li>Responder tu solicitud y enviarte la cotización.</li>
      <li>Coordinar la visita a campo y entregarte el trabajo, si lo contratas.</li>
      <li>Hacer seguimiento al servicio y atender garantías o reclamos.</li>
      <li>Cumplir obligaciones legales, contables y tributarias cuando hay un contrato.</li>
      <li>Conservar la prueba de tu autorización.</li>
    </ul>
    <p>No vendemos ni compartimos tus datos para publicidad. No te enviaremos publicidad sin pedirte antes una autorización aparte.</p>'''),
 ('autorizacion', '4. Tu autorización', '''
    <p>Antes de abrir WhatsApp o el correo desde el sitio, marcas dos casillas separadas: una para los términos y condiciones y otra para esta política. Sin las dos no se envía nada. Tu aceptación queda guardada con una referencia (por ejemplo, GF-20261211-AB12CD) que también va en tu mensaje.</p>
    <p>Si nos escribes o llamas directamente, sin pasar por el formulario, te enviaremos el enlace a esta política en la primera respuesta y te pediremos tu autorización antes de usar tus datos para algo más que responderte.</p>'''),
 ('derechos', '5. Tus derechos', '''
    <p>Como titular de tus datos puedes, en cualquier momento y sin costo:</p>
    <ul>
      <li>Conocer, actualizar y corregir tus datos.</li>
      <li>Pedir la prueba de la autorización que nos diste.</li>
      <li>Saber cómo hemos usado tus datos.</li>
      <li>Revocar la autorización o pedir que borremos tus datos, cuando no tengamos un deber legal o contractual de conservarlos.</li>
      <li>Consultar gratis tus datos al menos una vez al mes y cada vez que cambie esta política.</li>
      <li>Presentar quejas ante la Superintendencia de Industria y Comercio (SIC), después de haber hecho tu consulta o reclamo ante nosotros.</li>
    </ul>'''),
 ('procedimiento', '6. Cómo ejercer tus derechos', f'''
    <p>Escribe a {CORREO} con tu nombre, cómo podemos responderte y qué necesitas. Si actúas por otra persona, adjunta el documento que te autoriza.</p>
    <h3>Consultas</h3>
    <p>Respondemos en máximo 10 días hábiles. Si no alcanzamos, te avisamos el motivo y respondemos en máximo 5 días hábiles más.</p>
    <h3>Reclamos (corrección, actualización, supresión o incumplimiento)</h3>
    <p>Incluye tu identificación, la descripción de los hechos, la dirección donde quieres la respuesta y los documentos que quieras hacer valer. Si falta algo, te lo pedimos dentro de los 5 días siguientes; si pasan 2 meses sin que lo completes, entendemos que desististe. Respondemos en máximo 15 días hábiles, prorrogables hasta 8 días hábiles más si te avisamos el motivo.</p>'''),
 ('encargados', '7. Quién más procesa tus datos', '''
    <p>Usamos servicios de terceros que guardan o transmiten información por nosotros. Sus servidores pueden estar fuera de Colombia, principalmente en Estados Unidos:</p>
    <ul>
      <li><strong>WhatsApp (Meta):</strong> los mensajes que nos envías por WhatsApp.</li>
      <li><strong>Gmail y Google Sheets (Google):</strong> los correos que nos envías y el registro de autorizaciones.</li>
      <li><strong>GitHub:</strong> aloja este sitio y puede registrar datos técnicos de la visita, como la dirección IP, por seguridad.</li>
    </ul>
    <p>Al aceptar esta política autorizas esa transmisión de tus datos a esos servicios, solo para las finalidades descritas aquí.</p>'''),
 ('conservacion', '8. Cuánto tiempo los guardamos', '''
    <ul>
      <li>Solicitudes que no terminan en contrato: hasta 12 meses después del último contacto.</li>
      <li>Datos de clientes: durante el contrato y el tiempo que exijan las normas contables y tributarias.</li>
      <li>Registro de autorizaciones: mientras tratemos tus datos y hasta 5 años después, para poder demostrar tu autorización.</li>
    </ul>'''),
 ('seguridad', '9. Seguridad', '''
    <p>Guardamos tus datos en cuentas protegidas con contraseña y verificación en dos pasos, y solo los ven las personas de la empresa que los necesitan para atenderte.</p>'''),
 ('cookies', '10. Cookies', '''
    <p>Este sitio no usa cookies ni guarda información en tu navegador. Más detalles en la <a href="cookies.html">política de cookies</a>.</p>'''),
 ('vigencia', '11. Vigencia y cambios', f'''
    <p>Esta política rige desde el {VIGENCIA}. Nuestra base de datos estará vigente mientras la empresa preste sus servicios. Si cambiamos algo importante, publicaremos aquí la nueva versión; si cambian las finalidades, te pediremos una nueva autorización.</p>'''),
]

# ---------------------------------------------------------------- política de cookies
COOKIES = [
 ('que-son', '1. Qué son las cookies', '''
    <p>Las cookies son pequeños archivos que algunos sitios guardan en tu navegador para recordarte, medir visitas o mostrar publicidad.</p>'''),
 ('usamos', '2. Este sitio no usa cookies', '''
    <p>No usamos cookies propias ni de terceros. Tampoco guardamos información en tu navegador por otros medios (almacenamiento local o de sesión), no usamos herramientas de analítica ni de publicidad, y las fuentes tipográficas se cargan desde el mismo sitio, sin servicios externos.</p>
    <p>El formulario de contacto no deja nada guardado en tu equipo: arma tu mensaje y lo abre en WhatsApp o en tu correo.</p>'''),
 ('consentimiento', '3. ¿Por qué no te pedimos aceptar cookies?', '''
    <p>Porque no hay ninguna que aceptar. Si un día agregamos cookies que no sean estrictamente necesarias (por ejemplo, para medir visitas), actualizaremos esta política y te pediremos permiso antes de activarlas.</p>'''),
 ('terceros', '4. Sitios de terceros', '''
    <p>Al continuar a WhatsApp o a tu correo sales de este sitio. Esos servicios pueden usar sus propias cookies según sus políticas. GitHub, que aloja este sitio, puede registrar datos técnicos de la visita por seguridad.</p>'''),
 ('contacto', '5. Contacto', f'''
    <p>Si tienes preguntas, escríbenos a {CORREO}.</p>'''),
]

ERROR = '''<main id="contenido" class="hoja container">
  <h1>Esta página no existe</h1>
  <p class="lead">La dirección cambió o tiene un error. Vuelve al inicio o escríbenos.</p>
  <div class="acciones">
    <a class="boton boton-verde" href="/GF-Topcol/">Volver al inicio</a>
    <a class="boton boton-blanco" href="/GF-Topcol/#cotizar">Ir a contacto</a>
  </div>
</main>'''

if __name__ == '__main__':
    pagina('terminos.html', 'Términos y condiciones: GF Topografías Colombia',
           'Términos y condiciones de uso del sitio de GF Topografías Colombia y de las solicitudes de cotización.',
           documento('Términos y condiciones', 'Reglas para usar este sitio y pedirnos una cotización.', True, TERMINOS))
    pagina('privacidad.html', 'Política de privacidad: GF Topografías Colombia',
           'Política de tratamiento de datos personales de GF Topografías Colombia (Ley 1581 de 2012).',
           documento('Política de privacidad', 'Cómo tratamos tus datos personales, conforme a la Ley 1581 de 2012.', True, PRIVACIDAD))
    pagina('cookies.html', 'Política de cookies: GF Topografías Colombia',
           'Este sitio de GF Topografías Colombia no usa cookies ni guarda información en tu navegador.',
           documento('Política de cookies', 'Qué guarda este sitio en tu navegador: nada.', False, COOKIES))
    pagina('404.html', 'Página no encontrada: GF Topografías Colombia',
           'Esta página no existe. Vuelve al inicio de GF Topografías Colombia.', ERROR, b='/GF-Topcol/',
           extra='<meta name="robots" content="noindex">\n')
    print('páginas generadas')
