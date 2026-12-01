# Frontend de gestión y consumo de API

Actualización 2026-11-06: el alcance histórico de esta entrega se amplía con [checkout Izipay REST V4](izipay-checkout.md). Los apartados que excluyen compra/pago describen la etapa anterior.

Se conserva la estructura y los componentes existentes. Esta etapa permite administrar el evento y consultar su landing; no implementa reservas, compra, emisión de tickets, checkout ni Izipay.

## Configuración

`API_URL` es una variable exclusiva del servidor y debe incluir la base completa de la API, por ejemplo `http://localhost:8080/api/v1`. Las peticiones privadas se realizan desde el servidor con la sesión existente en cookie HttpOnly. No se expone el token mediante props o almacenamiento del navegador. El backend conserva la autorización definitiva.

Las variables de Google Maps y Cloudinary siguen el contrato documentado en los archivos `.env.example` y la documentación existente. Hay ingreso manual de coordenadas cuando el mapa no está disponible. La carga de banners sigue usando Cloudinary.

## Funcionalidades

- Perfil del organizador: identidad propuesta, estado de revisión, observaciones y envío cuando `canSubmit` lo permite. La identidad aprobada no se reemplaza visualmente como si ya se hubiese aprobado la propuesta.
- Eventos: listado paginado, filtros, borrador mínimo con título, edición progresiva, requisitos de publicación, solicitud de revisión, retiro, eliminación y cancelación con motivo y reconocimiento de impacto.
- Entradas: creación, edición, eliminación y desactivación. Precio expresado explícitamente en céntimos PEN. Después de la primera publicación solo se modifica el cupo; las condiciones y preguntas permanecen bloqueadas incluso si se retira el evento.
- Formulario opcional: hasta cinco preguntas, texto, número, selección única/múltiple y confirmación. Respuestas paginadas de compras confirmadas, sin incorporar datos de identidad del comprador.
- Cambios de un evento publicado: propuesta privada basada en la versión observada, historial, envío separado con reconocimiento de impacto y retiro. El backend valida los plazos, la clasificación esencial y las transiciones.
- Landing `/eventos/[slug]`: contenido informativo, cancelación y pausa de actualización. Durante una actualización se ocultan los detalles anteriores que podrían quedar desactualizados. No hay botón de compra.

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
