// La página de administrar: escribir mensajitos y ver cuáles se leyeron y cuándo.

import { borrar, guardar, leerJSON } from "./almacen.js";
import { actualizar, explicar, mostrarAviso } from "./conexion.js";
import { PREFIJO } from "./config.js";
import { crearTarjeta, escribir, iniciarMensajes, verFecha } from "./mensajes.js";
import { agregarMensaje } from "./planilla.js";

const CLAVE_BORRADOR = `${PREFIJO}_borrador_v1`; // mensajito sin guardar: { texto, intentos }

const $ = (id) => document.getElementById(id);
const form = $("form-mensaje");
const campo = form.elements.mensaje;
const boton = form.querySelector("button");
const avisoForm = $("aviso-form");

// ================== LISTA ==================
function dibujar(mensajes) {
  $("ultimo").replaceChildren(...mensajes.slice(0, 1).map((mensaje) => crearTarjeta(mensaje, true)));
  $("mensajes").replaceChildren(...mensajes.map((mensaje) => {
    const { leido, marcado } = mensaje;
    const tarjeta = crearTarjeta(mensaje);
    tarjeta.querySelector(".like-view").textContent = leido ? "Leído" : "No leído";
    tarjeta.querySelector(".msg-marcado").textContent = leido && marcado ? `Marcado: ${verFecha(marcado)}` : "";
    return tarjeta;
  }));
}

// ================== ESCRIBIR UN MENSAJITO ==================
// Lo que se va escribiendo sobrevive si se cierra o recarga la página. Junto al texto quedan las
// fechas con las que se intentó guardar, para no repetirlo; si el texto cambia, ya es otro mensaje.
let borrador = leerJSON(CLAVE_BORRADOR) ?? { texto: "", intentos: [] };
campo.value = borrador.texto;

function anotarBorrador(intentos = []) {
  borrador = { texto: campo.value, intentos };
  guardar(CLAVE_BORRADOR, borrador);
}

campo.addEventListener("input", () => {
  anotarBorrador();
  mostrarAviso("", "", avisoForm);
});

form.addEventListener("submit", async (evento) => {
  evento.preventDefault();
  if (boton.disabled) return;

  const texto = campo.value.trim();
  if (!texto) return mostrarAviso("Primero escribí algo lindo 💌", "error", avisoForm);

  const { intentos } = borrador;
  const fecha = new Date().toISOString();
  anotarBorrador([...intentos, fecha]);

  boton.disabled = true;
  boton.textContent = "Guardando…";
  mostrarAviso("", "", avisoForm);
  try {
    await escribir((token) => agregarMensaje(token, { texto, fecha, intentos }));
  } catch (error) {
    return mostrarAviso(explicar(error, true), "error", avisoForm); // lo escrito queda en el formulario
  } finally {
    boton.disabled = false;
    boton.textContent = "Guardar 💌";
  }

  if (borrador.intentos.length) { // si mientras tanto se puso a escribir otro, ese no se toca
    form.reset();
    borrador = { texto: "", intentos: [] };
    borrar(CLAVE_BORRADOR);
  }
  await actualizar();
  mostrarAviso("Tu mensajito quedó guardado 💌", "ok", avisoForm);
});

// Enter guarda y Shift+Enter baja de línea
campo.addEventListener("keydown", (evento) => {
  if (evento.key !== "Enter" || evento.shiftKey) return;
  evento.preventDefault();
  form.requestSubmit();
});

// ================== INICIO ==================
iniciarMensajes({
  dibujar,
  invitacion: "Tocá «Conectar» y entrá con tu cuenta de Google para administrar los mensajitos 💌",
  sinMensajes: "Todavía no hay mensajitos ✨",
});
