// Lo que comparten la página de los mensajitos y la de administrar: la lista, su copia en el
// navegador y las tarjetas.

import { borrar, guardar, leerJSON } from "./almacen.js";
import { conToken, iniciarConexion, yaSeLeyo } from "./conexion.js";
import { PREFIJO } from "./config.js";
import { leerFecha } from "./fechas.js";
import { pedirToken } from "./oauth.js";
import { leerMensajes } from "./planilla.js";

const CLAVE_COPIA = `${PREFIJO}_cache_v1`; // últimos mensajes leídos
const FORMATO = new Intl.DateTimeFormat("es-AR", {
  dateStyle: "medium", timeStyle: "short", hourCycle: "h23",
});

let mensajes = leerJSON(CLAVE_COPIA) ?? []; // del más nuevo al más viejo
let escrituras = 0; // cuántas veces se intentó guardar algo en esta visita

// ================== LA LISTA ==================
// dibujar(mensajes) los muestra; los textos son para cuando no hay ninguno: invitacion si
// falta conectarse y sinMensajes si la planilla está vacía.
export async function iniciarMensajes({ dibujar, invitacion, sinMensajes }) {
  const vacio = document.getElementById("vacio"); // en el HTML dice "Cargando…"
  const mostrar = () => {
    vacio.textContent = yaSeLeyo() ? sinMensajes : invitacion;
    vacio.hidden = mensajes.length > 0;
    dibujar(mensajes);
  };

  if (mensajes.length) mostrar(); // enseguida, la copia de la última visita
  await iniciarConexion({
    nombre: "los mensajitos",
    hayCopia: () => mensajes.length > 0,
    olvidar() {
      mensajes = [];
      borrar(CLAVE_COPIA);
      mostrar();
    },
    async sincronizar(token) {
      let antes, leidos;
      do {
        antes = escrituras;
        leidos = await leerMensajes(token);
      } while (antes !== escrituras); // se guardó algo mientras se leía: lo leído ya es viejo

      return () => {
        // si está todo igual no redibuja, por si justo están tocando un corazón
        if (mensajes.length && JSON.stringify(leidos) === JSON.stringify(mensajes)) return;
        mensajes = leidos;
        guardar(CLAVE_COPIA, mensajes);
        mostrar();
      };
    },
  });
  if (!mensajes.length) mostrar(); // cambia el "Cargando…" si no se pudo entrar
}

export const buscarMensaje = (clave) => mensajes.find((mensaje) => mensaje.clave === clave);

// Anota cómo quedó un mensaje recién guardado, sin volver a leer todo
export function anotar(cambiado) {
  mensajes = mensajes.map((mensaje) => (mensaje.clave === cambiado.clave ? cambiado : mensaje));
  guardar(CLAVE_COPIA, mensajes);
}

// Guarda algo en la planilla. Hay que llamarla directamente desde un clic: si hace falta
// conectarse, abre la ventana de Google.
export async function escribir(accion) {
  try {
    return await conToken(accion, pedirToken);
  } finally {
    escrituras++;
  }
}

// ================== LAS TARJETAS ==================
export function verFecha(celda) {
  const fecha = leerFecha(celda);
  return fecha ? FORMATO.format(fecha) : celda;
}

export function crearTarjeta(mensaje, destacada = false) {
  const tarjeta = document.getElementById("plantilla-mensaje").content.firstElementChild.cloneNode(true);
  tarjeta.classList.toggle("hero", destacada);
  tarjeta.querySelector(".msg-texto").textContent = mensaje.texto;
  tarjeta.querySelector(".msg-fecha").textContent = verFecha(mensaje.fecha);
  return tarjeta;
}
