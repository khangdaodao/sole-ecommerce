import type { NextFunction, Request, Response } from 'express';
import type { SupabaseClient } from '@supabase/supabase-js';
import type { UserRole } from '../../src/types/store.ts';
import { getAuthSupabase, getPublicSupabase, isSupabaseConfigured } from '../lib/supabase.ts';

export interface AuthContext {
  token: string;
  userId: string;
  email: string;
  role: UserRole;
  supabase: SupabaseClient;
}

declare global {
  namespace Express {
    interface Request {
      auth?: AuthContext;
    }
  }
}

function extractBearerToken(req: Request): string | null {
  const header = req.headers.authorization;
  if (!header || !header.toLowerCase().startsWith('bearer ')) return null;
  const token = header.slice(7).trim();
  return token || null;
}

export async function optionalAuth(req: Request, _res: Response, next: NextFunction): Promise<void> {
  if (!isSupabaseConfigured()) {
    next();
    return;
  }
  const token = extractBearerToken(req);
  if (!token) {
    next();
    return;
  }

  try {
    const publicClient = getPublicSupabase();
    const { data, error } = await publicClient.auth.getUser(token);
    if (!error && data.user) {
      const role: UserRole = data.user.app_metadata?.role === 'admin' ? 'admin' : 'customer';
      req.auth = {
        token,
        userId: data.user.id,
        email: data.user.email ?? '',
        role,
        supabase: getAuthSupabase(token),
      };
    }
  } catch {
    // Invalid token treated as unauthenticated for optionalAuth
  }
  next();
}

export async function requireAuth(req: Request, res: Response, next: NextFunction): Promise<void> {
  if (!isSupabaseConfigured()) {
    res.status(503).json({ error: 'Supabase is not configured on the server.' });
    return;
  }
  const token = extractBearerToken(req);
  if (!token) {
    res.status(401).json({ error: 'Authentication required. Please sign in.' });
    return;
  }

  try {
    const publicClient = getPublicSupabase();
    const { data, error } = await publicClient.auth.getUser(token);
    if (error || !data.user) {
      res.status(401).json({ error: 'Your session is invalid or expired. Please sign in again.' });
      return;
    }
    const role: UserRole = data.user.app_metadata?.role === 'admin' ? 'admin' : 'customer';
    req.auth = {
      token,
      userId: data.user.id,
      email: data.user.email ?? '',
      role,
      supabase: getAuthSupabase(token),
    };
    next();
  } catch {
    res.status(401).json({ error: 'Unable to verify authentication token.' });
  }
}

export async function requireAdmin(req: Request, res: Response, next: NextFunction): Promise<void> {
  await requireAuth(req, res, () => {
    if (req.auth?.role !== 'admin') {
      res.status(403).json({ error: 'Administrator privileges required.' });
      return;
    }
    next();
  });
}
