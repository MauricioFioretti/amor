// La página de los mensajitos: el más nuevo arriba de todo y un corazón para marcar los leídos.

import { actualizar, explicar, mostrarAviso, yaSeLeyo } from "./conexion.js";
import { anotar, buscarMensaje, crearTarjeta, escribir, iniciarMensajes } from "./mensajes.js";
import { marcarMensaje } from "./planilla.js";

const mural = document.getElementById("mensajes");
const guardando = new Map(); // corazones en camino: clave del mensaje → cómo tiene que quedar

const seVeLeido = ({ clave, leido }) => guardando.get(clave) ?? leido;

function dibujar(mensajes) {
  mural.replaceChildren(...mensajes.map((mensaje, i) => {
    const tarjeta = crearTarjeta(mensaje, i === 0);
    tarjeta.clave = mensaje.clave;
    tarjeta.querySelector(".like-btn").addEventListener("click", () => tocarCorazon(mensaje.clave));
    pintarCorazon(tarjeta, mensaje);
    return tarjeta;
  }));
}

function pintarCorazon(tarjeta, mensaje) {
  const corazon = tarjeta.querySelector(".like-btn");
  corazon.setAttribute("aria-pressed", seVeLeido(mensaje));
  corazon.setAttribute("aria-busy", guardando.has(mensaje.clave)); // late mientras se guarda
}

// ================== EL CORAZÓN ==================
// Cambia apenas se toca y se guarda después. Hay un solo guardado por mensaje a la vez: si lo
// vuelven a tocar en el medio, el que está en marcha sigue hasta dejarlo como se ve.
async function tocarCorazon(clave) {
  const enMarcha = guardando.has(clave);
  guardando.set(clave, !seVeLeido(buscarMensaje(clave)));
  refrescarCorazon(clave);
  if (enMarcha) return;

  let falla;
  try {
    let guardado;
    do {
      guardado = await escribir((token) => marcarMensaje(token, clave, () => guardando.get(clave)));
      anotar(guardado);
    } while (guardado.leido !== guardando.get(clave));
  } catch (error) {
    falla = error;
  }
  guardando.delete(clave);
  refrescarCorazon(clave, falla && explicarFalla(falla)); // si falló, vuelve a como está guardado

  if (falla?.codigo === "no_esta") {
    await actualizar();
    window.scrollTo(0, 0); // la tarjeta ya no está: el aviso va arriba de todo
    mostrarAviso(explicarFalla(falla), "error");
  } else if (!falla && !yaSeLeyo()) {
    actualizar(); // tocarlo sirvió para conectarse: trae lo nuevo
  }
}

// Mientras se guardaba se pudo dibujar todo de nuevo: hay que volver a buscar la tarjeta
function refrescarCorazon(clave, aviso = "") {
  const tarjeta = [...mural.children].find((t) => t.clave === clave);
  if (!tarjeta) return;
  pintarCorazon(tarjeta, buscarMensaje(clave));
  mostrarAviso(aviso, "error", tarjeta.querySelector(".aviso"));
}

function explicarFalla(error) {
  if (error.codigo === "no_esta") {
    return "Ese mensajito cambió o ya no está, así que el corazón no se guardó.";
  }
  return `Uy, el corazón no se guardó. ${explicar(error)}`;
}

// ================== INICIO ==================
iniciarMensajes({
  dibujar,
  invitacion: "Tocá «Conectar» y entrá con tu cuenta de Google para ver los mensajitos 💗",
  sinMensajes: "Todavía no hay mensajitos 💗",
});
