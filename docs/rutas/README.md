# Rutas y vistas

Inventario del árbol `src/app`. La columna de archivo es relativa a esa carpeta. Los grupos entre paréntesis organizan el código y los layouts, y quedan fuera de la URL. `[slug]`, `[id]`, `[ticketId]`, `[saleId]` y `[orderNumber]` son segmentos dinámicos. `[...segments]` captura varios segmentos. Las páginas reciben `params` y `searchParams` según el contrato de App Router de la versión instalada.

El layout raíz instala las fuentes y las preferencias de cookies. Los layouts de portada, cuenta, autenticación, eventos, pago, pedidos y legal componen el sitio público. El grupo `(panel)` aporta el shell del organizador y el layout de `eventos/[id]` añade navegación del evento. “Panel” indica acceso de organizador. Las vistas que requieren una orden, un evento o una asignación también dependen de la respuesta autorizada de la API.

| URL | Acceso | Contenido y comportamiento | Archivo |
| --- | --- | --- | --- |
| `/` | Pública | Catálogo con búsqueda, filtros, categorías, destacados y galerías. | `(landing)/page.tsx` |
| `/ayuda` | Pública | Preguntas frecuentes filtrables, accesos rápidos y contacto. | `(landing)/ayuda/page.tsx` |
| `/eventos/[slug]` | Según visibilidad y acceso | Ficha, banner, fecha, ubicación, entradas, enlaces y sugerencias. Muestra estados de pausa o error. | `eventos/[slug]/page.tsx` |
| `/eventos/[slug]/inscripcion` | Según visibilidad y acceso | Selección de entradas, datos del comprador y respuestas del evento. Recibe `entradas` en la consulta. | `eventos/[slug]/inscripcion/page.tsx` |
| `/pago/[orderNumber]` | Acceso a la orden | Pago Izipay y resumen de compra. Redirige al resultado si el pago ya no corresponde. | `pago/[orderNumber]/page.tsx` |
| `/pago/[orderNumber]/resultado` | Acceso a la orden | Confirma el estado, orienta sobre verificación o entrega y devuelve al pago cuando corresponde. | `pago/[orderNumber]/resultado/page.tsx` |
| `/pedidos/verificar` | Enlace de correo | Inspecciona la verificación y confirma la orden con el token guardado en servidor. | `pedidos/verificar/page.tsx` |
| `/iniciar-sesion` | Invitado | Inicio por correo y contraseña o Google, con retorno `next` validado. | `(auth)/iniciar-sesion/page.tsx` |
| `/registro` | Invitado | Alta como asistente u organizador según el destino, y aceptación de documentos vigentes. | `(auth)/registro/page.tsx` |
| `/recuperar-contrasena` | Invitado | Solicita enlace de recuperación. | `(auth)/recuperar-contrasena/page.tsx` |
| `/restablecer-contrasena` | Enlace de correo | Valida la solicitud opaca y permite guardar una contraseña nueva. | `(auth)/restablecer-contrasena/page.tsx` |
| `/verificar-correo` | Enlace de correo | Confirma la cuenta a partir de la solicitud opaca. | `(auth)/verificar-correo/page.tsx` |
| `/reenviar-verificacion` | Pública | Reenvía el correo de verificación con control de espera. | `(auth)/reenviar-verificacion/page.tsx` |
| `/vista-previa-acceso` | Solo desarrollo | Vista de comprobación funcional de autenticación y sesión. | `vista-previa-acceso/page.tsx` |
| `/cuenta/ajustes` | Sesión | Configuración de acceso y perfil. Los organizadores van a `/organizador/ajustes`. | `cuenta/ajustes/page.tsx` |
| `/cuenta/entradas` | Sesión | Entradas agrupadas por evento y pedido, reservas pendientes de pago, código QR y acceso a ayuda. | `cuenta/entradas/page.tsx` |
| `/cuenta/entradas/[orderNumber]/reembolsos` | Titular de la orden | Elegibilidad, selección de entradas, historial, preguntas frecuentes y contacto. | `cuenta/entradas/[orderNumber]/reembolsos/page.tsx` |
| `/cuenta/ingreso` | Sesión | Eventos asignados al personal de ingreso. | `cuenta/ingreso/page.tsx` |
| `/cuenta/ingreso/[id]` | Personal asignado | Escáner del evento asignado. | `cuenta/ingreso/[id]/page.tsx` |
| `/terminos-y-condiciones` | Pública | Condiciones generales. | `(legal)/terminos-y-condiciones/page.tsx` |
| `/terminos-y-condiciones/organizadores` | Pública | Condiciones específicas del organizador. | `(legal)/terminos-y-condiciones/organizadores/page.tsx` |
| `/politica-de-privacidad` | Pública | Documento de privacidad. | `(legal)/politica-de-privacidad/page.tsx` |
| `/politica-de-cookies` | Pública | Documento de cookies. | `(legal)/politica-de-cookies/page.tsx` |
| `/libro-de-reclamaciones` | Pública por URL | Formulario si el proveedor está configurado, aviso y correo de soporte si falta disponibilidad. El footer ya no lo anuncia. | `(legal)/libro-de-reclamaciones/page.tsx` |
| `/organizador/activacion` | Asistente con sesión | Activa el perfil con las condiciones vigentes. Un organizador vuelve al resumen. | `(dashboard)/organizador/activacion/page.tsx` |
| `/organizador/escanear` | Organizador | Escaneo general. | `(dashboard)/organizador/escanear/page.tsx` |
| `/organizador/escanear/[id]` | Ruta de compatibilidad | Redirige al escáner general. | `(dashboard)/organizador/escanear/[id]/page.tsx` |
| `/organizador/resumen` | Panel | Agenda, pendientes, actividad, ventas y asistencia. | `(dashboard)/organizador/(panel)/resumen/page.tsx` |
| `/organizador/perfil` | Panel | Datos del perfil, estado de revisión y envío de cambios. | `(dashboard)/organizador/(panel)/perfil/page.tsx` |
| `/organizador/ajustes` | Panel | Métodos de acceso y seguridad de cuenta. | `(dashboard)/organizador/(panel)/ajustes/page.tsx` |
| `/organizador/resultados` | Panel | Resultados por periodo y gestión de cuenta de abono. | `(dashboard)/organizador/(panel)/resultados/page.tsx` |
| `/organizador/eventos` | Panel | Listado paginado, filtros de estado y acceso a la gestión. | `(dashboard)/organizador/(panel)/eventos/page.tsx` |
| `/organizador/eventos/nuevo` | Panel | Crea un borrador con el formulario de evento. | `(dashboard)/organizador/(panel)/eventos/nuevo/page.tsx` |
| `/organizador/eventos/[id]` | Panel y acceso al evento | Configuración, entradas, preguntas, revisión y operaciones del ciclo de vida. | `(dashboard)/organizador/(panel)/eventos/[id]/page.tsx` |
| `/organizador/eventos/[id]/previsualizar` | Panel y acceso al evento | Vista previa con selector de dispositivo. | `(dashboard)/organizador/(panel)/eventos/[id]/previsualizar/page.tsx` |
| `/organizador/eventos/[id]/resultados` | Panel y acceso al evento | Ventas, inventario, pagos y respuestas del formulario. | `(dashboard)/organizador/(panel)/eventos/[id]/resultados/page.tsx` |
| `/organizador/eventos/[id]/pedidos` | Panel y acceso al evento | Pedidos, filtros y detalle, con accesos a ventas externas. | `(dashboard)/organizador/(panel)/eventos/[id]/pedidos/page.tsx` |
| `/organizador/eventos/[id]/pedidos/ventas-externas` | Panel y acceso al evento | Registra y consulta ventas asistidas o de puerta. | `(dashboard)/organizador/(panel)/eventos/[id]/pedidos/ventas-externas/page.tsx` |
| `/organizador/eventos/[id]/pedidos/ventas-externas/[saleId]` | Panel y acceso al evento | Resuelve la venta y redirige al detalle del pedido. | `(dashboard)/organizador/(panel)/eventos/[id]/pedidos/ventas-externas/[saleId]/page.tsx` |
| `/organizador/eventos/[id]/invitaciones` | Panel y acceso al evento | Gestión de enlaces y accesos de invitación. | `(dashboard)/organizador/(panel)/eventos/[id]/invitaciones/page.tsx` |
| `/organizador/eventos/[id]/ingreso` | Panel y acceso al evento | Lista de puerta, controles de ingreso y personal asignado. | `(dashboard)/organizador/(panel)/eventos/[id]/ingreso/page.tsx` |
| `/organizador/eventos/[id]/ingreso/[ticketId]` | Panel y acceso al evento | Historial de movimientos de una entrada. | `(dashboard)/organizador/(panel)/eventos/[id]/ingreso/[ticketId]/page.tsx` |
| `/previsualizacion/eventos/[id]` | Organizador con acceso | Documento independiente para la vista previa, con datos del borrador o de la publicación. | `previsualizacion/eventos/[id]/page.tsx` |
| `/api/organizer/downloads/[...segments]` | Sesión y autorización API | `GET` de descarga. Resuelve tipos permitidos y transmite el archivo de la API. | `api/organizer/downloads/[...segments]/route.ts` |
| `/sitemap.xml` | Pública | Mapa para buscadores con eventos públicos y páginas elegibles. | `sitemap.ts` |
| `/robots.txt` | Pública | Directivas de rastreo e indicación de sitemap. | `robots.ts` |
| `/icon.png` | Pública | Icono del sitio generado desde el archivo de metadata. | `icon.png` |

## Redirecciones y estados de ruta

- [next.config.ts](../../next.config.ts) mantiene la lista canónica de alias permanentes, incluidos `/sobre`, las rutas anteriores en inglés y los caminos antiguos de pedidos, respuestas y abonos.
- [src/proxy.ts](../../src/proxy.ts) resuelve redirecciones por sesión, compatibilidad de enlaces y el intercambio de tokens de correo por referencias opacas. Incluye los alias `/reset-password`, `/verify-email` y `/orders/verify`.
- `loading.tsx`, `error.tsx`, `global-error.tsx` y `not-found.tsx` son estados de App Router. La página de error o de recurso inexistente puede variar en cuenta, pago, ficha pública y panel.
- Para una ruta nueva, registra su archivo, acceso, parámetros, estado vacío o de error y su [integración](../integraciones/README.md).
