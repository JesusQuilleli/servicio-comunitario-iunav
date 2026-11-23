# Manual Maestro de Operación y Administración — Servicio Comunitario IUNAV

**Instituto Universitario Adventista de Venezuela (IUNAV)**  
**Versión:** Producción 1.0  

---

## 1. Estado Inicial de Producción (Cuenta Master)

La base de datos de producción (`app_iunav`) ha sido inicializada **100% limpia de datos de prueba**, conservando únicamente:
- **Las reglas reglamentarias del programa:** `90 horas` de trabajo comunitario directo, `30 horas` de servicio social/ambiental (total **120 horas**) y un tope de `8 horas diarias`.
- **El catálogo base de plantillas documentales** (listas para que se les adjunten los PDFs oficiales del IUNAV).
- **El Período Académico activo** (`2026-I`, editable desde Configuraciones).
- **Un único Usuario Master (`admin`)**, encargado de crear la estructura institucional (Coordinadores, Tutores y Estudiantes).

### Credenciales iniciales del Usuario Master
| Campo | Valor inicial |
|---|---|
| **Rol** | Administrador (`admin`) |
| **Correo** | `cmendoza@iunav.edu.ve` *(editable desde Mi Perfil)* |
| **Contraseña inicial** | `admin123` |

> **⚠️ Acción obligatoria en el primer ingreso:**  
> Apenas ingreses con el Usuario Master, ve al menú lateral → **Mi perfil** (o `/password`) y cambia la contraseña `admin123` por una clave institucional segura (mínimo 8 caracteres, con letras y números). Desde **Mi perfil** también puedes actualizar el nombre completo y el correo electrónico del Administrador Master.

---

## 2. Jerarquía de Roles y Permisos

El sistema separa estrictamente las responsabilidades en **4 roles**:

| Rol | Quién lo crea | Responsabilidades principales |
|---|---|---|
| **1. Administrador (Master)** | Viene inicializado en la BD (y puede crear otros `admin`) | • Crea cuentas de **Coordinador**, **Tutor** y **Estudiante**.<br>• Activa o desactiva cuentas de usuario.<br>• Restablece contraseñas olvidadas (genera clave temporal de cambio obligatorio).<br>• Sube el **Sello Institucional** y firmas digitales.<br>• Modifica los parámetros globales (90h / 30h / 8h diarias). |
| **2. Coordinador** | Solo el **Administrador** | • Crea cuentas de **Tutor Académico** y **Estudiante** (individualmente o por carga masiva Excel).<br>• Crea y administra los **Períodos Académicos** y las **Plantillas Documentales**.<br>• Crea los **Grupos / Proyectos Comunitarios**, registra la Comunidad Beneficiaria y el Tutor Comunitario, asigna Tutor Académico e inscribe estudiantes.<br>• Aprueba o rechaza solicitudes de corrección de nombre/correo de estudiantes.<br>• Califica el estado final del estudiante en el proyecto (`Aprobado` / `Reprobado`) y cierra el proyecto (`Finalizado`).<br>• Emite reportes consolidados (PDF/Excel), Actas de Culminación y Certificados. |
| **3. Tutor Académico** | **Administrador** o **Coordinador** | • **Exclusivo:** Revisa y valida las horas registradas por los estudiantes de sus proyectos (**Aprobar**, **Pedir corrección** o **Rechazar** con comentario obligatorio).<br>• Sube los documentos finales de sus proyectos (**Proyecto escrito** y **Diapositivas** en PDF).<br>• Consulta el historial completo de bitácoras y evidencias de sus grupos.<br>• Descarga el Consolidado de horas, el Acta de Culminación y los Certificados de sus propios estudiantes. |
| **4. Estudiante** | **Administrador** o **Coordinador** | • Registra sus horas de **Bitácora Comunitaria** (meta 90h) asociadas a su proyecto y semana.<br>• Registra sus horas de **Servicio Social y Ambiental** (meta 30h).<br>• Adjunta evidencias fotográficas o PDF en cada actividad.<br>• Edita o retira sus registros mientras estén en estado `Pendiente` o `Por corregir`.<br>• Solicita corrección de su nombre o correo desde **Mi perfil**. |

---

## 3. Paso a Paso: Cómo Operar un Período Académico Completo

### Fase A — Preparación Institucional (Usuario Master / Coordinador)

