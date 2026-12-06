import { asc, desc, eq, sql } from 'drizzle-orm';
import { db } from './index.ts';
import {
  documentosCliente,
  entregaveisEscritorio,
  equipeAutorizada,
  etapasTecnicas,
  exigenciasComuniqueSe,
  historicoJuridico,
  leads,
  projetos,
  protocolosOrgaos,
  trilhaLegal,
  usuarios,
} from './schema.ts';
import { INITIAL_LEADS, INITIAL_PROJECTS } from '../data/initialData.ts';
import {
  AuditCategory,
  DeliverableCategory,
  Lead,
  LeadViabilityNotes,
  LegalOrganKey,
  LegalStatus,
  OrganProtocol,
  Project,
  TechnicalStageKey,
  TechnicalStageStatus,
} from '../types/aec.ts';
import { DbUserProfile, UserRole } from '../middleware/auth.ts';

let seedPromise: Promise<void> | null = null;

function formatNowBr(includeSeconds = true): string {
  const now = new Date();
  const dd = String(now.getDate()).padStart(2, '0');
  const mm = String(now.getMonth() + 1).padStart(2, '0');
  const yyyy = now.getFullYear();
  const hh = String(now.getHours()).padStart(2, '0');
  const min = String(now.getMinutes()).padStart(2, '0');
  const ss = String(now.getSeconds()).padStart(2, '0');
  return includeSeconds ? `${dd}/${mm}/${yyyy} ${hh}:${min}:${ss}` : `${dd}/${mm}/${yyyy} ${hh}:${min}`;
}

function formatDateOnlyBr(): string {
  const now = new Date();
  const dd = String(now.getDate()).padStart(2, '0');
  const mm = String(now.getMonth() + 1).padStart(2, '0');
  const yyyy = now.getFullYear();
  return `${dd}/${mm}/${yyyy}`;
}

export async function ensureInitialSeed(): Promise<void> {
  if (!seedPromise) {
    seedPromise = (async () => {
      try {
        const existingTeam = await db.select().from(equipeAutorizada).limit(1);
        if (existingTeam.length === 0) {
          await db
            .insert(equipeAutorizada)
            .values([
              {
                email: 'ricardosimoesempresa@gmail.com',
                nomeCompleto: 'Ricardo Simões',
                registroCau: 'CAU/SP PJ-48291-0',
                perfil: 'admin',
                ativo: true,
              },
              {
                email: 'beatriz@studiovertice.arq.br',
                nomeCompleto: 'Arq. Beatriz Nogueira',
                registroCau: 'CAU/SP A94821-0',
                perfil: 'arquiteto',
                ativo: true,
              },
            ])
            .onConflictDoNothing();
        }

        const existingLeads = await db.select().from(leads).limit(1);
        if (existingLeads.length === 0) {
          for (const l of INITIAL_LEADS) {
            await db
              .insert(leads)
              .values({
                id: l.id,
                demandType: l.demandType,
                cityNeighborhood: l.cityNeighborhood,
                propertyType: l.propertyType,
                inCondominium: l.inCondominium,
                condominiumName: l.condominiumName ?? null,
                docsInHand: l.docsInHand,
                attachedFiles: l.attachedFiles,
                estimatedAreaM2: l.estimatedAreaM2,
                investmentRange: l.investmentRange,
                clientName: l.clientName,
                clientEmail: l.clientEmail,
                clientWhatsApp: l.clientWhatsApp,
                status: l.status,
                viability: l.viability,
                convertedProjectId: l.convertedProjectId ?? null,
                aceitouLgpd: true,
                createdAt: l.createdAt,
              })
              .onConflictDoNothing();
          }
        }

        const existingProjects = await db.select().from(projetos).limit(1);
        if (existingProjects.length === 0) {
          for (const p of INITIAL_PROJECTS) {
            await insertFullProject(p);
          }
        }
      } catch (error) {
        seedPromise = null;
        console.error('Erro ao inicializar seed do banco:', error);
        throw new Error('Falha ao inicializar dados base no banco.', { cause: error });
      }
    })();
  }
  return seedPromise;
}

