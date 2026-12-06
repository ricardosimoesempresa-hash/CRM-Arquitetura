export type AppView = 'vitrine' | 'arquiteto' | 'cliente';

export type UserRole = 'admin' | 'arquiteto' | 'cliente';

export interface AuthUserProfile {
  id: number;
  uid: string;
  email: string;
  nome: string;
  tipoConta: UserRole;
  aceitouLgpdEm: string | null;
}

export interface TeamMember {
  id: number;
  email: string;
  nomeCompleto: string;
  registroCau: string | null;
  perfil: 'admin' | 'arquiteto';
  ativo: boolean;
}

export type TechnicalStageKey =
  | 'levantamento'
  | 'estudo_preliminar'
  | 'anteprojeto'
  | 'projeto_legal'
  | 'executivo';

export type TechnicalStageStatus =
  | 'Não Iniciada'
  | 'Em Andamento'
  | 'Aguardando Aprovação'
  | 'Aprovada';

export interface TechnicalStage {
  key: TechnicalStageKey;
  label: string;
  description: string;
  status: TechnicalStageStatus;
  version: number;
  deliverableName?: string;
  updatedAt: string;
  approvedAt?: string;
  clientComment?: string;
}

export type LegalOrganKey = 'condominio' | 'prefeitura' | 'bombeiros' | 'visa';

export type LegalStatus =
  | 'Não Aplicável'
  | 'Pendente'
  | 'Em Análise na Prefeitura'
  | 'Em Análise'
  | 'Comunique-se'
  | 'Alvará Emitido'
  | 'Aprovado';

export interface LegalTrackItem {
  organKey: LegalOrganKey;
  organName: string;
  scopeLabel: string;
  status: LegalStatus;
  protocolNumber?: string;
  daysElapsed?: number;
  notes?: string;
}

export type ClientDocStatus = 'Pendente' | 'Em Análise' | 'Validado' | 'Recusado';

export interface ClientDocumentSlot {
  id: string;
  title: string;
  helperText: string;
  status: ClientDocStatus;
  fileName?: string;
  uploadedAt?: string;
  rejectionReason?: string;
}

export type DeliverableCategory = 'Prancha Técnica' | 'RRT / CAU' | 'Alvará / Licença';

export interface StudioDeliverable {
  id: string;
  title: string;
  category: DeliverableCategory;
  stageKey?: TechnicalStageKey;
  version: number;
  fileName: string;
  rrtNumber?: string;
  uploadedAt: string;
  author: string;
  isFinalDossier?: boolean;
}

export interface OrganProtocol {
  id: string;
  organ: string;
  protocolNumber: string;
  submittedAt: string;
  daysElapsed: number;
  status: 'Em Análise' | 'Comunique-se' | 'Deferido' | 'Alvará Emitido';
}

export interface ComuniqueSeItem {
  id: string;
  organ: string;
  description: string;
  deadlineDays: number;
  requiresClientAction: boolean;
  status: 'Ativo' | 'Respondido';
  createdAt: string;
  respondedAt?: string;
}

export type AuditCategory = 'Aprovação Formal' | 'Documento' | 'Órgão Público' | 'Sistema';

export interface AuditLogEntry {
  id: string;
  timestamp: string;
  actor: string;
  actorRole: 'Cliente' | 'Arquiteto' | 'Sistema';
  category: AuditCategory;
  action: string;
  details: string;
  ipAddress: string;
}

export interface ResponsibilityDays {
  office: number;
  client: number;
  publicOrgan: number;
}

export interface Project {
  id: string;
  name: string;
  clientName: string;
  clientEmail: string;
  clientPhone: string;
  typology: string;
  areaM2: number;
  address: string;
  cityNeighborhood: string;
  iptuNumber: string;
  matriculaNumber: string;
  inCondominium: boolean;
  condominiumName?: string;
  rrtPrincipal: string;
  responsibilityDays: ResponsibilityDays;
  technicalStages: TechnicalStage[];
  legalTracks: LegalTrackItem[];
  clientDocuments: ClientDocumentSlot[];
  deliverables: StudioDeliverable[];
  protocols: OrganProtocol[];
  comuniqueSes: ComuniqueSeItem[];
  auditLog: AuditLogEntry[];
  createdAt: string;
}

export type LeadStatus = 'Novo Briefing' | 'Em Viabilidade' | 'Convertido';

export interface LeadViabilityNotes {
  zoning: string;
  occupancyRate: string;
  far: string;
  setbacks: string;
  summary: string;
}

export interface Lead {
  id: string;
  demandType: 'Construção Nova' | 'Reforma Comercial' | 'Regularização de Obra' | 'Interiores';
  cityNeighborhood: string;
  propertyType: 'Terreno' | 'Casa' | 'Sala Comercial' | 'Galpão';
  inCondominium: boolean;
  condominiumName?: string;
  docsInHand: string[];
  attachedFiles: string[];
  estimatedAreaM2: number;
  investmentRange: string;
  clientName: string;
  clientEmail: string;
  clientWhatsApp: string;
  status: LeadStatus;
  createdAt: string;
  viability: LeadViabilityNotes;
  convertedProjectId?: string;
}

export interface PortfolioCase {
  id: string;
  title: string;
  typology: string;
  location: string;
  areaM2: number;
  approvalHighlight: string;
  approvalDays: number;
  organsApproved: string[];
  imageUrl?: string;
  zoningCode: string;
  rrtCode: string;
  summary: string;
  behindTheScenes: {
    challenge: string;
    solution: string;
    timelineBreakdown: string;
  };
}
