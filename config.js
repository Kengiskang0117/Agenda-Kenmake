// =====================================================================
//  CONFIG.JS  ·  Los datos del negocio. Para un cliente nuevo, se empieza aquí.
// =====================================================================
const NEGOCIO = {
  // @@NOMBRE
  nombre: "Studio Nácar",
  lema: "Uñas, cejas y cabello",
  direccion: "Negocio de ejemplo",

  // @@WHATSAPP  (1 + número, sin guiones). En la demo es el de Kenmake,
  // así quien la prueba te escribe a ti.
  whatsapp: "18498846470",

  // @@PUESTOS  Cuántos clientes se atienden AL MISMO TIEMPO.
  // 1 = una sola persona atendiendo. 3 = tres sillas.
  puestos: 1,

  // @@TURNOS  Cada cuántos minutos se ofrece una hora (30 = 9:00, 9:30, 10:00…)
  cadaMinutos: 30,

  // @@ANTICIPACION  Minutos mínimos antes de la cita, y hasta cuántos días adelante
  anticipacion: 60,
  diasAdelante: 30,

  // @@HORARIO  0 domingo, 1 lunes … 6 sábado. Hora de 24 h. null = cerrado.
  horario: {
    0: null,
    1: ["09:00", "18:00"],
    2: ["09:00", "18:00"],
    3: ["09:00", "18:00"],
    4: ["09:00", "18:00"],
    5: ["09:00", "19:00"],
    6: ["09:00", "19:00"]
  },

  // @@SERVICIOS  min = cuánto dura, en minutos. img = su foto (se puede quitar)
  servicios: [
    { id: "manicure",   nombre: "Manicure",          min: 45,  precio: 500, img: "salon/manicure.jpg" },
    { id: "pedicure",   nombre: "Pedicure",          min: 60,  precio: 700, img: "salon/pedicure.jpg" },
    { id: "acrilicas",  nombre: "Uñas acrílicas",    min: 120, precio: 1800, img: "salon/acrilicas.jpg" },
    { id: "cejas",      nombre: "Diseño de cejas",   min: 30,  precio: 400, img: "salon/cejas.jpg" },
    { id: "lavado",     nombre: "Lavado y secado",   min: 60,  precio: 800, img: "salon/lavado.jpg" }
  ],

  // @@ZONA  República Dominicana = -4
  zona: -4,

  // @@DEMO  true = llena la agenda con citas inventadas. Con un cliente real: false
  demo: true
};