async function insertFullProject(p: Project): Promise<void> {
  await db
    .insert(projetos)
    .values({
      id: p.id,
      name: p.name,
      clientName: p.clientName,
      clientEmail: p.clientEmail.toLowerCase(),
      clientPhone: p.clientPhone,
      typology: p.typology,
      areaM2: p.areaM2,
      address: p.address,
      cityNeighborhood: p.cityNeighborhood,
      iptuNumber: p.iptuNumber,
      matriculaNumber: p.matriculaNumber,
      inCondominium: p.inCondominium,
      condominiumName: p.condominiumName ?? null,
      rrtPrincipal: p.rrtPrincipal,
      officeDays: p.responsibilityDays.office,
      clientDays: p.responsibilityDays.client,
      publicOrganDays: p.responsibilityDays.publicOrgan,
      createdAt: p.createdAt,
    })
    .onConflictDoNothing();

  for (let i = 0; i < p.technicalStages.length; i++) {
    const st = p.technicalStages[i];
    await db.insert(etapasTecnicas).values({
      projetoId: p.id,
      ordem: i,
      key: st.key,
      label: st.label,
      description: st.description,
      status: st.status,
      version: st.version,
      deliverableName: st.deliverableName ?? null,
      updatedAt: st.updatedAt,
      approvedAt: st.approvedAt ?? null,
      clientComment: st.clientComment ?? null,
    });
  }

  for (const lt of p.legalTracks) {
    await db.insert(trilhaLegal).values({
      projetoId: p.id,
      organKey: lt.organKey,
      organName: lt.organName,
      scopeLabel: lt.scopeLabel,
      status: lt.status,
      protocolNumber: lt.protocolNumber ?? null,
      daysElapsed: lt.daysElapsed ?? null,
      notes: lt.notes ?? null,
    });
  }

  for (const doc of p.clientDocuments) {
    await db
      .insert(documentosCliente)
      .values({
        id: doc.id,
        projetoId: p.id,
        title: doc.title,
        helperText: doc.helperText,
        status: doc.status,
        fileName: doc.fileName ?? null,
        uploadedAt: doc.uploadedAt ?? null,
        rejectionReason: doc.rejectionReason ?? null,
      })
      .onConflictDoNothing();
  }

  for (const del of p.deliverables) {
    await db
      .insert(entregaveisEscritorio)
      .values({
        id: del.id,
        projetoId: p.id,
        title: del.title,
        category: del.category,
        stageKey: del.stageKey ?? null,
        version: del.version,
        fileName: del.fileName,
        rrtNumber: del.rrtNumber ?? null,
        uploadedAt: del.uploadedAt,
        author: del.author,
        isFinalDossier: Boolean(del.isFinalDossier),
      })
      .onConflictDoNothing();
  }

  for (const prot of p.protocols) {
    await db
      .insert(protocolosOrgaos)
      .values({
        id: prot.id,
        projetoId: p.id,
        organ: prot.organ,
        protocolNumber: prot.protocolNumber,
        submittedAt: prot.submittedAt,
        daysElapsed: prot.daysElapsed,
        status: prot.status,
      })
      .onConflictDoNothing();
  }

  for (const com of p.comuniqueSes) {
    await db
      .insert(exigenciasComuniqueSe)
      .values({
        id: com.id,
        projetoId: p.id,
        organ: com.organ,
        description: com.description,
        deadlineDays: com.deadlineDays,
        requiresClientAction: com.requiresClientAction,
        status: com.status,
        createdAt: com.createdAt,
        respondedAt: com.respondedAt ?? null,
      })
      .onConflictDoNothing();
  }

  for (const log of p.auditLog) {
    await db
      .insert(historicoJuridico)
      .values({
        id: log.id,
        projetoId: p.id,
        timestamp: log.timestamp,
        actor: log.actor,
        actorRole: log.actorRole,
        category: log.category,
        action: log.action,
        details: log.details,
        ipAddress: log.ipAddress,
      })
      .onConflictDoNothing();
  }
}

export async function resolveUserRoleAndSync(
  uid: string,
  rawEmail: string,
  displayName: string
): Promise<DbUserProfile> {
  try {
    const email = rawEmail.trim().toLowerCase();
    const allowlistMatches = await db
      .select()
      .from(equipeAutorizada)
      .where(eq(sql`lower(${equipeAutorizada.email})`, email))
      .limit(1);

    let role: UserRole = 'cliente';
    if (allowlistMatches.length > 0 && allowlistMatches[0].ativo) {
      role = allowlistMatches[0].perfil === 'admin' ? 'admin' : 'arquiteto';
    }

    const result = await db
      .insert(usuarios)
      .values({
        uid,
        email,
        nome: displayName,
        tipoConta: role,
      })
      .onConflictDoUpdate({
        target: usuarios.uid,
        set: {
          email,
          nome: displayName,
          tipoConta: role,
        },
      })
      .returning();

    const row = result[0];
    return {
      id: row.id,
      uid: row.uid,
      email: row.email,
      nome: row.nome,
      tipoConta: row.tipoConta as UserRole,
      aceitouLgpdEm: row.aceitouLgpdEm,
    };
  } catch (error) {
    console.error('Erro ao sincronizar usuário no banco:', error);
    throw new Error('Falha ao validar perfil do usuário.', { cause: error });
  }
}

export async function acceptUserLgpd(uid: string): Promise<void> {
  try {
    await db
      .update(usuarios)
      .set({ aceitouLgpdEm: new Date() })
      .where(eq(usuarios.uid, uid));
  } catch (error) {
    console.error('Erro ao registrar aceite LGPD:', error);
    throw new Error('Não foi possível registrar o consentimento LGPD.', { cause: error });
  }
}

export async function getTeamAllowlist() {
  try {
    return await db.select().from(equipeAutorizada).orderBy(asc(equipeAutorizada.id));
  } catch (error) {
    console.error('Erro ao listar equipe autorizada:', error);
    throw new Error('Falha ao carregar lista de arquitetos autorizados.', { cause: error });
  }
}

export async function addTeamMember(payload: {
  email: string;
  nomeCompleto: string;
  registroCau?: string;
  perfil: 'admin' | 'arquiteto';
}) {
  try {
    const normalizedEmail = payload.email.trim().toLowerCase();
    const inserted = await db
      .insert(equipeAutorizada)
      .values({
        email: normalizedEmail,
        nomeCompleto: payload.nomeCompleto.trim(),
        registroCau: payload.registroCau?.trim() || null,
        perfil: payload.perfil,
        ativo: true,
      })
      .returning();
    return inserted[0];
  } catch (error) {
    console.error('Erro ao adicionar membro da equipe:', error);
    throw new Error('Não foi possível cadastrar este e-mail (verifique se já existe).', {
      cause: error,
    });
  }
}

export async function updateTeamMember(
  id: number,
  updates: { perfil?: 'admin' | 'arquiteto'; ativo?: boolean }
) {
  try {
    const updated = await db
      .update(equipeAutorizada)
      .set(updates)
      .where(eq(equipeAutorizada.id, id))
      .returning();
    return updated[0] || null;
  } catch (error) {
    console.error('Erro ao atualizar membro da equipe:', error);
    throw new Error('Falha ao atualizar permissões do membro.', { cause: error });
  }
}

