# Contrato de identidad y permisos — Fase 1

- Versión candidata: `1.1-rc.2`
- Fecha: 2026-09-18
- Estado: **pendiente de aprobación explícita de Nicolás Corredor y Santiago Pineda**
- GATE 01: **abierta**

Esta versión incorpora las decisiones técnicas entregadas por Santiago el 2026-09-18, incluidos los contratos de autenticación, MFA y CSRF. No autoriza código dependiente ni confirma que los endpoints estén implementados.

## 1. Arquitectura acordada

```text
Frontend → API same-origin → BFF Next.js → SDK SSR de Supabase → Auth + PostgreSQL/RLS
```

El frontend consume exclusivamente la API de Next.js para identidad. No consulta directamente tablas de membresías, roles o permisos; no convierte roles en permisos; no recibe `service_role`; y no almacena tokens, contraseñas o identidad en `localStorage`.

El backend y RLS validan sesión, AAL, usuario, organización, membresía y permiso en cada operación protegida. La visibilidad de la interfaz no constituye autorización.

En servidor se usa `supabase.auth.getClaims()` para verificar la firma y los claims del JWT antes de proteger páginas o datos. `getSession()` no se considera una verificación de identidad ni se usa por sí solo para tomar decisiones de autorización. Cuando se requiera confirmar el estado más reciente del usuario o de una sesión revocada, el backend consulta además la fuente autoritativa correspondiente.

## 2. Convenciones

- Prefijo: `/api/v1`; API same-origin; JSON en `camelCase`.
- Identificadores: strings opacos; el frontend no interpreta su formato.
- Fechas: ISO 8601 UTC.
- Cookies, access tokens y refresh tokens nunca aparecen en JSON ni logs.
- Identidad y permisos no se almacenan en cachés compartidas.

## 3. Tipos compartidos

Después de aprobar GATE 01, estos tipos tendrán una única fuente de verdad en `src/contracts/identity/` y `src/contracts/errors/`.

```ts
export const roles = ["owner", "operator", "viewer"] as const;
export type Role = (typeof roles)[number];

export const permissions = [
  "view_dashboard",
  "view_assets",
  "edit_assets",
  "delete_assets",
  "manage_users",
  "view_audit",
  "view_personnel",
  "manage_personnel",
  "view_personnel_sensitive",
] as const;
export type Permission = (typeof permissions)[number];

export type UserStatus = "active" | "suspended";
export type MembershipStatus = "invited" | "active" | "suspended" | "revoked";
export type AuthenticatorAssuranceLevel = "aal1" | "aal2";

export type UserDto = {
  id: string;
  email: string;
  displayName: string;
  status: UserStatus;
};

export type OrganizationSummaryDto = { id: string; name: string };

export type MembershipDto = {
  id: string;
  organization: OrganizationSummaryDto;
  role: Role;
  status: MembershipStatus;
};

export type SessionDto = {
  status: "authenticated" | "mfa_required";
  currentAal: AuthenticatorAssuranceLevel;
  nextAal: AuthenticatorAssuranceLevel;
  expiresAt: string;
};

export type MeDto = {
  user: UserDto;
  memberships: MembershipDto[];
  session: SessionDto;
};

export type EffectivePermissionsDto = {
  userId: string;
  organizationId: string;
  membershipId: string;
  role: Role;
  permissions: Permission[];
  evaluatedAt: string;
};

export type ApiSuccess<T> = {
  data: T;
  meta: { requestId: string };
};
```

Un usuario puede pertenecer a varias organizaciones. Solo una membresía `active` concede acceso. Los arrays no contienen duplicados y el cliente rechaza valores desconocidos.

## 4. Endpoints acordados

| Método   | Ruta                                                | Función                           |
| -------- | --------------------------------------------------- | --------------------------------- |
| `POST`   | `/api/v1/auth/login`                                | Autenticar primer factor          |
| `POST`   | `/api/v1/auth/logout`                               | Cerrar sesión                     |
| `POST`   | `/api/v1/auth/refresh`                              | Renovar sesión sin devolver token |
| `POST`   | `/api/v1/auth/mfa/enroll`                           | Iniciar inscripción TOTP          |
| `POST`   | `/api/v1/auth/mfa/challenge`                        | Crear desafío MFA                 |
| `POST`   | `/api/v1/auth/mfa/verify`                           | Verificar código MFA              |
| `DELETE` | `/api/v1/auth/mfa/factors/{factorId}`               | Eliminar factor con AAL2          |
| `GET`    | `/api/v1/me`                                        | Identidad y membresías            |
| `GET`    | `/api/v1/me/permissions?organizationId={opaque-id}` | Permisos efectivos                |

La renovación ordinaria también puede ejecutarse en `proxy.ts` mediante el cliente SSR de Supabase.

