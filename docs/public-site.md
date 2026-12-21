# Publicación y comprobación del sitio público

## SEO y rendimiento

- Define `NEXT_PUBLIC_SITE_URL` con el dominio canónico de Meevent. La rama Preview de Vercel envía `noindex`.
- Envía `/sitemap.xml` en Search Console. El sitemap se genera al recibir la primera solicitud y guarda una lectura completa del catálogo durante cinco minutos. Si falla una página del catálogo, se conserva la última lectura válida. Si aún no existe una lectura válida, el sitemap devuelve un error temporal. Las fichas públicas incluyen un enlace canónico, metadatos para compartir y datos de evento estructurados cuando hay fecha y ubicación válidas. Las fichas no listadas tienen tarjeta social y `noindex`. Las privadas devuelven metadata genérica.
- Publica los documentos legales con sus datos aprobados y una fecha ISO `AAAA-MM-DD` para incorporarlos al sitemap.
- Mide LCP, INP y CLS para el inicio y una ficha de evento en el dominio final. Con un despliegue nuevo la medición de campo necesita tráfico suficiente.

## Seguridad y subida de banners

- Despliega la API antes del frontend para que esté disponible `POST /api/v1/organizer/banner-uploads/authorize`. La firma tiene un identificador aleatorio, admite JPG, PNG y WebP de hasta 5 MiB y deshabilita la sobreescritura. La API limita la emisión a 12 firmas por cuenta y 300 en total por hora por instancia.
- Configura `CLOUDINARY_UPLOAD_PRESET` con un preset firmado. Revisa en Cloudinary los presets habilitados y sus límites de tamaño y formatos. Mantén `CLOUDINARY_API_SECRET` como secreto de servidor y comprueba el consumo en el panel de Cloudinary.
- Habilita los dominios de la web en el widget de Turnstile. Usa su site key en el frontend y el secreto correspondiente en la API. En `CLOUDFLARE_TURNSTILE_ALLOWED_HOSTNAMES` introduce los hostnames permitidos separados por coma. En producción el backend exige `checkout` en compras, `complaint` en reclamaciones y la acción correspondiente en los formularios públicos de autenticación. Para el despliegue inicial, activa `CLOUDFLARE_TURNSTILE_AUTH_REQUIRED=true` en Azure cuando ambas aplicaciones estén actualizadas.
- Revisa la consola del navegador con la política CSP de observación durante acceso con Google, Maps, Turnstile, carga de portadas y pagos, incluido 3DS. Después de verificar esos flujos, recompila con `MEEVENT_CSP_ENFORCE=true` para aplicar la política completa. Los orígenes de GA4 y Clarity solo se habilitan cuando `NEXT_PUBLIC_ANALYTICS_ENABLED=true`. HSTS dura dos años. Activa `MEEVENT_HSTS_INCLUDE_SUBDOMAINS=true` después de comprobar HTTPS en todos los subdominios.
- Los pedidos, las ventas rápidas y el detalle histórico de ventas asistidas usan `/orders/activity`, `/door-sales/quick` y `/assisted-sales/by-order/{orderNumber}` dentro de cada evento de organizador. Publica la API antes de la web.
- Las acciones de servidor envían las solicitudes desde Vercel. Cuando Azure solo puede identificar la IP de salida, las cuotas por IP se comparten entre visitantes. Supervisa los `429` de autenticación, reservas y reclamaciones junto con las cuotas por cuenta o correo. Habilita el reenvío de la IP del visitante únicamente desde un proxy o intermediario verificable por la API, con una conexión autenticada o una red de confianza.

## Consentimiento y medición

- Mantén `NEXT_PUBLIC_ANALYTICS_ENABLED=false` mientras configuras GA4 y Clarity. En GA4 deshabilita Medición mejorada, Google Signals y las funciones publicitarias. Configura los identificadores públicos `NEXT_PUBLIC_GA4_MEASUREMENT_ID` y `NEXT_PUBLIC_CLARITY_ID`.
- El enlace de preferencias está disponible en el pie de página. En la primera visita, el aviso informa sobre las cookies necesarias y ofrece consentimiento solo si hay un proveedor opcional habilitado. Cerrar el aviso informativo se guarda por separado. Durante el paso de pago, el aviso se oculta.
- Tras habilitar la variable y volver a desplegar, comprueba en la pestaña de red que ninguna etiqueta opcional se solicita antes de aceptar y que cada categoría se puede activar o revocar por separado. GA4 usa rutas genéricas y eventos de revisión, reserva y pago confirmado. Clarity se restringe a la portada y enmascara su contenido.

## Libro de Reclamaciones

- La ruta directa `/libro-de-reclamaciones` depende de la disponibilidad que devuelve la API. Durante las pruebas se retiró el enlace del footer. Si la API no habilita el formulario, la vista ofrece el contacto de soporte.
- Prueba el registro en un entorno aislado. La vista muestra el número de hoja y permite descargar e imprimir la constancia. Con la API que incluye el PDF, ambos destinatarios reciben el adjunto. Comprueba la recepción real con el proveedor de correo antes de darla por verificada.
- La configuración del proveedor y la entrega de correo están documentados en Meevent-WebAPI-prod, en `docs/arquitectura/entorno-local.md`.
