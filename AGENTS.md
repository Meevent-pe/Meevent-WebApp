<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->

## Trabajar en Meevent WebApp

- Lee [docs/README.md](docs/README.md) y revisa `git status --short --branch`. Conserva los cambios locales ajenos al encargo.
- Ubica la página en el [mapa de rutas](docs/rutas/README.md). Sigue el grupo de ruta y el layout. Abre el [recorrido](docs/recorridos/README.md) y el [adaptador](docs/integraciones/README.md) antes de editar una vista conectada a la API.
- Mantén sesión, secretos y acceso de checkout en servidor. Usa los esquemas, Server Actions y componentes existentes. El permiso real sobre cada recurso lo resuelve la API.
- Consulta `docs/proyecto/README.md` del repositorio Meevent-WebAPI-prod cuando una tarea cambie el comportamiento de negocio y `docs/arquitectura/contratos-http.md` cuando cambie un contrato. Verifica la rama y la implementación antes de asumir que una decisión está desplegada.
- Aplica las [convenciones de interfaz](docs/ui/README.md) y ejecuta las comprobaciones relevantes de [calidad](docs/calidad/README.md). Actualiza el mapa cuando agregues o retires una vista y registra cambios de contrato en el repositorio propietario.