### `GET /api/v1/me`

```ts
type MeResponse = ApiSuccess<MeDto>;
```

### `GET /api/v1/me/permissions`

```ts
type MePermissionsResponse = ApiSuccess<EffectivePermissionsDto>;
```

`organizationId` es obligatorio. Antes de responder, el backend comprueba la organización y la membresía activa del usuario. Si rol o identificadores contradicen `/me`, el frontend descarta los resultados y no muestra contenido protegido.

## 5. Contratos de autenticación

Todas las respuestas exitosas con cuerpo usan `ApiSuccess<T>`. Los errores usan `ApiError`. Las rutas nunca devuelven access tokens, refresh tokens ni cookies en JSON.

### 5.1 Login

```ts
export type LoginRequestDto = {
  email: string;
  password: string;
};

export type LoginResponseDto =
  | {
      status: "authenticated";
      user: UserDto;
      memberships: MembershipDto[];
      session: SessionDto;
    }
  | {
      status: "mfa_required";
      user: UserDto;
      memberships: MembershipDto[];
      session: SessionDto;
    };

export type LoginSuccessResponse = ApiSuccess<LoginResponseDto>;
```

El backend autentica contra Supabase y administra la sesión mediante cookies SSR. Credenciales incorrectas producen `401 INVALID_CREDENTIALS` sin revelar si el correo existe.

### 5.2 Logout

`POST /api/v1/auth/logout` no recibe body y responde `204 No Content`. El backend cierra la sesión e invalida o elimina las cookies correspondientes. No devuelve `{ "success": true }`.

### 5.3 Refresh

`POST /api/v1/auth/refresh` no recibe body ni refresh token en JSON. El BFF obtiene la sesión de las cookies SSR.

```ts
export type RefreshResponseDto = {
  status: "authenticated";
  session: SessionDto;
};

export type RefreshSuccessResponse = ApiSuccess<RefreshResponseDto>;
```

La renovación normal corresponde al mecanismo SSR y `proxy.ts`; este endpoint queda reservado para recuperación explícita controlada por el BFF.

### 5.4 MFA TOTP

```ts
export type MfaEnrollRequestDto = {
  friendlyName: string;
};

export type MfaEnrollResponseDto = {
  factorId: string;
  factorType: "totp";
  friendlyName: string;
  qrCode: string;
  uri: string;
};

export type MfaChallengeRequestDto = {
  factorId: string;
};

export type MfaChallengeResponseDto = {
  challengeId: string;
  factorId: string;
  expiresAt: string;
};

export type MfaVerifyRequestDto = {
  factorId: string;
  challengeId: string;
  code: string;
};

export type MfaVerifyResponseDto = {
  status: "authenticated";
  currentAal: "aal2";
  nextAal: "aal2";
  expiresAt: string;
};

export type MfaDeleteFactorResponseDto = {
  status: "deleted";
  factorId: string;
};

export type MfaEnrollSuccessResponse = ApiSuccess<MfaEnrollResponseDto>;
export type MfaChallengeSuccessResponse = ApiSuccess<MfaChallengeResponseDto>;
export type MfaVerifySuccessResponse = ApiSuccess<MfaVerifyResponseDto>;
export type MfaDeleteFactorSuccessResponse = ApiSuccess<MfaDeleteFactorResponseDto>;
```

No existe un campo público independiente llamado `secret`. Sin embargo, `qrCode` y el URI `otpauth://` contienen o transportan el secreto TOTP y se clasifican como credenciales altamente sensibles: solo se entregan durante el enrolamiento al usuario autenticado, usan `private, no-store`, no se registran, no se persisten en estado durable del frontend y se eliminan de memoria al abandonar el flujo. El código MFA se valida en backend contra el `factorId` y `challengeId` correspondientes. Eliminar un factor requiere AAL2.

## 6. Permisos efectivos

El backend calcula permisos usando usuario, estado, organización, membresía, rol persistido, matriz vigente y restricciones adicionales. El frontend consume únicamente `EffectivePermissionsDto.permissions` y no mantiene una matriz rol-permisos propia.

Asignación temporal exclusiva para vistas demo:

| Módulo      | Lectura        | Mutación                |
| ----------- | -------------- | ----------------------- |
| Alertas     | `view_audit`   | No autorizada en Fase 1 |
| Reportes    | `view_audit`   | No autorizada en Fase 1 |
| Despliegues | `view_audit`   | No autorizada en Fase 1 |
| Backups     | `manage_users` | No autorizada en Fase 1 |

Extensión de personal aprobada por Santiago el 2026-09-28, pendiente de aprobación equivalente
por Nicolás:

