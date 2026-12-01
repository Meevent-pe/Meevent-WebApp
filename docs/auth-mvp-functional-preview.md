# Auth MVP: prueba funcional del frontend

Rama: `feat/auth-mvp-functional-preview`, creada desde `dev`.

## Alcance

Interfaz temporal para ejercitar los contratos del backend de autenticación. No cambia la landing, no implementa compra de entradas ni completa todas las pantallas del frontend. Punto de entrada: `/vista-previa-acceso`.

## Preparación

- Usar Node 22.18+ (verificado con Node 24) y las dependencias del proyecto.
- Copiar `.env.example` a la configuración local y definir `API_URL=http://localhost:8080/api/v1`. La URL del backend es exclusiva del servidor.
- Backend con las migraciones y cambios de las cinco ramas de autenticación incorporados. Configurar correo y las URLs de verificación/recuperación hacia este frontend (`/verificar-correo?token=...`, `/restablecer-contrasena?token=...`).
- Para Google, configurar `NEXT_PUBLIC_GOOGLE_OAUTH_CLIENT_ID`, el cliente correspondiente en el backend y los orígenes autorizados de Google. Sin cliente, la UI informa que no está configurado.
- `NEXT_PUBLIC_ENABLE_MOCKS=false`: los mocks de navegador antiguos no implementan estos contratos ni interceptan las llamadas del servidor Next.
- Ejecutar `npm run dev` y abrir `http://localhost:3000/vista-previa-acceso`.

## Pantallas y contratos

| Pantalla                              | Comportamiento                                                                                                                                                           |
| ------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `/registro`                           | Selección asistente/organizador, registro simple con contraseña o registro explícito con Google. Versiones de `GET /public/legal/versions`, aceptaciones independientes. |
| `/iniciar-sesion`                              | Contraseña o `POST /auth/google/login`. Google no crea ni vincula cuentas al iniciar sesión.                                                                             |
| `/verificar-correo`                       | Token de un uso; establece cookie con el JWT nuevo y dirige según rol.                                                                                                   |
| `/reenviar-verificacion`                | Solicita reenvío; respuesta genérica, cooldown y límites a cargo del backend.                                                                                            |
| `/recuperar-contrasena`, `/restablecer-contrasena` | Recuperación genérica y contraseña nueva con la política actual.                                                                                                         |
| `/cuenta/ajustes`                   | Métodos de `GET /cuenta/login-methods`; establecer/cambiar contraseña, vincular Google y cerrar sesión actual o todas.                                                  |
| `/organizador/activacion`               | Una cuenta asistente acepta condiciones y activa organizador; consume `{profile, accessToken}` sin forzar otro login.                                                    |
| `/organizador/resumen`                | Admite perfiles incompletos y muestra los campos pendientes.                                                                                                             |
| `/organizador/perfil`                  | Lee y edita nombre legal/público, DNI, nacimiento, teléfono E.164, RUC opcional y descripción.                                                                           |
| `/organizador/eventos/nuevo`               | Consulta `profileComplete`; si faltan datos presenta enlace al perfil y no muestra el formulario. La API sigue siendo la autoridad.                                      |

Registro local envía `account` anidado únicamente para organizador y espera un mensaje sin JWT. Registro Google usa endpoints explícitos y devuelve JWT. Ciudad, teléfono y nacimiento no se inventan ni se exigen en el registro simple.

## Sesiones y seguridad

- JWT solo en cookie HttpOnly, SameSite=Lax y Secure en producción. El cliente no recibe el JWT de la API ni lo guarda en localStorage.
- Claims `auth_methods` separados del proveedor histórico `auth_provider`. Las decisiones sobre métodos se consultan al backend, no se deducen del proveedor.
- Establecer/cambiar contraseña y vincular Google reemplazan la cookie con el nuevo JWT. El backend revoca las sesiones anteriores.
- Con contraseña habilitada se exige la contraseña actual. Una cuenta solo Google usa una prueba Google reciente, validada por el backend (5 minutos y mismo sujeto).
- La credencial Google permanece temporalmente en memoria del formulario y se descarta tras el envío. No se registra en logs ni se persiste en almacenamiento del navegador.
- Cerrar sesión llama al backend antes de eliminar la cookie. Si falla la revocación, se muestra el error y no se comunica éxito; 401 permite eliminar una sesión ya inválida.
- El dashboard consulta el perfil protegido. En login, el proxy verifica vigencia contra el backend antes de redirigir una cookie aparentemente válida; una cookie revocada se elimina para evitar bucles.
- Contraseñas: mínimo 8 caracteres, mayúscula/minúscula/número/símbolo permitido y máximo 72 bytes UTF-8, incluido registro, cambio y recuperación.
- No se reenvía ciegamente `X-Forwarded-For`. Sin una configuración explícita de proxies confiables en el backend, el BFF comparte la cuota de su IP de salida. Pendiente para un despliegue distribuido.

