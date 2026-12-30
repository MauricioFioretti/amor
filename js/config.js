// Todo lo que cambia de una página a otra está en este archivo.

// Planilla donde se guardan los mensajitos
export const SPREADSHEET_ID = "1fWVZRExk6cnMK3fLHnM3S1pLc0TWk0pJ2dkUFoO0ZcU";
export const SHEET_NAME = "Sheet1"; // pestaña/hoja

// Login con Google
export const OAUTH_CLIENT_ID = "914190895179-uo7rd9mevu7hn0cdlkmqdppk4cqqn05a.apps.googleusercontent.com";
export const SCOPE_PLANILLA = "https://www.googleapis.com/auth/spreadsheets"; // leer y escribir
export const OAUTH_SCOPES = `openid email ${SCOPE_PLANILLA}`;

// Prefijo de lo que se guarda en el navegador. Todas las páginas de un mismo github.io
// comparten ese espacio, así que cada una necesita un prefijo distinto. amor.html y admin.html
// usan el mismo a propósito: con conectarse en una alcanza para las dos.
export const PREFIJO = "amor";
