import type { NextFunction, Request, Response } from 'express';
import jwt, { type JwtPayload } from 'jsonwebtoken';
import { env } from '../config/env.js';
import { pool } from '../db/pool.js';
import type { UserRole } from '../types.js';

export interface TokenPayload extends JwtPayload {
  sub: string;
  rol: UserRole;
  tmp?: boolean;
}

export interface AuthRequest extends Request {
  usuario?: { idUsuario: string; rol: UserRole; passwordTemporal: boolean };
}

export function authenticate(req: AuthRequest, res: Response, next: NextFunction): void {
  const header = req.headers.authorization;
  if (!header?.startsWith('Bearer ')) {
    res.status(401).json({ message: 'No se proporcionó un token de acceso' });
    return;
  }

  const token = header.slice('Bearer '.length);
  let payload: TokenPayload;
  try {
    payload = jwt.verify(token, env.jwtSecret) as TokenPayload;
  } catch {
    res.status(401).json({ message: 'Token inválido o expirado' });
    return;
  }

  pool
    .query<{ activo: boolean }>('select activo from usuarios where id_usuario = $1', [payload.sub])
    .then(({ rows }) => {
      if (!rows[0] || !rows[0].activo) {
        res.status(401).json({ message: 'Usuario no encontrado o inactivo' });
        return;
      }
      req.usuario = {
        idUsuario: payload.sub,
        rol: payload.rol,
        passwordTemporal: payload.tmp === true,
      };
      next();
    })
    .catch((err) => next(err));
}

/**
 * Rutas que siguen abiertas para quien entra con clave temporal: sin ellas no
 * habria forma de cumplir el cambio obligatorio.
 */
const EXENTAS_CON_CLAVE_TEMPORAL = new Set(['PATCH /api/auth/password']);

export function requiereCambioDePassword(req: AuthRequest, res: Response, next: NextFunction): void {
  const clave = `${req.method} ${req.baseUrl}${req.path}`;
  if (!req.usuario?.passwordTemporal || EXENTAS_CON_CLAVE_TEMPORAL.has(clave)) {
    next();
    return;
  }
  res.status(403).json({
    message: 'Debes cambiar tu contraseña temporal antes de continuar',
    code: 'PASSWORD_TEMPORAL',
  });
}