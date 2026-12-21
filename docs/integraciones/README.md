# Integraciones de la WebApp

`API_URL` se configura en el servidor e incluye `/api/v1`. Las rutas de la tabla son relativas a esa base. [backend-client.server.ts](../../src/shared/services/backend-client.server.ts) centraliza las peticiones, los timeouts y `BackendApiError`, incluido `Retry-After`. La sesión HttpOnly y el acceso de checkout se leen en servidor. La API decide autenticación, permisos y acceso a recursos.

| Vista o función | Lecturas HTTP usadas por la UI | Punto de entrada y mutaciones |
| --- | --- | --- |
| Portada, ayuda, ficha y sitemap | `GET /public/event-catalog/filters`, `GET /public/events`, `GET /public/events/{slug}` | `features/events/catalog/catalog-api.server.ts` y `read-event.server.ts`. La ficha usa el adaptador de visitante y reintenta sin sesión si la API responde 401. |
| Registro, activación y ajustes | `GET /public/legal/versions`, `GET /account/login-methods` | `features/auth/server/auth-api.server.ts` y `account-api.server.ts`. Acciones en `features/auth/actions/` para login, registro, enlaces, métodos de acceso y cierre de sesión. Activación en `features/organizer/actions/organizer.actions.ts`. |
| Inscripción y checkout | `GET /public/events/{slug}`, `GET /public/payments/{orderNumber}/status` | `features/checkout/server.ts` y `actions.ts`. Registro público, inicio de pago, retorno Izipay y reenvío de correo. Validación en `schemas.ts`. |
| Verificación de pedido | `GET /public/orders/verify` para inspección | `features/checkout/order-verification.server.ts`. El `POST` confirma desde una acción y consume el token en la API. |
| Mis entradas, reembolsos e ingreso asignado | `GET /account/tickets`, `GET /account/orders/pending`, `GET /account/orders/{orderNumber}/refunds` y `/eligibility`, `GET /account/check-in/events` | `features/admissions/server/admissions-api.server.ts`, `contracts.ts` y `actions/admissions.actions.ts`. |
| Perfil y eventos del panel | `GET /organizer/me`, `/organizer/me/review`, `/organizer/events` y `/organizer/events/{id}` | `features/organizer/server/organizer-api.server.ts` y `features/events/server/event-api.server.ts`. Acciones de perfil y eventos por dominio. |
| Configuración y revisión del evento | Bajo `/organizer/events/{id}`, consultas a `/review`, `/ticket-types`, `/form-schemas`, `/changes`, `/visibility` e `/invitations` | `features/events/server/workflow-api.server.ts` y `features/events/catalog/catalog-api.server.ts`. Mutaciones en `features/events/actions/` y `catalog/discovery.actions.ts`. |
| Pedidos, ventas e ingreso | Bajo `/organizer/events/{id}`, consultas a `/orders`, `/orders/activity`, `/door-sales`, `/door-sales/quick`, `/assisted-sales/{saleId}`, `/assisted-sales/by-order/{orderNumber}`, `/door-list`, `/check-in-staff` y `/check-in/tickets/{ticketId}/changes` | `features/admissions/server/admissions-api.server.ts`, `actions/admissions.actions.ts` y `features/organizer/actions/order-details.actions.ts`. |
| Resultados y abonos | `GET /organizer/sales-results`, `/organizer/attendance-summary`, `/organizer/me/payout-account`. Por evento, `/sales-summary`, `/attendance-summary`, `/payout`, `/form-responses` y `/form-responses/summary`. | `features/organizer/server/results-api.server.ts`, `organizer-api.server.ts` y `features/events/server/workflow-api.server.ts`. |
| Descargas | `GET /api/organizer/downloads/…` del propio frontend | [Route Handler](../../src/app/api/organizer/downloads/%5B...segments%5D/route.ts) valida los segmentos y usa `features/admissions/server/downloads.server.ts`. Admite PDF de entradas, PNG de QR asistido y CSV de pedidos o reportes. |
| Libro de Reclamaciones | `GET /public/complaints/book` | La página renderiza según `available` y `provider`. `features/legal/complaint.actions.ts` hace el `POST` y `complaint-contract.ts` valida la constancia devuelta. |

Los paths de módulos de la tabla son relativos a `src/`. Usa el código del adaptador para parámetros, esquemas, credenciales y formato de errores. La WebAPI mantiene sus DTO y contratos completos.

- **IP del cliente.** En Vercel, configura `MEEVENT_BFF_IP_SECRET` con el mismo secreto de servidor de Azure (al menos 32 bytes aleatorios). El cliente HTTP firma la IP informada por el borde de Vercel y una marca temporal. Sin ese valor no envía la firma. El backend verifica la firma y mantiene su resolución habitual para otras solicitudes.
- **Recaudación externa.** Resultados consulta `GET /organizer/events/{id}/door-sales/revenue` para obtener los totales por tipo y día de Lima en una sola lectura, con autorización del dueño del evento.

- **Agenda del panel.** `dashboard-agenda.server.ts` consulta el listado de eventos publicados, ordenado por fecha de inicio o fin. El panel puede combinar esa lectura con resúmenes de ventas, asistencia y abono.
- **Detalle de pedido.** La acción `readOrderDetails` consulta la lista de puerta para agrupar las entradas del pedido y busca su respuesta en las páginas de `/form-responses`. Para venta asistida, comprueba primero el identificador de venta si está disponible y usa la búsqueda por número de pedido cuando hace falta.
- **Descargas del panel.** El Route Handler restringe el alcance y construye la consulta hacia `/organizer/orders/{orderNumber}/tickets.pdf`, `/organizer/events/{id}/assisted-sales/{saleId}/tickets/{ticketId}/qr`, `/organizer/events/{id}/orders.csv`, `/organizer/results.csv` o `/organizer/sales-results.csv`.

## Proveedores y fallos

- **Cloudinary**. La acción `features/events/actions/cloudinary.actions.ts` solicita autorización a `POST /organizer/banner-uploads/authorize`, genera la firma en servidor y entrega los datos de carga directa. La UI valida el archivo y muestra el estado de carga. **Google Maps** tiene ingreso manual de coordenadas si el mapa falla. [Sitio público](../public-site.md)
- **Turnstile**. `features/checkout/turnstile.tsx` integra el widget para los formularios que lo requieren. Si el desafío caduca o el envío falla, la UI puede pedir una verificación nueva. La clave privada reside en la API.
- **Izipay, GA4 y Clarity**. Consulta [pagos](../izipay-checkout.md) para el SDK de pago y [sitio público](../public-site.md) para consentimiento y activación por entorno.
- **Errores**. Mantén separados recurso vacío, ausencia de acceso y fallo de lectura. Usa redirecciones y mensajes del flujo existente para 401, respuestas de acceso o ausencia para 403 y 404, conflictos de edición para 409 y espera ante 429, según el adaptador. Los errores no deben exponer tokens o datos personales.
