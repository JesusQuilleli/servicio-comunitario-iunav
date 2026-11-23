import type { NextFunction, Response } from 'express';
import { z } from 'zod';
import type { AuthRequest } from '../middleware/auth.js';
import { ApiError } from '../lib/errors.js';
import { borrarArchivo, guardarArchivo } from '../lib/archivos.js';
import { leerPaginacion, respuestaPaginada } from '../lib/paginacion.js';
import { archivoDeCampo } from '../middleware/subida.js';
import { escribirRuta, leerRuta } from '../models/archivo.model.js';
import * as model from '../models/grupo.model.js';
import type { EstadoGrupo } from '../models/grupo.model.js';
import type { UserRole } from '../types.js';

const estadosGrupo = ['en_curso', 'pendiente_aprobacion', 'finalizado', 'suspendido'] as const;
const estadosFinal = ['en_curso', 'aprobado', 'reprobado'] as const;

const idOpcional = z
  .union([z.string(), z.literal(''), z.null()])
  .optional()
  .transform((v) => (v == null || v === '' ? null : v))
  .refine((v) => v === null || z.string().uuid().safeParse(v).success, 'Identificador inválido');

const numeroOpcional = z
  .union([z.number(), z.literal(''), z.null()])
  .optional()
  .transform((v) => (v == null || v === '' ? null : v))
  .refine((v) => v === null || (Number.isInteger(v) && v > 0), 'Debe ser un número entero positivo');

const textoOpcional = (max: number) =>
  z
    .union([z.string().trim().max(max), z.null()])
    .optional()
    .transform((v) => (v == null || v === '' ? null : v));

const grupoSchema = z.object({
  nombreProyecto: z
    .string()
    .trim()
    .min(3, 'El nombre del proyecto debe tener al menos 3 caracteres')
    .max(120, 'El nombre del proyecto es demasiado largo'),
  periodoId: numeroOpcional,
  tutorId: idOpcional,
  coordinadorId: idOpcional,
  comunidadBeneficiaria: textoOpcional(180),
  tutorComunitarioNombre: textoOpcional(120),
  tutorComunitarioContacto: textoOpcional(120),
  estado: z.enum(estadosGrupo),
  integrantesIds: z.array(z.string().uuid('Estudiante inválido')).max(80).default([]),
});

const estadoSchema = z.object({ estado: z.enum(estadosGrupo) });

const agregarSchema = z.object({
  estudiantesIds: z.array(z.string().uuid('Estudiante inválido')).min(1, 'Selecciona al menos un estudiante'),
});

const estadoFinalSchema = z.object({ estadoFinal: z.enum(estadosFinal) });

const filtrosSchema = z.object({
  periodo: z.preprocess((v) => (v === '' ? undefined : v), z.coerce.number().int().positive().optional()),
  estado: z.preprocess((v) => (v === '' ? undefined : v), z.enum(estadosGrupo).optional()),
  tutor: z.preprocess((v) => (v === '' ? undefined : v), z.string().uuid().optional()),
  q: z.preprocess((v) => (v === '' ? undefined : v), z.string().trim().min(1).optional()),
});

function requiereUsuario(req: AuthRequest): { idUsuario: string; rol: UserRole } {
  if (!req.usuario) {
    throw new ApiError(401, 'No autenticado');
  }
  return { idUsuario: req.usuario.idUsuario, rol: req.usuario.rol };
}

export async function listarGrupos(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    const usuario = requiereUsuario(req);
    const filtros = filtrosSchema.parse(req.query);
    const paginacion = leerPaginacion(req.query);

    const { items, total } = await model.listarGrupos(
      {
        periodoId: filtros.periodo ?? null,
        estado: filtros.estado ?? null,
        tutorId: filtros.tutor ?? (usuario.rol === 'tutor' ? usuario.idUsuario : null),
        busqueda: filtros.q ?? null,
      },
      paginacion
    );

    // `grupos` se conserva para los consumidores actuales; `items` es la pagina.
    res.json({ grupos: items, ...respuestaPaginada(items, total, paginacion) });
  } catch (err) {
    next(err);
  }
}

export async function obtenerGrupo(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    const usuario = requiereUsuario(req);
    const { id } = req.params as { id: string };
    const grupo = await model.obtenerGrupoConAcceso(id, usuario);
    res.json({ grupo });
  } catch (err) {
    next(err);
  }
}

export async function crearGrupo(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    requiereUsuario(req);
    const body = grupoSchema.parse(req.body);
    const idGrupo = await model.crearGrupo(body);
    const grupo = await model.obtenerGrupo(idGrupo);
    res.status(201).json({ grupo });
  } catch (err) {
    next(err);
  }
}

