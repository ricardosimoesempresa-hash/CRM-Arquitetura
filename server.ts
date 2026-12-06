import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import {
  AuthRequest,
  requireAdmin,
  requireArchitect,
  requireAuth,
  requireProjectAccess,
} from './src/middleware/auth.ts';
import {
  acceptUserLgpd,
  addComuniqueSeDb,
  addProtocolDb,
  addTeamMember,
  approveStageFormallyDb,
  clientUploadDocDb,
  convertLeadToProjectDb,
  createLead,
  deleteTeamMember,
  getAllLeads,
  getProjectsForUser,
  getTeamAllowlist,
  rejectClientDocDb,
  requestStageApprovalDb,
  resolveComuniqueSeDb,
  updateLeadViabilityDb,
  updateLegalTrackStatusDb,
  updateProjectClientEmailDb,
  updateProtocolStatusDb,
  updateTeamMember,
  updateTechnicalStageStatusDb,
  uploadStudioDeliverableDb,
  validateClientDocDb,
} from './src/db/repository.ts';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
app.set('trust proxy', 1);
app.use(express.json({ limit: '2mb' }));

function getClientIp(req: express.Request): string {
  const forwarded = req.headers['x-forwarded-for'];
  if (typeof forwarded === 'string' && forwarded.length > 0) {
    return forwarded.split(',')[0].trim();
  }
  return req.ip || '127.0.0.1';
}

// Health check
app.get('/api/health', (_req, res) => {
  res.json({ ok: true });
});

// Public endpoint: submit smart briefing from Visão 1
app.post('/api/leads', async (req, res) => {
  try {
    const body = req.body || {};
    if (
      !body.clientName ||
      !body.clientEmail ||
      !body.clientWhatsApp ||
      !body.cityNeighborhood ||
      body.aceitouLgpd !== true
    ) {
      return res.status(400).json({
        error: 'Dados obrigatórios ou consentimento LGPD não informados.',
      });
    }

    const created = await createLead({
      demandType: body.demandType || 'Construção Nova',
      cityNeighborhood: String(body.cityNeighborhood).slice(0, 140),
      propertyType: body.propertyType || 'Terreno',
      inCondominium: Boolean(body.inCondominium),
      condominiumName: body.condominiumName ? String(body.condominiumName).slice(0, 120) : undefined,
      docsInHand: Array.isArray(body.docsInHand) ? body.docsInHand.map(String) : ['Nenhum ainda'],
      attachedFiles: Array.isArray(body.attachedFiles) ? body.attachedFiles.map(String) : [],
      estimatedAreaM2: Math.max(15, Number(body.estimatedAreaM2) || 200),
      investmentRange: String(body.investmentRange || 'A definir'),
      clientName: String(body.clientName).slice(0, 120),
      clientEmail: String(body.clientEmail).slice(0, 160),
      clientWhatsApp: String(body.clientWhatsApp).slice(0, 40),
    });

    res.status(201).json(created);
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Erro ao registrar briefing.';
    res.status(500).json({ error: message });
  }
});

// Authenticated user profile & role
app.get('/api/me', requireAuth, (req: AuthRequest, res) => {
  res.json({
    user: req.dbUser,
    lgpdAccepted: Boolean(req.dbUser?.aceitouLgpdEm),
  });
});

app.post('/api/me/lgpd', requireAuth, async (req: AuthRequest, res) => {
  try {
    if (!req.dbUser) return res.status(401).json({ error: 'Não autenticado.' });
    await acceptUserLgpd(req.dbUser.uid);
    res.json({ ok: true });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Erro ao registrar aceite.';
    res.status(500).json({ error: message });
  }
});

// Team Allowlist Management (Visible to architects, editable strictly by admin)
app.get('/api/team', requireAuth, requireArchitect, async (_req, res) => {
  try {
    const list = await getTeamAllowlist();
    res.json(list);
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Erro ao listar equipe.';
    res.status(500).json({ error: message });
  }
});

