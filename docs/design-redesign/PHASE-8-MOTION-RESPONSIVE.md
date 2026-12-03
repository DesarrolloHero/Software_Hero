# FASE 8 — ANIMACIONES Y RESPONSIVE (HERO STUDIO DESIGN SYSTEM 2.0)

## 1. RESUMEN DE LA FASE

En esta fase se implementó y optimizó la capa de microinteracciones, transiciones fluidas de componentes, adaptabilidad responsive en las cuatro escalas de dispositivos (desktop, laptop, tablet, móvil) y el cumplimiento estricto de accesibilidad WAI-ARIA y preferencias de movimiento reducido (`prefers-reduced-motion`).

---

## 2. ARQUITECTURA DE MOTION Y MICROINTERACCIONES

### 2.1. Principios de Movimiento

- **No Invasivo**: Animaciones rápidas (`150ms` a `250ms`) con curva de aceleración natural (`cubic-bezier(0.16, 1, 0.3, 1)`).
- **Rendimiento**: Se animan exclusivamente propiedades aceleradas por GPU (`transform` y `opacity`), evitando reflujos de layout (`reflow/repaint`).
- **Respeto a Preferencias del Usuario**: Se configuró la directiva global `@media (prefers-reduced-motion: reduce)` que reduce la duración a `0.01ms` e inhabilita animaciones repetitivas o saltos abruptos.

### 2.2. Microinteracciones de Componentes

- **Botones y Enlaces de Acción**: Elevación sutil `translateY(-1px)` con incremento de sombra perimetral en hover.
- **Tarjetas de Estadísticas e Indicadores**: Elevación `translateY(-2px)`, sombreado difuso y resalte de borde semántico.
- **Navegación Lateral (Sidebar)**:
  - Rotación suave del chevron de categorías (`0deg` a `-90deg`).
  - Animación de colapso y expansión fluida entre modo completo (256px) y compacto (76px).
  - Indicador numérico de novedades con efecto de pulso luminoso en alertas no leídas.
- **Modales y Diálogos**: Entrada con `hero-fade-in` de fondo y `hero-scale-up` centrado suave (`0.96` a `1.0`).
- **Estados de Carga**: Efecto shimmer (`hero-shimmer`) en gradiente continuo sobre placeholders esqueléticos.

---

## 3. ADAPTABILIDAD RESPONSIVE

### 3.1. Desktop y Laptop (≥ 1024px)

- Sidebar persistente con opción de alternancia colapsado/expandido según preferencia de trabajo.
- Contenedores de contenido con ancho máximo centrado a 1440px para evitar dispersión visual en monitores ultrawide.
- Cuadrículas de métricas de 4 y 5 columnas.

### 3.2. Tablet (768px - 1023px)

- Cuadrículas reorganizadas a 2 columnas.
- Sidebar optimizado en modo compacto para priorizar el área de datos de tablas y gráficos.
- Formularios divididos en 2 columnas en lugar de 3.

### 3.3. Móvil (< 768px)

- Sidebar convertido en drawer deslizable con fondo oscurecido (`menu-scrim`) y botón accesible de apertura en el encabezado.
- Botones y controles táctiles ajustados a una dimensión mínima de 44px de área de contacto.
- Tablas complejas protegidas por contenedores con desplazamiento horizontal suave (`overflow-x: auto` y `overscroll-behavior: contain`).
- Eliminación de desbordamientos horizontales en modales y paneles.

---

## 4. ACCESIBILIDAD Y CONTRASTE

- **Foco Visible**: Todos los elementos interactivos cuentan con un anillo de enfoque de 2px en azul primario con separación de 2px (`outline: 2px solid var(--primary); outline-offset: 2px;`).
- **Navegación por Teclado**: Trampa de foco activa en menús desplegables y modales, con cierre inmediato mediante la tecla `Escape`.
- **Contraste de Color**: Cumplimiento del ratio de contraste mínimo WCAG AA (mínimo 4.5:1 para texto normal y 3:1 para texto grande) tanto en modo claro como en modo oscuro.

---

## 5. VERIFICACIÓN Y PRUEBAS

- **TypeScript**: `npm run typecheck` completado con 0 errores.
- **Vitest**: 28 suites, 111 pruebas automatizadas pasando (100% PASS).