| Alcance de personal                        | Permiso                    |
| ------------------------------------------ | -------------------------- |
| Directorio no sensible de la organización  | `view_personnel`           |
| Altas, cambios y bajas de registros        | `manage_personnel`         |
| Documento, salario, salud y datos de hogar | `view_personnel_sensitive` |

`HERO` y `NIMBO` son organizaciones independientes dentro de la misma base multiempresa. Los
registros de personal no son identidades de acceso y nunca se insertan automáticamente en
`auth.users` ni en `profiles`. RLS exige organización activa, membresía activa, usuario activo,
AAL2 y el permiso efectivo correspondiente.

Esta deuda semántica no autoriza operaciones reales. Los permisos específicos se definirán antes de implementar esos módulos.

## 7. Estados de sesión

- `anonymous`: no se recibió sesión.
- `invalid`: token, firma, estructura o claims inválidos.
- `expired`: token auténtico vencido que no pudo renovarse.
- `authenticated_aal1`: primer factor válido.
- `mfa_required`: existe factor y falta completar MFA.
- `authenticated_aal2`: segundo factor completado.
- `user_suspended`: identidad válida y usuario bloqueado.
- `membership_inactive`: identidad válida sin membresía activa.

Antes de responder `SESSION_EXPIRED`, el backend intenta la renovación permitida. Solo usuario `active`, membresía `active`, AAL2 y permisos suficientes permiten acceso funcional.

## 8. MFA

- Factor de Fase 1: TOTP.
- AAL1 permite login, inscripción, desafío, verificación MFA y logout.
- AAL2 es obligatorio para HERO CONTROL y todos sus endpoints funcionales.
- `currentAal === "aal1"` y `nextAal === "aal2"` produce `MFA_REQUIRED`.
- Ausencia de factor obligatorio produce `MFA_ENROLLMENT_REQUIRED`.
- Un usuario suspendido no puede inscribir ni verificar factores.
- Eliminar un factor requiere AAL2.
- La recuperación del factor es un procedimiento administrativo separado y auditado.
- MFA se aplica en frontend, backend y RLS.

## 9. Errores

```ts
export type ApiErrorCode =
  | "VALIDATION_ERROR"
  | "INVALID_CREDENTIALS"
  | "SESSION_MISSING"
  | "SESSION_INVALID"
  | "SESSION_EXPIRED"
  | "SESSION_REFRESH_FAILED"
  | "MFA_REQUIRED"
  | "MFA_ENROLLMENT_REQUIRED"
  | "MFA_CHALLENGE_INVALID"
  | "USER_NOT_FOUND"
  | "USER_SUSPENDED"
  | "MEMBERSHIP_NOT_FOUND"
  | "MEMBERSHIP_INACTIVE"
  | "ORGANIZATION_NOT_FOUND"
  | "PERMISSION_DENIED"
  | "CSRF_VALIDATION_FAILED"
  | "RATE_LIMITED"
  | "INTERNAL_ERROR";

export type ApiError = {
  error: {
    code: ApiErrorCode;
    message: string;
    requestId: string;
    details?: Record<string, unknown>;
  };
};
```

|  HTTP | Códigos                                                                                                                           |
| ----: | --------------------------------------------------------------------------------------------------------------------------------- |
| `400` | `VALIDATION_ERROR`, `MFA_CHALLENGE_INVALID`                                                                                       |
| `401` | `INVALID_CREDENTIALS`, `SESSION_MISSING`, `SESSION_INVALID`, `SESSION_EXPIRED`, `SESSION_REFRESH_FAILED`                          |
| `403` | `MFA_REQUIRED`, `MFA_ENROLLMENT_REQUIRED`, `USER_SUSPENDED`, `MEMBERSHIP_INACTIVE`, `PERMISSION_DENIED`, `CSRF_VALIDATION_FAILED` |
| `404` | `USER_NOT_FOUND`, `MEMBERSHIP_NOT_FOUND`, `ORGANIZATION_NOT_FOUND`                                                                |
| `429` | `RATE_LIMITED`                                                                                                                    |
| `500` | `INTERNAL_ERROR`                                                                                                                  |

Credenciales incorrectas siempre producen `INVALID_CREDENTIALS`, sin revelar si el correo existe. `NETWORK_ERROR` e `INVALID_RESPONSE` son estados internos del frontend, no códigos del backend.

## 10. Cookies, CSRF, CORS y caché

Cookies SSR de Supabase: `Secure` fuera de desarrollo, `SameSite=Lax`, `Path=/`, nunca en logs o JSON. Supabase determina la vigencia real de la sesión.

La protección CSRF usa double-submit token:

```http
Set-Cookie: __Host-csrf=<random-token>; Path=/; Secure; SameSite=Lax
X-CSRF-Token: <random-token>
```

