import React, { useState } from 'react';
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  Clock,
  ExternalLink,
  Eye,
  FilePlus2,
  FileText,
  History,
  Layers,
  Mail,
  Pencil,
  Plus,
  Send,
  ShieldCheck,
  Upload,
  X,
  XCircle,
} from 'lucide-react';
import { useStudio, WorkspaceSubTab } from '../../context/StudioContext';
import {
  AuditCategory,
  DeliverableCategory,
  LegalStatus,
  OrganProtocol,
  Project,
  TechnicalStageKey,
} from '../../types/aec';
import { StatusBadge } from '../StatusBadge';
import { BlueprintPreviewModal } from '../BlueprintPreviewModal';

interface ProjectWorkspaceProps {
  project: Project;
}

const LEGAL_STATUS_OPTIONS: LegalStatus[] = [
  'Não Aplicável',
  'Pendente',
  'Em Análise',
  'Em Análise na Prefeitura',
  'Comunique-se',
  'Aprovado',
  'Alvará Emitido',
];

const PROTOCOL_STATUS_OPTIONS: OrganProtocol['status'][] = [
  'Em Análise',
  'Comunique-se',
  'Deferido',
  'Alvará Emitido',
];

export const ProjectWorkspace: React.FC<ProjectWorkspaceProps> = ({ project }) => {
  const {
    workspaceSubTab,
    setWorkspaceSubTab,
    setActiveView,
    setActiveProjectId,
    updateProjectClientEmail,
    requestStageApproval,
    updateTechnicalStageStatus,
    updateLegalTrackStatus,
    validateClientDoc,
    rejectClientDoc,
    uploadStudioDeliverable,
    addProtocol,
    updateProtocolStatus,
    addComuniqueSe,
    resolveComuniqueSe,
  } = useStudio();

  // Client portal access email editing state
  const [editingClientEmail, setEditingClientEmail] = useState(false);
  const [clientEmailInput, setClientEmailInput] = useState(project.clientEmail);
  const [savingClientEmail, setSavingClientEmail] = useState(false);

  // Rejection modal state
  const [rejectDocId, setRejectDocId] = useState<string | null>(null);
  const [rejectReason, setRejectReason] = useState('');

  // Studio upload modal state
  const [showUploadModal, setShowUploadModal] = useState(false);
  const [uploadTitle, setUploadTitle] = useState('Revisão de Prancha Legal');
  const [uploadCategory, setUploadCategory] = useState<DeliverableCategory>('Prancha Técnica');
  const [uploadStageKey, setUploadStageKey] = useState<TechnicalStageKey>('estudo_preliminar');
  const [uploadRrtNumber, setUploadRrtNumber] = useState('');
  const [uploadFinalDossier, setUploadFinalDossier] = useState(false);

  // New Protocol modal state
  const [showProtocolModal, setShowProtocolModal] = useState(false);
  const [protOrgan, setProtOrgan] = useState('Prefeitura Municipal (SMUL)');
  const [protNumber, setProtNumber] = useState('');
  const [protStatus, setProtStatus] = useState<OrganProtocol['status']>('Em Análise');

  // New Comunique-se modal state
  const [showComuniqueModal, setShowComuniqueModal] = useState(false);
  const [comOrgan, setComOrgan] = useState('Prefeitura Municipal');
  const [comDesc, setComDesc] = useState('');
  const [comDeadline, setComDeadline] = useState('10');
  const [comRequiresClient, setComRequiresClient] = useState(false);

  // Audit filter
  const [auditFilter, setAuditFilter] = useState<'Todos' | AuditCategory>('Todos');

  // Preview Modal
  const [previewDoc, setPreviewDoc] = useState<{
    title: string;
    fileName: string;
    version: string;
    rrt: string;
  } | null>(null);

  const totalDays =
    project.responsibilityDays.office +
    project.responsibilityDays.client +
    project.responsibilityDays.publicOrgan;

  const pctOffice = totalDays > 0 ? (project.responsibilityDays.office / totalDays) * 100 : 0;
  const pctClient = totalDays > 0 ? (project.responsibilityDays.client / totalDays) * 100 : 0;
  const pctOrgan = totalDays > 0 ? (project.responsibilityDays.publicOrgan / totalDays) * 100 : 0;

  const activeComuniqueCount = project.comuniqueSes.filter((c) => c.status === 'Ativo').length;
  const pendingClientDocsCount = project.clientDocuments.filter(
    (d) => d.status === 'Em Análise'
  ).length;

  const subTabs: { id: WorkspaceSubTab; label: string; count?: number }[] = [
    { id: 'trilhas', label: 'Trilhas & Etapas' },
    { id: 'cofre', label: 'Cofre de Documentos', count: pendingClientDocsCount || undefined },
    { id: 'protocolos', label: 'Protocolos & Comunique-se', count: activeComuniqueCount || undefined },
    { id: 'historico', label: 'Histórico Jurídico' },
  ];

  const handleOpenClientPortal = () => {
    setActiveProjectId(project.id);
    setActiveView('cliente');
  };

  const handleConfirmReject = (e: React.FormEvent) => {
    e.preventDefault();
    if (!rejectDocId || !rejectReason.trim()) return;
    rejectClientDoc(project.id, rejectDocId, rejectReason.trim());
    setRejectDocId(null);
    setRejectReason('');
  };

  const handleConfirmUpload = (e: React.FormEvent) => {
    e.preventDefault();
    if (!uploadTitle.trim()) return;
    uploadStudioDeliverable(project.id, {
      title: uploadTitle.trim(),
      category: uploadCategory,
      stageKey: uploadCategory === 'Prancha Técnica' ? uploadStageKey : undefined,
      rrtNumber: uploadCategory === 'RRT / CAU' ? uploadRrtNumber.trim() || '14990122' : undefined,
      isFinalDossier: uploadFinalDossier,
    });
    setShowUploadModal(false);
    setUploadRrtNumber('');
  };

  const handleCreateProtocol = (e: React.FormEvent) => {
    e.preventDefault();
    if (!protOrgan.trim() || !protNumber.trim()) return;
    addProtocol(project.id, {
      organ: protOrgan.trim(),
      protocolNumber: protNumber.trim(),
      status: protStatus,
    });
    setShowProtocolModal(false);
    setProtNumber('');
  };

  const handleCreateComunique = (e: React.FormEvent) => {
    e.preventDefault();
    if (!comOrgan.trim() || !comDesc.trim()) return;
    addComuniqueSe(project.id, {
      organ: comOrgan.trim(),
      description: comDesc.trim(),
      deadlineDays: Math.max(1, Number(comDeadline) || 10),
      requiresClientAction: comRequiresClient,
    });
    setShowComuniqueModal(false);
    setComDesc('');
    setComDeadline('10');
    setComRequiresClient(false);
  };

  const filteredAudit =
    auditFilter === 'Todos'
      ? project.auditLog
      : project.auditLog.filter((item) => item.category === auditFilter);

  return (
    <div className="space-y-6">
      {/* Workspace Header */}
      <div className="rounded-xl border border-[#E4E4E7] bg-white p-6">
        <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2 text-xs text-[#52525B]">
              <span>{project.typology}</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono tabular-nums text-[#18181B]">{project.areaM2} m²</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono text-[#1F4E43]">{project.rrtPrincipal}</span>
            </div>

            <h1 className="font-editorial text-2xl sm:text-3xl text-[#18181B] mt-1">
              {project.name}
            </h1>

            <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs sm:text-sm text-[#52525B]">
              <span>
                Cliente: <strong className="text-[#18181B] font-medium">{project.clientName}</strong>
              </span>
              <span aria-hidden="true">·</span>
              <span>{project.address}</span>
              <span aria-hidden="true">·</span>
              <span>
                IPTU: <span className="font-mono text-[#18181B]">{project.iptuNumber}</span>
              </span>
            </div>

            <div className="mt-2.5 flex flex-wrap items-center gap-2 text-xs">
              <Mail className="w-3.5 h-3.5 text-[#1F4E43] shrink-0" aria-hidden="true" />
              <span className="text-[#52525B]">Acesso Portal:</span>
              {!editingClientEmail ? (
                <>
                  <span className="font-mono text-[#18181B] font-medium">{project.clientEmail}</span>
                  <button
                    type="button"
                    onClick={() => {
                      setClientEmailInput(project.clientEmail);
                      setEditingClientEmail(true);
                    }}
                    className="inline-flex items-center gap-1 rounded-md border border-[#E4E4E7] bg-[#F8F7F4] px-2 py-0.5 text-[11px] font-medium text-[#18181B] hover:bg-zinc-200/60 cursor-pointer"
                  >
                    <Pencil className="w-3 h-3" />
                    Alterar e-mail de acesso
                  </button>
                </>
              ) : (
                <form
                  onSubmit={async (e) => {
                    e.preventDefault();
                    const trimmed = clientEmailInput.trim().toLowerCase();
                    if (!trimmed || !trimmed.includes('@')) return;
                    setSavingClientEmail(true);
                    try {
                      await updateProjectClientEmail(project.id, trimmed);
                      setEditingClientEmail(false);
                    } finally {
                      setSavingClientEmail(false);
                    }
                  }}
                  className="inline-flex flex-wrap items-center gap-2"
                >
                  <input
                    type="email"
                    required
                    aria-label="E-mail de acesso do cliente ao Portal"
                    value={clientEmailInput}
                    onChange={(e) => setClientEmailInput(e.target.value)}
                    className="rounded-lg border border-[#E4E4E7] bg-white px-2.5 py-1 text-xs font-mono text-[#18181B] focus:outline-none focus:border-[#1F4E43]"
                  />
                  <button
                    type="submit"
                    disabled={savingClientEmail}
                    className="rounded-lg bg-[#1F4E43] px-2.5 py-1 text-[11px] font-medium text-white hover:bg-[#173C33] disabled:opacity-60 cursor-pointer"
                  >
                    {savingClientEmail ? 'Salvando...' : 'Salvar Vínculo'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setEditingClientEmail(false)}
                    className="rounded-lg border border-[#E4E4E7] bg-white px-2.5 py-1 text-[11px] font-medium text-[#52525B] hover:text-[#18181B] cursor-pointer"
                  >
                    Cancelar
                  </button>
                </form>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleOpenClientPortal}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#E4E4E7] bg-[#F8F7F4] px-3.5 py-2 text-xs font-medium text-[#18181B] hover:bg-zinc-200/60 transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <ExternalLink className="w-3.5 h-3.5 text-[#1F4E43]" />
              Ver no Portal do Cliente
            </button>
          </div>
        </div>

        {/* Responsibility Time Indicator */}
        <div className="mt-6 pt-5 border-t border-[#E4E4E7]">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-2.5">
            <span className="text-xs font-medium text-[#18181B]">
              Indicador de Tempo por Responsável
            </span>
            <div className="flex flex-wrap items-center gap-3 text-xs font-mono tabular-nums">
              <span className="font-semibold text-[#18181B]">Total: {totalDays} dias</span>
              <span className="text-[#1F4E43]">Escritório: {project.responsibilityDays.office}d</span>
              <span className="text-amber-700">Cliente: {project.responsibilityDays.client}d</span>
              <span className="text-indigo-700">
                Órgão Público: {project.responsibilityDays.publicOrgan}d
              </span>
            </div>
          </div>
          <div className="h-2.5 w-full rounded-full bg-zinc-100 overflow-hidden flex">
            <div
              style={{ width: `${pctOffice}%` }}
              className="bg-[#1F4E43] h-full"
              title={`Escritório: ${project.responsibilityDays.office} dias`}
            />
            <div
              style={{ width: `${pctClient}%` }}
              className="bg-amber-500 h-full"
              title={`Cliente: ${project.responsibilityDays.client} dias`}
            />
            <div
              style={{ width: `${pctOrgan}%` }}
              className="bg-indigo-600 h-full"
              title={`Órgão Público: ${project.responsibilityDays.publicOrgan} dias`}
            />
          </div>
        </div>

        {/* Workspace Sub-Navigation Tabs */}
        <div className="mt-6 flex items-center gap-1 overflow-x-auto border-t border-[#E4E4E7] pt-4">
          {subTabs.map((tab) => {
            const active = workspaceSubTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setWorkspaceSubTab(tab.id)}
                className={`inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-xs sm:text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'bg-[#18181B] text-white'
                    : 'text-[#52525B] hover:text-[#18181B] hover:bg-zinc-100'
                }`}
              >
                <span>{tab.label}</span>
                {tab.count !== undefined && (
                  <span
                    className={`font-mono text-[11px] px-1.5 py-0.2 rounded tabular-nums ${
                      active ? 'bg-white/20 text-white' : 'bg-amber-100 text-amber-800'
                    }`}
                  >
                    {tab.count}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* ABA 1: TRILHAS & ETAPAS (DUAL-TRACK) */}
      {workspaceSubTab === 'trilhas' && (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
          {/* Trilha Técnica */}
          <div className="xl:col-span-7 rounded-xl border border-[#E4E4E7] bg-white p-6">
            <div className="flex items-center justify-between gap-4 pb-4 border-b border-[#E4E4E7]">
              <div>
                <h2 className="text-base font-semibold text-[#18181B] flex items-center gap-2">
                  <Layers className="w-4 h-4 text-[#1F4E43]" />
                  Trilha Técnica de Arquitetura
                </h2>
                <p className="text-xs text-[#52525B] mt-0.5">
                  Evolução sequencial das pranchas com aprovação formal do cliente.
                </p>
              </div>
              <span className="font-mono text-xs text-[#52525B] tabular-nums">
                {project.technicalStages.filter((s) => s.status === 'Aprovada').length}/
                {project.technicalStages.length} aprovadas
              </span>
            </div>

            <div className="divide-y divide-zinc-100 mt-2">
              {project.technicalStages.map((stage, index) => (
                <div key={stage.key} className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-xs text-[#52525B] tabular-nums">
                        0{index + 1}.
                      </span>
                      <span className="text-sm font-semibold text-[#18181B]">{stage.label}</span>
                      <StatusBadge status={stage.status} compact />
                      {stage.version > 0 && (
                        <span className="font-mono text-[11px] text-[#52525B] tabular-nums">
                          v{stage.version}
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-[#52525B] mt-1">{stage.description}</p>
                    <div className="flex flex-wrap items-center gap-3 mt-1.5 text-[11px] text-[#52525B] font-mono">
                      <span>Atualizado: {stage.updatedAt}</span>
                      {stage.deliverableName && <span>· {stage.deliverableName}</span>}
                      {stage.approvedAt && (
                        <span className="text-emerald-700">· Aprovado em {stage.approvedAt}</span>
                      )}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    {stage.status === 'Não Iniciada' && (
                      <button
                        type="button"
                        onClick={() =>
                          updateTechnicalStageStatus(project.id, stage.key, 'Em Andamento')
                        }
                        className="rounded-lg border border-[#E4E4E7] bg-white px-3 py-1.5 text-xs font-medium text-[#18181B] hover:bg-zinc-50 cursor-pointer whitespace-nowrap"
                      >
                        Iniciar Etapa
                      </button>
                    )}

                    {(stage.status === 'Em Andamento' || stage.status === 'Não Iniciada') && (
                      <button
                        type="button"
                        onClick={() => requestStageApproval(project.id, stage.key)}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-[#1F4E43] px-3 py-1.5 text-xs font-medium text-white hover:bg-[#173C33] transition-colors cursor-pointer whitespace-nowrap"
                      >
                        <Send className="w-3 h-3" />
                        Solicitar Aprovação do Cliente
                      </button>
                    )}

                    {stage.status === 'Aguardando Aprovação' && (
                      <span className="text-xs text-amber-800 font-medium">
                        Disponível no Portal do Cliente
                      </span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Trilha Legal */}
          <div className="xl:col-span-5 rounded-xl border border-[#E4E4E7] bg-white p-6">
            <div className="pb-4 border-b border-[#E4E4E7]">
              <h2 className="text-base font-semibold text-[#18181B] flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-[#1F4E43]" />
                Trilha Legal & Órgãos Públicos
              </h2>
              <p className="text-xs text-[#52525B] mt-0.5">
                Aprovações paralelas em Condomínio, Prefeitura, Bombeiros e VISA.
              </p>
            </div>

            <div className="space-y-3 mt-4">
              {project.legalTracks.map((organ) => (
                <div
                  key={organ.organKey}
                  className="rounded-xl border border-[#E4E4E7] bg-[#F8F7F4] p-4"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="text-sm font-semibold text-[#18181B]">{organ.organName}</p>
                      <p className="text-xs text-[#52525B]">{organ.scopeLabel}</p>
                    </div>
                    <StatusBadge status={organ.status} compact />
                  </div>

                  {(organ.protocolNumber || organ.notes) && (
                    <div className="mt-2.5 text-xs text-[#52525B] space-y-1">
                      {organ.protocolNumber && (
                        <p className="font-mono text-[#18181B]">
                          Protocolo: {organ.protocolNumber}{' '}
                          {organ.daysElapsed !== undefined && (
                            <span className="text-[#52525B]">({organ.daysElapsed}d)</span>
                          )}
                        </p>
                      )}
                      {organ.notes && <p>{organ.notes}</p>}
                    </div>
                  )}

                  <div className="mt-3 pt-3 border-t border-zinc-200/80 flex items-center justify-between gap-2">
                    <label
                      htmlFor={`legal-status-${organ.organKey}`}
                      className="text-[11px] text-[#52525B]"
                    >
                      Atualizar situação:
                    </label>
                    <select
                      id={`legal-status-${organ.organKey}`}
                      value={organ.status}
                      onChange={(e) =>
                        updateLegalTrackStatus(
                          project.id,
                          organ.organKey,
                          e.target.value as LegalStatus
                        )
                      }
                      className="rounded-lg border border-[#E4E4E7] bg-white px-2.5 py-1 text-xs font-medium text-[#18181B] focus:outline-none focus:border-[#1F4E43] cursor-pointer"
                    >
                      {LEGAL_STATUS_OPTIONS.map((opt) => (
                        <option key={opt} value={opt}>
                          {opt}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ABA 2: COFRE DE DOCUMENTOS (VERSIONADO) */}
      {workspaceSubTab === 'cofre' && (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
          {/* Entrada (Cliente) */}
          <div className="xl:col-span-6 rounded-xl border border-[#E4E4E7] bg-white p-6">
            <div className="pb-4 border-b border-[#E4E4E7]">
              <h2 className="text-base font-semibold text-[#18181B]">
                Documentos de Entrada (Cliente)
              </h2>
              <p className="text-xs text-[#52525B] mt-0.5">
                Valide os arquivos enviados pelo cliente ou recuse indicando correção necessária.
              </p>
            </div>

            <div className="divide-y divide-zinc-100 mt-2">
              {project.clientDocuments.map((doc) => (
                <div key={doc.id} className="py-4 space-y-2.5">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="text-sm font-semibold text-[#18181B]">{doc.title}</p>
                      <p className="text-xs text-[#52525B] mt-0.5">{doc.helperText}</p>
                    </div>
                    <StatusBadge status={doc.status} compact />
                  </div>

                  {doc.fileName && (
                    <div className="flex flex-wrap items-center gap-2 text-xs font-mono text-[#18181B] bg-[#F8F7F4] rounded-lg px-3 py-2 border border-[#E4E4E7]">
                      <FileText className="w-3.5 h-3.5 text-[#1F4E43]" />
                      <span>{doc.fileName}</span>
                      {doc.uploadedAt && (
                        <span className="text-[#52525B]">· enviado em {doc.uploadedAt}</span>
                      )}
                    </div>
                  )}

                  {doc.rejectionReason && (
                    <p className="text-xs text-rose-800 bg-rose-50 border border-rose-200 rounded-lg px-3 py-2">
                      Motivo da recusa: {doc.rejectionReason}
                    </p>
                  )}

                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    {doc.status !== 'Validado' && (
                      <button
                        type="button"
                        onClick={() => validateClientDoc(project.id, doc.id)}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-700 px-3 py-1.5 text-xs font-medium text-white hover:bg-emerald-800 cursor-pointer whitespace-nowrap"
                      >
                        <Check className="w-3.5 h-3.5" />
                        Validar
                      </button>
                    )}

                    {doc.status !== 'Recusado' && (
                      <button
                        type="button"
                        onClick={() => {
                          setRejectDocId(doc.id);
                          setRejectReason('');
                        }}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-rose-200 bg-white px-3 py-1.5 text-xs font-medium text-rose-700 hover:bg-rose-50 cursor-pointer whitespace-nowrap"
                      >
                        <XCircle className="w-3.5 h-3.5" />
                        Recusar (com motivo)
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Saída (Escritório) */}
          <div className="xl:col-span-6 rounded-xl border border-[#E4E4E7] bg-white p-6">
            <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[#E4E4E7]">
              <div>
                <h2 className="text-base font-semibold text-[#18181B]">
                  Documentos de Saída (Escritório)
                </h2>
                <p className="text-xs text-[#52525B] mt-0.5">
                  Versionamento automático de Pranchas, RRTs CAU e Alvarás emitidos.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowUploadModal(true)}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#1F4E43] px-3.5 py-2 text-xs font-medium text-white hover:bg-[#173C33] cursor-pointer whitespace-nowrap shrink-0"
              >
                <Upload className="w-3.5 h-3.5" />
                Subir Nova Versão
              </button>
            </div>

            <div className="divide-y divide-zinc-100 mt-2">
              {project.deliverables.map((del) => (
                <div key={del.id} className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-xs font-semibold px-2 py-0.5 rounded bg-zinc-100 text-[#18181B] tabular-nums">
                        v{del.version}
                      </span>
                      <span className="text-xs text-[#1F4E43] font-medium">{del.category}</span>
                      {del.isFinalDossier && (
                        <span className="text-xs text-emerald-700 font-medium">
                          · Disponível no Dossiê Final
                        </span>
                      )}
                    </div>
                    <p className="text-sm font-semibold text-[#18181B] mt-1">{del.title}</p>
                    <p className="text-xs font-mono text-[#52525B] mt-0.5 truncate">
                      {del.fileName} · {del.uploadedAt}
                    </p>
                    <p className="text-[11px] text-[#52525B] mt-0.5">{del.author}</p>
                  </div>

                  <button
                    type="button"
                    onClick={() =>
                      setPreviewDoc({
                        title: del.title,
                        fileName: del.fileName,
                        version: `v${del.version}`,
                        rrt: del.rrtNumber ? `RRT CAU nº ${del.rrtNumber}` : project.rrtPrincipal,
                      })
                    }
                    className="inline-flex items-center gap-1.5 rounded-lg border border-[#E4E4E7] bg-white px-3 py-1.5 text-xs font-medium text-[#18181B] hover:bg-zinc-50 cursor-pointer whitespace-nowrap shrink-0"
                  >
                    <Eye className="w-3.5 h-3.5" />
                    Visualizar
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ABA 3: PROTOCOLOS & COMUNIQUE-SE */}
      {workspaceSubTab === 'protocolos' && (
        <div className="space-y-6">
          {/* Protocolos */}
          <div className="rounded-xl border border-[#E4E4E7] bg-white p-6">
            <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[#E4E4E7]">
              <div>
                <h2 className="text-base font-semibold text-[#18181B]">
                  Protocolos em Órgãos e Condomínios
                </h2>
                <p className="text-xs text-[#52525B] mt-0.5">
                  Controle oficial de números de processo, datas de autuação e andamento.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowProtocolModal(true)}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#18181B] px-3.5 py-2 text-xs font-medium text-white hover:bg-zinc-800 cursor-pointer whitespace-nowrap"
              >
                <Plus className="w-3.5 h-3.5" />
                Registrar Protocolo
              </button>
            </div>

            {project.protocols.length === 0 ? (
              <div className="py-10 text-center">
                <p className="text-sm text-[#52525B]">
                  Nenhum protocolo autuado ainda para este projeto.
                </p>
                <button
                  type="button"
                  onClick={() => setShowProtocolModal(true)}
                  className="mt-3 inline-flex items-center gap-1.5 rounded-lg border border-[#E4E4E7] bg-white px-4 py-2 text-xs font-medium text-[#18181B] hover:bg-zinc-50 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Adicionar Primeiro Protocolo
                </button>
              </div>
            ) : (
              <div className="overflow-x-auto mt-3">
                <table className="w-full text-left border-collapse text-sm">
                  <thead>
                    <tr className="border-b border-[#E4E4E7] text-xs text-[#52525B]">
                      <th className="py-2.5 pr-4 font-medium">Órgão / Entidade</th>
                      <th className="py-2.5 px-4 font-medium">Nº do Protocolo</th>
                      <th className="py-2.5 px-4 font-medium">Data de Entrada</th>
                      <th className="py-2.5 px-4 font-medium text-right">Decorrido</th>
                      <th className="py-2.5 pl-4 font-medium text-right">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-zinc-100">
                    {project.protocols.map((prot) => (
                      <tr key={prot.id} className="hover:bg-zinc-50/70">
                        <td className="py-3 pr-4 font-medium text-[#18181B]">{prot.organ}</td>
                        <td className="py-3 px-4 font-mono text-xs text-[#18181B]">
                          {prot.protocolNumber}
                        </td>
                        <td className="py-3 px-4 font-mono text-xs text-[#52525B] tabular-nums">
                          {prot.submittedAt}
                        </td>
                        <td className="py-3 px-4 font-mono text-xs text-[#52525B] text-right tabular-nums">
                          {prot.daysElapsed}d
                        </td>
                        <td className="py-3 pl-4 text-right">
                          <select
                            aria-label={`Status do protocolo ${prot.protocolNumber}`}
                            value={prot.status}
                            onChange={(e) =>
                              updateProtocolStatus(
                                project.id,
                                prot.id,
                                e.target.value as OrganProtocol['status']
                              )
                            }
                            className="rounded-lg border border-[#E4E4E7] bg-white px-2.5 py-1 text-xs font-medium text-[#18181B] focus:outline-none focus:border-[#1F4E43] cursor-pointer"
                          >
                            {PROTOCOL_STATUS_OPTIONS.map((opt) => (
                              <option key={opt} value={opt}>
                                {opt}
                              </option>
                            ))}
                          </select>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {/* Exigências (Comunique-se) */}
          <div className="rounded-xl border border-[#E4E4E7] bg-white p-6">
            <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[#E4E4E7]">
              <div>
                <h2 className="text-base font-semibold text-[#18181B] flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 text-amber-600" />
                  Exigências Técnicas (Comunique-se)
                </h2>
                <p className="text-xs text-[#52525B] mt-0.5">
                  Controle de prazos fatais emitidos por Prefeitura, Bombeiros ou Vigilância Sanitária.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowComuniqueModal(true)}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#1F4E43] px-3.5 py-2 text-xs font-medium text-white hover:bg-[#173C33] cursor-pointer whitespace-nowrap"
              >
                <Plus className="w-3.5 h-3.5" />
                Nova Exigência (Comunique-se)
              </button>
            </div>

            {project.comuniqueSes.length === 0 ? (
              <div className="py-10 text-center">
                <p className="text-sm text-[#52525B]">
                  Nenhuma exigência (Comunique-se) registrada para esta obra.
                </p>
              </div>
            ) : (
              <div className="space-y-3 mt-4">
                {project.comuniqueSes.map((item) => {
                  const isActive = item.status === 'Ativo';
                  return (
                    <div
                      key={item.id}
                      className={`rounded-xl border p-4 ${
                        isActive
                          ? 'border-red-200 bg-red-50/40'
                          : 'border-[#E4E4E7] bg-[#F8F7F4]'
                      }`}
                    >
                      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                        <div className="space-y-1.5">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="text-sm font-semibold text-[#18181B]">
                              {item.organ}
                            </span>
                            <StatusBadge
                              status={
                                isActive
                                  ? `Comunique-se · Vence em ${item.deadlineDays}d`
                                  : 'Respondido'
                              }
                              toneOverride={isActive ? 'comunique' : 'aprovado'}
                              compact
                            />
                            {item.requiresClientAction && isActive && (
                              <span className="text-xs font-medium text-amber-800">
                                · Exige ação do cliente no Portal
                              </span>
                            )}
                          </div>
                          <p className="text-sm text-[#18181B] leading-relaxed">
                            {item.description}
                          </p>
                          <p className="text-xs font-mono text-[#52525B]">
                            Publicado em {item.createdAt}
                            {item.respondedAt && ` · Respondido em ${item.respondedAt}`}
                          </p>
                        </div>

                        {isActive && (
                          <button
                            type="button"
                            onClick={() => resolveComuniqueSe(project.id, item.id)}
                            className="inline-flex items-center gap-1.5 rounded-lg bg-[#18181B] px-3.5 py-2 text-xs font-medium text-white hover:bg-zinc-800 cursor-pointer whitespace-nowrap shrink-0"
                          >
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            Marcar como Respondido
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {/* ABA 4: HISTÓRICO JURÍDICO (AUDIT LOG) */}
      {workspaceSubTab === 'historico' && (
        <div className="rounded-xl border border-[#E4E4E7] bg-white p-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-[#E4E4E7]">
            <div>
              <h2 className="text-base font-semibold text-[#18181B] flex items-center gap-2">
                <History className="w-4 h-4 text-[#1F4E43]" />
                Histórico Jurídico Imutável (Audit Log)
              </h2>
              <p className="text-xs text-[#52525B] mt-0.5">
                Registro cronológico de uploads, validações, protocolos e aceites formais com IP.
              </p>
            </div>

            <div className="flex items-center gap-1 bg-[#F8F7F4] p-1 rounded-lg border border-[#E4E4E7] overflow-x-auto">
              {(['Todos', 'Aprovação Formal', 'Documento', 'Órgão Público'] as const).map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setAuditFilter(cat)}
                  className={`px-2.5 py-1 rounded-md text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                    auditFilter === cat
                      ? 'bg-white text-[#18181B] shadow-sm'
                      : 'text-[#52525B] hover:text-[#18181B]'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
          </div>

          <div className="mt-5 space-y-3">
            {filteredAudit.map((entry) => (
              <div
                key={entry.id}
                className="rounded-xl border border-[#E4E4E7] bg-[#F8F7F4] p-4 flex flex-col sm:flex-row sm:items-start justify-between gap-3"
              >
                <div>
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span className="font-mono font-medium text-[#18181B] tabular-nums">
                      {entry.timestamp}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="font-medium text-[#1F4E43]">{entry.category}</span>
                    <span aria-hidden="true">·</span>
                    <span className="text-[#52525B]">
                      {entry.actor} ({entry.actorRole})
                    </span>
                  </div>
                  <p className="text-sm font-semibold text-[#18181B] mt-1">{entry.action}</p>
                  <p className="text-xs text-[#52525B] mt-0.5 leading-relaxed">{entry.details}</p>
                </div>

                <span className="font-mono text-[11px] text-[#52525B] whitespace-nowrap shrink-0">
                  IP {entry.ipAddress}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Modal: Recusar Documento do Cliente */}
      {rejectDocId && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-zinc-950/60 p-4"
          role="dialog"
          aria-modal="true"
        >
          <form
            onSubmit={handleConfirmReject}
            className="w-full max-w-md rounded-xl border border-[#E4E4E7] bg-white p-6 shadow-xl space-y-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-semibold text-[#18181B]">
                Recusar Documento do Cliente
              </h3>
              <button
                type="button"
                onClick={() => setRejectDocId(null)}
                className="text-zinc-400 hover:text-zinc-700 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div>
              <label htmlFor="reject-reason" className="block text-xs font-medium text-[#52525B] mb-1.5">
                Informe o motivo da recusa (ficará visível no Portal do Cliente) *
              </label>
              <textarea
                id="reject-reason"
                rows={3}
                required
                value={rejectReason}
                onChange={(e) => setRejectReason(e.target.value)}
                placeholder="Ex: Matrícula emitida há mais de 30 dias. Favor solicitar certidão atualizada no cartório."
                className="w-full rounded-xl border border-[#E4E4E7] p-3 text-sm text-[#18181B] focus:outline-none focus:border-[#1F4E43]"
              />
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setRejectDocId(null)}
                className="rounded-lg border border-[#E4E4E7] px-4 py-2 text-xs font-medium text-[#18181B] cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="submit"
                className="rounded-lg bg-rose-700 px-4 py-2 text-xs font-medium text-white hover:bg-rose-800 cursor-pointer"
              >
                Confirmar Recusa de Documento
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Modal: Subir Nova Versão (Saída Escritório) */}
      {showUploadModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-zinc-950/60 p-4"
          role="dialog"
          aria-modal="true"
        >
          <form
            onSubmit={handleConfirmUpload}
            className="w-full max-w-md rounded-xl border border-[#E4E4E7] bg-white p-6 shadow-xl space-y-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-semibold text-[#18181B] flex items-center gap-2">
                <FilePlus2 className="w-4 h-4 text-[#1F4E43]" />
                Subir Nova Versão de Documento
              </h3>
              <button
                type="button"
                onClick={() => setShowUploadModal(false)}
                className="text-zinc-400 hover:text-zinc-700 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div>
              <label htmlFor="up-cat" className="block text-xs font-medium text-[#52525B] mb-1">
                Categoria
              </label>
              <select
                id="up-cat"
                value={uploadCategory}
                onChange={(e) => setUploadCategory(e.target.value as DeliverableCategory)}
                className="w-full rounded-lg border border-[#E4E4E7] px-3 py-2 text-sm text-[#18181B]"
              >
                <option value="Prancha Técnica">Prancha Técnica</option>
                <option value="RRT / CAU">RRT / CAU</option>
                <option value="Alvará / Licença">Alvará / Licença</option>
              </select>
            </div>

            {uploadCategory === 'Prancha Técnica' && (
              <div>
                <label htmlFor="up-stage" className="block text-xs font-medium text-[#52525B] mb-1">
                  Etapa Vinculada (incrementa versão automaticamente)
                </label>
                <select
                  id="up-stage"
                  value={uploadStageKey}
                  onChange={(e) => setUploadStageKey(e.target.value as TechnicalStageKey)}
                  className="w-full rounded-lg border border-[#E4E4E7] px-3 py-2 text-sm text-[#18181B]"
                >
                  {project.technicalStages.map((s) => (
                    <option key={s.key} value={s.key}>
                      {s.label} (atual v{s.version})
                    </option>
                  ))}
                </select>
              </div>
            )}

            {uploadCategory === 'RRT / CAU' && (
              <div>
                <label htmlFor="up-rrt" className="block text-xs font-medium text-[#52525B] mb-1">
                  Número do RRT CAU
                </label>
                <input
                  id="up-rrt"
                  type="text"
                  value={uploadRrtNumber}
                  onChange={(e) => setUploadRrtNumber(e.target.value)}
                  placeholder="Ex: 14998210"
                  className="w-full rounded-lg border border-[#E4E4E7] px-3 py-2 text-sm font-mono"
                />
              </div>
            )}

            <div>
              <label htmlFor="up-title" className="block text-xs font-medium text-[#52525B] mb-1">
                Título do Documento *
              </label>
              <input
                id="up-title"
                type="text"
                required
                value={uploadTitle}
                onChange={(e) => setUploadTitle(e.target.value)}
                className="w-full rounded-lg border border-[#E4E4E7] px-3 py-2 text-sm"
              />
            </div>

            <label className="flex items-center gap-2 text-xs text-[#18181B] cursor-pointer">
              <input
                type="checkbox"
                checked={uploadFinalDossier}
                onChange={(e) => setUploadFinalDossier(e.target.checked)}
                className="rounded border-zinc-300"
              />
              Disponibilizar também no Cofre Final (Dossiê da Obra) do Cliente
            </label>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowUploadModal(false)}
                className="rounded-lg border border-[#E4E4E7] px-4 py-2 text-xs font-medium text-[#18181B] cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="submit"
                className="rounded-lg bg-[#1F4E43] px-4 py-2 text-xs font-medium text-white hover:bg-[#173C33] cursor-pointer"
              >
                Registrar Nova Versão no Cofre
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Modal: Novo Protocolo */}
      {showProtocolModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-zinc-950/60 p-4"
          role="dialog"
          aria-modal="true"
        >
          <form
            onSubmit={handleCreateProtocol}
            className="w-full max-w-md rounded-xl border border-[#E4E4E7] bg-white p-6 shadow-xl space-y-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-semibold text-[#18181B]">
                Registrar Protocolo Oficial
              </h3>
              <button
                type="button"
                onClick={() => setShowProtocolModal(false)}
                className="text-zinc-400 hover:text-zinc-700 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div>
              <label htmlFor="prot-organ" className="block text-xs font-medium text-[#52525B] mb-1">
                Órgão / Condomínio *
              </label>
              <input
                id="prot-organ"
                type="text"
                required
                value={protOrgan}
                onChange={(e) => setProtOrgan(e.target.value)}
                className="w-full rounded-lg border border-[#E4E4E7] px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label htmlFor="prot-num" className="block text-xs font-medium text-[#52525B] mb-1">
                Número do Protocolo *
              </label>
              <input
                id="prot-num"
                type="text"
                required
                value={protNumber}
                onChange={(e) => setProtNumber(e.target.value)}
                placeholder="Ex: 2026.08941-7"
                className="w-full rounded-lg border border-[#E4E4E7] px-3 py-2 text-sm font-mono"
              />
            </div>

            <div>
              <label htmlFor="prot-st" className="block text-xs font-medium text-[#52525B] mb-1">
                Status Inicial
              </label>
              <select
                id="prot-st"
                value={protStatus}
                onChange={(e) => setProtStatus(e.target.value as OrganProtocol['status'])}
                className="w-full rounded-lg border border-[#E4E4E7] px-3 py-2 text-sm"
              >
                {PROTOCOL_STATUS_OPTIONS.map((opt) => (
                  <option key={opt} value={opt}>
                    {opt}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowProtocolModal(false)}
                className="rounded-lg border border-[#E4E4E7] px-4 py-2 text-xs font-medium text-[#18181B] cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="submit"
                className="rounded-lg bg-[#18181B] px-4 py-2 text-xs font-medium text-white hover:bg-zinc-800 cursor-pointer"
              >
                Registrar Protocolo no Órgão
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Modal: Nova Exigência (Comunique-se) */}
      {showComuniqueModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-zinc-950/60 p-4"
          role="dialog"
          aria-modal="true"
        >
          <form
            onSubmit={handleCreateComunique}
            className="w-full max-w-md rounded-xl border border-[#E4E4E7] bg-white p-6 shadow-xl space-y-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-semibold text-[#18181B] flex items-center gap-2">
                <Clock className="w-4 h-4 text-amber-600" />
                Adicionar Exigência (Comunique-se)
              </h3>
              <button
                type="button"
                onClick={() => setShowComuniqueModal(false)}
                className="text-zinc-400 hover:text-zinc-700 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div>
              <label htmlFor="com-organ" className="block text-xs font-medium text-[#52525B] mb-1">
                Órgão Emissor *
              </label>
              <input
                id="com-organ"
                type="text"
                required
                value={comOrgan}
                onChange={(e) => setComOrgan(e.target.value)}
                className="w-full rounded-lg border border-[#E4E4E7] px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label htmlFor="com-desc" className="block text-xs font-medium text-[#52525B] mb-1">
                Descrição da Exigência *
              </label>
              <textarea
                id="com-desc"
                rows={3}
                required
                value={comDesc}
                onChange={(e) => setComDesc(e.target.value)}
                placeholder="Ex: Apresentar ART de fundação assinada e atualizar quadro de permeabilidade."
                className="w-full rounded-lg border border-[#E4E4E7] p-3 text-sm"
              />
            </div>

            <div>
              <label htmlFor="com-days" className="block text-xs font-medium text-[#52525B] mb-1">
                Prazo fatal em dias
              </label>
              <input
                id="com-days"
                type="number"
                min={1}
                value={comDeadline}
                onChange={(e) => setComDeadline(e.target.value)}
                className="w-full rounded-lg border border-[#E4E4E7] px-3 py-2 text-sm font-mono tabular-nums"
              />
            </div>

            <label className="flex items-center gap-2 text-xs text-[#18181B] cursor-pointer">
              <input
                type="checkbox"
                checked={comRequiresClient}
                onChange={(e) => setComRequiresClient(e.target.checked)}
                className="rounded border-zinc-300"
              />
              Exige ação ou documento do cliente (exibe alerta no Portal do Cliente)
            </label>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowComuniqueModal(false)}
                className="rounded-lg border border-[#E4E4E7] px-4 py-2 text-xs font-medium text-[#18181B] cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="submit"
                className="rounded-lg bg-[#1F4E43] px-4 py-2 text-xs font-medium text-white hover:bg-[#173C33] cursor-pointer"
              >
                Registrar Exigência (Comunique-se)
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Blueprint Preview Modal */}
      {previewDoc && (
        <BlueprintPreviewModal
          isOpen
          onClose={() => setPreviewDoc(null)}
          title={previewDoc.title}
          fileName={previewDoc.fileName}
          projectName={project.name}
          clientName={project.clientName}
          areaM2={project.areaM2}
          rrtCode={previewDoc.rrt}
          versionLabel={previewDoc.version}
        />
      )}
    </div>
  );
};
