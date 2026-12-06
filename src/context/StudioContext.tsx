import React, { createContext, useContext, useState } from 'react';
import {
  AppView,
  AuditLogEntry,
  DeliverableCategory,
  Lead,
  LeadViabilityNotes,
  LegalOrganKey,
  LegalStatus,
  OrganProtocol,
  Project,
  TechnicalStageKey,
  TechnicalStageStatus,
} from '../types/aec';
import { INITIAL_LEADS, INITIAL_PROJECTS } from '../data/initialData';

export type ArchitectTab = 'dashboard' | 'leads' | 'workspace';
export type WorkspaceSubTab = 'trilhas' | 'cofre' | 'protocolos' | 'historico';

interface BriefingInput {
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
}

interface ConvertProjectOverrides {
  projectName: string;
  address: string;
  iptuNumber: string;
  matriculaNumber: string;
}

interface StudioContextValue {
  activeView: AppView;
  setActiveView: (view: AppView) => void;
  architectTab: ArchitectTab;
  setArchitectTab: (tab: ArchitectTab) => void;
  workspaceSubTab: WorkspaceSubTab;
  setWorkspaceSubTab: (tab: WorkspaceSubTab) => void;
  activeProjectId: string;
  setActiveProjectId: (id: string) => void;
  selectedLeadId: string | null;
  setSelectedLeadId: (id: string | null) => void;

  leads: Lead[];
  projects: Project[];
  toastMessage: string | null;
  showToast: (msg: string) => void;

  addLeadFromBriefing: (input: BriefingInput) => Lead;
  updateLeadViability: (leadId: string, notes: LeadViabilityNotes) => void;
  convertLeadToProject: (leadId: string, overrides?: ConvertProjectOverrides) => Project | null;

  requestStageApproval: (projectId: string, stageKey: TechnicalStageKey) => void;
  updateTechnicalStageStatus: (
    projectId: string,
    stageKey: TechnicalStageKey,
    status: TechnicalStageStatus
  ) => void;
  updateLegalTrackStatus: (
    projectId: string,
    organKey: LegalOrganKey,
    status: LegalStatus,
    protocolNumber?: string
  ) => void;

  validateClientDoc: (projectId: string, docId: string) => void;
  rejectClientDoc: (projectId: string, docId: string, reason: string) => void;
  clientUploadDoc: (projectId: string, docId: string, fileName: string) => void;

  uploadStudioDeliverable: (
    projectId: string,
    payload: {
      title: string;
      category: DeliverableCategory;
      stageKey?: TechnicalStageKey;
      rrtNumber?: string;
      isFinalDossier?: boolean;
    }
  ) => void;

  addProtocol: (
    projectId: string,
    payload: { organ: string; protocolNumber: string; status: OrganProtocol['status'] }
  ) => void;
  updateProtocolStatus: (
    projectId: string,
    protocolId: string,
    status: OrganProtocol['status']
  ) => void;

  addComuniqueSe: (
    projectId: string,
    payload: {
      organ: string;
      description: string;
      deadlineDays: number;
      requiresClientAction: boolean;
    }
  ) => void;
  resolveComuniqueSe: (projectId: string, comuniqueId: string) => void;

  approveStageFormally: (
    projectId: string,
    stageKey: TechnicalStageKey,
    comment?: string
  ) => AuditLogEntry | null;
}

const StudioContext = createContext<StudioContextValue | undefined>(undefined);

function formatNowBr(includeSeconds = true): string {
  const now = new Date();
  const dd = String(now.getDate()).padStart(2, '0');
  const mm = String(now.getMonth() + 1).padStart(2, '0');
  const yyyy = now.getFullYear();
  const hh = String(now.getHours()).padStart(2, '0');
  const min = String(now.getMinutes()).padStart(2, '0');
  const ss = String(now.getSeconds()).padStart(2, '0');
  return includeSeconds
    ? `${dd}/${mm}/${yyyy} ${hh}:${min}:${ss}`
    : `${dd}/${mm}/${yyyy} ${hh}:${min}`;
}

function formatDateOnlyBr(): string {
  const now = new Date();
  const dd = String(now.getDate()).padStart(2, '0');
  const mm = String(now.getMonth() + 1).padStart(2, '0');
  const yyyy = now.getFullYear();
  return `${dd}/${mm}/${yyyy}`;
}

