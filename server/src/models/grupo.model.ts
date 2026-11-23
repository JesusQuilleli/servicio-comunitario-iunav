import type { PoolClient } from 'pg';
import { pool } from '../db/pool.js';
import { ApiError } from '../lib/errors.js';
import type { Paginacion } from '../lib/paginacion.js';
import type { UserRole } from '../types.js';

export type EstadoGrupo = 'en_curso' | 'pendiente_aprobacion' | 'finalizado' | 'suspendido';
export type EstadoFinal = 'en_curso' | 'aprobado' | 'reprobado';

export interface FilaGrupo {
  idGrupo: string;
  nombreProyecto: string;
  estado: EstadoGrupo;
  periodoId: number | null;
  periodo: string | null;
  tutorId: string | null;
  tutorNombre: string | null;
  coordinadorId: string | null;
  coordinadorNombre: string | null;
  comunidadBeneficiaria: string | null;
  tutorComunitarioNombre: string | null;
  tutorComunitarioContacto: string | null;
  proyectoEscritoUrl: string | null;
  diapositivasUrl: string | null;
  integrantes: number;
  horasAprobadas: number;
  horasPendientes: number;
  creadoEn: string;
}

export interface FilaIntegrante {
  idUsuario: string;
  nombreCompleto: string;
  cedula: string;
  email: string;
  carrera: string | null;
  activo: boolean;
  estadoFinal: EstadoFinal | null;
  horasAprobadas: number;
  horasPendientes: number;
}

export interface FilaBitacoraGrupo {
  id: string;
  idEstudiante: string;
  estudianteNombre: string;
  tipo: 'comunitario' | 'social' | 'ambiental';
  semana: number | null;
  fecha: string;
  descripcion: string;
  horas: number;
  evidenciaUrl: string | null;
  estado: 'pendiente' | 'aprobado' | 'rechazado' | 'corregir';
  comentarioTutor: string | null;
  validadoPorNombre: string | null;
  validadoEn: string | null;
}

export type DetalleGrupo = FilaGrupo & {
  listaIntegrantes: FilaIntegrante[];
  bitacoras: FilaBitacoraGrupo[];
};

interface GrupoRow {
  id_grupo: string;
  nombre_proyecto: string;
  estado: EstadoGrupo;
  id_periodo: number | null;
  periodo: string | null;
  id_tutor: string | null;
  tutor_nombre: string | null;
  id_coordinador: string | null;
  coordinador_nombre: string | null;
  comunidad_beneficiaria: string | null;
  tutor_comunitario_nombre: string | null;
  tutor_comunitario_contacto: string | null;
  proyecto_escrito_url: string | null;
  diapositivas_url: string | null;
  creado_en: string;
  integrantes: number;
  horas_aprobadas: string;
  horas_pendientes: string;
}

const SELECT_GRUPO = `
  select g.id_grupo,
         g.nombre_proyecto,
         g.estado,
         g.id_periodo,
         p.nombre_periodo as periodo,
         g.id_tutor,
         t.nombre_completo as tutor_nombre,
         g.id_coordinador,
         c.nombre_completo as coordinador_nombre,
         g.comunidad_beneficiaria,
         g.tutor_comunitario_nombre,
         g.tutor_comunitario_contacto,
         g.proyecto_escrito_url,
         g.diapositivas_url,
         g.creado_en::text as creado_en,
         (select count(*)::int from integrantes_grupo ig where ig.id_grupo = g.id_grupo) as integrantes,
         coalesce((select sum(b.horas_invertidas) from bitacoras_comunitario b
                    where b.id_grupo = g.id_grupo and b.estado = 'aprobado'), 0)::text as horas_aprobadas,
         coalesce((select sum(b.horas_invertidas) from bitacoras_comunitario b
                    where b.id_grupo = g.id_grupo and b.estado in ('pendiente', 'corregir')), 0)::text
           as horas_pendientes
  from grupos_proyectos g
  left join periodos_academicos p on p.id_periodo = g.id_periodo
  left join usuarios t on t.id_usuario = g.id_tutor
  left join usuarios c on c.id_usuario = g.id_coordinador
`;