#### Paso 1: Personalizar la cuenta Master y cargar Firma y Sello
1. Inicia sesión en el sistema con la cuenta Master.
2. Haz clic abajo a la izquierda en tu nombre (**Mi perfil**).
3. Actualiza tu **Nombre completo** y **Correo institucional** real y haz clic en **Guardar cambios**.
4. Cambia tu contraseña inicial por una definitiva.
5. Ve a **Gestión de Usuarios** (`/usuarios`). En la fila de tu usuario o del Coordinador, sube la imagen PNG/JPG de la **Firma** y del **Sello institucional**. Estos gráficos se estamparán automáticamente en las Actas de Culminación y Certificados PDF.

#### Paso 2: Crear al Coordinador y a los Tutores Académicos
1.En el menú lateral, entra a **Registro de Usuarios** (`/registro-usuarios`).
2. Completa **Nombre completo**, **Cédula** (ej. `V-18.234.567`), **Correo institucional**, selecciona el rol **Coordinador** y asigna una contraseña inicial.
3. Repite el proceso seleccionando el rol **Tutor** para dar de alta a los docentes que supervisarán proyectos este semestre.

#### Paso 3: Configurar el Período Académico y las Plantillas
1. Entra a **Configuraciones** (`/configuracion`).
2. En la sección **Períodos Académicos**, crea el período del semestre (ej. `2026-II`, con su fecha de inicio y fecha de cierre) y márcalo como **Activo**.
3. En **Reglas del programa**, verifica que el Período activo seleccionado sea el actual y que las metas estén en `90h` directas, `30h` de impacto y `8h` de límite diario.
4. En **Plantillas documentales**, sube los PDFs de referencia institucional.

---

### Fase B — Inscripción de Estudiantes y Apertura de Proyectos (Coordinador o Master)

#### Paso 4: Cargar a los Estudiantes (Individual o Masivo por Excel)
- **Opción 1 — Carga Masiva por Excel (Recomendada para cohortes completas):**
  1. Ve a **Gestión de Usuarios** (`/usuarios`) y haz clic arriba a la derecha en **Importar estudiantes (.xlsx)**.
  2. Haz clic en **Descargar plantilla .xlsx**.
  3. Llena las columnas `nombreCompleto`, `cedula`, `email`, `carrera` (opcional) y `grupo` (opcional, si el proyecto ya fue creado).
  4. Sube el archivo. El sistema creará todas las cuentas con rol `estudiante` y les asignará su **cédula como contraseña temporal**.
  5. Al iniciar sesión por primera vez con su cédula, **el sistema obligará al estudiante a elegir una contraseña nueva** antes de permitirle usar cualquier módulo.
- **Opción 2 — Registro Individual:**
  1. Ve a **Registro de Usuarios** (`/registro-usuarios`), elige el rol **Estudiante**, indica su **Carrera / Especialidad** y regístralo.

#### Paso 5: Crear los Grupos / Proyectos Comunitarios
1. Ve a **Grupos y Proyectos** (`/proyectos`) y haz clic en **Nuevo proyecto**.
2. Completa los datos oficiales:
   - **Nombre del proyecto** (ej. *Alfabetización Tecnológica en la Escuela Bolivariana La Esperanza*).
   - **Período académico** y **Estado** (`En curso`).
   - **Tutor responsable** (Tutor Académico del IUNAV) y **Coordinador**.
   - **Comunidad / Institución beneficiaria** (nombre de la institución o consejo comunal).
   - **Tutor Comunitario / Vocero** y su **Teléfono / Contacto comunitario**.
3. Marca en la lista inferior a los **Estudiantes integrantes** del equipo y guarda.

---

### Fase C — Ejecución Diaria y Validación de las 120 Horas (Estudiante y Tutor)

#### Paso 6: Registro de Horas por el Estudiante
1. El estudiante entra con su cuenta (desde computadora o desde el navegador de su teléfono móvil).
2. **Para las 90 horas comunitarias:**
   - Entra a **Bitácora Comunitario** (`/bitacora`).
   - Selecciona su **Grupo / Proyecto**, el número de **Semana** (`1` a `52`), la **Fecha de la actividad** (no se permiten fechas futuras), las **Horas invertidas** y la **Descripción detallada**, adjuntando foto o PDF de evidencia.
3. **Para las 30 horas de impacto:**
   - Entra a **Servicio Social y Ambiental** (`/servicio`).
   - Elige el subtipo (**Social** o **Ambiental**), fecha, horas, descripción y evidencia.
4. **Reglas automáticas del servidor:**
   - El servidor bloquea cualquier intento de registrar más de **8 horas en un mismo día** (sumando bitácora + servicio social/ambiental).
   - El servidor bloquea registros o ediciones que superen las **90h directas** o **30h de impacto**.
   - Mientras el registro esté `Pendiente`, el estudiante puede **editarlo** o **retirarlo**.

