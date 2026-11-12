# Login redesign — Fase 4: autenticación

- Se conserva `useActionState`, la Server Action `login`, el contrato `loginRequestSchema`, `signInWithIdentity` y el manejo de errores existente.
- La redirección al paso MFA cuando `currentAal !== "aal2"` no cambió. `/mfa` usa el mismo layout visual y conserva los endpoints, desafío TOTP, CSRF y redirección existente.
- Se retiraron correo y contraseña demo precargados del HTML. No se añadió almacenamiento local de credenciales.
- No existe recuperación de contraseña en el repositorio; no se añadió un enlace ficticio ni un control de “recordarme” sin contrato.
- El copy distingue el modo demo del flujo real y no presenta MFA como verificado en demo.
