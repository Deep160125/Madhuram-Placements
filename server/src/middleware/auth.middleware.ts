import type { NextFunction, Request, Response } from 'express';
import { getAuthConfig } from '../config/env.ts';
import type { UserCapability, UserRole } from '../models/roles.ts';
import { UserModel } from '../models/user.model.ts';
import {
  generateSecureToken,
  timingSafeEqualHex,
  verifyAccessToken,
} from '../utils/security.ts';

export const REFRESH_COOKIE_NAME = 'mj_refresh';
export const CSRF_COOKIE_NAME = 'mj_csrf';
export const CSRF_HEADER_NAME = 'x-csrf-token';

export interface AuthenticatedRequest extends Request {
  auth?: {
    userId: string;
    roles: UserRole[];
    capabilities: UserCapability[];
  };
}

export function setAuthCookies(res: Response, refreshToken: string, csrfToken: string): void {
  const { cookieSecure, cookieSameSite, refreshTokenTtlDays } = getAuthConfig();
  const maxAgeMs = refreshTokenTtlDays * 24 * 60 * 60 * 1000;

  res.cookie(REFRESH_COOKIE_NAME, refreshToken, {
    httpOnly: true,
    secure: cookieSecure,
    sameSite: cookieSameSite,
    maxAge: maxAgeMs,
    path: '/api/auth',
  });

  // Non-HttpOnly double-submit token so SPA attaches it in X-CSRF-Token header
  res.cookie(CSRF_COOKIE_NAME, csrfToken, {
    httpOnly: false,
    secure: cookieSecure,
    sameSite: cookieSameSite,
    maxAge: maxAgeMs,
    path: '/',
  });
}

export function clearAuthCookies(res: Response): void {
  const { cookieSecure, cookieSameSite } = getAuthConfig();
  res.clearCookie(REFRESH_COOKIE_NAME, {
    httpOnly: true,
    secure: cookieSecure,
    sameSite: cookieSameSite,
    path: '/api/auth',
  });
  res.clearCookie(CSRF_COOKIE_NAME, {
    httpOnly: false,
    secure: cookieSecure,
    sameSite: cookieSameSite,
    path: '/',
  });
}

export function ensureCsrfTokenCookie(req: Request, res: Response): string {
  const existing = req.cookies?.[CSRF_COOKIE_NAME];
  if (typeof existing === 'string' && existing.length >= 24) {
    return existing;
  }
  const token = generateSecureToken(24);
  const { cookieSecure, cookieSameSite } = getAuthConfig();
  res.cookie(CSRF_COOKIE_NAME, token, {
    httpOnly: false,
    secure: cookieSecure,
    sameSite: cookieSameSite,
    path: '/',
  });
  return token;
}

/**
 * Double-submit CSRF guard for cookie-based refresh/logout endpoints.
 */
export function verifyCsrfToken(req: Request, res: Response, next: NextFunction): void {
  const cookieToken = req.cookies?.[CSRF_COOKIE_NAME];
  const headerToken = req.headers[CSRF_HEADER_NAME];
  if (
    typeof cookieToken !== 'string' ||
    typeof headerToken !== 'string' ||
    !cookieToken ||
    !timingSafeEqualHex(cookieToken, headerToken)
  ) {
    res.status(403).json({
      ok: false,
      code: 'CSRF_INVALID',
      message: 'Invalid or missing CSRF token.',
    });
    return;
  }
  next();
}

/**
 * Verifies Bearer access token AND checks live account status against MongoDB.
 */
export async function requireAuth(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) {
    res.status(401).json({
      ok: false,
      code: 'UNAUTHENTICATED',
      message: 'Authentication required.',
    });
    return;
  }

  const token = header.slice('Bearer '.length).trim();
  try {
    const decoded = verifyAccessToken(token);
    const user = await UserModel.findById(decoded.sub).select('roles capabilities accountStatus').lean();
    if (!user || user.accountStatus === 'suspended' || user.accountStatus === 'disabled') {
      res.status(401).json({
        ok: false,
        code: 'ACCOUNT_UNAVAILABLE',
        message: 'Authentication required.',
      });
      return;
    }

    req.auth = {
      userId: decoded.sub,
      roles: user.roles as UserRole[],
      capabilities: user.capabilities as UserCapability[],
    };
    next();
  } catch {
    res.status(401).json({
      ok: false,
      code: 'TOKEN_INVALID',
      message: 'Invalid or expired access token.',
    });
  }
}

/**
 * Pure role-check helper (exported for unit tests).
 */
export function hasAnyRole(userRoles: readonly UserRole[], allowedRoles: readonly UserRole[]): boolean {
  return allowedRoles.some((role) => userRoles.includes(role));
}

/**
 * Backend RBAC authorization middleware.
 * Never rely solely on frontend route hiding.
 */
export function requireRoles(allowedRoles: UserRole[]) {
  return (req: AuthenticatedRequest, res: Response, next: NextFunction): void => {
    if (!req.auth) {
      res.status(401).json({
        ok: false,
        code: 'UNAUTHENTICATED',
        message: 'Authentication required.',
      });
      return;
    }
    if (!hasAnyRole(req.auth.roles, allowedRoles)) {
      res.status(403).json({
        ok: false,
        code: 'FORBIDDEN',
        message: 'You do not have permission to perform this action.',
      });
      return;
    }
    next();
  };
}

export function requireCapabilities(required: UserCapability[]) {
  return (req: AuthenticatedRequest, res: Response, next: NextFunction): void => {
    if (!req.auth) {
      res.status(401).json({
        ok: false,
        code: 'UNAUTHENTICATED',
        message: 'Authentication required.',
      });
      return;
    }
    const ok = required.every((cap) => req.auth!.capabilities.includes(cap));
    if (!ok) {
      res.status(403).json({
        ok: false,
        code: 'CAPABILITY_REQUIRED',
        message: 'This feature requires an enabled account capability.',
      });
      return;
    }
    next();
  };
}
