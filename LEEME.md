# Agenda Kenmake · Guía rápida

## Qué es cada archivo
| Archivo | Para qué sirve |
|---|---|
| `index.html` | La demo que enseñas: los dos celulares (cliente y dueño) |
| `reservar.html` | Lo que abre el cliente para reservar |
| `panel.html` | La agenda del dueño. Es la que se instala como app |
| `config.js` | Datos del negocio: nombre, WhatsApp, horario, servicios. **Es el que más vas a tocar** |
| `comun.js` | Las cuentas: qué horas están libres y cuáles chocan |
| `datos.js` | Dónde se guardan las citas (hoy en el navegador, después en Firebase) |
| `estilo.css` | Colores y botones. Busca `@@COLORES` |
| `manifest.json` | El nombre y el ícono de la app |
| `sw.js` | Permite instalarla y abrirla si falla el internet |

## Las tres páginas
| Enlace | Qué es |
|---|---|
| `tu-enlace/` | Promo: los dos celulares |
| `tu-enlace/salon/` | Ejemplo de salón (Studio Nácar) |
| `tu-enlace/barberia/` | Ejemplo de barbería (Barbería El Filo) |

Cada una tiene su propio `config.js` y guarda sus citas aparte.

## Subirla (igual que Jireh)
1. En GitHub crea un repositorio nuevo, por ejemplo `agenda-kenmake`.
2. Abre esta carpeta, selecciona todo (Ctrl + A) y arrástralo: los archivos sueltos y las carpetas `salon` y `barberia`.
3. En Cloudflare Pages: crear proyecto → conectar con GitHub → escoge el repositorio. Sin comando de construcción.
4. Abre el enlace que te da.

## Probarla
1. En el enlace principal, reserva como cliente y cambia a «Soy el dueño»: la cita debe estar ahí.
2. Abre el enlace terminado en `/panel.html` e instálala:
   - **Android (Chrome):** botón «Instalar», o ⋮ → Agregar a pantalla principal.
   - **iPhone (Safari):** Compartir → Agregar a inicio.

## Cambios sencillos (en `config.js`)
| Qué | Busca |
|---|---|
| Nombre | `@@NOMBRE` |
| WhatsApp | `@@WHATSAPP` |
| Cuántos atienden a la vez | `@@PUESTOS` |
| Horario | `@@HORARIO` |
| Servicios | `@@SERVICIOS` |

Si ya abriste la página antes, el celular recuerda los servicios viejos: en el panel, Servicios y horario → «Reiniciar la demostración».

## Importante
**Esta versión es para enseñar, todavía no para un cliente real.** Las citas se guardan solo en el celular donde se hacen, y el panel no tiene contraseña. Las dos cosas llegan con Firebase (etapa 2).
