import {
  boolean,
  integer,
  jsonb,
  pgTable,
  serial,
  text,
  timestamp,
} from 'drizzle-orm/pg-core';

// 1. Allowlist de Arquitetos e Administradores (define quem acessa o Backoffice)
export const equipeAutorizada = pgTable('equipe_autorizada', {
  id: serial('id').primaryKey(),
  email: text('email').notNull().unique(),
  nomeCompleto: text('nome_completo').notNull(),
  registroCau: text('registro_cau'),
  perfil: text('perfil').notNull().default('arquiteto'), // 'admin' | 'arquiteto'
  ativo: boolean('ativo').notNull().default(true),
  criadoEm: timestamp('criado_em').defaultNow().notNull(),
});

// 2. Usuários autenticados via Firebase Auth
export const usuarios = pgTable('usuarios', {
  id: serial('id').primaryKey(),
  uid: text('uid').notNull().unique(),
  email: text('email').notNull().unique(),
  nome: text('nome').notNull(),
  tipoConta: text('tipo_conta').notNull().default('cliente'), // 'admin' | 'arquiteto' | 'cliente'
  aceitouLgpdEm: timestamp('aceitou_lgpd_em'),
  criadoEm: timestamp('criado_em').defaultNow().notNull(),
});

// 3. Leads e Briefings Inteligentes (captados na Visão 1)
export const leads = pgTable('leads', {
  id: text('id').primaryKey(),
  demandType: text('demand_type').notNull(),
  cityNeighborhood: text('city_neighborhood').notNull(),
  propertyType: text('property_type').notNull(),
  inCondominium: boolean('in_condominium').notNull().default(false),
  condominiumName: text('condominium_name'),
  docsInHand: jsonb('docs_in_hand').$type<string[]>().notNull().default([]),
  attachedFiles: jsonb('attached_files').$type<string[]>().notNull().default([]),
  estimatedAreaM2: integer('estimated_area_m2').notNull(),
  investmentRange: text('investment_range').notNull(),
  clientName: text('client_name').notNull(),
  clientEmail: text('client_email').notNull(),
  clientWhatsApp: text('client_whatsapp').notNull(),
  status: text('status').notNull().default('Novo Briefing'), // 'Novo Briefing' | 'Em Viabilidade' | 'Convertido'
  viability: jsonb('viability')
    .$type<{
      zoning: string;
      occupancyRate: string;
      far: string;
      setbacks: string;
      summary: string;
    }>()
    .notNull(),
  convertedProjectId: text('converted_project_id'),
  aceitouLgpd: boolean('aceitou_lgpd').notNull().default(true),
  createdAt: text('created_at').notNull(),
  criadoEm: timestamp('criado_em').defaultNow().notNull(),
});

// 4. Projetos / Obras (vinculados ao e-mail do cliente)
export const projetos = pgTable('projetos', {
  id: text('id').primaryKey(),
  name: text('name').notNull(),
  clientName: text('client_name').notNull(),
  clientEmail: text('client_email').notNull(),
  clientPhone: text('client_phone').notNull(),
  typology: text('typology').notNull(),
  areaM2: integer('area_m2').notNull(),
  address: text('address').notNull(),
  cityNeighborhood: text('city_neighborhood').notNull(),
  iptuNumber: text('iptu_number').notNull(),
  matriculaNumber: text('matricula_number').notNull(),
  inCondominium: boolean('in_condominium').notNull().default(false),
  condominiumName: text('condominium_name'),
  rrtPrincipal: text('rrt_principal').notNull(),
  officeDays: integer('office_days').notNull().default(0),
  clientDays: integer('client_days').notNull().default(0),
  publicOrganDays: integer('public_organ_days').notNull().default(0),
  createdAt: text('created_at').notNull(),
  criadoEm: timestamp('criado_em').defaultNow().notNull(),
});

