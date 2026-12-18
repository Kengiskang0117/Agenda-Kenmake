# Agenda Kenmake · Guía

## Qué hay aquí
| Enlace | Qué es |
|---|---|
| `/` · `/salon/` · `/barberia/` | Las demostraciones. No usan Firebase |
| `/c/salon-ana` | Lo que abre el cliente de un negocio real |
| `/app/panel` | Panel de los dueños, con correo y contraseña |
| `/app/admin` | Tu pantalla: crear, editar y pausar negocios |

| Archivo | Para qué |
|---|---|
| `app/firebase-config.js` | **Aquí pegas tu configuración** |
| `app/nube.js` | Todo lo que habla con Firebase |
| `app/comun.js` | Horas libres y colores |
| `app/negocio.html` · `reservar.html` · `panel.html` · `admin.html` | Las pantallas |
| `portada.jpg` y `detalle.jpg` (en `salon/` y `barberia/`) | Las fotos. Para cambiarlas, sube otra con el mismo nombre |
| `firestore.rules` | Las reglas (se pegan en Firebase, no en GitHub) |
| `clientes/` | Logos y fotos, una carpeta por negocio |
| `_redirects` | Hace que funcione el enlace corto `/c/…` |

## Conectar Firebase (una sola vez)
1. console.firebase.google.com → **Agregar proyecto** → `Agenda Kenmake`. Analytics no hace falta.
2. **Firestore Database** → Crear base de datos → **modo producción**.
3. Firestore → pestaña **Reglas** → borra lo que hay, pega todo `firestore.rules` → **Publicar**.
4. **Authentication** → Comenzar → **Correo electrónico/contraseña** → Habilitar. Deja permitido el registro: tu pantalla lo usa para crear las cuentas. Una cuenta que no esté en «miembros» no puede ver nada.
5. Authentication → **Usuarios** → Agregar usuario → tu correo y una contraseña larga. Copia su **UID**.
6. Firestore → **Datos** → Iniciar colección → ID: `admins` → ID del documento: **pega tu UID** → campo `nombre`, texto, `Kengis` → Guardar.
7. ⚙️ Configuración del proyecto → Tus apps → **</>** → nombre `Agenda Web`, sin Hosting → copia los datos a `app/firebase-config.js`.
8. Sube todo a GitHub.
9. Authentication → Configuración → **Dominios autorizados** → agrega tu dominio `.pages.dev`.

## Agregar un cliente
1. Entra a `/app/panel` con tu cuenta: te lleva a tu pantalla.
2. **Agregar negocio** → llena sus datos → **Crear negocio**.
3. Si tiene logo o foto: súbelos a `clientes/su-enlace/` en GitHub y escribe el nombre del archivo en **Editar**.
   **Fotos de los servicios (opcional):** súbelas a la misma carpeta, cuadradas y sin espacios en el nombre, y en **Editar** agrégalas al final de la línea: `Pedicure, 60, 700, pedicure.jpg`.
4. Mándale al dueño: `/app/panel`, su correo y la contraseña para empezar. Que la cambie con «Olvidé mi contraseña».
5. Haz una reserva de prueba en su enlace, mírala en su panel y cancélala.

**Si deja de pagar:** Pausar. No borra nada.

## Las reglas, en palabras
- **Público:** nombre, colores, servicios, horario y horas ocupadas (sin nombres).
- **Solo el dueño de ese negocio:** la lista de citas, teléfonos y motivos de bloqueo.
- **El cliente:** reservar una hora libre y cancelar su propia cita. Nada más.
- **Tú:** crear, editar y pausar negocios. Las citas de los clientes no se abren desde tu pantalla; como dueño del proyecto, sí están en la consola de Firebase.
- **Todo lo demás:** prohibido.

## Límites de hoy
- El aviso suena con el panel abierto. Con el celular cerrado todavía no avisa.
- «Horas libres» se revisa en la página; un programador malintencionado podría forzar una cita encima de otra, pero no ver ni borrar las ajenas.