export async function deleteTeamMember(id: number) {
  try {
    await db.delete(equipeAutorizada).where(eq(equipeAutorizada.id, id));
  } catch (error) {
    console.error('Erro ao remover membro da equipe:', error);
    throw new Error('Falha ao remover membro da lista de permissões.', { cause: error });
  }
}

export async function getAllLeads(): Promise<Lead[]> {
  try {
    await ensureInitialSeed();
    const rows = await db.select().from(leads).orderBy(desc(leads.criadoEm));
    return rows.map((r) => ({
      id: r.id,
      demandType: r.demandType as Lead['demandType'],
      cityNeighborhood: r.cityNeighborhood,
      propertyType: r.propertyType as Lead['propertyType'],
      inCondominium: r.inCondominium,
      condominiumName: r.condominiumName ?? undefined,
      docsInHand: r.docsInHand,
      attachedFiles: r.attachedFiles,
      estimatedAreaM2: r.estimatedAreaM2,
      investmentRange: r.investmentRange,
      clientName: r.clientName,
      clientEmail: r.clientEmail,
      clientWhatsApp: r.clientWhatsApp,
      status: r.status as Lead['status'],
      createdAt: r.createdAt,
      viability: r.viability,
      convertedProjectId: r.convertedProjectId ?? undefined,
    }));
  } catch (error) {
    console.error('Erro ao buscar leads:', error);
    throw new Error('Falha ao carregar lista de leads.', { cause: error });
  }
}

export async function createLead(input: {
  demandType: Lead['demandType'];
  cityNeighborhood: string;
  propertyType: Lead['propertyType'];
  inCondominium: boolean;
  condominiumName?: string;
  docsInHand: string[];
  attachedFiles: string[];
  estimatedAreaM2: number;
  investmentRange: string;
  clientName: string;
  clientEmail: string;
  clientWhatsApp: string;
}): Promise<Lead> {
  try {
    await ensureInitialSeed();
    const id = `lead-${Date.now()}`;
    const createdAt = formatNowBr(false);
    const viability: LeadViabilityNotes = {
      zoning: '',
      occupancyRate: '',
      far: '',
      setbacks: '',
      summary: '',
    };

    await db.insert(leads).values({
      id,
      demandType: input.demandType,
      cityNeighborhood: input.cityNeighborhood,
      propertyType: input.propertyType,
      inCondominium: input.inCondominium,
      condominiumName: input.condominiumName ?? null,
      docsInHand: input.docsInHand,
      attachedFiles: input.attachedFiles,
      estimatedAreaM2: input.estimatedAreaM2,
      investmentRange: input.investmentRange,
      clientName: input.clientName,
      clientEmail: input.clientEmail.trim().toLowerCase(),
      clientWhatsApp: input.clientWhatsApp,
      status: 'Novo Briefing',
      viability,
      aceitouLgpd: true,
      createdAt,
    });

    return {
      ...input,
      clientEmail: input.clientEmail.trim().toLowerCase(),
      id,
      status: 'Novo Briefing',
      createdAt,
      viability,
    };
  } catch (error) {
    console.error('Erro ao salvar lead:', error);
    throw new Error('Falha ao salvar briefing no banco de dados.', { cause: error });
  }
}

export async function updateLeadViabilityDb(leadId: string, notes: LeadViabilityNotes) {
  try {
    const existing = await db.select().from(leads).where(eq(leads.id, leadId)).limit(1);
    if (existing.length === 0) return null;
    const nextStatus = existing[0].status === 'Novo Briefing' ? 'Em Viabilidade' : existing[0].status;
    await db
      .update(leads)
      .set({ viability: notes, status: nextStatus })
      .where(eq(leads.id, leadId));
    return { ...existing[0], viability: notes, status: nextStatus };
  } catch (error) {
    console.error('Erro ao atualizar viabilidade:', error);
    throw new Error('Falha ao salvar estudo de viabilidade.', { cause: error });
  }
}

export async function getProjectOwnerEmail(projectId: string): Promise<string | null> {
  try {
    const rows = await db
      .select({ clientEmail: projetos.clientEmail })
      .from(projetos)
      .where(eq(projetos.id, projectId))
      .limit(1);
    return rows[0]?.clientEmail ?? null;
  } catch (error) {
    console.error('Erro ao verificar dono do projeto:', error);
    throw new Error('Erro ao consultar projeto.', { cause: error });
  }
}

