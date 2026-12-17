# Documentación de Meevent WebApp

La WebApp mantiene las URLs, vistas, estados de interacción y adaptadores que enlazan la interfaz con la API. Esta guía describe el código del checkout local. La activación de pagos, analítica o reclamaciones depende de la configuración del entorno.

| Documento | Cuándo consultarlo |
| --- | --- |
| [Arranque del repositorio](../README.md) | Instalar, configurar el entorno y levantar Next.js. |
| [Rutas y vistas](rutas/README.md) | Encontrar la URL, el archivo, el layout y el acceso de una pantalla. |
| [Recorridos](recorridos/README.md) | Entender la experiencia de asistentes, invitados, organizadores y personal de ingreso. |
| [Integraciones](integraciones/README.md) | Seguir una lectura, Server Action, descarga o proveedor externo. |
| [Diseño de interfaz](ui/README.md) | Reusar componentes, revisar responsive y accesibilidad. |
| [Sitio público](public-site.md) | Configurar SEO, consentimiento, imágenes, Turnstile y reclamaciones. |
| [Calidad](calidad/README.md) | Ejecutar las verificaciones apropiadas y entender qué cubre cada suite. |
| [Instrucciones para agentes](../AGENTS.md) | Retomar trabajo a partir del repositorio. |

El repositorio Meevent-WebAPI-prod documenta los contratos HTTP en `docs/arquitectura/contratos-http.md` y las reglas aprobadas en `docs/proyecto/README.md`. Con ambos repositorios como carpetas hermanas, puedes abrir el [índice de la API](../../Meevent-WebAPI-prod/docs/README.md). Para diagnosticar una vista, parte de su página y su adaptador local. Para cambiar un contrato o una regla, confirma su alcance en el repositorio propietario.