#### Paso 7: Revisión y Validación por el Tutor Académico
1. El Tutor Académico inicia sesión y entra al módulo **Validación** (`/validacion`).
2. Revisa cada actividad pendiente de sus estudiantes junto con su evidencia fotográfica/PDF y elige una de las 3 acciones:
   - **Aprobar:** Las horas se suman inmediatamente al progreso oficial del estudiante y queda grabado en base de datos quién las aprobó y en qué fecha (`validado_por`, `validado_en`). Un registro aprobado queda **bloqueado contra edición o borrado**.
   - **Corregir:** El tutor escribe qué falta (ej. *"Adjunta la foto de la lista de asistencia"*). El estudiante ve la alerta en su panel, edita el registro y al guardar vuelve automáticamente a la bandeja de pendientes del tutor.
   - **Rechazar:** El tutor indica el motivo del rechazo. Esas horas no computan para la meta.

---

### Fase D — Cierre del Proyecto, Actas y Certificados (Tutor y Coordinador)

#### Paso 8: Carga del Proyecto Escrito y Diapositivas
1. Al concluir las actividades, el Tutor Académico o el Coordinador entra a **Grupos y Proyectos** (`/proyectos`) y pulsa **Ver** sobre el proyecto.
2. En la sección **Material del proyecto**, sube el **Proyecto escrito (PDF)** y las **Diapositivas de defensa (PDF)**.
3. En la parte inferior de esa misma ventana (**Historial de bitácoras y evidencias**), el Tutor y el Coordinador pueden auditar todas las bitácoras registradas por el equipo y sus evidencias.

#### Paso 9: Calificación Final y Cierre del Grupo
1. En el detalle del proyecto (**Grupos y Proyectos → Ver**), el Coordinador o Administrador revisa que cada estudiante haya alcanzado sus **90h directas** y **30h de impacto**.
2. En la tabla de integrantes, cambia la columna **Estado final** de cada estudiante de `En curso` a **`Aprobado`** (o `Reprobado` si abandonó).
3. Cambia el **Estado del proyecto** a **`Finalizado`**. *(Una vez finalizado el proyecto o aprobado el estudiante, el servidor bloquea la carga de nuevas horas en ese grupo).*

#### Paso 10: Emisión de Entregables Oficiales (PDF y Excel)
1. Entra al módulo **Reportes** (`/reportes`):
   - **Consolidado de Horas (PDF y Excel):** Filtra por período o por grupo para descargar la sábana oficial de todos los estudiantes con sus horas directas, de impacto, pendientes y porcentaje de cumplimiento.
   - **Acta de Culminación por Proyecto (PDF):** Genera el documento oficial de cierre del grupo con los datos de la Comunidad Beneficiaria, Tutor Académico, Tutor Comunitario, tabla de integrantes con su estado final, y las firmas/sello estampados.
   - **Certificado Individual de Culminación (PDF):** Despliega el grupo y descarga el certificado de cada estudiante. Si el estudiante cumplió las **90h + 30h**, se emite el certificado oficial acreditado; si aún le faltan horas, el documento sale marcado con advertencia de **"DOCUMENTO NO ACREDITADO"** para evitar emisiones prematuras.

---

## 4. Mantenimiento y Operaciones Frecuentes de Soporte

### ¿Qué hacer si un usuario olvida su contraseña?
1. El Administrador entra a **Gestión de Usuarios** (`/usuarios`).
2. Busca al usuario por nombre, cédula o correo y pulsa el botón **Clave temporal** (ícono de llave).
3. El sistema muestra **una sola vez** una clave aleatoria de 10 caracteres. Entrégala al usuario; cuando inicie sesión con ella, el sistema lo obligará a definir su propia contraseña nueva.

### ¿Qué hacer si un estudiante escribió mal su nombre o correo?
1. El estudiante entra a **Mi perfil** (`/perfil`) y envía la solicitud con el dato corregido.
2. El Coordinador o Administrador entra a **Gestión de Usuarios** (`/usuarios`), donde aparecerá la tarjeta **Solicitudes de cambio**, y pulsa **Aprobar** o **Rechazar**.

### Comandos Administrativos de Base de Datos (Consola del Servidor)
- **Aplicar actualizaciones de esquema (sin borrar datos):**
  ```bash
  cd server && npm run db:schema
  ```
- **Restablecer la base de datos a cero dejando solo al Usuario Master (`admin`):**
  ```bash
  cd server && npm run db:wipe -- --confirm-wipe
  ```
- **Ejecutar la batería completa de pruebas automatizadas (usa `app_iunav_test`, nunca toca `app_iunav`):**
  ```bash
  cd server && npm test
  ```
