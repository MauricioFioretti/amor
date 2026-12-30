// Lectura y escritura de los mensajitos en Google Sheets.
// Columnas: A mensaje | B fecha | C leído (verdadero o falso) | D cuándo se marcó como leído

import { SHEET_NAME } from "./config.js";
import { leerFecha } from "./fechas.js";
import { agregarFilas, ErrorPlanilla, escribirRangos, leerRangos } from "./sheets.js";

// Si algún día la planilla se pasa a español, Google va a mostrar VERDADERO en vez de TRUE
const esSi = (celda) => /^(true|verdadero|yes|s[ií]|1)$/i.test(celda.trim());

const momento = ({ fecha }) => leerFecha(fecha)?.getTime() ?? 0; // sin fecha van al final

// Devuelve los mensajes del más nuevo al más viejo. "fila" sirve solo recién leída: cambia si
// alguien agrega, borra u ordena filas. Para reconocer un mensaje más tarde está "clave".
export async function leerMensajes(token) {
  const [filas] = await leerRangos(token, [`${SHEET_NAME}!A2:D`]);
  const iguales = {};
  return filas
    .map(([celda = "", fecha = "", leido = "", marcado = ""], i) => {
      const texto = celda.trim();
      const base = `${fecha}|${texto}`;
      iguales[base] = (iguales[base] ?? 0) + 1; // dos filas idénticas se distinguen por su orden
      return { clave: `${base}|${iguales[base]}`, fila: i + 2, texto, fecha, leido: esSi(leido), marcado };
    })
    .filter(({ texto }) => texto)
    .sort((a, b) => momento(b) - momento(a));
}

// Busca la fila justo antes de escribir: con la de cuando se abrió la página se podía marcar
// otro mensaje. "leido" es una función porque, mientras se busca, la persona puede volver a
// tocar el corazón: se guarda lo último que eligió.
export async function marcarMensaje(token, clave, leido) {
  const mensaje = (await leerMensajes(token)).find((m) => m.clave === clave);
  if (!mensaje) throw new ErrorPlanilla("no_esta");

  const nuevo = leido();
  if (mensaje.leido !== nuevo) { // si ya estaba así no se toca: conserva la fecha en que se marcó
    mensaje.leido = nuevo;
    mensaje.marcado = nuevo ? new Date().toISOString() : "";
    await escribirRangos(token, {
      [`${SHEET_NAME}!C${mensaje.fila}:D${mensaje.fila}`]: [[mensaje.leido, mensaje.marcado]],
    });
  }
  return mensaje;
}

// "intentos" son las fechas con las que ya se quiso guardar este mensaje y falló. Google pudo
// haber guardado alguno sin que llegara la respuesta: antes de repetirlo se fija si ya está.
export async function agregarMensaje(token, { texto, fecha, intentos }) {
  if (intentos.length) {
    const mensajes = await leerMensajes(token);
    if (mensajes.some((m) => m.texto === texto && intentos.includes(m.fecha))) return;
  }
  await agregarFilas(token, `${SHEET_NAME}!A:B`, [[texto, fecha]]);
}
