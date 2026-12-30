// En las planillas hay fechas de dos tipos: las que guardan estas páginas
// (2026-01-31T10:30:00.000Z) y las que escribió Google, que se ven como 31/1/2026 10:30:00.
// new Date() no sirve para las segundas: toma el día como mes.

export function leerFecha(celda = "") {
  const texto = String(celda).trim();
  if (/^\d{4}-\d\d-\d\dT/.test(texto)) return valida(new Date(texto));
  // sin hora, new Date() la toma como hora de Londres y acá daría el día anterior
  if (/^\d{4}-\d\d-\d\d$/.test(texto)) return valida(new Date(`${texto}T00:00`));

  const partes = texto.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})(?:,?\s+(\d{1,2}):(\d{2})(?::(\d{2}))?)?$/);
  if (!partes) return null;
  const [, dia, mes, anio, hora = 0, minutos = 0, segundos = 0] = partes;
  return valida(new Date(anio, mes - 1, dia, hora, minutos, segundos));
}

const valida = (fecha) => (Number.isNaN(fecha.getTime()) ? null : fecha);
