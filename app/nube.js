// =====================================================================
//  NUBE.JS · Todo lo que habla con Firebase. Reemplaza a datos.js de la demo:
//  tiene las mismas funciones, por eso las pantallas casi no cambiaron.
//
//  negocios/{negocio}             nombre, colores, servicios, horario (público)
//    ├ dias/{2027-01-12}          horas ocupadas, sin nombres (público)
//    ├ citas/{código secreto}     nombre, teléfono, servicio (privado)
//    ├ enlaces/{clave}            une la hora ocupada con su cita (privado)
//    └ bloqueos/{id}              motivo de las horas bloqueadas (privado)
//  miembros/{cuenta}              qué negocio es de cada dueño
//  admins/{cuenta}                la cuenta de Kengis
// =====================================================================
import { initializeApp, deleteApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import { getAuth, onAuthStateChanged, signInWithEmailAndPassword, signOut, sendPasswordResetEmail, createUserWithEmailAndPassword, deleteUser, connectAuthEmulator }
  from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";
import { getFirestore, doc, collection, query, where, documentId, getDoc, getDocs, onSnapshot, runTransaction, updateDoc, writeBatch, serverTimestamp, connectFirestoreEmulator }
  from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";
import { firebaseConfig } from "./firebase-config.js";

const prueba = window.PRUEBA && location.hostname === "localhost";   // solo para pruebas internas
function conectar(app) {
  const a = getAuth(app), d = getFirestore(app);
  if (prueba) { connectAuthEmulator(a, "http://127.0.0.1:9099", { disableWarnings: true }); connectFirestoreEmulator(d, "127.0.0.1", 8080); }
  return [a, d];
}
export const configurado = firebaseConfig.apiKey !== "PEGAR_AQUI" || prueba;
const [auth, db] = configurado ? conectar(initializeApp(firebaseConfig)) : [];

const azar = () => Array.from(crypto.getRandomValues(new Uint8Array(8)), b => b.toString(16).padStart(2, "0")).join("");
const activa = e => e === "pendiente" || e === "completada";
const VACIO = { ocupadas: {}, bloqueos: {} };

let negocio = "", estado = { citas: [], bloqueos: [], ajustes: { servicios: [], horario: {} } };
const avisos = [], avisar = () => avisos.forEach(f => f(estado));
const ref = (...p) => doc(db, "negocios", negocio, ...p);

// Convierte el papel público de un día en algo que entiende estaLibre() de comun.js
function comoEstado(dia, d) {
  return { ajustes: estado.ajustes,
    citas: Object.entries(d.ocupadas || {}).map(([id, h]) => ({ id, dia, ini: h.ini, dur: h.fin - h.ini, estado: "pendiente" })),
    bloqueos: Object.entries(d.bloqueos || {}).map(([id, h]) => ({ id, dia, ini: h.ini, fin: h.fin })) };
}
function ponerNegocio(d) {
  Object.assign(NEGOCIO, d, { carpeta: "/clientes/" + negocio + "/" });
  estado.ajustes = { servicios: d.servicios, horario: d.horario };
  pintarColores(d);
}
// Si dos personas tocan el mismo día a la vez, Firebase repite la segunda con los datos nuevos.
// Por eso la hora se revisa DENTRO de la transacción y no hay dos citas a la misma hora.
async function seguro(f) {
  try { return await runTransaction(db, f); }
  catch (e) { console.error(e); return { error: e.message === "ocupada" ? "ocupada" : "red" }; }
}
async function leerDia(t, dia) { const r = ref("dias", dia), s = await t.get(r); return [r, s.exists() ? s.data() : VACIO]; }
function ocupar(t, r, d, clave, ini, dur) { t.set(r, { ocupadas: { ...d.ocupadas, [clave]: { ini, fin: ini + dur } }, bloqueos: d.bloqueos, ultimo: clave }); }
function soltar(t, r, d, clave) { const o = { ...d.ocupadas }; delete o[clave]; t.set(r, { ocupadas: o, bloqueos: d.bloqueos, ultimo: clave }); }

window.Datos = {
  estado: () => estado,
  alCambiar: f => { avisos.push(f); f(estado); },

  crearCita: c => seguro(async t => {
    const [rd, d] = await leerDia(t, c.dia);
    if (!estaLibre(comoEstado(c.dia, d), c.dia, c.ini, c.dur)) throw new Error("ocupada");
    const rc = doc(collection(db, "negocios", negocio, "citas")), clave = azar();
    const cita = { ...c, estado: "pendiente", clave, creado: serverTimestamp() };
    t.set(rc, cita); t.set(ref("enlaces", clave), { cita: rc.id }); ocupar(t, rd, d, clave, c.ini, c.dur);
    return { cita: { ...cita, id: rc.id } };
  }),

  moverCita: (id, dia, ini) => seguro(async t => {
    const rc = ref("citas", id), c = (await t.get(rc)).data();
    const [r1, d1] = await leerDia(t, c.dia);
    const [r2, d2] = dia === c.dia ? [r1, d1] : await leerDia(t, dia);
    if (!estaLibre(comoEstado(dia, d2), dia, ini, c.dur, c.clave)) throw new Error("ocupada");
    if (dia !== c.dia) soltar(t, r1, d1, c.clave);
    ocupar(t, r2, d2, c.clave, ini, c.dur);
    t.update(rc, { dia, ini });
    return { cita: { ...c, id, dia, ini } };
  }),

  cambiarCita: (id, cambios) => !cambios.estado
    ? updateDoc(ref("citas", id), cambios).catch(console.error)
    : seguro(async t => {
        const rc = ref("citas", id), c = (await t.get(rc)).data(), [rd, d] = await leerDia(t, c.dia);
        if (activa(c.estado) && !activa(cambios.estado)) soltar(t, rd, d, c.clave);
        if (!activa(c.estado) && activa(cambios.estado)) {
          if (!estaLibre(comoEstado(c.dia, d), c.dia, c.ini, c.dur)) throw new Error("ocupada");
          ocupar(t, rd, d, c.clave, c.ini, c.dur);
        }
        t.update(rc, cambios);
        return {};
      }),

  bloquear: b => seguro(async t => {
    const id = azar(), [rd, d] = await leerDia(t, b.dia);
    t.set(rd, { ...d, bloqueos: { ...d.bloqueos, [id]: { ini: b.ini, fin: b.fin } } }); t.set(ref("bloqueos", id), b);
    return {};
  }),
  desbloquear: id => seguro(async t => {
    const rb = ref("bloqueos", id), b = (await t.get(rb)).data(), [rd, d] = await leerDia(t, b.dia), q = { ...d.bloqueos };
    delete q[id]; t.set(rd, { ...d, bloqueos: q }); t.delete(rb);
    return {};
  }),
  guardarAjustes: async a => { try { await updateDoc(ref(), { servicios: a.servicios, horario: a.horario }); return {}; } catch (e) { console.error(e); return { error: "red" }; } }
};

const mensaje = (t, x = "") => { document.body.innerHTML = `<main class="caja" style="padding-top:64px;text-align:center"><h2>${esc(t)}</h2><p class="gris" style="margin-top:8px">${esc(x)}</p></main>`; };
const desdeHoy = n => sumarDias(ahora().dia, n);

// ---------- PÁGINA DEL CLIENTE ----------
export async function abrirCliente(conHoras) {
  if (!configurado) { mensaje("Falta conectar Firebase", "Pega tu configuración en firebase-config.js"); return false; }
  negocio = new URLSearchParams(location.search).get("n") || "";
  if (!/^[a-z0-9-]{3,40}$/.test(negocio)) { mensaje("Este enlace no está completo", "Pídele el enlace al negocio."); return false; }
  let s;
  try { s = await getDoc(ref()); } catch (e) { console.error(e); mensaje("No hay conexión", "Revisa tu internet y vuelve a abrir el enlace."); return false; }
  if (!s.exists()) { mensaje("No encontramos este negocio", "Revisa que el enlace esté bien escrito."); return false; }
  if (!s.data().activo) { mensaje(s.data().nombre, "Las reservas en línea están en pausa. Escríbele directo al negocio."); return false; }
  ponerNegocio(s.data());
  onSnapshot(ref(), x => { if (x.exists()) { ponerNegocio(x.data()); avisar(); } });
  if (conHoras) {
    let dias = [], mia = null, soltarMia = () => {};
    const juntar = () => { estado.citas = [...dias.flatMap(x => x.citas), ...(mia ? [mia] : [])]; estado.bloqueos = dias.flatMap(x => x.bloqueos); avisar(); };
    // La cita propia entra aparte y marcada, para no contarla dos veces en las horas ocupadas
    Datos.seguirMia = id => { soltarMia(); soltarMia = onSnapshot(ref("citas", id), x => { mia = x.exists() ? { ...x.data(), id: x.id, mia: true } : null; juntar(); }, () => {}); };
    await new Promise(listo => onSnapshot(query(collection(db, "negocios", negocio, "dias"), where(documentId(), ">=", desdeHoy(0)), where(documentId(), "<=", desdeHoy(NEGOCIO.diasAdelante))),
      q => { dias = q.docs.map(x => comoEstado(x.id, x.data())); juntar(); listo(); }, e => { console.error(e); listo(); }));
  }
  return true;
}
export const enlaceDe = (n = negocio) => location.origin + "/c/" + n;
export const negocioActual = () => negocio;

// ---------- PANEL DEL DUEÑO ----------
export const alEntrar = f => onAuthStateChanged(auth, f);
export const entrar = (correo, clave) => signInWithEmailAndPassword(auth, correo, clave);
export const salir = () => signOut(auth);
export const olvide = correo => sendPasswordResetEmail(auth, correo);

export async function abrirPanel(usuario, alLlegar) {
  const m = await getDoc(doc(db, "miembros", usuario.uid));
  if (!m.exists()) return (await esAdmin(usuario)) ? "admin" : "nada";
  negocio = m.data().negocio;
  ponerNegocio((await getDoc(ref())).data());
  onSnapshot(ref(), x => { ponerNegocio(x.data()); avisar(); });
  let primera = true;
  const desde = desdeHoy(-31);
  await new Promise((listo, mal) => onSnapshot(query(collection(db, "negocios", negocio, "citas"), where("dia", ">=", desde)), q => {
    estado.citas = q.docs.map(x => ({ ...x.data(), id: x.id }));
    if (!primera) q.docChanges().forEach(c => { const d = c.doc.data(); if (d.nueva && !c.doc.metadata.hasPendingWrites && (c.type === "added" || d.estado === "cancelada")) alLlegar(d); });
    primera = false; avisar(); listo();
  }, mal));
  onSnapshot(query(collection(db, "negocios", negocio, "bloqueos"), where("dia", ">=", desde)), q => { estado.bloqueos = q.docs.map(x => ({ ...x.data(), id: x.id })); avisar(); });
  return "ok";
}
export const todasLasCitas = async () => (await getDocs(collection(db, "negocios", negocio, "citas"))).docs.map(x => x.data());

// ---------- PANTALLA DE KENGIS ----------
export const esAdmin = async u => (await getDoc(doc(db, "admins", u.uid))).exists();
export async function listaNegocios() {
  const [n, m] = await Promise.all([getDocs(collection(db, "negocios")), getDocs(collection(db, "miembros"))]);
  const de = {}; m.docs.forEach(x => de[x.data().negocio] = x.data().correo);
  return n.docs.map(x => ({ ...x.data(), id: x.id, correo: de[x.id] || "" }));
}
export const guardarNegocio = (id, datos) => updateDoc(doc(db, "negocios", id), datos);
export async function crearNegocio(id, datos, correo, clave) {
  if ((await getDoc(doc(db, "negocios", id))).exists()) throw { code: "enlace-usado" };
  // La cuenta del dueño se crea en una conexión aparte para que no te saque a ti de la tuya
  const otra = initializeApp(firebaseConfig, "crear-" + Date.now()), a = getAuth(otra);
  if (prueba) connectAuthEmulator(a, "http://127.0.0.1:9099", { disableWarnings: true });
  try {
    const u = (await createUserWithEmailAndPassword(a, correo, clave)).user;
    try {
      const b = writeBatch(db);
      b.set(doc(db, "negocios", id), { ...datos, activo: true, creado: serverTimestamp() });
      b.set(doc(db, "miembros", u.uid), { negocio: id, correo });
      await b.commit();
    } catch (e) { await deleteUser(u).catch(() => {}); throw e; }
  } finally { signOut(a).catch(() => {}).then(() => deleteApp(otra)).catch(() => {}); }
}

// Portada: la foto del negocio (clientes/<enlace>/) o, mientras no la mande, una de muestra
const MUESTRAS = { salon: "/salon/portada.jpg", barberia: "/barberia/portada.jpg" };
export function ponerFoto(img) {
  const f = NEGOCIO.portada ? "/clientes/" + negocio + "/" + NEGOCIO.portada : MUESTRAS[NEGOCIO.dibujo];
  img.hidden = !f; if (f && img.getAttribute("src") !== f) img.src = f;
}
