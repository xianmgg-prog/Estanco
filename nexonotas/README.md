# NexoNotas

Cuaderno digital organizado por clientes para profesionales de asesoría contable.
Notas escritas, fotografías privadas con transcripción real mediante IA (OpenAI) y envío real
de correo (Resend) desde el servidor.

Stack: **Next.js 14 (App Router) · TypeScript · Tailwind CSS · Supabase (auth, PostgreSQL, Storage) · OpenAI · Resend.**

## Estructura

```
src/
  app/
    (auth)/            Registro, login, recuperación y restablecimiento
    (app)/             Zona privada: clientes, notas, correo, perfil
    api/transcribe/    Transcripción real con IA (servidor, verifica sesión y permisos)
    api/send-mail/     Envío real con Resend (valida propiedad, anti-duplicados)
    api/resend-webhook/ Actualiza entregado/rebotado solo con confirmación real
  components/          UI reutilizable, formularios, galería, editor de correo
  lib/                 Clientes Supabase, acciones de servidor, validaciones
  middleware.ts        Protección de rutas + renovación de sesión
supabase/migrations/   Esquema completo con RLS y bucket privado
```

## Puesta en marcha (5 pasos)

1. **Clonar e instalar**
   ```bash
   git clone https://github.com/TU-USUARIO/nexonotas.git
   cd nexonotas
   npm install
   ```

2. **Crear proyecto en Supabase** (https://supabase.com, plan gratuito suficiente para empezar).
   En **SQL Editor**, pega y ejecuta todo el contenido de
   `supabase/migrations/0001_init.sql`. Crea tablas, triggers, políticas RLS y el bucket
   privado `note-images`.

3. **Variables de entorno**: copia `.env.example` a `.env.local` y rellena:
   - `NEXT_PUBLIC_SUPABASE_URL` y `NEXT_PUBLIC_SUPABASE_ANON_KEY` (Supabase → Settings → API).
   - `OPENAI_API_KEY` (https://platform.openai.com/api-keys) para la transcripción.
   - `RESEND_API_KEY` y `RESEND_FROM_EMAIL` (https://resend.com): el remitente debe ser un
     dominio verificado con SPF/DKIM. Sin esto, la app funciona pero el envío queda
     «pendiente de configuración» (no se simula ningún envío).
   - `RESEND_WEBHOOK_SECRET` (Resend → Webhooks) para estados entregado/rebotado reales.
   - `NEXT_PUBLIC_SITE_URL` (en producción, tu dominio; en local `http://localhost:3000`).

4. **Arrancar**: `npm run dev` → http://localhost:3000

5. **Publicar** (opcional): despliega en Vercel (botón «Import Git Repository»), añade las
   mismas variables de entorno y configura en Supabase Auth la URL de producción como
   redirect permitido.

## Cómo funciona (arquitectura)

- **Autenticación**: Supabase Auth (correo + contraseña, confirmación y recuperación por
  correo). `middleware.ts` protege toda la zona privada y renueva la sesión.
- **Aislamiento de datos**: RLS en todas las tablas (`clients`, `notes`, `images`,
  `transcriptions`, `mailings`, `mailing_items`) y políticas de Storage por carpeta
  `auth.uid()`. Ninguna foto se sirve con URL pública: solo enlaces firmados temporales
  (1 h) generados en servidor.
- **Transcripción**: la llamada a OpenAI (`gpt-4o`, visión) ocurre solo en
  `POST /api/transcribe`, tras verificar que la imagen pertenece al usuario. El prompt
  exige transcripción literal, marca `[ilegible]`, prohíbe interpretar contabilidad y trata
  cualquier instrucción escrita en la foto como dato. El texto propuesto y el texto
  revisado se conservan por separado; la IA nunca sobrescribe las correcciones.
- **Correo**: `POST /api/send-mail` valida sesión, propiedad de cliente/notas/adjuntos,
  destinatario y tamaño (máx. 15 MB de adjuntos), evita duplicados (mismo contenido
  aceptado en los últimos 15 min) y registra el `provider_id`. Estados honestos:
  *preparado → procesando → aceptado por el proveedor / fallido*, y *entregado/rebotado*
  únicamente cuando el webhook de Resend lo confirma.
- **Modelo de datos**: ver `supabase/migrations/0001_init.sql`. Cada envío guarda copia
  del contenido (`sent_content`) para que editar una nota después no altere el historial.

## Comprobaciones recomendadas (verificación manual)

- [ ] Registrarse, cerrar sesión, volver a entrar y comprobar que los datos siguen ahí.
- [ ] Crear dos cuentas y confirmar que cada una solo ve sus clientes/notas/fotos.
- [ ] Crear/editar cliente; validar código duplicado y correo inválido.
- [ ] Crear nota, subir foto real, transcribir, corregir el texto y guardar.
- [ ] Guardar una foto sin transcribir y confirmar que sobrevive al recargar.
- [ ] Preparar correo con 2 notas, sin adjuntos y con adjunto; comprobar historial y
      estados. **Enviar solo a una dirección que tú autorices.**
- [ ] Probar en móvil (cámara) y en ordenador (archivo).

## Límites y decisiones

- Imágenes: máx. 10 MB, JPEG/PNG/WebP.
- Adjuntos de correo: máx. 15 MB en total.
- El asunto se genera como «Información sobre [primera nota seleccionada]» y es editable
  indirectamente cambiando la selección; el cuerpo sí es totalmente editable.
- La transcripción consume la API de OpenAI (de pago por uso) y el correo consume Resend
  (plan gratuito con límite diario). Revisa los precios vigentes en cada proveedor.

## Pendiente (vistas posteriores, fuera del alcance actual)

Búsqueda en contenido de notas, etiquetas, recordatorios, colaboración entre empleados.
