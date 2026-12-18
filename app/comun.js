// =====================================================================
//  COMUN.JS  ·  Funciones que usan las dos pantallas (cliente y dueño).
//  Las horas se guardan como MINUTOS desde medianoche: 9:30 AM = 570.
//  Así sumar y comparar horas es una resta simple.
// =====================================================================
// Se llena con los datos del negocio al abrir la página (ver nube.js)
const NEGOCIO = { zona: -4, puestos: 1, cadaMinutos: 30, anticipacion: 60, diasAdelante: 30, servicios: [], horario: {} };
const DIAS = ["domingo","lunes","martes","miércoles","jueves","viernes","sábado"];
const MESES = ["enero","febrero","marzo","abril","mayo","junio","julio","agosto","septiembre","octubre","noviembre","diciembre"];
const $ = s => document.querySelector(s);

// Evita que un nombre con símbolos raros rompa la página o meta código
const esc = t => String(t ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));

// Fecha y hora de ahora en la zona del negocio (no la del celular)
function ahora() {
  const d = new Date(Date.now() + NEGOCIO.zona * 3600000);
  return { dia: d.toISOString().slice(0, 10), min: d.getUTCHours() * 60 + d.getUTCMinutes() };
}
const fechaDe = dia => new Date(dia + "T00:00:00Z");
const sumarDias = (dia, n) => new Date(fechaDe(dia).getTime() + n * 86400000).toISOString().slice(0, 10);
const diaSemana = dia => fechaDe(dia).getUTCDay();
const aMin = hhmm => { const [h, m] = hhmm.split(":").map(Number); return h * 60 + m; };
const aHHMM = min => String(Math.floor(min / 60)).padStart(2, "0") + ":" + String(min % 60).padStart(2, "0");

function horaTexto(min) {                       // 810 → "1:30 PM"
  const h = Math.floor(min / 60);
  return (h % 12 || 12) + ":" + String(min % 60).padStart(2, "0") + (h < 12 ? " AM" : " PM");
}
function diaTexto(dia) {                        // "miércoles 16 de diciembre"
  const f = fechaDe(dia);
  return DIAS[f.getUTCDay()] + " " + f.getUTCDate() + " de " + MESES[f.getUTCMonth()];
}
function diaCorto(dia) {                        // "hoy", "mañana" o la fecha
  const hoy = ahora().dia;
  return dia === hoy ? "hoy" : dia === sumarDias(hoy, 1) ? "mañana" : diaTexto(dia);
}
const duracion = m => m < 60 ? m + " min" : Math.floor(m / 60) + " h" + (m % 60 ? " " + m % 60 + " min" : "");
const dinero = n => "RD$ " + Number(n).toLocaleString("en-US");

// Teléfono: deja solo números. 10 números = válido (809, 829, 849 o de EE. UU.)
function limpiarTel(t) {
  let n = String(t).replace(/\D/g, "");
  if (n.length === 11 && n[0] === "1") n = n.slice(1);
  return n.length === 10 ? n : "";
}
const telTexto = n => n ? `(${n.slice(0, 3)}) ${n.slice(3, 6)}-${n.slice(6)}` : "Sin teléfono";
const enlaceWA = (tel, texto) => "https://wa.me/" + (tel.length === 10 ? "1" + tel : tel) + "?text=" + encodeURIComponent(texto);

// ---------------------------------------------------------------------
//  EL CEREBRO DE LA AGENDA: ¿está libre esta hora?
//  Dos citas chocan si una empieza antes de que termine la otra.
// ---------------------------------------------------------------------
const choca = (aIni, aFin, bIni, bFin) => aIni < bFin && bIni < aFin;

function estaLibre(estado, dia, ini, dur, ignorarId) {
  const turno = estado.ajustes.horario[diaSemana(dia)];
  if (!turno) return false;                                             // día cerrado
  const fin = ini + dur;
  if (ini < aMin(turno[0]) || fin > aMin(turno[1])) return false;       // fuera de horario
  if (estado.bloqueos.some(b => b.dia === dia && choca(ini, fin, b.ini, b.fin))) return false;
  const citas = estado.citas.filter(c => !c.mia && c.id !== ignorarId && c.dia === dia &&
    (c.estado === "pendiente" || c.estado === "completada") && choca(ini, fin, c.ini, c.ini + c.dur));
  // Cuántas hay a la vez en el momento más lleno
  const momentos = [ini, ...citas.map(c => Math.max(c.ini, ini))];
  const lleno = Math.max(...momentos.map(m => citas.filter(c => c.ini <= m && m < c.ini + c.dur).length));
  return lleno < NEGOCIO.puestos;
}

function horasLibres(estado, dia, dur, opciones = {}) {
  const turno = estado.ajustes.horario[diaSemana(dia)];
  if (!turno || dur <= 0) return [];
  const a = ahora(), salida = [];
  const espera = opciones.sinAnticipacion ? 0 : NEGOCIO.anticipacion;
  for (let m = aMin(turno[0]); m + dur <= aMin(turno[1]); m += NEGOCIO.cadaMinutos) {
    if (dia < a.dia || (dia === a.dia && m < a.min + espera)) continue;  // ya pasó
    if (estaLibre(estado, dia, m, dur, opciones.ignorarId)) salida.push(m);
  }
  return salida;
}

// ---------------------------------------------------------------------
//  COLORES: con los dos del negocio salen los demás, y la letra se pone
//  blanca u oscura según haga falta para que siempre se lea.
// ---------------------------------------------------------------------
const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
const mezclar = (h, con, n) => "#" + rgb(h).map((v, i) => Math.round(v + (con[i] - v) * n).toString(16).padStart(2, "0")).join("");
const luz = h => { const [r, g, b] = rgb(h).map(v => (v /= 255) <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4); return .2126 * r + .7152 * g + .0722 * b; };
const letra = h => luz(h) > .3 ? "#1d1a1c" : "#ffffff";
function pintarColores(d) {
  const r = document.documentElement.style, m = /^#[0-9a-f]{6}$/i.test(d.marca) ? d.marca : "#8e1f4f", a = /^#[0-9a-f]{6}$/i.test(d.acento) ? d.acento : "#ff7a59";
  const fuerte = luz(m) > .18 ? mezclar(m, [0, 0, 0], .5) : m;             // para textos de color sobre blanco
  const v = { marca: m, "marca-oscura": mezclar(m, [0, 0, 0], .3), suave: mezclar(m, [255, 255, 255], .87), acento: a, "sobre-marca": letra(m), "sobre-acento": letra(a), "texto-marca": fuerte };
  for (const k in v) r.setProperty("--" + k, v[k]);
  document.querySelector('meta[name="theme-color"]')?.setAttribute("content", m);
}

// ---------------------------------------------------------------------
//  FOTOS DE LOS SERVICIOS (opcionales). Cada servicio puede llevar img: "foto.jpg".
//  Si uno no tiene foto y los demás sí, sale su inicial para que la lista no se descuadre.
// ---------------------------------------------------------------------
const hayFotos = lista => lista.some(s => s.img);
const fotoServicio = s => s.img
  ? `<img class="mini" alt="" loading="lazy" src="${esc((NEGOCIO.carpeta || "") + s.img)}">`
  : `<i class="mini">${esc(s.nombre.slice(0, 1).toUpperCase())}</i>`;
