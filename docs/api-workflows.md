# Frontend de gestión y consumo de API

El MVP cubre catálogo, reservas, [checkout Izipay REST V4](izipay-checkout.md), entrega de entradas, ingreso y operación del organizador. Spring conserva la autorización sobre eventos, órdenes, invitaciones y operaciones de ingreso.

## Configuración

`API_URL` es una variable exclusiva del servidor y debe incluir la base completa de la API, por ejemplo `http://localhost:8080/api/v1`. Las peticiones privadas se realizan desde el servidor con la sesión existente en cookie HttpOnly. No se expone el token mediante props o almacenamiento del navegador. El backend conserva la autorización definitiva.

En local, copia [`.env.example`](../.env.example) a `.env.local`. En el despliegue de Azure existente, configura `API_URL` y deja `NEXT_PUBLIC_ENABLE_MOCKS=false`. La API usa el perfil Spring `dev` en local y `prod` en Azure. En Next.js, las variables `NEXT_PUBLIC_*` se incorporan al compilar, por eso Google OAuth, Turnstile y Google Maps deben corresponder al entorno desde el build. Las credenciales de Cloudinary y Firebase quedan en el servidor. [Variables de Next.js](https://nextjs.org/docs/app/guides/environment-variables)

Las variables de Google Maps y Cloudinary siguen el contrato documentado en los archivos `.env.example` y la documentación existente. Hay ingreso manual de coordenadas cuando el mapa no está disponible. La carga de banners sigue usando Cloudinary.

En el primer despliegue con la cookie `__Host-meevent_session`, las sesiones anteriores tendrán que iniciar sesión otra vez. La landing deja de cargar Clarity y GA4 en el navegador.

## Funcionalidades

- Perfil del organizador: identidad propuesta, estado de revisión, observaciones y envío cuando `canSubmit` lo permite. La identidad aprobada no se reemplaza visualmente como si ya se hubiese aprobado la propuesta.
- Eventos: listado paginado, filtros, borrador mínimo con título, creación por pasos y guía de publicación enlazada a los requisitos pendientes. Incluye solicitud de revisión, retiro, eliminación y cancelación con motivo y reconocimiento de impacto.
- Entradas: creación, edición, eliminación y desactivación. El precio se ingresa en soles y se envía en céntimos PEN. Después de la primera publicación solo se modifica el cupo; las condiciones y preguntas permanecen bloqueadas incluso si se retira el evento.
- Formulario opcional: hasta cinco preguntas, texto, número, selección única/múltiple y confirmación. Respuestas paginadas de compras confirmadas, sin incorporar datos de identidad del comprador.
- Cambios de un evento publicado: propuesta privada basada en la versión observada, historial, envío separado con reconocimiento de impacto y retiro. El backend valida los plazos, la clasificación esencial y las transiciones.
- Landing `/eventos/[slug]`: ficha, cupos disponibles, acceso a la reserva, cancelación y pausa de actualización. Durante una actualización se ocultan los detalles anteriores que podrían quedar desactualizados.

`PENDING` permite editar la configuración inicial; `IN_REVIEW` la bloquea. Solicitar publicación no publica inmediatamente. Las aprobaciones y decisiones internas siguen siendo operaciones del equipo de Meevent; no se crea un panel administrativo.

Si falla la carga de entradas, preguntas o propuestas, el bloque muestra un error y no permite guardar sobre una lista vacía inventada. Los campos vacíos del borrador aún no configurados se omiten. La API actual no ofrece un contrato para limpiar todos los campos existentes: dejar fechas vacías no elimina datos ya registrados.

## Verificación

```powershell
node node_modules/typescript/bin/tsc --noEmit
node --experimental-strip-types --test tests/auth-contracts.test.mjs tests/workflow-contracts.test.mjs
node node_modules/next/dist/bin/next build --webpack
```

Existe una API HTTP sintética explícita para verificar la integración del frontend sin usar datos reales. No reemplaza las pruebas con Java/PostgreSQL ni debe ejecutarse como backend de la aplicación.

En una terminal:

```powershell
node tests/fixtures/workflow-api.mjs
```

En otra, después de compilar:

```powershell
$env:API_URL='http://127.0.0.1:38431/api/v1'
node node_modules/next/dist/bin/next start --port 38432 --hostname 127.0.0.1
```

Las credenciales sintéticas de esta fixture son `qa@example.test` y `FixturePassword123!`. No son credenciales reales. La fixture acepta el acceso solo para facilitar QA local y no implementa seguridad equivalente a Java.

Para verificar rutas SSR, sesión requerida, 404, respuestas y ocultamiento público:

```powershell
$env:WORKFLOW_PREVIEW_URL='http://127.0.0.1:38432'
node --experimental-strip-types --test tests/workflow-http.test.mjs
```

También se verifican manualmente en navegador creación de borrador, entrada y preguntas; estados de revisión, edición después de publicar y landing pausada. Los casos automatizados usan contratos y datos sintéticos. Antes de integrar, repetir el recorrido con la API Java y un organizador de pruebas: aprobación por el operador, transiciones concurrentes, carga real de banner, proveedor Google y cambios esenciales. No se afirma validación de estos proveedores o de la base de datos a partir de la fixture.

## Catálogo e invitaciones

El home consulta el catálogo público en `/public/events` y carga las opciones desde `/public/event-catalog/filters`. El panel usa las rutas `visibility` e `invitations` del evento. El detalle y el registro envían la sesión al backend desde el servidor. El retorno de verificación al evento funciona en el navegador que inició el registro.

Con la API sintética y `WORKFLOW_PREVIEW_URL` configurados como arriba, ejecuta `node --experimental-strip-types --test tests/*.test.mjs`. En el despliegue existente de Azure, comprueba también la entrega y revocación de una invitación con un buzón de pruebas.

### Catálogo de demostración

La muestra carga 24 eventos de Circuito Lima, con las ocho categorías, fechas futuras y entradas gratuitas y pagadas. Usa la API sintética en memoria. El catálogo de desarrollo habitual sigue conectado a su base de datos.

En una terminal, inicia el servidor de datos de ejemplo.

```powershell
$env:MEEVENT_CATALOG_DEMO='1'
node tests/fixtures/workflow-api.mjs
```

En otra terminal, ejecuta el frontend ya compilado y abre [el catálogo de demostración](http://127.0.0.1:38432/).

```powershell
$env:MEEVENT_CATALOG_DEMO='1'
$env:API_URL='http://127.0.0.1:38431/api/v1'
node node_modules/next/dist/bin/next start --port 38432 --hostname 127.0.0.1
```

## Confirmación y soporte de entradas

- `/pedidos/verificar` recibe el enlace del correo. La WebApp guarda su token en una cookie HttpOnly de corta duración, continúa en una URL sin el token y consulta `GET /public/orders/verify`. El botón **Confirmar inscripción** ejecuta `POST /public/orders/verify`. La pantalla evita el almacenamiento en caché y no comparte el enlace como referencia de navegación.
- En Azure, activa `ORDER_VERIFICATION_FRONTEND_ENABLED=true` en la **API** después de desplegar y comprobar esta pantalla. Hasta ese momento, los correos pueden seguir usando el formulario servido por la propia API.
- Pedidos conserva los datos operativos de reservas sin confirmar. Las órdenes web confirmadas permiten reenviar las entradas al correo registrado. Las ventas asistidas también permiten descargar el PDF cuando la API confirma que está disponible.
- La venta asistida admite 50 entradas por operación. El estado `RATE_LIMITED` indica que se registró la venta y quedó en espera la entrega por correo. Los reenvíos usan el intervalo de `Retry-After` cuando lo informa la API.