function mapGrupo(row: GrupoRow): FilaGrupo {
  return {
    idGrupo: row.id_grupo,
    nombreProyecto: row.nombre_proyecto,
    estado: row.estado,
    periodoId: row.id_periodo,
    periodo: row.periodo,
    tutorId: row.id_tutor,
    tutorNombre: row.tutor_nombre,
    coordinadorId: row.id_coordinador,
    coordinadorNombre: row.coordinador_nombre,
    comunidadBeneficiaria: row.comunidad_beneficiaria ?? null,
    tutorComunitarioNombre: row.tutor_comunitario_nombre ?? null,
    tutorComunitarioContacto: row.tutor_comunitario_contacto ?? null,
    proyectoEscritoUrl: row.proyecto_escrito_url,
    diapositivasUrl: row.diapositivas_url,
    integrantes: row.integrantes,
    horasAprobadas: Number(row.horas_aprobadas),
    horasPendientes: Number(row.horas_pendientes),
    creadoEn: row.creado_en,
  };
}

export interface FiltrosGrupos {
  periodoId: number | null;
  estado: EstadoGrupo | null;
  tutorId: string | null;
  busqueda: string | null;
}

/**
 * El `where` se comparte entre el listado y el conteo: si uno cambiara sin el
 * otro, `total` dejaria de describir la pagina y la UI calcularia mal las
 * paginas. Los filtros solo tocan columnas de `grupos_proyectos`, asi que el
 * conteo no necesita los joins del `SELECT_GRUPO`.
 */
const WHERE_GRUPOS = `
     where ($1::int is null or g.id_periodo = $1)
       and ($2::text is null or g.estado = $2)
       and ($3::uuid is null or g.id_tutor = $3)
       and ($4::text is null or g.nombre_proyecto ilike '%' || $4 || '%')`;

export async function listarGrupos(
  filtros: FiltrosGrupos,
  paginacion: Paginacion
): Promise<{ items: FilaGrupo[]; total: number }> {
  const parametros = [filtros.periodoId, filtros.estado, filtros.tutorId, filtros.busqueda];
  const [datos, cuenta] = await Promise.all([
    pool.query<GrupoRow>(
      // `id_grupo` desempata `creado_en`: sin un orden total, dos filas con la
      // misma fecha podrian repetirse o desaparecer al cambiar de pagina.
      `${SELECT_GRUPO}${WHERE_GRUPOS}
       order by g.creado_en desc, g.id_grupo asc
       limit $5 offset $6`,
      [...parametros, paginacion.porPagina, paginacion.offset]
    ),
    pool.query<{ total: number }>(
      `select count(*)::int as total from grupos_proyectos g${WHERE_GRUPOS}`,
      parametros
    ),
  ]);
  return { items: datos.rows.map(mapGrupo), total: cuenta.rows[0].total };
}

async function obtenerIntegrantes(idGrupo: string): Promise<FilaIntegrante[]> {
  const { rows } = await pool.query<{
    id_usuario: string;
    nombre_completo: string;
    cedula: string;
    email: string;
    carrera: string | null;
    activo: boolean;
    estado_final: EstadoFinal | null;
    horas_aprobadas: string;
    horas_pendientes: string;
  }>(
    `select u.id_usuario,
            u.nombre_completo,
            u.cedula,
            u.email,
            u.carrera,
            u.activo,
            ig.estado_final,
            coalesce((select sum(b.horas_invertidas) from bitacoras_comunitario b
                       where b.id_grupo = $1 and b.id_estudiante = u.id_usuario
                         and b.estado = 'aprobado'), 0)::text as horas_aprobadas,
            coalesce((select sum(b.horas_invertidas) from bitacoras_comunitario b
                       where b.id_grupo = $1 and b.id_estudiante = u.id_usuario
                         and b.estado in ('pendiente', 'corregir')), 0)::text as horas_pendientes
     from integrantes_grupo ig
     join usuarios u on u.id_usuario = ig.id_estudiante
     where ig.id_grupo = $1
     order by u.nombre_completo asc`,
    [idGrupo]
  );
  return rows.map((r) => ({
    idUsuario: r.id_usuario,
    nombreCompleto: r.nombre_completo,
    cedula: r.cedula,
    email: r.email,
    carrera: r.carrera ?? null,
    activo: r.activo,
    estadoFinal: r.estado_final,
    horasAprobadas: Number(r.horas_aprobadas),
    horasPendientes: Number(r.horas_pendientes),
  }));
}

