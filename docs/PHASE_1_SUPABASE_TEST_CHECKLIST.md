# HERO CONTROL — Checklist Supabase, MFA y gestión de usuarios

## Alcance

- Entorno autorizado: proyecto Supabase exclusivo de pruebas.
- Rama de aplicación: `integration/fase-1`.
- Rol administrativo vigente: `owner`.
- Ninguna prueba autoriza despliegue en producción.
- Nunca registrar contraseñas, códigos TOTP, claves secretas ni tokens en las evidencias.

## 1. Configuración del entorno

- [x] `AUTH_PROVIDER=supabase` está configurado fuera de Git.
- [x] `NEXT_PUBLIC_SUPABASE_URL` corresponde al proyecto de pruebas.
- [x] `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` corresponde al proyecto de pruebas.
- [x] `.env.local` permanece ignorado por Git.
- [x] La migración de identidad fue aplicada correctamente.
- [x] La migración de grants autenticados fue aplicada correctamente.
- [x] El seed del owner fue aplicado correctamente.
- [ ] Site URL configurada como `http://localhost:3001`.
- [ ] Redirect URL configurada como `http://localhost:3001/**`.
- [x] TOTP Enrollment está habilitado.
- [x] TOTP Verification está habilitado.

## 2. Usuario owner y MFA

- [x] El owner puede iniciar sesión con email y contraseña válidos.
- [x] Una contraseña incorrecta devuelve un error genérico.
- [x] Una sesión AAL1 redirige a `/mfa` y no muestra un Runtime Error.
- [x] El owner puede generar un QR TOTP.
- [x] El QR no se registra ni se almacena en `localStorage`.
- [x] Un código TOTP incorrecto es rechazado.
- [x] Un código TOTP válido eleva la sesión a AAL2.
- [x] Después de AAL2, el owner puede abrir `/dashboard`.
- [x] Cerrar sesión elimina la sesión actual.
- [x] Volver a `/dashboard` después del logout redirige al login.

## 3. Datos de identidad

- [x] El nombre mostrado procede de `profiles`.
- [x] La organización procede de `organizations`.
- [x] El rol procede de `memberships`.
- [x] Los permisos efectivos proceden del RPC del backend.
- [x] Una membresía suspendida no concede acceso.
- [x] Una membresía revocada no concede acceso.
- [x] Un usuario suspendido no concede acceso.
- [ ] Un usuario no puede consultar otra organización.

## 4. Gestión de usuarios por owner

### Reglas funcionales

- [ ] Solo un usuario AAL2 con `manage_users` puede abrir `/users`.
- [ ] Operator y viewer reciben acceso denegado.
- [ ] El formulario solicita nombre, correo, organización y rol.
- [ ] Los roles permitidos son `owner`, `operator` y `viewer`.
- [ ] El correo se normaliza y valida en backend.
- [ ] El frontend nunca usa una clave administrativa de Supabase.
- [ ] La creación se realiza mediante un endpoint de Next.js protegido.
- [ ] El nuevo usuario empieza con membresía `invited`.
- [ ] Aceptar la invitación activa la membresía.
- [ ] Crear, cambiar rol, suspender y revocar generan auditoría.
- [ ] No se permite eliminar o revocar al último owner activo de una organización.
- [ ] No se permite que un owner se quite a sí mismo si es el último owner activo.

### Infraestructura necesaria

- [ ] Configurar `SUPABASE_SECRET_KEY` únicamente en el servidor.
- [ ] Confirmar que la clave no use el prefijo `NEXT_PUBLIC_`.
- [ ] Configurar SMTP autorizado para enviar invitaciones reales.
- [ ] Definir URL de aceptación de invitación.
- [ ] Crear tabla o flujo persistente de invitaciones.
- [ ] Definir expiración y reenvío de invitaciones.
- [ ] Definir recuperación cuando el usuario pierde su MFA.

### Pruebas de creación