app.post('/api/team', requireAuth, requireAdmin, async (req: AuthRequest, res) => {
  try {
    const { email, nomeCompleto, registroCau, perfil } = req.body || {};
    if (!email || !nomeCompleto || !String(email).includes('@')) {
      return res.status(400).json({ error: 'Informe nome completo e e-mail válido.' });
    }
    const role = perfil === 'admin' ? 'admin' : 'arquiteto';
    const created = await addTeamMember({
      email: String(email),
      nomeCompleto: String(nomeCompleto),
      registroCau: registroCau ? String(registroCau) : undefined,
      perfil: role,
    });
    res.status(201).json(created);
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Erro ao adicionar membro.';
    res.status(400).json({ error: message });
  }
});

app.patch('/api/team/:id', requireAuth, requireAdmin, async (req: AuthRequest, res) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({ error: 'ID inválido.' });
    }
    const list = await getTeamAllowlist();
    const target = list.find((m) => m.id === id);
    if (!target) {
      return res.status(404).json({ error: 'Membro não encontrado.' });
    }
    if (
      target.email.toLowerCase() === req.dbUser?.email.toLowerCase() &&
      (req.body?.ativo === false || req.body?.perfil === 'arquiteto')
    ) {
      return res.status(400).json({
        error: 'Você não pode rebaixar ou desativar o próprio acesso de administrador.',
      });
    }

    const updates: { perfil?: 'admin' | 'arquiteto'; ativo?: boolean } = {};
    if (req.body?.perfil === 'admin' || req.body?.perfil === 'arquiteto') {
      updates.perfil = req.body.perfil;
    }
    if (typeof req.body?.ativo === 'boolean') {
      updates.ativo = req.body.ativo;
    }

    const updated = await updateTeamMember(id, updates);
    res.json(updated);
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Erro ao atualizar permissão.';
    res.status(500).json({ error: message });
  }
});

app.delete('/api/team/:id', requireAuth, requireAdmin, async (req: AuthRequest, res) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({ error: 'ID inválido.' });
    }
    const list = await getTeamAllowlist();
    const target = list.find((m) => m.id === id);
    if (target && target.email.toLowerCase() === req.dbUser?.email.toLowerCase()) {
      return res.status(400).json({
        error: 'Você não pode remover o próprio e-mail de administrador.',
      });
    }
    await deleteTeamMember(id);
    res.json({ ok: true });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Erro ao remover membro.';
    res.status(500).json({ error: message });
  }
});

// Leads (Architect / Admin only)
app.get('/api/leads', requireAuth, requireArchitect, async (_req, res) => {
  try {
    const data = await getAllLeads();
    res.json(data);
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Erro ao buscar leads.';
    res.status(500).json({ error: message });
  }
});

app.patch('/api/leads/:id/viability', requireAuth, requireArchitect, async (req, res) => {
  try {
    const leadId = String(req.params.id);
    const updated = await updateLeadViabilityDb(leadId, req.body);
    if (!updated) return res.status(404).json({ error: 'Lead não encontrado.' });
    res.json(updated);
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Erro ao salvar viabilidade.';
    res.status(500).json({ error: message });
  }
});

app.post('/api/leads/:id/convert', requireAuth, requireArchitect, async (req: AuthRequest, res) => {
  try {
    const leadId = String(req.params.id);
    const actorName = req.dbUser?.nome || 'Arquiteto';
    const created = await convertLeadToProjectDb(
      leadId,
      actorName,
      getClientIp(req),
      req.body
    );
    if (!created) return res.status(404).json({ error: 'Lead não encontrado.' });
    res.status(201).json(created);
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Erro ao converter lead.';
    res.status(500).json({ error: message });
  }
});

// Projects (Architects see all; Clients see ONLY projects linked to their email)
app.get('/api/projects', requireAuth, async (req: AuthRequest, res) => {
  try {
    if (!req.dbUser) return res.status(401).json({ error: 'Não autenticado.' });
    const data = await getProjectsForUser(req.dbUser);
    res.json(data);
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Erro ao buscar projetos.';
    res.status(500).json({ error: message });
  }
});

app.patch(
  '/api/projects/:id/client-email',
  requireAuth,
  requireArchitect,
  async (req: AuthRequest, res) => {
    try {
      const { clientEmail } = req.body || {};
      if (!clientEmail || !String(clientEmail).includes('@')) {
        return res.status(400).json({ error: 'Informe um e-mail de cliente válido.' });
      }
      await updateProjectClientEmailDb(
        String(req.params.id),
        String(clientEmail),
        req.dbUser?.nome || 'Arquiteto',
        getClientIp(req)
      );
      res.json({ ok: true });
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : 'Erro ao vincular e-mail.';
      res.status(500).json({ error: message });
    }
  }
);