async function obtenerBitacorasGrupo(idGrupo: string): Promise<FilaBitacoraGrupo[]> {
  const { rows } = await pool.query<{
    id: string;
    id_estudiante: string;
    estudiante_nombre: string;
    tipo: 'comunitario' | 'social' | 'ambiental';
    semana: number | null;
    fecha: string;
    descripcion: string;
    horas: string;
    evidencia_url: string | null;
    estado: 'pendiente' | 'aprobado' | 'rechazado' | 'corregir';
    comentario_tutor: string | null;
    validado_por_nombre: string | null;
    validado_en: string | null;
  }>(
    `select b.id_bitacora as id,
            b.id_estudiante,
            u.nombre_completo as estudiante_nombre,
            'comunitario'::text as tipo,
            b.numero_semana as semana,
            b.fecha_actividad::text as fecha,
            b.descripcion,
            b.horas_invertidas::text as horas,
            b.evidencia_foto_url as evidencia_url,
            b.estado,
            b.comentario_tutor,
            v.nombre_completo as validado_por_nombre,
            b.validado_en::text as validado_en
     from bitacoras_comunitario b
     join usuarios u on u.id_usuario = b.id_estudiante
     left join usuarios v on v.id_usuario = b.validado_por
     where b.id_grupo = $1
     union all
     select c.id_registro as id,
            c.id_estudiante,
            u.nombre_completo as estudiante_nombre,
            c.tipo,
            null::int as semana,
            c.fecha_actividad::text as fecha,
            c.descripcion,
            c.horas_invertidas::text as horas,
            c.evidencia_foto_url as evidencia_url,
            c.estado,
            c.comentario_tutor,
            v2.nombre_completo as validado_por_nombre,
            c.validado_en::text as validado_en
     from control_servicios_institucionales c
     join integrantes_grupo ig on ig.id_estudiante = c.id_estudiante and ig.id_grupo = $1
     join usuarios u on u.id_usuario = c.id_estudiante
     left join usuarios v2 on v2.id_usuario = c.validado_por
     order by fecha desc`,
    [idGrupo]
  );
  return rows.map((r) => ({
    id: r.id,
    idEstudiante: r.id_estudiante,
    estudianteNombre: r.estudiante_nombre,
    tipo: r.tipo,
    semana: r.semana,
    fecha: r.fecha,
    descripcion: r.descripcion,
    horas: Number(r.horas),
    evidenciaUrl: r.evidencia_url,
    estado: r.estado,
    comentarioTutor: r.comentario_tutor,
    validadoPorNombre: r.validado_por_nombre,
    validadoEn: r.validado_en,
  }));
}

export async function obtenerGrupo(idGrupo: string): Promise<DetalleGrupo | null> {
  const { rows } = await pool.query<GrupoRow>(`${SELECT_GRUPO} where g.id_grupo = $1`, [idGrupo]);
  if (!rows[0]) return null;
  const [listaIntegrantes, bitacoras] = await Promise.all([
    obtenerIntegrantes(idGrupo),
    obtenerBitacorasGrupo(idGrupo),
  ]);
  return { ...mapGrupo(rows[0]), listaIntegrantes, bitacoras };
}

/**
 * Devuelve el grupo solo si el usuario tiene acceso: gestión ve todo,
 * el tutor únicamente sus grupos y el estudiante solo donde es integrante.
 */
export async function obtenerGrupoConAcceso(
  idGrupo: string,
  usuario: { idUsuario: string; rol: UserRole }
): Promise<DetalleGrupo> {
  const grupo = await obtenerGrupo(idGrupo);
  if (!grupo) {
    throw new ApiError(404, 'Grupo/proyecto no encontrado');
  }

  if (usuario.rol === 'tutor' && grupo.tutorId !== usuario.idUsuario) {
    throw new ApiError(403, 'Solo puedes consultar los proyectos que tú tutorizas');
  }

  if (usuario.rol === 'estudiante') {
    const esIntegrante = grupo.listaIntegrantes.some((i) => i.idUsuario === usuario.idUsuario);
    if (!esIntegrante) {
      throw new ApiError(403, 'No perteneces a este grupo/proyecto');
    }
  }

  return grupo;
}