async function hydrateProject(row: typeof projetos.$inferSelect): Promise<Project> {
  const [stages, legals, docs, deliverables, protocols, comuniques, logs] = await Promise.all([
    db
      .select()
      .from(etapasTecnicas)
      .where(eq(etapasTecnicas.projetoId, row.id))
      .orderBy(asc(etapasTecnicas.ordem)),
    db
      .select()
      .from(trilhaLegal)
      .where(eq(trilhaLegal.projetoId, row.id))
      .orderBy(asc(trilhaLegal.id)),
    db.select().from(documentosCliente).where(eq(documentosCliente.projetoId, row.id)),
    db
      .select()
      .from(entregaveisEscritorio)
      .where(eq(entregaveisEscritorio.projetoId, row.id)),
    db.select().from(protocolosOrgaos).where(eq(protocolosOrgaos.projetoId, row.id)),
    db.select().from(exigenciasComuniqueSe).where(eq(exigenciasComuniqueSe.projetoId, row.id)),
    db
      .select()
      .from(historicoJuridico)
      .where(eq(historicoJuridico.projetoId, row.id))
      .orderBy(desc(historicoJuridico.criadoEm)),
  ]);

  return {
    id: row.id,
    name: row.name,
    clientName: row.clientName,
    clientEmail: row.clientEmail,
    clientPhone: row.clientPhone,
    typology: row.typology,
    areaM2: row.areaM2,
    address: row.address,
    cityNeighborhood: row.cityNeighborhood,
    iptuNumber: row.iptuNumber,
    matriculaNumber: row.matriculaNumber,
    inCondominium: row.inCondominium,
    condominiumName: row.condominiumName ?? undefined,
    rrtPrincipal: row.rrtPrincipal,
    responsibilityDays: {
      office: row.officeDays,
      client: row.clientDays,
      publicOrgan: row.publicOrganDays,
    },
    technicalStages: stages.map((s) => ({
      key: s.key as TechnicalStageKey,
      label: s.label,
      description: s.description,
      status: s.status as TechnicalStageStatus,
      version: s.version,
      deliverableName: s.deliverableName ?? undefined,
      updatedAt: s.updatedAt,
      approvedAt: s.approvedAt ?? undefined,
      clientComment: s.clientComment ?? undefined,
    })),
    legalTracks: legals.map((l) => ({
      organKey: l.organKey as LegalOrganKey,
      organName: l.organName,
      scopeLabel: l.scopeLabel,
      status: l.status as LegalStatus,
      protocolNumber: l.protocolNumber ?? undefined,
      daysElapsed: l.daysElapsed ?? undefined,
      notes: l.notes ?? undefined,
    })),
    clientDocuments: docs.map((d) => ({
      id: d.id,
      title: d.title,
      helperText: d.helperText,
      status: d.status as Project['clientDocuments'][number]['status'],
      fileName: d.fileName ?? undefined,
      uploadedAt: d.uploadedAt ?? undefined,
      rejectionReason: d.rejectionReason ?? undefined,
    })),
    deliverables: deliverables.map((del) => ({
      id: del.id,
      title: del.title,
      category: del.category as DeliverableCategory,
      stageKey: (del.stageKey as TechnicalStageKey) ?? undefined,
      version: del.version,
      fileName: del.fileName,
      rrtNumber: del.rrtNumber ?? undefined,
      uploadedAt: del.uploadedAt,
      author: del.author,
      isFinalDossier: del.isFinalDossier,
    })),
    protocols: protocols.map((pr) => ({
      id: pr.id,
      organ: pr.organ,
      protocolNumber: pr.protocolNumber,
      submittedAt: pr.submittedAt,
      daysElapsed: pr.daysElapsed,
      status: pr.status as OrganProtocol['status'],
    })),
    comuniqueSes: comuniques.map((c) => ({
      id: c.id,
      organ: c.organ,
      description: c.description,
      deadlineDays: c.deadlineDays,
      requiresClientAction: c.requiresClientAction,
      status: c.status as 'Ativo' | 'Respondido',
      createdAt: c.createdAt,
      respondedAt: c.respondedAt ?? undefined,
    })),
    auditLog: logs.map((lg) => ({
      id: lg.id,
      timestamp: lg.timestamp,
      actor: lg.actor,
      actorRole: lg.actorRole as 'Cliente' | 'Arquiteto' | 'Sistema',
      category: lg.category as AuditCategory,
      action: lg.action,
      details: lg.details,
      ipAddress: lg.ipAddress,
    })),
    createdAt: row.createdAt,
  };
}

export async function getProjectsForUser(user: DbUserProfile): Promise<Project[]> {
  try {
    await ensureInitialSeed();
    const isStaff = user.tipoConta === 'admin' || user.tipoConta === 'arquiteto';
    const rows = isStaff
      ? await db.select().from(projetos).orderBy(desc(projetos.criadoEm))
      : await db
          .select()
          .from(projetos)
          .where(eq(sql`lower(${projetos.clientEmail})`, user.email.toLowerCase()))
          .orderBy(desc(projetos.criadoEm));

    return await Promise.all(rows.map(hydrateProject));
  } catch (error) {
    console.error('Erro ao buscar projetos:', error);
    throw new Error('Falha ao carregar projetos do banco de dados.', { cause: error });
  }
}

