// =====================================================================
//  DATOS.JS  ·  Dónde se guardan las citas.
//  ETAPA 1 (esta): en el navegador (localStorage). Sirve para la demo:
//  lo que reservas se ve en el panel del MISMO celular o computadora.
//  ETAPA 2: se cambia SOLO este archivo por Firebase y entonces las citas
//  llegan de cualquier celular. Las pantallas no se tocan, porque siempre
//  piden las cosas con estas mismas funciones.
// =====================================================================
const Datos = (() => {
  const CLAVE = "agenda-barberia-v2";
  const avisos = [];
  let estado;

  const nuevoId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  const copia = x => JSON.parse(JSON.stringify(x));

  function guardar() {
    try { localStorage.setItem(CLAVE, JSON.stringify(estado)); } catch (e) { /* modo privado: queda en memoria */ }
    avisos.forEach(f => f(estado));
  }
  function leer() {
    try { const t = localStorage.getItem(CLAVE); if (t) estado = JSON.parse(t); } catch (e) {}
    if (!estado) estado = { citas: [], bloqueos: [], sembrado: "",
      ajustes: { servicios: copia(NEGOCIO.servicios), horario: copia(NEGOCIO.horario) } };
  }

  // Citas inventadas para la demo. Se renuevan cada día para que nunca se vea vacía.
  function sembrar() {
    const hoy = ahora().dia;
    if (!NEGOCIO.demo || estado.sembrado === hoy) return;
    estado.citas = estado.citas.filter(c => !c.ejemplo);
    estado.bloqueos = estado.bloqueos.filter(b => !b.ejemplo);
    const gente = [["Carlos Méndez","8095550101"],["Wilkin Peña","8295550102"],["Luis Díaz","8495550103"],["Ramón Jiménez","8095550104"],["Pedro Cruz","8295550105"]];
    const plan = [[0,"09:00",0],[0,"10:30",2],[0,"14:00",1],[0,"16:00",3],[1,"09:30",4],[1,"11:00",0],[1,"15:00",2],[2,"10:00",1],[2,"13:30",3],[3,"09:00",2]];
    let dias = [], d = hoy;
    while (dias.length < 4) { if (NEGOCIO.horario[diaSemana(d)]) dias.push(d); d = sumarDias(d, 1); }
    plan.forEach(([n, h, s], i) => {
      const sv = NEGOCIO.servicios[s], p = gente[i % gente.length];
      if (sv && estaLibre(estado, dias[n], aMin(h), sv.min))
        estado.citas.push({ id: nuevoId() + i, dia: dias[n], ini: aMin(h), dur: sv.min, servicios: [sv.nombre], precio: sv.precio,
          nombre: p[0], tel: p[1], estado: "pendiente", origen: i % 2 ? "web" : "panel", nueva: false, ejemplo: true });
    });
    if (estaLibre(estado, dias[0], 780, 60))
      estado.bloqueos.push({ id: nuevoId(), dia: dias[0], ini: 780, fin: 840, motivo: "Almuerzo", ejemplo: true });
    estado.sembrado = hoy;
    guardar();
  }

  leer(); sembrar();
  // Si otra pestaña cambia algo, esta se entera sola
  addEventListener("storage", e => { if (e.key === CLAVE) { if (!e.newValue) estado = null; leer(); avisos.forEach(f => f(estado)); } });

  return {
    estado: () => estado,
    alCambiar: f => { avisos.push(f); f(estado); },

    // Antes de guardar revisa OTRA VEZ que la hora siga libre
    async crearCita(c) {
      leer();
      if (!estaLibre(estado, c.dia, c.ini, c.dur)) return { error: "ocupada" };
      const cita = { ...c, id: nuevoId(), estado: "pendiente" };
      estado.citas.push(cita); guardar();
      return { cita };
    },
    async moverCita(id, dia, ini) {
      leer();
      const c = estado.citas.find(x => x.id === id);
      if (!c || !estaLibre(estado, dia, ini, c.dur, id)) return { error: "ocupada" };
      Object.assign(c, { dia, ini }); guardar();
      return { cita: c };
    },
    async cambiarCita(id, cambios) {
      leer();
      const c = estado.citas.find(x => x.id === id);
      if (c) { Object.assign(c, cambios); guardar(); }
    },
    async bloquear(b) { leer(); estado.bloqueos.push({ ...b, id: nuevoId() }); guardar(); },
    async desbloquear(id) { leer(); estado.bloqueos = estado.bloqueos.filter(b => b.id !== id); guardar(); },
    async guardarAjustes(a) { leer(); estado.ajustes = copia(a); guardar(); },
    async reiniciar() { try { localStorage.removeItem(CLAVE); } catch (e) {} estado = null; leer(); sembrar(); guardar(); }
  };
})();
