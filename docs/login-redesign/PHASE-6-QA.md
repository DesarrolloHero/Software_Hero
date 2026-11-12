# Login redesign — Fase 6: QA

## Automatizado

- PASS — `npm test`: 29 suites, 119 pruebas.
- PASS — `npm run lint`.
- PASS — `npm run typecheck`.
- PASS — `npm run build -- --webpack`: 33 rutas/páginas.
- PASS — Prettier y `git diff --check`.
- La prueba del formulario comprueba labels, placeholders, control de contraseña y ausencia de credenciales demo precargadas.
- La prueba estructural verifica el split screen y el selector de tema; se conservaron las pruebas API de login y MFA.

## Pendiente

- Capturas reales de claro, oscuro, laptop y móvil.
- Verificar visualmente el tamaño y la posición de la mascota original en escritorio y móvil cuando haya navegador de QA disponible.
- Recorrido real de credenciales, MFA, cambio/persistencia de tema, errores y carga en navegador.