export async function actualizarGrupo(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    requiereUsuario(req);
    const { id } = req.params as { id: string };
    const body = grupoSchema.parse(req.body);
    const grupo = await model.actualizarGrupo(id, body);
    res.json({ grupo });
  } catch (err) {
    next(err);
  }
}

export async function cambiarEstado(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    requiereUsuario(req);
    const { id } = req.params as { id: string };
    const { estado } = estadoSchema.parse(req.body);
    const grupo = await model.cambiarEstadoGrupo(id, estado as EstadoGrupo);
    res.json({ grupo });
  } catch (err) {
    next(err);
  }
}

export async function agregarIntegrantes(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    requiereUsuario(req);
    const { id } = req.params as { id: string };
    const { estudiantesIds } = agregarSchema.parse(req.body);
    const resultado = await model.agregarIntegrantes(id, estudiantesIds);
    const grupo = await model.obtenerGrupo(id);
    res.json({ agregados: resultado.agregados, grupo });
  } catch (err) {
    next(err);
  }
}

export async function quitarIntegrante(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    requiereUsuario(req);
    const { id, idEstudiante } = req.params as { id: string; idEstudiante: string };
    await model.quitarIntegrante(id, idEstudiante);
    const grupo = await model.obtenerGrupo(id);
    res.json({ grupo });
  } catch (err) {
    next(err);
  }
}

export async function cambiarEstadoFinalIntegrante(
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    requiereUsuario(req);
    const { id, idEstudiante } = req.params as { id: string; idEstudiante: string };
    const { estadoFinal } = estadoFinalSchema.parse(req.body);
    await model.cambiarEstadoFinalIntegrante(id, idEstudiante, estadoFinal);
    const grupo = await model.obtenerGrupo(id);
    res.json({ grupo });
  } catch (err) {
    next(err);
  }
}

/**
 * `POST /api/grupos/:id/documentos` con dos campos opcionales:
 * `proyectoEscrito` y `diapositivas`. Cada uno reemplaza el anterior.
 *
 * El archivo se escribe en disco antes de tocar la base de datos, y si la
 * escritura de la ruta falla se borra lo que se haya guardado. Al reemplazar,
 * el archivo viejo se borra despues de que la fila apunte al nuevo.
 */
export async function subirDocumentos(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
  // Archivos ya escritos en disco que la base de datos todavia no referencia.
  // Si algo falla, estos son los unicos que se pueden borrar: los que ya se
  // guardaron en una columna tienen que sobrevivir aunque el otro falle, o la
  // fila quedaria apuntando a un archivo inexistente.
  const sinReferencia = new Set<string>();
  try {
    const usuario = requiereUsuario(req);
    const { id } = req.params as { id: string };

    const escrito = archivoDeCampo(req, 'proyectoEscrito');
    const diapositivas = archivoDeCampo(req, 'diapositivas');
    if (!escrito && !diapositivas) {
      throw new ApiError(400, 'Adjunta al menos un archivo: el proyecto escrito o las diapositivas');
    }

    // Se comprueba el permiso antes de escribir nada en disco.
    await model.exigirGestionDeGrupo(id, usuario);

    const anterior = {
      proyectoEscritoUrl: await leerRuta('grupos_proyectos', id, 'proyecto_escrito_url'),
      diapositivasUrl: await leerRuta('grupos_proyectos', id, 'diapositivas_url'),
    };

    if (escrito) {
      const ruta = (await guardarArchivo('proyectos', escrito)).ruta;
      sinReferencia.add(ruta);
      await escribirRuta('grupos_proyectos', id, 'proyecto_escrito_url', ruta);
      sinReferencia.delete(ruta);
    }
    if (diapositivas) {
      const ruta = (await guardarArchivo('proyectos', diapositivas)).ruta;
      sinReferencia.add(ruta);
      await escribirRuta('grupos_proyectos', id, 'diapositivas_url', ruta);
      sinReferencia.delete(ruta);
    }

    // La fila ya apunta a los archivos nuevos: los anteriores sobran.
    if (escrito && anterior.proyectoEscritoUrl) {
      await borrarArchivo(anterior.proyectoEscritoUrl);
    }
    if (diapositivas && anterior.diapositivasUrl) {
      await borrarArchivo(anterior.diapositivasUrl);
    }

    const grupo = await model.obtenerGrupo(id);
    res.status(201).json({ grupo });
  } catch (err) {
    for (const ruta of sinReferencia) {
      await borrarArchivo(ruta);
    }
    next(err);
  }
}