/**
 * Quién puede subir los documentos del proyecto (escrito y diapositivas).
 *
 * La gestión (admin y coordinador) puede sobre cualquier grupo; el tutor, solo
 * sobre los suyos. El estudiante no llega aqui: el proyecto es del grupo, y lo
 * que el estudiante aporta son sus evidencias de bitácora.
 */
export async function exigirGestionDeGrupo(
  idGrupo: string,
  usuario: { idUsuario: string; rol: UserRole }
): Promise<DetalleGrupo> {
  const grupo = await obtenerGrupo(idGrupo);
  if (!grupo) {
    throw new ApiError(404, 'Grupo/proyecto no encontrado');
  }
  if (usuario.rol === 'tutor' && grupo.tutorId !== usuario.idUsuario) {
    throw new ApiError(403, 'Solo puedes subir documentos de los proyectos que tú tutorizas');
  }
  return grupo;
}

export interface DatosGrupo {
  nombreProyecto: string;
  periodoId: number | null;
  tutorId: string | null;
  coordinadorId: string | null;
  comunidadBeneficiaria?: string | null;
  tutorComunitarioNombre?: string | null;
  tutorComunitarioContacto?: string | null;
  estado: EstadoGrupo;
  integrantesIds: string[];
}

async function validarUsuarioConRol(
  client: PoolClient,
  id: string | null,
  rol: UserRole,
  campo: string
): Promise<void> {
  if (id === null) return;
  const { rows } = await client.query<{ cuenta: string }>(
    'select count(*)::text as cuenta from usuarios where id_usuario = $1 and rol = $2 and activo',
    [id, rol]
  );
  if (Number(rows[0]?.cuenta ?? 0) === 0) {
    throw new ApiError(400, `El ${campo} seleccionado no existe o no tiene el rol requerido`);
  }
}

async function validarPeriodo(client: PoolClient, periodoId: number | null): Promise<void> {
  if (periodoId === null) return;
  const { rows } = await client.query<{ cuenta: string }>(
    'select count(*)::text as cuenta from periodos_academicos where id_periodo = $1',
    [periodoId]
  );
  if (Number(rows[0]?.cuenta ?? 0) === 0) {
    throw new ApiError(400, 'El período académico seleccionado no existe');
  }
}

async function validarIntegrantes(
  client: PoolClient,
  ids: string[],
  idGrupoExcluir: string | null,
  permitirMiembrosActuales = false
): Promise<void> {
  if (ids.length === 0) return;

  const { rows: noValidos } = await client.query<{ nombre_completo: string; rol: string; activo: boolean }>(
    `select nombre_completo, rol, activo from usuarios
     where id_usuario = any($1::uuid[]) and (rol <> 'estudiante' or not activo)`,
    [ids]
  );
  if (noValidos.length > 0) {
    const detalle = noValidos
      .map((u) => `${u.nombre_completo} (${u.activo ? u.rol : 'inactivo'})`)
      .join(', ');
    throw new ApiError(400, `Solo se pueden asignar estudiantes activos. Revisa: ${detalle}`);
  }

  if (!permitirMiembrosActuales) {
    const { rows: yaEnGrupo } = await client.query<{ nombre_completo: string }>(
      `select u.nombre_completo from integrantes_grupo ig
     join usuarios u on u.id_usuario = ig.id_estudiante
     where ig.id_estudiante = any($1::uuid[]) and ig.id_grupo = $2`,
      [ids, idGrupoExcluir]
    );
    if (yaEnGrupo.length > 0) {
      throw new ApiError(
        409,
        `Ya pertenecen a este proyecto: ${yaEnGrupo.map((u) => u.nombre_completo).join(', ')}`
      );
    }
  }
}