- El BFF genera criptográficamente el token y garantiza que el navegador lo reciba antes de una mutación.
- La cookie no incluye `Domain` ni `HttpOnly`; el frontend necesita leerla para enviar el header.
- Toda operación `POST`, `PUT`, `PATCH` o `DELETE` envía `X-CSRF-Token`.
- El servidor compara cookie y header en tiempo constante.
- `Origin` debe coincidir con el origen permitido y `Host` con el host esperado.
- Cualquier fallo produce `403 CSRF_VALIDATION_FAILED`.
- Ninguna mutación autenticada se expone mediante `GET`.
- `SameSite=Lax` es defensa adicional y no sustituye esta validación.

La API es same-origin, no usa `Access-Control-Allow-Origin: *` ni permite credenciales cross-origin. Todo origen adicional requiere aprobación explícita.

Los endpoints de identidad y permisos responden:

```http
Cache-Control: private, no-store
Vary: Cookie
```

No se usan ISR ni cachés compartidas para rutas de sesión.

## 11. Flujo funcional

1. El formulario llama al BFF con el contrato aprobado de login.
2. El BFF autentica con Supabase y actualiza las cookies SSR.
3. El frontend muestra inscripción o desafío MFA cuando corresponda.
4. El backend confirma AAL2 después de verificar TOTP.
5. El servidor obtiene y valida `/me` y permisos para la organización activa.
6. Solo entonces se muestra contenido protegido.
7. Páginas, Route Handlers y mutaciones vuelven a autorizar cerca de los datos.
8. `proxy.ts` renueva la sesión y filtra de forma optimista; no es la única defensa.
9. Logout invalida Supabase, limpia datos del usuario y redirige al login.

### Nombre de presentación

`UserDto.displayName` siempre es un string. Si no existe un valor persistido, el backend deriva de forma determinista un valor exclusivamente presentacional desde la parte local del correo. Ese fallback no se persiste ni se considera nombre de perfil hasta que el usuario lo establezca explícitamente.

### Organización inicial

- Con exactamente una membresía `active`, el contexto puede seleccionarse automáticamente.
- Con varias membresías `active`, no se elige una arbitrariamente; el frontend presenta las opciones.
- Toda organización seleccionada se valida nuevamente en backend contra una membresía `active`.
- `invited`, `suspended` y `revoked` nunca conceden acceso.
- Si no existe una membresía activa utilizable para el contexto solicitado, se responde `404 MEMBERSHIP_NOT_FOUND`, de acuerdo con la matriz de errores.
- La selección del frontend establece contexto, no autorización.

## 12. Incompatibilidades actuales

1. `AuthUser` actual tiene `role` en raíz y no soporta membresías múltiples.
2. No existen estado, AAL, organización activa ni permisos efectivos.
3. `session.ts` contiene usuarios, contraseñas demo y un secreto fallback.
4. `hero_session` es una cookie local, no Supabase Auth.
5. `roles.ts` calcula permisos por rol.
6. `authorization.ts` no distingue suspensión, MFA o membresía inactiva.
7. `proxy.ts` solo comprueba presencia de cookie.
8. Login y logout son demo y el formulario precarga credenciales.
9. No existen contratos compartidos, validación runtime ni pruebas automatizadas.

## 13. Decisiones cerradas en `1.1-rc.2`

Esta versión incorpora:

1. request y response exactos de login;
2. respuestas de logout y refresh;
3. DTO de enrolamiento, desafío, verificación y eliminación MFA;
4. double-submit CSRF con cookie `__Host-csrf` y header `X-CSRF-Token`;
5. fallback presentacional de `displayName` y selección segura del contexto organizacional;
6. verificación de identidad en servidor con `getClaims()` en lugar de confiar en `getSession()`;
7. clasificación del QR y URI TOTP como material secreto aunque no exista un campo `secret`.

No quedan decisiones contractuales conocidas abiertas. Esto no equivale a aprobación: ambos responsables deben revisar el contenido completo de `1.1-rc.2` y expresar su conformidad sobre su hash exacto.

## 14. Evidencia y aprobación

Para cerrar GATE 01, ambos revisores aprueban exactamente el mismo contenido de esta versión candidata.

```text
Apruebo esta versión del contrato.
Fecha: YYYY-MM-DD
Versión: [versión exacta]
Hash de contenido: [hash exacto]
```

Después se registra un commit dedicado, se comunica su hash completo y se prepara GATE 02. Solo entonces se autoriza desarrollo dependiente.

## 15. Referencias

- Supabase, sesiones: <https://supabase.com/docs/guides/auth/sessions>
- Supabase, SSR: <https://supabase.com/docs/guides/auth/server-side>
- Supabase, MFA: <https://supabase.com/docs/guides/auth/auth-mfa>