export async function convertLeadToProjectDb(
  leadId: string,
  actorName: string,
  ipAddress: string,
  overrides?: {
    projectName?: string;
    address?: string;
    iptuNumber?: string;
    matriculaNumber?: string;
    clientEmail?: string;
  }
): Promise<Project | null> {
  try {
    const found = await db.select().from(leads).where(eq(leads.id, leadId)).limit(1);
    if (found.length === 0) return null;
    const targetLead = found[0];

    const projectId = `proj-${Date.now()}`;
    const hasMatricula = targetLead.docsInHand.includes('Matrícula do Imóvel');
    const hasIptu = targetLead.docsInHand.includes('Carnê de IPTU');
    const hasTopo = targetLead.docsInHand.includes('Levantamento Topográfico');

    const defaultProjectName =
      overrides?.projectName?.trim() ||
      `${targetLead.demandType === 'Reforma Comercial' ? 'Comercial' : 'Projeto'} ${
        targetLead.clientName.split(' ')[0]
      } · ${targetLead.cityNeighborhood.split('/')[0].trim()}`;

    const isCommercial =
      targetLead.propertyType === 'Sala Comercial' ||
      targetLead.propertyType === 'Galpão' ||
      targetLead.demandType === 'Reforma Comercial';

    const rrtCode = String(14980000 + Math.floor(Math.random() * 19000));
    const clientEmail = (overrides?.clientEmail?.trim() || targetLead.clientEmail).toLowerCase();

    const newProject: Project = {
      id: projectId,
      name: defaultProjectName,
      clientName: targetLead.clientName,
      clientEmail,
      clientPhone: targetLead.clientWhatsApp,
      typology: `${targetLead.demandType} · ${targetLead.propertyType}`,
      areaM2: targetLead.estimatedAreaM2 || 250,
      address:
        overrides?.address?.trim() ||
        `${targetLead.cityNeighborhood} (Endereço em conferência)`,
      cityNeighborhood: targetLead.cityNeighborhood,
      iptuNumber: overrides?.iptuNumber?.trim() || '000.000.0000-0 (A confirmar)',
      matriculaNumber: overrides?.matriculaNumber?.trim() || 'Matrícula em conferência documental',
      inCondominium: targetLead.inCondominium,
      condominiumName: targetLead.condominiumName ?? undefined,
      rrtPrincipal: `RRT CAU nº ${rrtCode}`,
      responsibilityDays: { office: 2, client: 1, publicOrgan: 0 },
      technicalStages: [
        {
          key: 'levantamento',
          label: 'Levantamento & Briefing',
          description:
            'Conferência documental, medição in loco e validação de parâmetros urbanísticos.',
          status: 'Em Andamento',
          version: 1,
          deliverableName: 'Checklist_Levantamento_v1.pdf',
          updatedAt: formatDateOnlyBr(),
        },
        {
          key: 'estudo_preliminar',
          label: 'Estudo Preliminar',
          description: 'Zoneamento funcional, implantação, plantas baixas e volumetria.',
          status: 'Não Iniciada',
          version: 0,
          updatedAt: '—',
        },
        {
          key: 'anteprojeto',
          label: 'Anteprojeto',
          description: 'Compatibilização com estrutura, elétrica e hidráulica.',
          status: 'Não Iniciada',
          version: 0,
          updatedAt: '—',
        },
        {
          key: 'projeto_legal',
          label: 'Projeto Legal',
          description: 'Prancha técnica legal para aprovação nos órgãos competentes.',
          status: 'Não Iniciada',
          version: 0,
          updatedAt: '—',
        },
        {
          key: 'executivo',
          label: 'Projeto Executivo',
          description: 'Caderno executivo de obra e memorial descritivo.',
          status: 'Não Iniciada',
          version: 0,
          updatedAt: '—',
        },
      ],
      legalTracks: [
        {
          organKey: 'condominio',
          organName: targetLead.condominiumName || 'Condomínio / Associação',
          scopeLabel: 'Análise de Diretrizes Internas',
          status: targetLead.inCondominium ? 'Pendente' : 'Não Aplicável',
        },
        {
          organKey: 'prefeitura',
          organName: 'Prefeitura Municipal',
          scopeLabel: 'Alvará / Licença de Obra',
          status: 'Pendente',
        },
        {
          organKey: 'bombeiros',
          organName: 'Corpo de Bombeiros',
          scopeLabel: isCommercial ? 'CLCB / Projeto Técnico' : 'Residencial Unifamiliar',
          status: isCommercial ? 'Pendente' : 'Não Aplicável',
        },
        {
          organKey: 'visa',
          organName: 'Vigilância Sanitária',
          scopeLabel: isCommercial ? 'LTA — Avaliação de Uso' : 'Não Aplicável',
          status: isCommercial ? 'Pendente' : 'Não Aplicável',
        },
      ],
      clientDocuments: [
        {
          id: `doc-${projectId}-1`,
          title: 'Matrícula Atualizada do Imóvel',
          helperText:
            'Certidão de inteiro teor obtida no Cartório de Registro de Imóveis (emitida há menos de 30 dias).',
          status: hasMatricula ? 'Em Análise' : 'Pendente',
          fileName: hasMatricula
            ? targetLead.attachedFiles[0] || 'Matricula_Briefing.pdf'
            : undefined,
          uploadedAt: hasMatricula ? formatNowBr(false) : undefined,
        },
        {
          id: `doc-${projectId}-2`,
          title: 'Carnê de IPTU (Capa e Folha de Dados)',
          helperText: 'Folha cadastral do IPTU com inscrição e área do terreno/unidade.',
          status: hasIptu ? 'Em Análise' : 'Pendente',
          fileName: hasIptu ? 'IPTU_Briefing.pdf' : undefined,
          uploadedAt: hasIptu ? formatNowBr(false) : undefined,
        },
        {
          id: `doc-${projectId}-3`,
          title: 'RG e CPF / Contrato Social do Titular',
          helperText: 'Documento oficial do proprietário ou representante legal.',
          status: 'Pendente',
        },
        {
          id: `doc-${projectId}-4`,
          title: 'Levantamento Topográfico Planialtimétrico',
          helperText: 'Planta com curvas de nível e dimensões reais do imóvel.',
          status: hasTopo ? 'Em Análise' : 'Pendente',
          fileName: hasTopo ? 'Topografia_Briefing.pdf' : undefined,
          uploadedAt: hasTopo ? formatNowBr(false) : undefined,
        },
      ],
      deliverables: [
        {
          id: `del-${projectId}-1`,
          title: 'RRT Inicial de Estudo e Viabilidade',
          category: 'RRT / CAU',
          stageKey: 'levantamento',
          version: 1,
          fileName: `RRT_${rrtCode}_Inicial.pdf`,
          rrtNumber: rrtCode,
          uploadedAt: formatNowBr(false),
          author: actorName,
        },
      ],
      protocols: [],
      comuniqueSes: [],
      auditLog: [
        {
          id: `log-${projectId}-1`,
          timestamp: formatNowBr(true),
          actor: actorName,
          actorRole: 'Arquiteto',
          category: 'Sistema',
          action: 'Projeto criado a partir de Briefing Inteligente',
          details: `Lead "${targetLead.clientName}" (${clientEmail}) convertido em projeto ativo.`,
          ipAddress,
        },
      ],
      createdAt: formatDateOnlyBr(),
    };

    await insertFullProject(newProject);
    await db
      .update(leads)
      .set({ status: 'Convertido', convertedProjectId: projectId })
      .where(eq(leads.id, leadId));

    return newProject;
  } catch (error) {
    console.error('Erro ao converter lead em projeto:', error);
    throw new Error('Falha ao converter lead em projeto ativo.', { cause: error });
  }
}