export async function crearGrupo(datos: DatosGrupo): Promise<string> {
  const client = await pool.connect();
  try {
    await client.query('begin');

    await validarPeriodo(client, datos.periodoId);
    await validarUsuarioConRol(client, datos.tutorId, 'tutor', 'tutor');
    await validarUsuarioConRol(client, datos.coordinadorId, 'coordinador', 'coordinador');
    await validarIntegrantes(client, datos.integrantesIds, null);

    // Los documentos no se tocan aqui: las columnas `*_url` solo las escribe el
    // endpoint de subida. Si esta consulta las incluyera, un simple cambio de
    // nombre dejaria el grupo sin documentos y con archivos huerfanos en disco.
    const { rows } = await client.query<{ id_grupo: string }>(
      `insert into grupos_proyectos
         (nombre_proyecto, id_periodo, id_tutor, id_coordinador,
          comunidad_beneficiaria, tutor_comunitario_nombre, tutor_comunitario_contacto, estado)
       values ($1, $2, $3, $4, $5, $6, $7, $8)
       returning id_grupo`,
      [
        datos.nombreProyecto,
        datos.periodoId,
        datos.tutorId,
        datos.coordinadorId,
        datos.comunidadBeneficiaria ?? null,
        datos.tutorComunitarioNombre ?? null,
        datos.tutorComunitarioContacto ?? null,
        datos.estado,
      ]
    );
    const idGrupo = rows[0].id_grupo;

    if (datos.integrantesIds.length > 0) {
      await client.query(
        `insert into integrantes_grupo (id_grupo, id_estudiante, estado_final)
         select $1, unnest($2::uuid[]), 'en_curso'`,
        [idGrupo, datos.integrantesIds]
      );
    }

    await client.query('commit');
    return idGrupo;
  } catch (err) {
    await client.query('rollback');
    throw err;
  } finally {
    client.release();
  }
}

export async function actualizarGrupo(idGrupo: string, datos: DatosGrupo): Promise<DetalleGrupo> {
  const client = await pool.connect();
  try {
    await client.query('begin');

    const { rows: existe } = await client.query<{ cuenta: string }>(
      'select count(*)::text as cuenta from grupos_proyectos where id_grupo = $1',
      [idGrupo]
    );
    if (Number(existe[0]?.cuenta ?? 0) === 0) {
      throw new ApiError(404, 'Grupo/proyecto no encontrado');
    }

    await validarPeriodo(client, datos.periodoId);
    await validarUsuarioConRol(client, datos.tutorId, 'tutor', 'tutor');
    await validarUsuarioConRol(client, datos.coordinadorId, 'coordinador', 'coordinador');
    await validarIntegrantes(client, datos.integrantesIds, idGrupo, true);

    await client.query(
      `update grupos_proyectos
       set nombre_proyecto = $2,
           id_periodo = $3,
           id_tutor = $4,
           id_coordinador = $5,
           comunidad_beneficiaria = $6,
           tutor_comunitario_nombre = $7,
           tutor_comunitario_contacto = $8,
           estado = $9
       where id_grupo = $1`,
      [
        idGrupo,
        datos.nombreProyecto,
        datos.periodoId,
        datos.tutorId,
        datos.coordinadorId,
        datos.comunidadBeneficiaria ?? null,
        datos.tutorComunitarioNombre ?? null,
        datos.tutorComunitarioContacto ?? null,
        datos.estado,
      ]
    );

    const idsActuales = new Set(datos.integrantesIds);
    const { rows: actuales } = await client.query<{ id_estudiante: string }>(
      'select id_estudiante from integrantes_grupo where id_grupo = $1',
      [idGrupo]
    );

    const paraQuitar = actuales
      .map((r) => r.id_estudiante)
      .filter((id) => !idsActuales.has(id));
    if (paraQuitar.length > 0) {
      await quitarIntegrantesConCliente(client, idGrupo, paraQuitar);
    }

    const yaPresentes = new Set(actuales.map((r) => r.id_estudiante));
    const paraAgregar = datos.integrantesIds.filter((id) => !yaPresentes.has(id));
    if (paraAgregar.length > 0) {
      await client.query(
        `insert into integrantes_grupo (id_grupo, id_estudiante, estado_final)
         select $1, unnest($2::uuid[]), 'en_curso'
         on conflict do nothing`,
        [idGrupo, paraAgregar]
      );
    }

    await client.query('commit');
  } catch (err) {
    await client.query('rollback');
    throw err;
  } finally {
    client.release();
  }

  const grupo = await obtenerGrupo(idGrupo);
  if (!grupo) {
    throw new ApiError(404, 'Grupo/proyecto no encontrado');
  }
  return grupo;
}