## Escenarios manuales con backend real

1. Registrar asistente con contraseña: sin aceptación no permite envío; verificar correo, entrar y consultar métodos (`PASSWORD`). Reenviar y reutilizar enlace: respetar cooldown y rechazo de token usado.
2. Registrar organizador directamente con contraseña: ambas aceptaciones, verificación de correo, dashboard accesible sin perfil completo; crear evento bloqueado.
3. Registrar asistente y organizador con Google desde registro. Entrar con Google desde login solo para cuenta existente/vinculada; no crear otra cuenta implícitamente.
4. Cuenta Google: configuración, prueba reciente de Google, contraseña nueva; métodos pasan a `GOOGLE` y `PASSWORD`. Verificar ambos accesos con sesiones nuevas.
5. Cuenta local: contraseña actual + prueba Google del mismo correo para vincular. Google de otro correo o vinculado a otra cuenta debe fallar sin modificar métodos.
6. Cambiar contraseña: contraseña actual incorrecta falla; sesión actual se renueva y otra sesión anterior queda revocada.
7. Asistente activa organizador desde configuración: acepta condiciones, recibe JWT actualizado y entra al dashboard sin volver a iniciar sesión.
8. Completar perfil: DNI 8 dígitos, fecha real de 18 años o más (zona Lima), teléfono E.164. Menor, fecha imposible o teléfono local deben fallar. RUC es opcional y tiene 11 dígitos si se informa.
9. Tras guardar perfil completo, desaparece aviso y aparece formulario de evento; intentar saltarse la UI con petición directa sigue sujeto al bloqueo de la API.
10. Cerrar sesión actual y todas en dos navegadores: comprobar revocación y ausencia de bucle login/dashboard. Si backend no está disponible, logout no anuncia éxito falso.
11. Recuperar contraseña: respuesta genérica para cuentas elegibles o no; enlace expira y es de un uso; cuenta solo Google debe habilitar contraseña desde configuración, no mediante recuperación.

## Límites explícitos

- Las casillas ejercitan aceptación/versionado; los textos legales definitivos no están publicados. La UI lo indica y no sustituye revisión legal ni acredita cumplimiento normativo.
- `profileComplete` no acredita identidad, titularidad del DNI/RUC ni verificación del teléfono. `verified` es un estado distinto.
- El PATCH actual ignora valores nulos. RUC vacío conserva un RUC existente; la UI informa esta limitación. Descripción vacía sí se envía para vaciarla.
- No se implementa eliminación de métodos de acceso, verificación externa de documentos ni diseño final.
- Versiones legales no disponibles: se bloquea el registro/activación, sin asumir valores constantes.

## Verificación automatizada

- `npm run test:auth`: 14 pruebas reales de esquemas, DTOs y claims, sin llamadas a Google/correo ni simulación de ventas.
- `npx next typegen` y `npx tsc --noEmit`: rutas y tipos.
- `npm run lint`: revisión estática.
- `npm run build`: compilación de producción; requiere acceso a Google Fonts por la configuración existente del proyecto.

No equivalen a una validación end-to-end de los escenarios manuales anteriores. No se han probado envíos de correo ni autenticación Google real en esta tarea.

Resultados en esta rama: 14/14 pruebas, TypeScript sin errores y build de producción exitoso con acceso a Google Fonts. Lint sin errores, con una advertencia en el worker MSW ajeno a estos cambios. Smoke HTTP sobre la compilación: `/vista-previa-acceso`, `/iniciar-sesion`, `/registro` y `/reenviar-verificacion` responden 200; configuración, dashboard, perfil y creación de eventos sin cookie responden 307 hacia login. El 200 de registro sin backend corresponde a su mensaje de indisponibilidad, no a un registro realizado.