app.post(
  '/api/projects/:id/stages/:stageKey/request-approval',
  requireAuth,
  requireArchitect,
  async (req: AuthRequest, res) => {
    try {
      const ok = await requestStageApprovalDb(
        String(req.params.id),
        req.params.stageKey as any,
        req.dbUser?.nome || 'Arquiteto',
        getClientIp(req)
      );
      if (!ok) return res.status(404).json({ error: 'Etapa não encontrada.' });
      res.json({ ok: true });
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : 'Erro ao solicitar aprovação.';
      res.status(500).json({ error: message });
    }
  }
);

app.patch(
  '/api/projects/:id/stages/:stageKey/status',
  requireAuth,
  requireArchitect,
  async (req: AuthRequest, res) => {
    try {
      const ok = await updateTechnicalStageStatusDb(
        String(req.params.id),
        req.params.stageKey as any,
        req.body.status,
        req.dbUser?.nome || 'Arquiteto',
        getClientIp(req)
      );
      if (!ok) return res.status(404).json({ error: 'Etapa não encontrada.' });
      res.json({ ok: true });
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : 'Erro ao atualizar etapa.';
      res.status(500).json({ error: message });
    }
  }
);

app.post(
  '/api/projects/:id/stages/:stageKey/approve',
  requireAuth,
  requireProjectAccess,
  async (req: AuthRequest, res) => {
    try {
      const isClient = req.dbUser?.tipoConta === 'cliente';
      const log = await approveStageFormallyDb(
        String(req.params.id),
        req.params.stageKey as any,
        req.dbUser?.nome || 'Cliente',
        isClient ? 'Cliente' : 'Arquiteto',
        getClientIp(req),
        req.body?.comment
      );
      if (!log) return res.status(404).json({ error: 'Etapa não encontrada.' });
      res.json(log);
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : 'Erro na aprovação formal.';
      res.status(500).json({ error: message });
    }
  }
);

app.patch(
  '/api/projects/:id/legal/:organKey',
  requireAuth,
  requireArchitect,
  async (req: AuthRequest, res) => {
    try {
      const ok = await updateLegalTrackStatusDb(
        String(req.params.id),
        req.params.organKey as any,
        req.body.status,
        req.dbUser?.nome || 'Arquiteto',
        getClientIp(req),
        req.body.protocolNumber
      );
      if (!ok) return res.status(404).json({ error: 'Órgão não encontrado.' });
      res.json({ ok: true });
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : 'Erro ao atualizar trilha legal.';
      res.status(500).json({ error: message });
    }
  }
);

app.post(
  '/api/projects/:id/client-docs/:docId/validate',
  requireAuth,
  requireArchitect,
  async (req: AuthRequest, res) => {
    try {
      const ok = await validateClientDocDb(
        String(req.params.id),
        String(req.params.docId),
        req.dbUser?.nome || 'Arquiteto',
        getClientIp(req)
      );
      if (!ok) return res.status(404).json({ error: 'Documento não encontrado.' });
      res.json({ ok: true });
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : 'Erro ao validar documento.';
      res.status(500).json({ error: message });
    }
  }
);

app.post(
  '/api/projects/:id/client-docs/:docId/reject',
  requireAuth,
  requireArchitect,
  async (req: AuthRequest, res) => {
    try {
      const reason = String(req.body?.reason || '').trim();
      if (!reason) return res.status(400).json({ error: 'Motivo da recusa é obrigatório.' });
      const ok = await rejectClientDocDb(
        String(req.params.id),
        String(req.params.docId),
        reason,
        req.dbUser?.nome || 'Arquiteto',
        getClientIp(req)
      );
      if (!ok) return res.status(404).json({ error: 'Documento não encontrado.' });
      res.json({ ok: true });
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : 'Erro ao recusar documento.';
      res.status(500).json({ error: message });
    }
  }
);

