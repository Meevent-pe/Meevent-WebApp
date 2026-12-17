# Meevent WebApp

Sitio público de eventos, cuenta de asistentes, checkout y panel de organizadores. La aplicación usa Next.js App Router, React, TypeScript, Tailwind y Zod.

## Desarrollo local

1. Instala las dependencias con `pnpm install`.
2. Copia [`.env.example`](.env.example) a `.env.local` si todavía no tienes un archivo local. Completa los valores para los proveedores que quieras probar. `API_URL` es de servidor e incluye `/api/v1`. La API local suele estar en `http://localhost:8080/api/v1`.
3. Arranca con `pnpm dev` y abre [localhost:3000](http://localhost:3000).

Vercel usa la misma plantilla por entorno. Las variables `NEXT_PUBLIC_*` se incorporan al compilar. Mantén el secreto de Cloudinary en servidor. Los pasos para SEO, analítica, consentimiento y seguridad están en la [guía del sitio público](docs/public-site.md).

## Punto de entrada

- [Índice de documentación](docs/README.md)
- [Rutas y vistas](docs/rutas/README.md)
- [Recorridos](docs/recorridos/README.md) e [integraciones](docs/integraciones/README.md)
- [Pruebas y verificación](docs/calidad/README.md)
- [Instrucciones para agentes](AGENTS.md)
