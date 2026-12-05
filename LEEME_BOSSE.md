# BOSSE · Proyecto completo

Esta carpeta contiene el frontend React, el backend Express y los recursos de `proyecto-bar`, a partir del ZIP original. Análisis Financiero sigue separado de Administración. El código y las pruebas no se conectaron a producción; el sitio publicado no cambió.

## Abrir desde Visual Studio Code

1. Conserva tu respaldo. Extrae el ZIP junto a tu carpeta actual `proyecto-bar`, con esa misma carpeta como destino final. El ZIP ya trae `proyecto-bar/` como carpeta raíz. Si vas a integrar sobre tu copia actual, al sobrescribir solo se reemplazan los archivos incluidos; conserva `.env`, credenciales locales, `.git` y `uploads` existentes. No necesitas parches ni una app aparte.
2. Configura **Neon Testing** en `DATABASE_URL` dentro de `.env`. Usa también una carpeta y credenciales de prueba para Drive; `GOOGLE_DRIVE_PARENT_FOLDER_ID` permite elegir esa carpeta. Conserva tus secretos en tu PC. Genera `BOSSE_SESSION_SECRET` con `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"` y guarda el valor en `.env`. BorderBro requiere `OPENAI_API_KEY`; configura `BORDERBRO_MODEL` si el modelo anterior no está habilitado para tu proyecto.
3. En el editor SQL de **Neon Testing**, ejecuta `sql_catalogo_proveedores.sql`. Es aditivo: crea tablas para solicitudes, desglose TPV, conocimiento de BorderBro y permisos de negocios adicionales. No se ejecuta automáticamente al arrancar.
4. En la terminal de VS Code en la raíz de `proyecto-bar`, ejecuta `npm ci` y luego `npm run server`.
5. En una segunda terminal, ejecuta `cd frontend`, `npm ci`, `$env:REACT_APP_API_BASE_URL = 'http://localhost:5000'` y `npm start`. El entorno de desarrollo apunta al servidor local por defecto; la variable evita que una configuración anterior lo redirija al publicado.

## Qué revisar en BOSSE

- **Análisis Financiero:** panel claro con navegación negro mate, cuatro KPIs, barras y líneas de GM/GPM, Día/Semana/Mes/Año, filtros, exploración de periodos, categorías y registros. El panel de origen, destino y categorías usa datos del periodo. Abre un ingreso para ver su corte y los componentes registrados. El modo privacidad oculta cifras y evidencia del chat; exportaciones y las vistas anteriores siguen disponibles.
- **Administración:** se conservan formularios de captura y se adaptan navegación y controles a pantallas más pequeñas. La aprobación semanal del ingreso sigue pospuesta. TPV BBVA y Plataforma se guardan como componentes de ventas con tarjeta; si se capturan, deben sumar el total original. Los cortes históricos sin desglose se muestran sin dato. Cover TPV conserva su importe existente.
- **Proveedores:** la cajera escribe en el mismo campo, elige una sugerencia o envía una solicitud con un botón. Puede conservar el formulario abierto y guardar cuando se apruebe. Gobernador y contador revisan solicitudes, pueden vincularlas a un proveedor existente, editar nombres y activar/desactivar proveedores. Solo esos roles crean o editan categorías.
- **BorderBro:** abre el panel integrado en escritorio y la conversación ocupa toda la pantalla en móvil. Investiga y recomienda con los registros del negocio seleccionado. Las alertas automáticas se calculan con los datos mostrados y no acusan fraude. En Administración → Catálogos y autorizaciones → BorderBro, gobernador o contador propone un manual/corrección y lo aprueba explícitamente para que se use en consultas siguientes. Se puede retirar. Las herramientas del asistente son de consulta.
- **Permisos:** el backend verifica la sesión y el negocio al consultar o capturar. Los usuarios siguen viendo su negocio principal; los adicionales solo aparecen si tienen acceso activo en `usuarios_negocios_bosse`. Esa asignación debe configurarse deliberadamente en Testing, con los IDs y roles correspondientes.

## Verificación y publicación

Se compiló la aplicación y se ejecutaron pruebas de backend y frontend, incluyendo sesiones y permisos por negocio, roles de catálogo, aprobación de conocimiento, validación de TPV, similitud de proveedores, cierre de Tijuana, semana viernes a jueves, filtros de movimientos y privacidad. Las pruebas del backend usan respuestas simuladas de PostgreSQL y del modelo. No usan registros ni credenciales reales.

La última revisión antes de publicar es conectar la aplicación a **Neon Testing** con la migración aplicada, comprobar un corte y un egreso con adjuntos, aprobar una solicitud con los roles reales y verificar BorderBro con la API configurada. Después, abrir la versión de pruebas en Safari de iPhone/iPad y Chrome de Galaxy S26 Ultra para comprobar captura, navegación táctil y el panel de BorderBro. La compilación no acredita esas pruebas en dispositivos. Los cálculos del servidor se conservaron; cualquier ajuste contable requiere conciliación con el contador. La web y Neon de producción quedan fuera de esta entrega.

Comandos de verificación: `npm run test:backend` en la raíz; en `frontend`, `npm run build` y `npm test -- --watchAll=false --runInBand`.