app.post(
  '/api/projects/:id/client-docs/:docId/upload',
  requireAuth,
  requireProjectAccess,
  async (req: AuthRequest, res) => {
    try {
      const fileName = String(req.body?.fileName || '').trim();
      if (!fileName) return res.status(400).json({ error: 'Nome do arquivo é obrigatório.' });
      const isClient = req.dbUser?.tipoConta === 'cliente';
      const ok = await clientUploadDocDb(
        String(req.params.id),
        String(req.params.docId),
        fileName,
        req.dbUser?.nome || 'Cliente',
        isClient ? 'Cliente' : 'Arquiteto',
        getClientIp(req)
      );
      if (!ok) return res.status(404).json({ error: 'Documento não encontrado.' });
      res.json({ ok: true });
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : 'Erro ao registrar upload.';
      res.status(500).json({ error: message });
    }
  }
);

app.post(
  '/api/projects/:id/deliverables',
  requireAuth,
  requireArchitect,
  async (req: AuthRequest, res) => {
    try {
      const { title, category, stageKey, rrtNumber, isFinalDossier } = req.body || {};
      if (!title || !category) {
        return res.status(400).json({ error: 'Título e categoria são obrigatórios.' });
      }
      await uploadStudioDeliverableDb(
        String(req.params.id),
        { title, category, stageKey, rrtNumber, isFinalDossier },
        req.dbUser?.nome || 'Arquiteto',
        getClientIp(req)
      );
      res.status(201).json({ ok: true });
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : 'Erro ao subir versão.';
      res.status(500).json({ error: message });
    }
  }
);

app.post(
  '/api/projects/:id/protocols',
  requireAuth,
  requireArchitect,
  async (req: AuthRequest, res) => {
    try {
      const { organ, protocolNumber, status } = req.body || {};
      if (!organ || !protocolNumber) {
        return res.status(400).json({ error: 'Órgão e número do protocolo são obrigatórios.' });
      }
      await addProtocolDb(
        String(req.params.id),
        { organ, protocolNumber, status: status || 'Em Análise' },
        req.dbUser?.nome || 'Arquiteto',
        getClientIp(req)
      );
      res.status(201).json({ ok: true });
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : 'Erro ao registrar protocolo.';
      res.status(500).json({ error: message });
    }
  }
);

app.patch(
  '/api/projects/:id/protocols/:protocolId',
  requireAuth,
  requireArchitect,
  async (req: AuthRequest, res) => {
    try {
      const ok = await updateProtocolStatusDb(
        String(req.params.id),
        String(req.params.protocolId),
        req.body.status,
        req.dbUser?.nome || 'Arquiteto',
        getClientIp(req)
      );
      if (!ok) return res.status(404).json({ error: 'Protocolo não encontrado.' });
      res.json({ ok: true });
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : 'Erro ao atualizar protocolo.';
      res.status(500).json({ error: message });
    }
  }
);

app.post(
  '/api/projects/:id/comunique-se',
  requireAuth,
  requireArchitect,
  async (req: AuthRequest, res) => {
    try {
      const { organ, description, deadlineDays, requiresClientAction } = req.body || {};
      if (!organ || !description) {
        return res.status(400).json({ error: 'Órgão e descrição são obrigatórios.' });
      }
      await addComuniqueSeDb(
        String(req.params.id),
        {
          organ,
          description,
          deadlineDays: Math.max(1, Number(deadlineDays) || 10),
          requiresClientAction: Boolean(requiresClientAction),
        },
        req.dbUser?.nome || 'Arquiteto',
        getClientIp(req)
      );
      res.status(201).json({ ok: true });
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : 'Erro ao registrar exigência.';
      res.status(500).json({ error: message });
    }
  }
);

app.post(
  '/api/projects/:id/comunique-se/:comuniqueId/resolve',
  requireAuth,
  requireArchitect,
  async (req: AuthRequest, res) => {
    try {
      const ok = await resolveComuniqueSeDb(
        String(req.params.id),
        String(req.params.comuniqueId),
        req.dbUser?.nome || 'Arquiteto',
        getClientIp(req)
      );
      if (!ok) return res.status(404).json({ error: 'Exigência não encontrada.' });
      res.json({ ok: true });
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : 'Erro ao responder exigência.';
      res.status(500).json({ error: message });
    }
  }
);

async function startServer() {
  const isProd = process.env.NODE_ENV === 'production';

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  const PORT = 3000;
  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Studio Vértice server listening on port ${PORT}`);
  });
}

startServer();