export async function cambiarEstadoGrupo(idGrupo: string, estado: EstadoGrupo): Promise<DetalleGrupo> {
  const { rows } = await pool.query<{ id_grupo: string }>(
    'update grupos_proyectos set estado = $2 where id_grupo = $1 returning id_grupo',
    [idGrupo, estado]
  );
  if (!rows[0]) {
    throw new ApiError(404, 'Grupo/proyecto no encontrado');
  }
  const grupo = await obtenerGrupo(idGrupo);
  if (!grupo) {
    throw new ApiError(404, 'Grupo/proyecto no encontrado');
  }
  return grupo;
}

async function quitarIntegrantesConCliente(
  client: PoolClient,
  idGrupo: string,
  idsEstudiante: string[]
): Promise<void> {
  const { rows: conRegistros } = await client.query<{ nombre_completo: string }>(
    `select distinct u.nombre_completo
     from bitacoras_comunitario b
     join usuarios u on u.id_usuario = b.id_estudiante
     where b.id_grupo = $1 and b.id_estudiante = any($2::uuid[])`,
    [idGrupo, idsEstudiante]
  );
  if (conRegistros.length > 0) {
    throw new ApiError(
      409,
      `No se pueden quitar del grupo a estudiantes con horas ya registradas: ${conRegistros
        .map((r) => r.nombre_completo)
        .join(', ')}`
    );
  }

  await client.query('delete from integrantes_grupo where id_grupo = $1 and id_estudiante = any($2::uuid[])', [
    idGrupo,
    idsEstudiante,
  ]);
}

export async function agregarIntegrantes(
  idGrupo: string,
  idsEstudiante: string[]
): Promise<{ agregados: number }> {
  const client = await pool.connect();
  try {
    await client.query('begin');

    const { rows: grupoRows } = await client.query<{ id_periodo: number | null }>(
      'select id_periodo from grupos_proyectos where id_grupo = $1',
      [idGrupo]
    );
    if (!grupoRows[0]) {
      throw new ApiError(404, 'Grupo/proyecto no encontrado');
    }

    await validarIntegrantes(client, idsEstudiante, idGrupo);

    const { rows } = await client.query<{ id_estudiante: string }>(
      `insert into integrantes_grupo (id_grupo, id_estudiante, estado_final)
       select $1, unnest($2::uuid[]), 'en_curso'
       on conflict do nothing
       returning id_estudiante`,
      [idGrupo, idsEstudiante]
    );

    await client.query('commit');
    return { agregados: rows.length };
  } catch (err) {
    await client.query('rollback');
    throw err;
  } finally {
    client.release();
  }
}

export async function quitarIntegrante(idGrupo: string, idEstudiante: string): Promise<void> {
  const client = await pool.connect();
  try {
    await client.query('begin');
    await quitarIntegrantesConCliente(client, idGrupo, [idEstudiante]);
    await client.query('commit');
  } catch (err) {
    await client.query('rollback');
    throw err;
  } finally {
    client.release();
  }
}

export async function cambiarEstadoFinalIntegrante(
  idGrupo: string,
  idEstudiante: string,
  estadoFinal: EstadoFinal
): Promise<void> {
  const { rows } = await pool.query<{ id_estudiante: string }>(
    `update integrantes_grupo
     set estado_final = $3
     where id_grupo = $1 and id_estudiante = $2
     returning id_estudiante`,
    [idGrupo, idEstudiante, estadoFinal]
  );
  if (!rows[0]) {
    throw new ApiError(404, 'El estudiante no pertenece a este grupo/proyecto');
  }
}
