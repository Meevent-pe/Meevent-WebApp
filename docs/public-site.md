# Publicación y comprobación del sitio público

## SEO y rendimiento

- Define `NEXT_PUBLIC_SITE_URL` con el dominio canónico de Meevent. La rama Preview de Vercel envía `noindex`.
- Envía `/sitemap.xml` en Search Console. El sitemap se genera al recibir la primera solicitud y guarda una lectura completa del catálogo durante cinco minutos. Si falla una página del catálogo, se conserva la última lectura válida. Si aún no existe una lectura válida, el sitemap devuelve un error temporal. Las fichas públicas incluyen un enlace canónico, metadatos para compartir y datos de evento estructurados cuando hay fecha y ubicación válidas. Las fichas no listadas tienen tarjeta social y `noindex`. Las privadas devuelven metadata genérica.
- Publica los documentos legales con sus datos aprobados y una fecha ISO `AAAA-MM-DD` para incorporarlos al sitemap.
- Mide LCP, INP y CLS para el inicio y una ficha de evento en el dominio final. Con un despliegue nuevo la medición de campo necesita tráfico suficiente.

## Seguridad y subida de banners

- Despliega la API antes del frontend para que esté disponible `POST /api/v1/organizer/banner-uploads/authorize`. La firma tiene un identificador aleatorio, admite JPG, PNG y WebP de hasta 5 MiB y deshabilita la sobreescritura. La API limita la emisión a 12 firmas por cuenta y 300 en total por hora por instancia.
- Configura `CLOUDINARY_UPLOAD_PRESET` con un preset firmado. Revisa en Cloudinary los presets habilitados y sus límites de tamaño y formatos. Mantén `CLOUDINARY_API_SECRET` como secreto de servidor y comprueba el consumo en el panel de Cloudinary.
- Habilita los dominios de la web en el widget de Turnstile. Usa su site key en el frontend y el secreto correspondiente en la API. En `CLOUDFLARE_TURNSTILE_ALLOWED_HOSTNAMES` introduce los hostnames permitidos separados por coma. Cuando el frontend nuevo esté activo, configura `CLOUDFLARE_TURNSTILE_CHECKOUT_ACTION_REQUIRED=true` para exigir la acción también en compras. El libro de reclamaciones ya exige su propia acción fuera de desarrollo.
- Revisa la consola del navegador con la política CSP de observación durante acceso con Google, Maps, Turnstile, carga de portadas y pagos, incluido 3DS. Después de verificar esos flujos, recompila con `MEEVENT_CSP_ENFORCE=true` para aplicar la política completa. HSTS dura dos años. Activa `MEEVENT_HSTS_INCLUDE_SUBDOMAINS=true` después de comprobar HTTPS en todos los subdominios.
- Los pedidos, las ventas rápidas y el detalle histórico de ventas asistidas usan `/orders/activity`, `/door-sales/quick` y `/assisted-sales/by-order/{orderNumber}` dentro de cada evento de organizador. Publica la API antes de la web.
- Las acciones de servidor envían las solicitudes desde Vercel. Cuando Azure solo puede identificar la IP de salida, las cuotas por IP se comparten entre visitantes. Supervisa los `429` de autenticación, reservas y reclamaciones junto con las cuotas por cuenta o correo. Habilita el reenvío de la IP del visitante únicamente desde un proxy o intermediario verificable por la API, con una conexión autenticada o una red de confianza.

## Consentimiento y medición

- Mantén `NEXT_PUBLIC_ANALYTICS_ENABLED=false` mientras configuras GA4 y Clarity. En GA4 deshabilita Medición mejorada, Google Signals y las funciones publicitarias. Configura los identificadores públicos `NEXT_PUBLIC_GA4_MEASUREMENT_ID` y `NEXT_PUBLIC_CLARITY_ID`.
- El banner y el enlace de preferencias se muestran cuando hay al menos un proveedor opcional configurado. El aviso inicial se oculta durante el paso de pago.
- Tras habilitar la variable y volver a desplegar, comprueba en la pestaña de red que ninguna etiqueta opcional se solicita antes de aceptar y que cada categoría se puede activar o revocar por separado. GA4 usa rutas genéricas y eventos de revisión, reserva y pago confirmado. Clarity se restringe a la portada y enmascara su contenido.

## Libro de Reclamaciones

- En Azure configura `COMPLAINTS_PROVIDER_NAME`, `COMPLAINTS_PROVIDER_RUC`, `COMPLAINTS_PROVIDER_ADDRESS` y confirma el buzón `COMPLAINTS_RECIPIENT`. El formulario se habilita cuando el proveedor tiene completos esos datos. Requiere Turnstile y el servicio de correo de la API.
- Comprueba con una hoja de prueba que se persiste el registro, se descarga una constancia y llegan ambos correos. El consumidor recibe la hoja. El buzón interno recibe la referencia para consultar el registro con acceso de operador.
- Usa la referencia de la hoja para gestionar y documentar la respuesta en el procedimiento de soporte. La API registra y entrega la constancia. La atención y respuesta al consumidor corresponde al proveedor.
