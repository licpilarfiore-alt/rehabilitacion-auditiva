# Plataforma del Programa Integral de Rehabilitación Auditiva

Plataforma web privada para Lic. Pilar Fiore.

- **La profesional (administradora)** crea el usuario de cada paciente, sube material (videos, audios, imágenes, PDF o enlaces), arma actividades, las asigna, revisa respuestas y deja devoluciones.
- **Cada paciente** ingresa con su usuario y contraseña, ve solo sus actividades, responde (eligiendo, escribiendo, grabando su voz o marcando "hecho") y ve su progreso y los mensajes de la profesional.

Tecnología: Next.js (la web) + Supabase (usuarios, base de datos y archivos), publicada en Vercel. Las tres cosas tienen plan gratuito.

---

## Puesta en marcha (una sola vez, unos 15 minutos)

### 1. Crear la base de datos en Supabase

1. Entrá a <https://supabase.com>, creá una cuenta gratuita y tocá **New project**.
   - Nombre: `rehabilitacion-auditiva`
   - Región: **South America (São Paulo)**
   - Anotá la contraseña de la base de datos en un lugar seguro.
2. Cuando el proyecto esté listo, andá a **SQL Editor → New query**, pegá **todo** el contenido del archivo [`supabase/esquema.sql`](supabase/esquema.sql) y tocá **Run**. Tiene que decir *Success*.
3. Andá a **Authentication → Sign In / Providers** y **desactivá "Allow new users to sign up"**. Así nadie puede crearse una cuenta por su cuenta: los usuarios los creás vos.
4. Andá a **Authentication → Users → Add user → Create new user** y creá **tu** usuario con tu correo y una contraseña. Marcá *Auto Confirm User*.
   > El **primer** usuario que se crea queda automáticamente como **administradora**. Por eso tiene que ser el tuyo.
5. Andá a **Project Settings → API** (o **API Keys**) y copiá estos tres datos (los vas a usar en el paso 2):
   - **Project URL**
   - **anon / public key**
   - **service_role key** (es secreta: no la compartas con nadie)

### 2. Publicar la web en Vercel

1. Entrá a <https://vercel.com> e ingresá con tu cuenta de GitHub.
2. **Add New → Project** y elegí el repositorio de esta plataforma.
3. Antes de tocar **Deploy**, abrí **Environment Variables** y cargá:

   | Nombre | Valor |
   | --- | --- |
   | `NEXT_PUBLIC_SUPABASE_URL` | el Project URL |
   | `NEXT_PUBLIC_SUPABASE_ANON_KEY` | la anon / public key |
   | `SUPABASE_SERVICE_ROLE_KEY` | la service_role key |

4. Tocá **Deploy**. En uno o dos minutos te da la dirección de tu plataforma (algo como `rehabilitacion-auditiva.vercel.app`).
5. Entrá con tu correo y contraseña. Ya estás en tu panel.

Más adelante podés conectar un dominio propio en Vercel → *Settings → Domains*.

---

## Uso diario

| Quiero… | Dónde |
| --- | --- |
| Crear el usuario de un paciente | **Pacientes → Nuevo paciente**. Te muestra el usuario y una contraseña temporal, y un botón para copiar el mensaje y enviárselo. El paciente elige su propia contraseña en el primer ingreso. |
| Subir videos, audios, imágenes o PDF | **Biblioteca** (hasta 50 MB por archivo en el plan gratuito). Para videos más pesados, subilos a YouTube como *no listados* y agregalos con **Agregar enlace**. |
| Armar una actividad | **Actividades → Nueva actividad**: material, consigna y tipo de respuesta. A la derecha ves cómo la va a ver el paciente. |
| Asignarla | **Guardar y asignar**, o el botón **Asignar** en la lista, o desde la ficha del paciente. |
| Revisar respuestas | **Revisión**: escuchás las grabaciones, leés los textos, ponés el resultado y escribís la devolución. También podés pedir que la repita. |
| Ver el progreso | Ficha de cada paciente: gráfico de aciertos por semana y por etapa. |
| Si un paciente olvida la contraseña | Ficha del paciente → **Acceso → Nueva contraseña temporal**. |
| Quitarle el acceso | Ficha del paciente → **Acceso → Desactivar** (se conservan sus datos) o **Eliminar** (se borra todo). |

### Tipos de respuesta

| Tipo | Cómo responde el paciente | Corrección |
| --- | --- | --- |
| Elección múltiple | Toca una de las opciones | Automática |
| Igual / distinto | Toca *Igual* o *Distinto* | Automática |
| Texto libre | Escribe | La hacés vos en Revisión |
| Grabar su voz | Graba con el micrófono del celular o la computadora (hasta 3 minutos) | La hacés vos en Revisión |
| Marcar como hecha | Tilda "Ya hice esta actividad" y puede dejar un comentario | Solo registro |

---

## Privacidad y seguridad

- Cada paciente ve **únicamente** sus actividades, respuestas y devoluciones. Esto lo controla la base de datos, no solo la pantalla.
- Tus **notas privadas** de cada ficha no las ve el paciente.
- Los archivos no son públicos: se abren con enlaces que vencen en una hora.
- Nadie puede registrarse solo: solo vos creás usuarios.
- Antes de cargar pacientes reales, conviene revisar con un abogado el consentimiento informado y la normativa de datos de salud (en Argentina, leyes 25.326 y 26.529).

## Antes de abrirla a los pacientes

- **Logo:** el manual de marca indica no publicar el logo hasta recibir la versión definitiva de Meraki Estudio. Reemplazá `public/logo.svg` e `public/icono.svg` por los definitivos.
- **Tipografía Best Love:** no está incluida en este repositorio porque es público y la versión que tenés es *DEMO* (solo uso personal). Mientras falte, los títulos se muestran en Poppins. Para usarla: comprá la licencia comercial (el enlace está en `Description.txt` de la carpeta de la tipografía), pasá el repositorio a **privado** (GitHub → *Settings → Danger Zone → Change visibility*) y agregá el archivo como `public/fonts/BestLove.ttf`.
- **Repositorio público:** cualquiera puede ver este código y el logo. No contiene datos de pacientes ni claves (esas quedan en Supabase y en Vercel), pero conviene pasarlo a privado; Vercel funciona igual.

## Para quien desarrolle

```bash
npm install
cp .env.example .env.local   # completar con los datos de Supabase
npm run dev
```

- `supabase/esquema.sql`: tablas, reglas de acceso por fila (RLS), corrección automática y almacenamiento.
- `app/panel/*`: panel de la administradora. `app/paciente/*`: portal del paciente.
- `app/api/pacientes/*`: crear pacientes y gestionar su acceso (usa la service_role key, solo en el servidor).
- Los pacientes ingresan con un usuario; internamente se guarda como `usuario@pacientes.rehabilitacion.app` (no se envían correos).
