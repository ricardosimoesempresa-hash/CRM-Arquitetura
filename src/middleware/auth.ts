import { Request, Response, NextFunction } from 'express';
import { DecodedIdToken } from 'firebase-admin/auth';
import { adminAuth } from '../lib/firebase-admin.ts';
import {
  ensureInitialSeed,
  getProjectOwnerEmail,
  resolveUserRoleAndSync,
} from '../db/repository.ts';

export type UserRole = 'admin' | 'arquiteto' | 'cliente';

export interface DbUserProfile {
  id: number;
  uid: string;
  email: string;
  nome: string;
  tipoConta: UserRole;
  aceitouLgpdEm: Date | null;
}

export interface AuthRequest extends Request {
  user?: DecodedIdToken;
  dbUser?: DbUserProfile;
}

export const requireAuth = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Não autorizado: token ausente.' });
  }

  const token = authHeader.split('Bearer ')[1];
  try {
    const decodedToken = await adminAuth.verifyIdToken(token);
    if (!decodedToken.email) {
      return res.status(401).json({ error: 'Não autorizado: e-mail ausente no token.' });
    }

    await ensureInitialSeed();
    const dbUser = await resolveUserRoleAndSync(
      decodedToken.uid,
      decodedToken.email,
      decodedToken.name || decodedToken.email.split('@')[0]
    );

    req.user = decodedToken;
    req.dbUser = dbUser;
    next();
  } catch (error) {
    console.error('Erro na verificação do token Firebase:', error);
    return res.status(401).json({ error: 'Sessão inválida ou expirada. Faça login novamente.' });
  }
};

export const requireArchitect = (
  req: AuthRequest,
  res: Response,
  next: NextFunction
) => {
  const role = req.dbUser?.tipoConta;
  if (role !== 'admin' && role !== 'arquiteto') {
    return res.status(403).json({
      error: 'Acesso restrito a arquitetos autorizados pelo escritório.',
    });
  }
  next();
};

export const requireAdmin = (
  req: AuthRequest,
  res: Response,
  next: NextFunction
) => {
  if (req.dbUser?.tipoConta !== 'admin') {
    return res.status(403).json({
      error: 'Acesso restrito ao administrador do escritório.',
    });
  }
  next();
};

export const requireProjectAccess = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
) => {
  try {
    const role = req.dbUser?.tipoConta;
    if (role === 'admin' || role === 'arquiteto') {
      return next();
    }

    const projectId = String(req.params.id || '');
    const ownerEmail = await getProjectOwnerEmail(projectId);
    if (!ownerEmail) {
      return res.status(404).json({ error: 'Projeto não encontrado.' });
    }

    if (ownerEmail.toLowerCase() !== (req.dbUser?.email || '').toLowerCase()) {
      return res.status(403).json({
        error: 'Acesso negado: esta obra não está vinculada ao seu e-mail.',
      });
    }

    next();
  } catch (error) {
    console.error('Erro ao validar acesso ao projeto:', error);
    return res.status(500).json({ error: 'Erro interno ao validar permissões do projeto.' });
  }
};
