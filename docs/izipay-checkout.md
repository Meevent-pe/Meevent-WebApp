# Checkout Izipay Mi Cuenta Web REST V4

Esta entrega continúa la gestión de eventos con registro invitado y pago mediante la cuenta Mi Cuenta Web REST V4 confirmada para Meevent. Mantiene componentes y estilos existentes.

## Configurar

- `API_URL` debe incluir `/api/v1` y apuntar al backend con la migración `V20261106010000__secure_guest_checkout.sql` y los endpoints de pago de esta entrega.
- `NEXT_PUBLIC_TURNSTILE_SITE_KEY` debe corresponder al secret de Turnstile configurado en Java. Habilitar los dominios reales. No usar la clave de test de Cloudflare en producción.
- En Vercel configura `MEEVENT_PAID_CHECKOUT_ENABLED` según el despliegue. Las credenciales privadas, incluida `IZIPAY_REST_PASSWORD`, se configuran en la API de Azure. El formulario recibe el formToken y la clave pública desde la API.
- El SDK se carga desde `https://static.micuentaweb.pe`, mediante `@lyracom/embedded-form-glue`, siguiendo el [ejemplo oficial React de Izipay](https://github.com/izipay-pe/Embedded-PaymentForm-React). No usar el SDK Web Core con un formToken REST V4.

## Recorrido

La interfaz muestra tres etapas: datos/entradas, pago y resultado. Antes de crear la reserva se revisan cantidades, correo de entrega y DNI en el mismo formulario. Los errores de la API se muestran junto al campo correspondiente y conservan la referencia de soporte.

Los resultados de pago, inscripción gratuita, vencimiento y devolución se presentan en `/pago/[orderNumber]/resultado`. La pantalla consulta el estado real antes de mostrar una confirmación; abrir una URL de resultado no confirma pagos. Se conserva solamente el slug del evento en una cookie adicional para volver a él. La pantalla de pago incluye tiempo restante y cierra el formulario al vencer o cambiar de estado.

1. `/eventos/[slug]` muestra Reservar entradas solo si el backend permite ventas.
2. `/eventos/[slug]/inscripcion` permite seleccionar cantidades, declarar nombre/correo/DNI/teléfono opcional y responder preguntas del evento. Turnstile es obligatorio y aparece cuando necesita interacción. Java calcula y reserva el importe definitivo.
3. Para entradas de pago, la ficha de inscripción pide iniciar sesión y conserva las cantidades elegidas. Con una sesión, la API toma el correo de la cuenta. El invitado indica un correo para inscribirse a eventos gratuitos. El servidor de Next registra la orden y guarda su acceso en una cookie HttpOnly, Secure en producción y SameSite=Lax, con vigencia de 24 horas.
4. `/pago/[orderNumber]` consulta estado/importe con la sesión del titular de pago o la cookie de acceso. El formulario se abre automáticamente sobre la misma reserva. Si falla, se puede reintentar su carga.
5. Izipay controla los campos de tarjeta. El retorno firmado se remite a Java. La API confirma la compra al verificar `AUTHORISED` o `CAPTURED`, y la pantalla anuncia la entrega por correo cuando la orden está `PAID` y habilitada para emitir. La IPN puede confirmar la compra aunque el usuario cierre el navegador. La revisión de captura posterior corresponde a operación en Izipay.
6. La pantalla consulta el estado automáticamente cada cuatro segundos mientras la orden está pendiente y la pestaña visible. Las reservas de pago nuevas duran 15 minutos. Reserva expirada, pago bloqueado, devolución y PAID_OVERSOLD tienen mensajes distintos; no anuncian entradas válidas si no se pueden entregar.

Las órdenes gratuitas pasan al resultado para confirmar la inscripción por correo. El paso de pago se omite y el SDK y los estilos de Izipay se cargan solo al abrir la vista de pago de una reserva vigente. La confirmación por correo usa el contrato existente del backend. El formulario de tarjeta conserva sus campos alojados por Izipay.

Mis entradas presenta las reservas de pago vigentes de la cuenta verificada, con acceso a Continuar compra incluso desde otro navegador. Las órdenes gratuitas de invitado conservan la capacidad de acceso del navegador. No hay reintento automático de registro después de una respuesta de red ambigua: comprobar el resultado antes de repetir una reserva. El limitador por IP del backend ve la IP del servidor Next; configurar infraestructura/proxies confiables si se despliega más de una instancia, sin confiar en headers de IP arbitrarios.

## Verificación

```powershell
node node_modules/typescript/bin/tsc --noEmit
node --experimental-strip-types --test tests/auth-contracts.test.mjs tests/workflow-contracts.test.mjs tests/checkout-contracts.test.mjs
node node_modules/next/dist/bin/next build --webpack
```

Con el preview **de producción** y la fixture descrita en `api-workflows.md` en ejecución:

```powershell
$env:WORKFLOW_PREVIEW_URL='http://127.0.0.1:38432'
node --experimental-strip-types --test tests/checkout-http.test.mjs tests/workflow-http.test.mjs
```

Usar el build de producción para las comprobaciones de privacidad del HTML; Next en desarrollo incluye datos de depuración de peticiones de servidor en sus respuestas.

Las pruebas de contratos cubren DNI/captcha/cantidades, exclusión de precios del cliente, acceso invitado, firma de retorno y mensajes de pago bloqueado/gratuito. Las pruebas HTTP y de navegador locales usan una fixture explícita y datos sintéticos; no prueban un cobro real. La API dispone de pruebas con PostgreSQL aislado para firmas, idempotencia, concurrencia y stock.

Antes de lanzamiento: probar un pago sandbox con credenciales de la cuenta, notificación IPN pública configurada, rechazo/reintento, recepción por correo y refresco/cierre del navegador. No se han introducido ni utilizado credenciales bancarias reales durante el desarrollo.