// 5. Etapas da Trilha Técnica
export const etapasTecnicas = pgTable('etapas_tecnicas', {
  id: serial('id').primaryKey(),
  projetoId: text('projeto_id')
    .notNull()
    .references(() => projetos.id, { onDelete: 'cascade' }),
  ordem: integer('ordem').notNull(),
  key: text('key').notNull(),
  label: text('label').notNull(),
  description: text('description').notNull(),
  status: text('status').notNull().default('Não Iniciada'),
  version: integer('version').notNull().default(0),
  deliverableName: text('deliverable_name'),
  updatedAt: text('updated_at').notNull(),
  approvedAt: text('approved_at'),
  clientComment: text('client_comment'),
});

// 6. Trilha Legal (Órgãos e Condomínios)
export const trilhaLegal = pgTable('trilha_legal', {
  id: serial('id').primaryKey(),
  projetoId: text('projeto_id')
    .notNull()
    .references(() => projetos.id, { onDelete: 'cascade' }),
  organKey: text('organ_key').notNull(),
  organName: text('organ_name').notNull(),
  scopeLabel: text('scope_label').notNull(),
  status: text('status').notNull().default('Pendente'),
  protocolNumber: text('protocol_number'),
  daysElapsed: integer('days_elapsed'),
  notes: text('notes'),
});

// 7. Documentos de Entrada do Cliente
export const documentosCliente = pgTable('documentos_cliente', {
  id: text('id').primaryKey(),
  projetoId: text('projeto_id')
    .notNull()
    .references(() => projetos.id, { onDelete: 'cascade' }),
  title: text('title').notNull(),
  helperText: text('helper_text').notNull(),
  status: text('status').notNull().default('Pendente'),
  fileName: text('file_name'),
  uploadedAt: text('uploaded_at'),
  rejectionReason: text('rejection_reason'),
});

// 8. Entregáveis do Escritório (Pranchas, RRTs, Alvarás versionados)
export const entregaveisEscritorio = pgTable('entregaveis_escritorio', {
  id: text('id').primaryKey(),
  projetoId: text('projeto_id')
    .notNull()
    .references(() => projetos.id, { onDelete: 'cascade' }),
  title: text('title').notNull(),
  category: text('category').notNull(),
  stageKey: text('stage_key'),
  version: integer('version').notNull().default(1),
  fileName: text('file_name').notNull(),
  rrtNumber: text('rrt_number'),
  uploadedAt: text('uploaded_at').notNull(),
  author: text('author').notNull(),
  isFinalDossier: boolean('is_final_dossier').notNull().default(false),
});

// 9. Protocolos Oficiais nos Órgãos
export const protocolosOrgaos = pgTable('protocolos_orgaos', {
  id: text('id').primaryKey(),
  projetoId: text('projeto_id')
    .notNull()
    .references(() => projetos.id, { onDelete: 'cascade' }),
  organ: text('organ').notNull(),
  protocolNumber: text('protocol_number').notNull(),
  submittedAt: text('submitted_at').notNull(),
  daysElapsed: integer('days_elapsed').notNull().default(0),
  status: text('status').notNull().default('Em Análise'),
});

// 10. Exigências (Comunique-se)
export const exigenciasComuniqueSe = pgTable('exigencias_comunique_se', {
  id: text('id').primaryKey(),
  projetoId: text('projeto_id')
    .notNull()
    .references(() => projetos.id, { onDelete: 'cascade' }),
  organ: text('organ').notNull(),
  description: text('description').notNull(),
  deadlineDays: integer('deadline_days').notNull(),
  requiresClientAction: boolean('requires_client_action').notNull().default(false),
  status: text('status').notNull().default('Ativo'),
  createdAt: text('created_at').notNull(),
  respondedAt: text('responded_at'),
});

// 11. Histórico Jurídico Imutável (Audit Log)
export const historicoJuridico = pgTable('historico_juridico', {
  id: text('id').primaryKey(),
  projetoId: text('projeto_id')
    .notNull()
    .references(() => projetos.id, { onDelete: 'cascade' }),
  timestamp: text('timestamp').notNull(),
  actor: text('actor').notNull(),
  actorRole: text('actor_role').notNull(),
  category: text('category').notNull(),
  action: text('action').notNull(),
  details: text('details').notNull(),
  ipAddress: text('ip_address').notNull(),
  criadoEm: timestamp('criado_em').defaultNow().notNull(),
});