- [ ] Owner invita a un usuario viewer.
- [ ] Owner invita a un usuario operator.
- [ ] No se puede invitar dos veces el mismo correo a la misma organización.
- [ ] Un correo inválido devuelve `400 VALIDATION_ERROR`.
- [ ] Una sesión sin AAL2 devuelve `403 MFA_REQUIRED`.
- [ ] Un usuario sin `manage_users` devuelve `403 PERMISSION_DENIED`.
- [ ] La invitación aparece con estado `invited`.
- [ ] El usuario acepta la invitación y configura su contraseña.
- [ ] El usuario configura MFA.
- [ ] La membresía pasa a `active`.
- [ ] Viewer solo puede consultar dashboard y activos.
- [ ] Operator puede consultar y editar activos, pero no administrar usuarios.
- [ ] Owner conserva todos los permisos definidos en el contrato.

## 5. API propuesta para gestión de usuarios

- [ ] `GET /api/v1/users?organizationId=...`
- [ ] `POST /api/v1/users/invitations`
- [ ] `POST /api/v1/users/invitations/:id/resend`
- [ ] `PATCH /api/v1/users/:membershipId/role`
- [ ] `PATCH /api/v1/users/:membershipId/status`
- [ ] `DELETE /api/v1/users/:membershipId`

Todos los endpoints deben validar sesión, AAL2, organización, membresía activa, permiso
`manage_users`, CSRF para mutaciones y respuestas `private, no-store`.

## 6. Verificación automática

- [ ] `npm run typecheck`.
- [ ] `npm run lint`.
- [ ] `npm run format:check`.
- [ ] `npm test`.
- [ ] `npm run build -- --webpack`.
- [ ] Revisión de secretos.
- [ ] Pruebas de API con owner, operator y viewer.
- [ ] Pruebas visuales sin overlays ni errores de consola.
- [ ] Evidencias registradas con commit y fecha.

## 7. Criterio de cierre

La gestión de usuarios se considera aprobada únicamente cuando un owner AAL2 puede invitar,
consultar y administrar membresías desde HERO CONTROL; operator y viewer permanecen bloqueados;
las políticas RLS impiden acceso entre organizaciones; y todas las pruebas automáticas y manuales
anteriores están aprobadas.

## Registro de ejecución

### 2026-09-28 — Bloque 1 y comienzo del bloque 2

- Rama comprobada: `integration/fase-1`.
- `.env.local` existe, está ignorado y no está rastreado; solamente `.env.example` está versionado.
- Proyecto remoto comprobado: `zmxojferpmulyvzkiwqr`.
- Supabase Auth respondió `200` a su endpoint público de configuración.
- Las cinco tablas y las dos funciones RPC respondieron `401 / 42501` como usuario anónimo. Esto
  confirma que existen y que los grants anónimos permanecen cerrados.
- El seed del owner se marca con base en su aplicación manual confirmada y la existencia previa del
  usuario de prueba. Su relación completa con perfil y membresía se volverá a comprobar después del
  login autenticado.
- Contraseña incorrecta: `401 INVALID_CREDENTIALS`, mensaje genérico y respuesta `private, no-store`.
- Origen externo en login: `403 CSRF_VALIDATION_FAILED`.
- Pendiente de confirmación en el panel: Site URL y Redirect URL.
- Login válido del owner: aprobado después de reutilizar el mismo cliente Supabase para autenticar y
  consultar la identidad.
- Sesión AAL1: `/mfa` respondió `200`; enrollment y challenge TOTP respondieron `200`.
- Código TOTP incorrecto: `400`; código TOTP válido: `200`.
- Sesión AAL2: `/dashboard`, `/admin` y `/operations` respondieron `200`.
- La inspección del código confirmó que el QR no se registra ni se almacena en `localStorage`.
- Logout ejecutado desde `/dashboard`: Server Action `200`.
- Acceso posterior a `/dashboard`: `307` hacia `/`; login respondió `200`.
- Membresía `suspended`: autenticación y MFA válidos; `/dashboard` respondió `307` y
  `/forbidden` respondió `200`.
- Al restaurar la membresía a `active`, `/phase-one-check` volvió a responder `200`, confirmando
  que la autorización se recalcula contra el backend.
- Membresía `revoked`: autenticación y MFA válidos; `/dashboard` respondió `307` y `/forbidden`
  respondió `200`.
- Perfil `suspended` y membresía `active`: el login quedó bloqueado antes de MFA con el mensaje
  `El usuario está suspendido.`.
- Siguiente prueba: restaurar el perfil a `active` y verificar aislamiento entre organizaciones.
