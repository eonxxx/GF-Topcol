/**
 * GF Topografías Colombia: registro de autorizaciones (Ley 1581 de 2012).
 *
 * Va pegado en Extensiones > Apps Script de una hoja de Google de la cuenta que guarda el registro.
 * Cada aceptación del formulario del sitio llega aquí y queda en la pestaña "Registro" con:
 *   - la fecha y hora del servidor de Google (no se puede falsear desde el navegador),
 *   - lo que la persona aceptó (casillas, versiones, texto), su referencia y el canal,
 *   - un sello: SHA-256 de la fila anterior + esta fila. Si alguien cambia o borra una fila,
 *     la cadena de sellos deja de cuadrar y la función verificarCadena() lo muestra.
 *
 * Instalación: ver LEEME.md del sitio (sección "Registro de autorizaciones").
 */

const HOJA = 'Registro';
const COLUMNAS = ['Fecha servidor (Bogotá)', 'Referencia', 'Fecha navegador (UTC)', 'Canal', 'Nombre', 'Servicio', 'Municipio',
  'Acepta términos', 'Versión términos', 'Acepta privacidad', 'Versión privacidad', 'Texto de las casillas', 'Página', 'Navegador', 'Sello'];

function doPost(e) {
  const lock = LockService.getScriptLock();
  lock.waitLock(15000);
  try {
    const d = JSON.parse(e.postData.contents);
    // Solo se guardan aceptaciones completas y con referencia válida.
    if (d.acepta_terminos !== true || d.acepta_privacidad !== true) return texto('rechazado');
    if (!/^GF-\d{8}-[A-Z0-9]{6}$/.test(String(d.ref || ''))) return texto('rechazado');

    const hoja = obtenerHoja();
    const fecha = Utilities.formatDate(new Date(), 'America/Bogota', "yyyy-MM-dd'T'HH:mm:ssXXX");
    const fila = [
      fecha, d.ref, d.fecha_navegador, d.canal, d.nombre, d.servicio, d.municipio,
      'Sí', d.version_terminos, 'Sí', d.version_privacidad, d.texto_casillas, d.pagina, d.navegador
    ].map(function (v) { return limpiar(v); });
    fila.push(sellar(selloAnterior(hoja), fila));
    hoja.appendRow(fila);
    return texto('ok');
  } catch (err) {
    return texto('error');
  } finally {
    lock.releaseLock();
  }
}

function doGet() { return texto('Registro de autorizaciones de GF Topografías Colombia: activo.'); }

/** Revisa toda la cadena de sellos. Ejecútala desde el editor (botón Ejecutar) cuando quieras comprobar el registro. */
function verificarCadena() {
  const hoja = obtenerHoja();
  const datos = hoja.getDataRange().getDisplayValues();
  let anterior = '';
  for (let i = 1; i < datos.length; i++) {
    const fila = datos[i].slice(0, COLUMNAS.length - 1);
    const esperado = sellar(anterior, fila);
    if (esperado !== datos[i][COLUMNAS.length - 1]) {
      Logger.log('La fila ' + (i + 1) + ' (' + datos[i][1] + ') no cuadra: fue cambiada, o se cambió o borró una fila anterior.');
      return false;
    }
    anterior = esperado;
  }
  Logger.log('Cadena íntegra: ' + (datos.length - 1) + ' autorizaciones.');
  return true;
}

function obtenerHoja() {
  const libro = SpreadsheetApp.getActiveSpreadsheet();
  let hoja = libro.getSheetByName(HOJA);
  if (!hoja) {
    hoja = libro.insertSheet(HOJA);
    hoja.appendRow(COLUMNAS);
    hoja.setFrozenRows(1);
    // Todo como texto, para que el sello se calcule siempre sobre lo mismo.
    hoja.getRange('A:O').setNumberFormat('@');
    hoja.protect().setDescription('Solo el script escribe aquí').setWarningOnly(true);
  }
  return hoja;
}

function selloAnterior(hoja) {
  const ultima = hoja.getLastRow();
  return ultima > 1 ? String(hoja.getRange(ultima, COLUMNAS.length).getDisplayValue()) : '';
}

function sellar(anterior, fila) {
  const bytes = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, anterior + '|' + fila.join('|'), Utilities.Charset.UTF_8);
  return bytes.map(function (b) { return ('0' + (b & 0xff).toString(16)).slice(-2); }).join('');
}

// Texto plano, máximo 500 caracteres. Si empieza como una fórmula, se le antepone un signo visible (’)
// para que la hoja no la ejecute y el sello se calcule sobre exactamente lo que se ve.
function limpiar(v) {
  let s = String(v === undefined || v === null ? '' : v).replace(/[\r\n\t]+/g, ' ').slice(0, 500);
  if (/^[=+\-@]/.test(s)) s = '\u2019' + s;
  return s;
}

function texto(t) { return ContentService.createTextOutput(t).setMimeType(ContentService.MimeType.TEXT); }
