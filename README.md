# HERO CONTROL

Plataforma interna de Agencia Hero BTL para centralizar el inventario y la gestión controlada de dominios, hosting, aplicaciones, despliegues y seguridad.

## Estado

El proyecto cuenta con un workspace funcional en Next.js: autenticación Supabase con MFA,
permisos por organización, dashboard, solicitudes, personal, clientes, proveedores, despliegues,
respaldos temporales, notificaciones y preferencia de tema claro/oscuro.

## Desarrollo local

Desde la raíz del repositorio:

```powershell
npm install
npm run dev
```

Abrir `http://localhost:3000`.

Al clonar el repositorio por primera vez, copia `.env.example` como `.env.local`:

```powershell
cp .env.example .env.local
```

El ejemplo ya incluye la URL y la clave pública del proyecto Supabase compartido.
La variable `SUPABASE_SECRET_KEY` es opcional para la aplicación y solo debe configurarse
en un equipo autorizado para ejecutar scripts administrativos; nunca debe subirse a Git ni
enviarse por chat.

Validaciones disponibles:

```powershell
npm run lint
npm run typecheck
npm test
npm run format:check
npm run build
```

## Documentación

- [Estado del proyecto](docs/PROJECT_STATUS.md)
- [Arquitectura](docs/architecture.md)
- [Decisiones](docs/DECISIONS.md)
- [Requisitos](docs/REQUIREMENTS.md)
- [Inventario](docs/INVENTORY.md)
- [Seguridad](docs/SECURITY.md)
- [Sistema de diseño provisional](docs/DESIGN.md)
- [Guía de contribución](docs/CONTRIBUTING.md)

## Propiedad y seguridad

El repositorio, las cuentas de infraestructura, los dominios, la base de datos, los secretos y la documentación deben pertenecer a cuentas institucionales de Agencia Hero. No almacenar credenciales reales en Git, código, logs o documentación.

Los módulos y las integraciones externas no se implementarán hasta cerrar los requisitos, permisos, criterios de aceptación y controles de auditoría.

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.
