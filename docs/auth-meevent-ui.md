# Autenticación: conservar los diseños existentes

> Registro histórico de una rama de diseño. Para el comportamiento actual, consulta [Recorridos](recorridos/README.md) y [Diseño de interfaz](ui/README.md).

Rama `feat/auth-meevent-ui`, dependiente de `feat/auth-mvp-functional-preview`. No modifica el backend.

## Corrección visual

La primera implementación de esta rama rediseñó las pantallas por error. La referencia correcta ya existía en la rama local `feat/authentication-flow`, commits `6279f80`, `83c7b1c` y `ed4b6f5`.

Se recuperaron sus componentes (`AuthPageShell`, `AuthBrand`, `AuthStateLayout`, `AuthWelcomeView` y vistas de login, registro y recuperación), fotos e ilustraciones de `public/auth`. Se elimina la columna editorial inventada, las tarjetas nuevas de selección y los botones negros de autenticación. Se conservan la fotografía lateral, el panel blanco, los degradados rosados, la marca pequeña y los botones coral originales. En móvil se oculta la foto y el registro utiliza una columna.

La foto de restablecimiento de las capturas no está en el historial: por autorización del usuario se reutiliza `register-hero.png`. No se generan imágenes nuevas ni se afirma una reproducción pixel-perfect.

## Adaptaciones necesarias del contrato

- Registro simple de asistente u organizador mediante el selector existente: sin datos de identidad obligatorios al crear la cuenta.
- Versiones legales obtenidas de la API, nunca inventadas; aceptación general y de organizador independientes. Google recibe las mismas aceptaciones explícitas.
- No se envían los antiguos IDs de departamento como `city_id`. DNI, nacimiento y contacto obligatorios del organizador siguen en la etapa de completar perfil.
- Registro local lleva a la vista original de correo enviado; Google registrado lleva a bienvenida. El destino de verificación/Google proviene del rol devuelto por el backend.
- Verificación usa el UUID original del correo, no el hash de la tabla. Loading, enlace inválido y conexión reutilizan los estados visuales anteriores.
- No se inventa una distinción entre enlace expirado y usado cuando la API devuelve el mismo error genérico.
- Reenvío y recuperación recuperan el cooldown de 60 segundos y respetan `Retry-After` si está disponible. El bloqueo definitivo sigue a cargo del backend.
- Reintentar verificación conserva el token en memoria tras quitarlo de la URL; no recarga una URL que ya perdió el token.
- Cambio de contraseña conserva los requisitos del backend: mínimo 8 caracteres, mayúscula, minúscula, número, símbolo permitido y máximo 72 bytes UTF-8.
- Configuración, vinculación de Google, actualización de sesión y conversión a organizador conservan los contratos implementados. Las superficies de cuenta reutilizan el layout blanco existente en lugar del layout editorial nuevo.

## Verificación y límites

Build de producción y TypeScript correctos. Suite de contratos: 17 pruebas pasando. Lint sin errores, con una advertencia preexistente en el worker MSW no modificado.

Revisión de navegador sin modificar cuentas: login original en escritorio y validación vacía, registro asistente/organizador, recuperación, reenvío y estado de enlace inválido. Revisión móvil de 390 px sin desbordamiento horizontal. No se han probado accesos Google reales, correo real ni cambios de credenciales con usuarios.

## Corrección de Google y vista de términos

Google conserva un host DOM vacío y estable, gestionado exclusivamente por el SDK. El placeholder visual es un hermano de ese host, nunca un hijo: React ya no intenta eliminar nodos que Google reemplazó. Cambiar consentimientos actualiza el bloqueo y la referencia del callback sin desmontar ni recrear el botón. El botón permanece visible y queda bloqueado con `inert`, sin eventos de puntero y con una comprobación adicional en el callback mientras falten aceptaciones o haya una acción en curso.

Se retira el aviso provisional del formulario de registro a petición del usuario. Los enlaces a `/terminos-y-condiciones` y su sección de organizadores se abren en una nueva pestaña con `noopener noreferrer`. La ruta es pública y contiene una vista provisional simple, no términos legales definitivos aprobados. Publicar el contenido final sigue pendiente; no se cambian los contratos ni las versiones de aceptación de la API.

Validación de esta corrección: cinco ciclos de marcar/desmarcar/marcar la aceptación general en navegador, sin errores de consola y conservando la misma instancia del botón Google. Cambio a organizador confirmado: Google bloqueado cuando falta la aceptación específica. El enlace de términos abrió una segunda pestaña y dejó el formulario original intacto. No se enviaron formularios ni se usaron credenciales Google. Build correcto y 17 pruebas de contratos pasando; esas pruebas no sustituyen la comprobación de interacción en navegador.
