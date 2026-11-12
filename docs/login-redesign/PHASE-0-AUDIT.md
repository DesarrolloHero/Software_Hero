# Login redesign — Fase 0: auditoría

Fecha: 2026-11-12

## Arquitectura existente

- `/` renderiza `src/app/page.tsx`, consulta `currentIdentity()`, redirige sesiones autenticadas a `/dashboard` o `/mfa` y mantiene `InviteRedirect`.
- `src/app/login-form.tsx` usa React `useActionState` y la Server Action existente `login`.
- `src/app/actions/auth.ts` valida con `loginRequestSchema`, autentica mediante `signInWithIdentity`, muestra errores genéricos y conserva la redirección a `/mfa` cuando `currentAal !== "aal2"`.
- `src/server/auth/current.ts` utiliza Supabase en el modo configurado y una sesión local aislada en modo demo. No se reemplazará ese flujo.
- `/mfa` conserva `requireIdentity`, los endpoints protegidos por CSRF y el verificador TOTP en `src/app/mfa/mfa-form.tsx`.
- No se encontró flujo de recuperación de contraseña ni se añadirá un enlace ficticio.
- El tema ya ofrece claro, oscuro y sistema mediante `ThemeToggle`, `hero-control-theme` y el inicializador `beforeInteractive` del layout raíz.

## Assets

- No hay carpeta `public` ni archivos PNG, JPEG, WebP, SVG, AVIF o GIF en el repositorio.
- El PNG original de la mascota fue proporcionado y se conserva en `public/images/agencia-hero-mascot-v2.png`.
- Se usa el asset transparente directamente dentro del panel de marca; tamaño y posición se adaptan con CSS sin editar ni regenerar la imagen.

## Riesgos y decisiones

- Se mantendrán las validaciones, Server Action, cookies/sesión, MFA y redirecciones sin alterar sus contratos.
- Los campos demo no deben venir prellenados con correo o contraseña.
- El texto de seguridad distinguirá el flujo real del modo demo y no anunciará recuperación de cuenta.
- Las pruebas automáticas del repositorio no proporcionan navegador; el QA visual y las capturas reales deberán declararse pendientes si no hay herramienta de navegador.