export async function addAuditLogDb(
  projetoId: string,
  entry: {
    actor: string;
    actorRole: 'Cliente' | 'Arquiteto' | 'Sistema';
    category: AuditCategory;
    action: string;
    details: string;
    ipAddress: string;
  }
) {
  const newEntry = {
    id: `log-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
    projetoId,
    timestamp: formatNowBr(true),
    actor: entry.actor,
    actorRole: entry.actorRole,
    category: entry.category,
    action: entry.action,
    details: entry.details,
    ipAddress: entry.ipAddress,
  };
  await db.insert(historicoJuridico).values(newEntry);
  return newEntry;
}

export async function updateProjectClientEmailDb(
  projectId: string,
  newEmail: string,
  actorName: string,
  ipAddress: string
) {
  try {
    const cleanEmail = newEmail.trim().toLowerCase();
    await db.update(projetos).set({ clientEmail: cleanEmail }).where(eq(projetos.id, projectId));
    await addAuditLogDb(projectId, {
      actor: actorName,
      actorRole: 'Arquiteto',
      category: 'Sistema',
      action: 'E-mail de acesso do cliente atualizado',
      details: `Portal do Cliente vinculado ao e-mail ${cleanEmail}.`,
      ipAddress,
    });
  } catch (error) {
    console.error('Erro ao atualizar e-mail do cliente:', error);
    throw new Error('Falha ao vincular e-mail do cliente ao projeto.', { cause: error });
  }
}

export async function requestStageApprovalDb(
  projectId: string,
  stageKey: TechnicalStageKey,
  actorName: string,
  ipAddress: string
) {
  try {
    const rows = await db
      .select()
      .from(etapasTecnicas)
      .where(eq(etapasTecnicas.projetoId, projectId));
    const target = rows.find((r) => r.key === stageKey);
    if (!target) return null;

    const nextVersion = target.version === 0 ? 1 : target.version;
    const fileName =
      target.deliverableName || `${target.label.replace(/\s+/g, '_')}_v${nextVersion}.pdf`;

    await db
      .update(etapasTecnicas)
      .set({
        status: 'Aguardando Aprovação',
        version: nextVersion,
        deliverableName: fileName,
        updatedAt: formatDateOnlyBr(),
      })
      .where(eq(etapasTecnicas.id, target.id));

    await addAuditLogDb(projectId, {
      actor: actorName,
      actorRole: 'Arquiteto',
      category: 'Documento',
      action: `Aprovação solicitada: ${target.label} (v${nextVersion})`,
      details: `Prancha ${fileName} enviada para aceite formal do cliente no Portal.`,
      ipAddress,
    });
    return true;
  } catch (error) {
    console.error('Erro ao solicitar aprovação:', error);
    throw new Error('Falha ao solicitar aprovação da etapa.', { cause: error });
  }
}

export async function updateTechnicalStageStatusDb(
  projectId: string,
  stageKey: TechnicalStageKey,
  status: TechnicalStageStatus,
  actorName: string,
  ipAddress: string
) {
  try {
    const rows = await db
      .select()
      .from(etapasTecnicas)
      .where(eq(etapasTecnicas.projetoId, projectId));
    const target = rows.find((r) => r.key === stageKey);
    if (!target) return null;

    const nextVersion = target.version === 0 && status !== 'Não Iniciada' ? 1 : target.version;
    await db
      .update(etapasTecnicas)
      .set({
        status,
        version: nextVersion,
        updatedAt: formatDateOnlyBr(),
      })
      .where(eq(etapasTecnicas.id, target.id));

    await addAuditLogDb(projectId, {
      actor: actorName,
      actorRole: 'Arquiteto',
      category: 'Sistema',
      action: `Etapa "${target.label}" alterada para ${status}`,
      details: 'Atualização operacional no Painel do Arquiteto.',
      ipAddress,
    });
    return true;
  } catch (error) {
    console.error('Erro ao atualizar etapa técnica:', error);
    throw new Error('Falha ao atualizar status da etapa.', { cause: error });
  }
}

export async function approveStageFormallyDb(
  projectId: string,
  stageKey: TechnicalStageKey,
  actorName: string,
  actorRole: 'Cliente' | 'Arquiteto',
  ipAddress: string,
  comment?: string
) {
  try {
    const rows = await db
      .select()
      .from(etapasTecnicas)
      .where(eq(etapasTecnicas.projetoId, projectId))
      .orderBy(asc(etapasTecnicas.ordem));
    const idx = rows.findIndex((r) => r.key === stageKey);
    if (idx === -1) return null;

    const stage = rows[idx];
    const nowShort = formatNowBr(false);

    await db
      .update(etapasTecnicas)
      .set({
        status: 'Aprovada',
        approvedAt: nowShort,
        clientComment: comment?.trim() || null,
        updatedAt: formatDateOnlyBr(),
      })
      .where(eq(etapasTecnicas.id, stage.id));

    if (idx + 1 < rows.length && rows[idx + 1].status === 'Não Iniciada') {
      const nextStage = rows[idx + 1];
      await db
        .update(etapasTecnicas)
        .set({
          status: 'Em Andamento',
          version: nextStage.version === 0 ? 1 : nextStage.version,
          updatedAt: formatDateOnlyBr(),
        })
        .where(eq(etapasTecnicas.id, nextStage.id));
    }

    const log = await addAuditLogDb(projectId, {
      actor: actorName,
      actorRole,
      category: 'Aprovação Formal',
      action: `Aprovação Formal: ${stage.label} (v${stage.version || 1})`,
      details: `Aceite jurídico confirmado via Portal (${stage.deliverableName || 'Prancha vigente'}).${
        comment?.trim() ? ` Comentário: "${comment.trim()}".` : ''
      } Próxima etapa técnica liberada.`,
      ipAddress,
    });

    return log;
  } catch (error) {
    console.error('Erro ao registrar aprovação formal:', error);
    throw new Error('Falha ao registrar aprovação formal da etapa.', { cause: error });
  }
}

export async function updateLegalTrackStatusDb(
  projectId: string,
  organKey: LegalOrganKey,
  status: LegalStatus,
  actorName: string,
  ipAddress: string,
  protocolNumber?: string
) {
  try {
    const rows = await db.select().from(trilhaLegal).where(eq(trilhaLegal.projetoId, projectId));
    const target = rows.find((r) => r.organKey === organKey);
    if (!target) return null;

    await db
      .update(trilhaLegal)
      .set({
        status,
        protocolNumber: protocolNumber ?? target.protocolNumber,
      })
      .where(eq(trilhaLegal.id, target.id));

    await addAuditLogDb(projectId, {
      actor: actorName,
      actorRole: 'Arquiteto',
      category: 'Órgão Público',
      action: `${target.organName}: ${status}`,
      details: protocolNumber
        ? `Protocolo vinculado: ${protocolNumber}.`
        : 'Status da trilha legal atualizado no workspace.',
      ipAddress,
    });
    return true;
  } catch (error) {
    console.error('Erro ao atualizar trilha legal:', error);
    throw new Error('Falha ao atualizar status da trilha legal.', { cause: error });
  }
}

export async function validateClientDocDb(
  projectId: string,
  docId: string,
  actorName: string,
  ipAddress: string
) {
  try {
    const rows = await db
      .select()
      .from(documentosCliente)
      .where(eq(documentosCliente.id, docId));
    const doc = rows[0];
    if (!doc || doc.projetoId !== projectId) return null;

    await db
      .update(documentosCliente)
      .set({ status: 'Validado', rejectionReason: null })
      .where(eq(documentosCliente.id, docId));

    await addAuditLogDb(projectId, {
      actor: actorName,
      actorRole: 'Arquiteto',
      category: 'Documento',
      action: `Documento validado: ${doc.title}`,
      details: `Arquivo ${doc.fileName || 'anexado'} conferido e aprovado pela equipe técnica.`,
      ipAddress,
    });
    return true;
  } catch (error) {
    console.error('Erro ao validar documento:', error);
    throw new Error('Falha ao validar documento do cliente.', { cause: error });
  }
}

export async function rejectClientDocDb(
  projectId: string,
  docId: string,
  reason: string,
  actorName: string,
  ipAddress: string
) {
  try {
    const rows = await db
      .select()
      .from(documentosCliente)
      .where(eq(documentosCliente.id, docId));
    const doc = rows[0];
    if (!doc || doc.projetoId !== projectId) return null;

    await db
      .update(documentosCliente)
      .set({ status: 'Recusado', rejectionReason: reason })
      .where(eq(documentosCliente.id, docId));

    await addAuditLogDb(projectId, {
      actor: actorName,
      actorRole: 'Arquiteto',
      category: 'Documento',
      action: `Documento recusado: ${doc.title}`,
      details: `Motivo informado ao cliente: "${reason}".`,
      ipAddress,
    });
    return true;
  } catch (error) {
    console.error('Erro ao recusar documento:', error);
    throw new Error('Falha ao registrar recusa do documento.', { cause: error });
  }
}

export async function clientUploadDocDb(
  projectId: string,
  docId: string,
  fileName: string,
  actorName: string,
  actorRole: 'Cliente' | 'Arquiteto',
  ipAddress: string
) {
  try {
    const rows = await db
      .select()
      .from(documentosCliente)
      .where(eq(documentosCliente.id, docId));
    const doc = rows[0];
    if (!doc || doc.projetoId !== projectId) return null;

    await db
      .update(documentosCliente)
      .set({
        status: 'Em Análise',
        fileName,
        uploadedAt: formatNowBr(false),
        rejectionReason: null,
      })
      .where(eq(documentosCliente.id, docId));

    await addAuditLogDb(projectId, {
      actor: actorName,
      actorRole,
      category: 'Documento',
      action: `Upload recebido: ${doc.title}`,
      details: `Arquivo ${fileName} enviado pelo Portal para validação do escritório.`,
      ipAddress,
    });
    return true;
  } catch (error) {
    console.error('Erro ao registrar upload do cliente:', error);
    throw new Error('Falha ao registrar envio do documento.', { cause: error });
  }
}

export async function uploadStudioDeliverableDb(
  projectId: string,
  payload: {
    title: string;
    category: DeliverableCategory;
    stageKey?: TechnicalStageKey;
    rrtNumber?: string;
    isFinalDossier?: boolean;
  },
  actorName: string,
  ipAddress: string
) {
  try {
    const existing = await db
      .select()
      .from(entregaveisEscritorio)
      .where(eq(entregaveisEscritorio.projetoId, projectId));

    const matching = existing.filter((d) =>
      payload.stageKey
        ? d.stageKey === payload.stageKey && d.category === payload.category
        : d.category === payload.category
    );
    const maxVersion = matching.reduce((acc, item) => Math.max(acc, item.version), 0);
    const nextVersion = maxVersion + 1;

    const cleanSlug = payload.title
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-zA-Z0-9]+/g, '_')
      .replace(/^_|_$/g, '');
    const fileName = `${cleanSlug}_v${nextVersion}.pdf`;

    await db.insert(entregaveisEscritorio).values({
      id: `del-${Date.now()}`,
      projetoId: projectId,
      title: payload.title,
      category: payload.category,
      stageKey: payload.stageKey ?? null,
      version: nextVersion,
      fileName,
      rrtNumber: payload.rrtNumber ?? null,
      uploadedAt: formatNowBr(false),
      author: actorName,
      isFinalDossier: payload.isFinalDossier ?? payload.category !== 'Prancha Técnica',
    });

    if (payload.stageKey) {
      const stages = await db
        .select()
        .from(etapasTecnicas)
        .where(eq(etapasTecnicas.projetoId, projectId));
      const targetStage = stages.find((s) => s.key === payload.stageKey);
      if (targetStage) {
        await db
          .update(etapasTecnicas)
          .set({
            version: nextVersion,
            deliverableName: fileName,
            updatedAt: formatDateOnlyBr(),
          })
          .where(eq(etapasTecnicas.id, targetStage.id));
      }
    }

    await addAuditLogDb(projectId, {
      actor: actorName,
      actorRole: 'Arquiteto',
      category: 'Documento',
      action: `Upload de ${payload.category} (v${nextVersion})`,
      details: `Arquivo ${fileName} versionado no Cofre do Escritório.`,
      ipAddress,
    });
    return true;
  } catch (error) {
    console.error('Erro ao subir nova versão:', error);
    throw new Error('Falha ao registrar nova versão no Cofre.', { cause: error });
  }
}

export async function addProtocolDb(
  projectId: string,
  payload: { organ: string; protocolNumber: string; status: OrganProtocol['status'] },
  actorName: string,
  ipAddress: string
) {
  try {
    await db.insert(protocolosOrgaos).values({
      id: `prot-${Date.now()}`,
      projetoId: projectId,
      organ: payload.organ,
      protocolNumber: payload.protocolNumber,
      submittedAt: formatDateOnlyBr(),
      daysElapsed: 0,
      status: payload.status,
    });

    await addAuditLogDb(projectId, {
      actor: actorName,
      actorRole: 'Arquiteto',
      category: 'Órgão Público',
      action: `Novo protocolo: ${payload.organ}`,
      details: `Número ${payload.protocolNumber} registrado com status "${payload.status}".`,
      ipAddress,
    });
    return true;
  } catch (error) {
    console.error('Erro ao registrar protocolo:', error);
    throw new Error('Falha ao salvar protocolo.', { cause: error });
  }
}

export async function updateProtocolStatusDb(
  projectId: string,
  protocolId: string,
  status: OrganProtocol['status'],
  actorName: string,
  ipAddress: string
) {
  try {
    const rows = await db
      .select()
      .from(protocolosOrgaos)
      .where(eq(protocolosOrgaos.id, protocolId));
    const prot = rows[0];
    if (!prot || prot.projetoId !== projectId) return null;

    await db
      .update(protocolosOrgaos)
      .set({ status })
      .where(eq(protocolosOrgaos.id, protocolId));

    await addAuditLogDb(projectId, {
      actor: actorName,
      actorRole: 'Arquiteto',
      category: 'Órgão Público',
      action: `Protocolo ${prot.protocolNumber} atualizado para ${status}`,
      details: `Órgão: ${prot.organ}.`,
      ipAddress,
    });
    return true;
  } catch (error) {
    console.error('Erro ao atualizar protocolo:', error);
    throw new Error('Falha ao atualizar status do protocolo.', { cause: error });
  }
}

export async function addComuniqueSeDb(
  projectId: string,
  payload: {
    organ: string;
    description: string;
    deadlineDays: number;
    requiresClientAction: boolean;
  },
  actorName: string,
  ipAddress: string
) {
  try {
    await db.insert(exigenciasComuniqueSe).values({
      id: `com-${Date.now()}`,
      projetoId: projectId,
      organ: payload.organ,
      description: payload.description,
      deadlineDays: payload.deadlineDays,
      requiresClientAction: payload.requiresClientAction,
      status: 'Ativo',
      createdAt: formatDateOnlyBr(),
    });

    await addAuditLogDb(projectId, {
      actor: actorName,
      actorRole: 'Arquiteto',
      category: 'Órgão Público',
      action: `Nova exigência (Comunique-se) — ${payload.organ}`,
      details: `Prazo fatal de ${payload.deadlineDays} dias. ${
        payload.requiresClientAction ? 'Exige ação do cliente.' : 'Tratativa interna técnica.'
      }`,
      ipAddress,
    });
    return true;
  } catch (error) {
    console.error('Erro ao criar Comunique-se:', error);
    throw new Error('Falha ao registrar exigência (Comunique-se).', { cause: error });
  }
}

export async function resolveComuniqueSeDb(
  projectId: string,
  comuniqueId: string,
  actorName: string,
  ipAddress: string
) {
  try {
    const rows = await db
      .select()
      .from(exigenciasComuniqueSe)
      .where(eq(exigenciasComuniqueSe.id, comuniqueId));
    const target = rows[0];
    if (!target || target.projetoId !== projectId) return null;

    await db
      .update(exigenciasComuniqueSe)
      .set({ status: 'Respondido', respondedAt: formatDateOnlyBr() })
      .where(eq(exigenciasComuniqueSe.id, comuniqueId));

    await addAuditLogDb(projectId, {
      actor: actorName,
      actorRole: 'Arquiteto',
      category: 'Órgão Público',
      action: `Comunique-se respondido — ${target.organ}`,
      details: `Atendimento protocolado para exigência "${target.description.slice(0, 72)}...".`,
      ipAddress,
    });
    return true;
  } catch (error) {
    console.error('Erro ao responder Comunique-se:', error);
    throw new Error('Falha ao marcar exigência como respondida.', { cause: error });
  }
}