export const StudioProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [activeView, setActiveView] = useState<AppView>('vitrine');
  const [architectTab, setArchitectTab] = useState<ArchitectTab>('dashboard');
  const [workspaceSubTab, setWorkspaceSubTab] = useState<WorkspaceSubTab>('trilhas');
  const [projects, setProjects] = useState<Project[]>(INITIAL_PROJECTS);
  const [leads, setLeads] = useState<Lead[]>(INITIAL_LEADS);
  const [activeProjectId, setActiveProjectId] = useState<string>(INITIAL_PROJECTS[0].id);
  const [selectedLeadId, setSelectedLeadId] = useState<string | null>(INITIAL_LEADS[0].id);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    window.setTimeout(() => {
      setToastMessage((prev) => (prev === msg ? null : prev));
    }, 3600);
  };

  const appendAudit = (
    project: Project,
    entry: Omit<AuditLogEntry, 'id' | 'timestamp'>
  ): AuditLogEntry[] => {
    const newEntry: AuditLogEntry = {
      ...entry,
      id: `log-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      timestamp: formatNowBr(true),
    };
    return [newEntry, ...project.auditLog];
  };

  const addLeadFromBriefing = (input: BriefingInput): Lead => {
    const newLead: Lead = {
      id: `lead-${Date.now()}`,
      demandType: input.demandType,
      cityNeighborhood: input.cityNeighborhood,
      propertyType: input.propertyType,
      inCondominium: input.inCondominium,
      condominiumName: input.condominiumName,
      docsInHand: input.docsInHand,
      attachedFiles: input.attachedFiles,
      estimatedAreaM2: input.estimatedAreaM2,
      investmentRange: input.investmentRange,
      clientName: input.clientName,
      clientEmail: input.clientEmail,
      clientWhatsApp: input.clientWhatsApp,
      status: 'Novo Briefing',
      createdAt: formatNowBr(false),
      viability: {
        zoning: '',
        occupancyRate: '',
        far: '',
        setbacks: '',
        summary: '',
      },
    };
    setLeads((prev) => [newLead, ...prev]);
    setSelectedLeadId(newLead.id);
    showToast(`Briefing de ${input.clientName} recebido e enviado ao Painel do Arquiteto.`);
    return newLead;
  };

  const updateLeadViability = (leadId: string, notes: LeadViabilityNotes) => {
    setLeads((prev) =>
      prev.map((lead) =>
        lead.id === leadId
          ? {
              ...lead,
              status: lead.status === 'Novo Briefing' ? 'Em Viabilidade' : lead.status,
              viability: notes,
            }
          : lead
      )
    );
    showToast('Estudo de viabilidade e zoneamento salvo.');
  };

  const convertLeadToProject = (
    leadId: string,
    overrides?: ConvertProjectOverrides
  ): Project | null => {
    const targetLead = leads.find((l) => l.id === leadId);
    if (!targetLead) return null;

    const projectId = `proj-${Date.now()}`;
    const hasMatricula = targetLead.docsInHand.includes('Matrícula do Imóvel');
    const hasIptu = targetLead.docsInHand.includes('Carnê de IPTU');
    const hasTopo = targetLead.docsInHand.includes('Levantamento Topográfico');

    const defaultProjectName =
      overrides?.projectName.trim() ||
      `${targetLead.demandType === 'Reforma Comercial' ? 'Comercial' : 'Projeto'} ${targetLead.clientName.split(' ')[0]} · ${targetLead.cityNeighborhood.split('/')[0].trim()}`;

    const isCommercial =
      targetLead.propertyType === 'Sala Comercial' ||
      targetLead.propertyType === 'Galpão' ||
      targetLead.demandType === 'Reforma Comercial';

    const rrtCode = String(14980000 + Math.floor(Math.random() * 19000));

    const newProject: Project = {
      id: projectId,
      name: defaultProjectName,
      clientName: targetLead.clientName,
      clientEmail: targetLead.clientEmail,
      clientPhone: targetLead.clientWhatsApp,
      typology: `${targetLead.demandType} · ${targetLead.propertyType}`,
      areaM2: targetLead.estimatedAreaM2 || 250,
      address: overrides?.address.trim() || `${targetLead.cityNeighborhood} (Endereço em conferência)`,
      cityNeighborhood: targetLead.cityNeighborhood,
      iptuNumber: overrides?.iptuNumber.trim() || '000.000.0000-0 (A confirmar)',
      matriculaNumber: 'Matrícula em conferência documental',
      inCondominium: targetLead.inCondominium,
      condominiumName: targetLead.condominiumName,
      rrtPrincipal: `RRT CAU nº ${rrtCode}`,
      responsibilityDays: {
        office: 2,
        client: 1,
        publicOrgan: 0,
      },
      technicalStages: [
        {
          key: 'levantamento',
          label: 'Levantamento & Briefing',
          description: 'Conferência documental, medição in loco e validação de parâmetros urbanísticos.',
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
          fileName: hasMatricula ? targetLead.attachedFiles[0] || 'Matricula_Briefing.pdf' : undefined,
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
          author: 'Arq. Beatriz Nogueira (CAU A94821-0)',
        },
      ],
      protocols: [],
      comuniqueSes: [],
      auditLog: [
        {
          id: `log-${projectId}-1`,
          timestamp: formatNowBr(true),
          actor: 'Arq. Beatriz Nogueira',
          actorRole: 'Arquiteto',
          category: 'Sistema',
          action: 'Projeto criado a partir de Briefing Inteligente',
          details: `Lead "${targetLead.clientName}" convertido em projeto ativo. Checklist técnico e documental instanciado.`,
          ipAddress: '200.148.12.44',
        },
      ],
      createdAt: formatDateOnlyBr(),
    };

    setProjects((prev) => [newProject, ...prev]);
    setLeads((prev) =>
      prev.map((l) =>
        l.id === leadId ? { ...l, status: 'Convertido', convertedProjectId: projectId } : l
      )
    );
    setActiveProjectId(projectId);
    setArchitectTab('workspace');
    setWorkspaceSubTab('trilhas');
    showToast(`Projeto "${newProject.name}" criado e disponibilizado no Portal do Cliente.`);
    return newProject;
  };

  const requestStageApproval = (projectId: string, stageKey: TechnicalStageKey) => {
    setProjects((prev) =>
      prev.map((proj) => {
        if (proj.id !== projectId) return proj;
        const target = proj.technicalStages.find((s) => s.key === stageKey);
        if (!target) return proj;
        const nextVersion = target.version === 0 ? 1 : target.version;
        const fileName =
          target.deliverableName ||
          `${target.label.replace(/\s+/g, '_')}_v${nextVersion}.pdf`;

        return {
          ...proj,
          technicalStages: proj.technicalStages.map((s) =>
            s.key === stageKey
              ? {
                  ...s,
                  status: 'Aguardando Aprovação',
                  version: nextVersion,
                  deliverableName: fileName,
                  updatedAt: formatDateOnlyBr(),
                }
              : s
          ),
          auditLog: appendAudit(proj, {
            actor: 'Arq. Beatriz Nogueira',
            actorRole: 'Arquiteto',
            category: 'Documento',
            action: `Aprovação solicitada: ${target.label} (v${nextVersion})`,
            details: `Prancha ${fileName} enviada para aceite formal do cliente no Portal.`,
            ipAddress: '200.148.12.44',
          }),
        };
      })
    );
    showToast('Solicitação de aprovação enviada ao Portal do Cliente.');
  };

  const updateTechnicalStageStatus = (
    projectId: string,
    stageKey: TechnicalStageKey,
    status: TechnicalStageStatus
  ) => {
    setProjects((prev) =>
      prev.map((proj) => {
        if (proj.id !== projectId) return proj;
        const target = proj.technicalStages.find((s) => s.key === stageKey);
        if (!target) return proj;
        return {
          ...proj,
          technicalStages: proj.technicalStages.map((s) =>
            s.key === stageKey
              ? {
                  ...s,
                  status,
                  version: s.version === 0 && status !== 'Não Iniciada' ? 1 : s.version,
                  updatedAt: formatDateOnlyBr(),
                }
              : s
          ),
          auditLog: appendAudit(proj, {
            actor: 'Arq. Beatriz Nogueira',
            actorRole: 'Arquiteto',
            category: 'Sistema',
            action: `Etapa "${target.label}" alterada para ${status}`,
            details: `Atualização operacional no Painel do Arquiteto.`,
            ipAddress: '200.148.12.44',
          }),
        };
      })
    );
    showToast(`Status da etapa atualizado para "${status}".`);
  };

  const updateLegalTrackStatus = (
    projectId: string,
    organKey: LegalOrganKey,
    status: LegalStatus,
    protocolNumber?: string
  ) => {
    setProjects((prev) =>
      prev.map((proj) => {
        if (proj.id !== projectId) return proj;
        const organ = proj.legalTracks.find((l) => l.organKey === organKey);
        if (!organ) return proj;
        return {
          ...proj,
          legalTracks: proj.legalTracks.map((l) =>
            l.organKey === organKey
              ? {
                  ...l,
                  status,
                  protocolNumber: protocolNumber ?? l.protocolNumber,
                }
              : l
          ),
          auditLog: appendAudit(proj, {
            actor: 'Arq. Rafael Alencar',
            actorRole: 'Arquiteto',
            category: 'Órgão Público',
            action: `${organ.organName}: ${status}`,
            details: protocolNumber
              ? `Protocolo vinculado: ${protocolNumber}.`
              : `Status da trilha legal atualizado no workspace.`,
            ipAddress: '200.148.12.44',
          }),
        };
      })
    );
    showToast('Status da trilha legal atualizado.');
  };

  const validateClientDoc = (projectId: string, docId: string) => {
    setProjects((prev) =>
      prev.map((proj) => {
        if (proj.id !== projectId) return proj;
        const doc = proj.clientDocuments.find((d) => d.id === docId);
        if (!doc) return proj;
        return {
          ...proj,
          clientDocuments: proj.clientDocuments.map((d) =>
            d.id === docId ? { ...d, status: 'Validado', rejectionReason: undefined } : d
          ),
          auditLog: appendAudit(proj, {
            actor: 'Arq. Beatriz Nogueira',
            actorRole: 'Arquiteto',
            category: 'Documento',
            action: `Documento validado: ${doc.title}`,
            details: `Arquivo ${doc.fileName || 'anexado'} conferido e aprovado pela equipe técnica.`,
            ipAddress: '200.148.12.44',
          }),
        };
      })
    );
    showToast('Documento validado com sucesso.');
  };

  const rejectClientDoc = (projectId: string, docId: string, reason: string) => {
    setProjects((prev) =>
      prev.map((proj) => {
        if (proj.id !== projectId) return proj;
        const doc = proj.clientDocuments.find((d) => d.id === docId);
        if (!doc) return proj;
        return {
          ...proj,
          clientDocuments: proj.clientDocuments.map((d) =>
            d.id === docId ? { ...d, status: 'Recusado', rejectionReason: reason } : d
          ),
          auditLog: appendAudit(proj, {
            actor: 'Arq. Beatriz Nogueira',
            actorRole: 'Arquiteto',
            category: 'Documento',
            action: `Documento recusado: ${doc.title}`,
            details: `Motivo informado ao cliente: "${reason}".`,
            ipAddress: '200.148.12.44',
          }),
        };
      })
    );
    showToast('Documento recusado. O cliente foi notificado no Portal.');
  };

  const clientUploadDoc = (projectId: string, docId: string, fileName: string) => {
    setProjects((prev) =>
      prev.map((proj) => {
        if (proj.id !== projectId) return proj;
        const doc = proj.clientDocuments.find((d) => d.id === docId);
        if (!doc) return proj;
        return {
          ...proj,
          clientDocuments: proj.clientDocuments.map((d) =>
            d.id === docId
              ? {
                  ...d,
                  status: 'Em Análise',
                  fileName,
                  uploadedAt: formatNowBr(false),
                  rejectionReason: undefined,
                }
              : d
          ),
          auditLog: appendAudit(proj, {
            actor: proj.clientName,
            actorRole: 'Cliente',
            category: 'Documento',
            action: `Upload recebido: ${doc.title}`,
            details: `Arquivo ${fileName} enviado pelo Portal do Cliente para validação do escritório.`,
            ipAddress: '189.104.22.87',
          }),
        };
      })
    );
    showToast(`Arquivo "${fileName}" enviado para análise do escritório.`);
  };

  const uploadStudioDeliverable = (
    projectId: string,
    payload: {
      title: string;
      category: DeliverableCategory;
      stageKey?: TechnicalStageKey;
      rrtNumber?: string;
      isFinalDossier?: boolean;
    }
  ) => {
    setProjects((prev) =>
      prev.map((proj) => {
        if (proj.id !== projectId) return proj;
        const existingVersions = proj.deliverables.filter((d) =>
          payload.stageKey
            ? d.stageKey === payload.stageKey && d.category === payload.category
            : d.category === payload.category
        );
        const maxVersion = existingVersions.reduce((acc, item) => Math.max(acc, item.version), 0);
        const nextVersion = maxVersion + 1;
        const cleanSlug = payload.title
          .normalize('NFD')
          .replace(/[\u0300-\u036f]/g, '')
          .replace(/[^a-zA-Z0-9]+/g, '_')
          .replace(/^_|_$/g, '');
        const fileName = `${cleanSlug}_v${nextVersion}.pdf`;

        const newDeliverable = {
          id: `del-${Date.now()}`,
          title: payload.title,
          category: payload.category,
          stageKey: payload.stageKey,
          version: nextVersion,
          fileName,
          rrtNumber: payload.rrtNumber,
          uploadedAt: formatNowBr(false),
          author: 'Arq. Beatriz Nogueira (CAU A94821-0)',
          isFinalDossier: payload.isFinalDossier ?? payload.category !== 'Prancha Técnica',
        };

        const updatedStages = payload.stageKey
          ? proj.technicalStages.map((s) =>
              s.key === payload.stageKey
                ? {
                    ...s,
                    version: nextVersion,
                    deliverableName: fileName,
                    updatedAt: formatDateOnlyBr(),
                  }
                : s
            )
          : proj.technicalStages;

        return {
          ...proj,
          technicalStages: updatedStages,
          deliverables: [newDeliverable, ...proj.deliverables],
          auditLog: appendAudit(proj, {
            actor: 'Arq. Beatriz Nogueira',
            actorRole: 'Arquiteto',
            category: 'Documento',
            action: `Upload de ${payload.category} (v${nextVersion})`,
            details: `Arquivo ${fileName} versionado no Cofre do Escritório.`,
            ipAddress: '200.148.12.44',
          }),
        };
      })
    );
    showToast('Nova versão registrada no Cofre de Documentos.');
  };

  const addProtocol = (
    projectId: string,
    payload: { organ: string; protocolNumber: string; status: OrganProtocol['status'] }
  ) => {
    setProjects((prev) =>
      prev.map((proj) => {
        if (proj.id !== projectId) return proj;
        const newProtocol: OrganProtocol = {
          id: `prot-${Date.now()}`,
          organ: payload.organ,
          protocolNumber: payload.protocolNumber,
          submittedAt: formatDateOnlyBr(),
          daysElapsed: 0,
          status: payload.status,
        };
        return {
          ...proj,
          protocols: [newProtocol, ...proj.protocols],
          auditLog: appendAudit(proj, {
            actor: 'Arq. Rafael Alencar',
            actorRole: 'Arquiteto',
            category: 'Órgão Público',
            action: `Novo protocolo: ${payload.organ}`,
            details: `Número ${payload.protocolNumber} registrado com status "${payload.status}".`,
            ipAddress: '200.148.12.44',
          }),
        };
      })
    );
    showToast(`Protocolo ${payload.protocolNumber} adicionado.`);
  };

  const updateProtocolStatus = (
    projectId: string,
    protocolId: string,
    status: OrganProtocol['status']
  ) => {
    setProjects((prev) =>
      prev.map((proj) => {
        if (proj.id !== projectId) return proj;
        const prot = proj.protocols.find((p) => p.id === protocolId);
        if (!prot) return proj;
        return {
          ...proj,
          protocols: proj.protocols.map((p) => (p.id === protocolId ? { ...p, status } : p)),
          auditLog: appendAudit(proj, {
            actor: 'Arq. Rafael Alencar',
            actorRole: 'Arquiteto',
            category: 'Órgão Público',
            action: `Protocolo ${prot.protocolNumber} atualizado para ${status}`,
            details: `Órgão: ${prot.organ}.`,
            ipAddress: '200.148.12.44',
          }),
        };
      })
    );
    showToast(`Protocolo atualizado para "${status}".`);
  };

  const addComuniqueSe = (
    projectId: string,
    payload: {
      organ: string;
      description: string;
      deadlineDays: number;
      requiresClientAction: boolean;
    }
  ) => {
    setProjects((prev) =>
      prev.map((proj) => {
        if (proj.id !== projectId) return proj;
        const newItem = {
          id: `com-${Date.now()}`,
          organ: payload.organ,
          description: payload.description,
          deadlineDays: payload.deadlineDays,
          requiresClientAction: payload.requiresClientAction,
          status: 'Ativo' as const,
          createdAt: formatDateOnlyBr(),
        };
        return {
          ...proj,
          comuniqueSes: [newItem, ...proj.comuniqueSes],
          auditLog: appendAudit(proj, {
            actor: 'Arq. Rafael Alencar',
            actorRole: 'Arquiteto',
            category: 'Órgão Público',
            action: `Nova exigência (Comunique-se) — ${payload.organ}`,
            details: `Prazo fatal de ${payload.deadlineDays} dias. ${
              payload.requiresClientAction ? 'Exige ação do cliente.' : 'Tratativa interna técnica.'
            }`,
            ipAddress: '200.148.12.44',
          }),
        };
      })
    );
    showToast('Exigência (Comunique-se) registrada com alerta de prazo.');
  };

  const resolveComuniqueSe = (projectId: string, comuniqueId: string) => {
    setProjects((prev) =>
      prev.map((proj) => {
        if (proj.id !== projectId) return proj;
        const target = proj.comuniqueSes.find((c) => c.id === comuniqueId);
        if (!target) return proj;
        return {
          ...proj,
          comuniqueSes: proj.comuniqueSes.map((c) =>
            c.id === comuniqueId
              ? { ...c, status: 'Respondido', respondedAt: formatDateOnlyBr() }
              : c
          ),
          auditLog: appendAudit(proj, {
            actor: 'Arq. Rafael Alencar',
            actorRole: 'Arquiteto',
            category: 'Órgão Público',
            action: `Comunique-se respondido — ${target.organ}`,
            details: `Atendimento protocolado para exigência "${target.description.slice(0, 72)}...".`,
            ipAddress: '200.148.12.44',
          }),
        };
      })
    );
    showToast('Comunique-se marcado como Respondido.');
  };

  const approveStageFormally = (
    projectId: string,
    stageKey: TechnicalStageKey,
    comment?: string
  ): AuditLogEntry | null => {
    let createdLog: AuditLogEntry | null = null;
    const nowFull = formatNowBr(true);
    const nowShort = formatNowBr(false);
    const simulatedIp = '189.104.22.87';

    setProjects((prev) =>
      prev.map((proj) => {
        if (proj.id !== projectId) return proj;
        const idx = proj.technicalStages.findIndex((s) => s.key === stageKey);
        if (idx === -1) return proj;
        const stage = proj.technicalStages[idx];

        const updatedStages = proj.technicalStages.map((s, i) => {
          if (s.key === stageKey) {
            return {
              ...s,
              status: 'Aprovada' as const,
              approvedAt: nowShort,
              clientComment: comment?.trim() || undefined,
              updatedAt: formatDateOnlyBr(),
            };
          }
          if (i === idx + 1 && s.status === 'Não Iniciada') {
            return {
              ...s,
              status: 'Em Andamento' as const,
              version: s.version === 0 ? 1 : s.version,
              updatedAt: formatDateOnlyBr(),
            };
          }
          return s;
        });

        createdLog = {
          id: `log-${Date.now()}-formal`,
          timestamp: nowFull,
          actor: proj.clientName,
          actorRole: 'Cliente',
          category: 'Aprovação Formal',
          action: `Aprovação Formal: ${stage.label} (v${stage.version || 1})`,
          details: `Aceite jurídico confirmado via Portal do Cliente (${stage.deliverableName || 'Prancha vigente'}).${
            comment?.trim() ? ` Comentário do cliente: "${comment.trim()}".` : ''
          } Próxima etapa técnica liberada automaticamente.`,
          ipAddress: simulatedIp,
        };

        return {
          ...proj,
          technicalStages: updatedStages,
          auditLog: [createdLog, ...proj.auditLog],
        };
      })
    );

    showToast('Etapa aprovada formalmente! Próxima fase liberada e registrada no Histórico Jurídico.');
    return createdLog;
  };

  return (
    <StudioContext.Provider
      value={{
        activeView,
        setActiveView,
        architectTab,
        setArchitectTab,
        workspaceSubTab,
        setWorkspaceSubTab,
        activeProjectId,
        setActiveProjectId,
        selectedLeadId,
        setSelectedLeadId,
        leads,
        projects,
        toastMessage,
        showToast,
        addLeadFromBriefing,
        updateLeadViability,
        convertLeadToProject,
        requestStageApproval,
        updateTechnicalStageStatus,
        updateLegalTrackStatus,
        validateClientDoc,
        rejectClientDoc,
        clientUploadDoc,
        uploadStudioDeliverable,
        addProtocol,
        updateProtocolStatus,
        addComuniqueSe,
        resolveComuniqueSe,
        approveStageFormally,
      }}
    >
      {children}
    </StudioContext.Provider>
  );
};

export function useStudio(): StudioContextValue {
  const ctx = useContext(StudioContext);
  if (!ctx) {
    throw new Error('useStudio deve ser usado dentro de StudioProvider');
  }
  return ctx;
}
