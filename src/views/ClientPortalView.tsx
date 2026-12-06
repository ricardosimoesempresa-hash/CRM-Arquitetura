import React, { useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  Archive,
  CheckCircle2,
  Clock,
  Download,
  Eye,
  FileCheck2,
  FileText,
  Landmark,
  ShieldCheck,
  Upload,
  X,
} from 'lucide-react';
import { useStudio } from '../context/StudioContext';
import { AuditLogEntry, TechnicalStage } from '../types/aec';
import { StatusBadge } from '../components/StatusBadge';
import { BlueprintPreviewModal } from '../components/BlueprintPreviewModal';
import { InstitutionalFooter, LegalModalType } from '../components/LegalCompliance';

interface ClientPortalViewProps {
  onOpenLegalModal: (type: LegalModalType) => void;
  onReopenCookies: () => void;
}

export const ClientPortalView: React.FC<ClientPortalViewProps> = ({
  onOpenLegalModal,
  onReopenCookies,
}) => {
  const {
    currentUser,
    projects,
    activeProjectId,
    setActiveView,
    isLoadingData,
    dataError,
    clientUploadDoc,
    approveStageFormally,
  } = useStudio();

  const [commentByStage, setCommentByStage] = useState<Record<string, string>>({});
  const [confirmApprovalStage, setConfirmApprovalStage] = useState<TechnicalStage | null>(null);
  const [recentReceipt, setRecentReceipt] = useState<AuditLogEntry | null>(null);
  const [previewDoc, setPreviewDoc] = useState<{
    title: string;
    fileName: string;
    version: string;
    rrt: string;
  } | null>(null);

  if (isLoadingData && projects.length === 0) {
    return (
      <div className="min-h-screen bg-[#F8F7F4] flex items-center justify-center p-6">
        <div className="rounded-xl border border-[#E4E4E7] bg-white p-8 text-center max-w-md w-full">
          <p className="text-sm font-medium text-[#18181B]">Carregando seu Portal de Obras...</p>
          <p className="text-xs text-[#52525B] mt-1">Sincronizando dados com o servidor.</p>
        </div>
      </div>
    );
  }

  if (dataError && projects.length === 0) {
    return (
      <div className="min-h-screen bg-[#F8F7F4] flex items-center justify-center p-6">
        <div className="rounded-xl border border-red-200 bg-white p-8 text-center max-w-md w-full">
          <p className="text-sm font-semibold text-red-800">{dataError}</p>
        </div>
      </div>
    );
  }

  if (projects.length === 0) {
    return (
      <div className="min-h-screen bg-[#F8F7F4] flex flex-col justify-between">
        <div className="max-w-xl mx-auto px-4 py-16 text-center">
          <div className="rounded-xl border border-[#E4E4E7] bg-white p-8 space-y-4">
            <h1 className="font-editorial text-2xl text-[#18181B]">
              Nenhuma obra vinculada ainda
            </h1>
            <p className="text-sm text-[#52525B] leading-relaxed">
              Você entrou com o e-mail{' '}
              <strong className="font-mono text-[#18181B]">{currentUser?.email}</strong>. Ainda
              não há projetos ativos vinculados a este endereço no escritório.
            </p>
            <p className="text-xs text-[#52525B]">
              Caso você já tenha um projeto em andamento, peça ao arquiteto responsável para
              vincular este e-mail ao cadastro da sua obra.
            </p>
            <div className="pt-2">
              <button
                type="button"
                onClick={() => setActiveView('vitrine')}
                className="rounded-xl bg-[#1F4E43] px-5 py-2.5 text-xs font-medium text-white hover:bg-[#173C33] cursor-pointer"
              >
                Iniciar Novo Briefing na Vitrine
              </button>
            </div>
          </div>
        </div>
        <InstitutionalFooter
          onOpenModal={onOpenLegalModal}
          onReopenCookieBanner={onReopenCookies}
        />
      </div>
    );
  }

  const project = projects.find((p) => p.id === activeProjectId) || projects[0];

  // Progress calculation
  const approvedCount = project.technicalStages.filter((s) => s.status === 'Aprovada').length;
  const alvaraIssued = project.legalTracks.some(
    (l) => l.organKey === 'prefeitura' && l.status === 'Alvará Emitido'
  );
  const progressPercent = alvaraIssued
    ? 100
    : Math.round((approvedCount / project.technicalStages.length) * 100);

  // Action items needing client attention
  const pendingApprovalStages = project.technicalStages.filter(
    (s) => s.status === 'Aguardando Aprovação'
  );
  const pendingDocs = project.clientDocuments.filter(
    (d) => d.status === 'Pendente' || d.status === 'Recusado'
  );
  const clientActionComunique = project.comuniqueSes.filter(
    (c) => c.status === 'Ativo' && c.requiresClientAction
  );

  const totalAttentionCount =
    pendingApprovalStages.length + pendingDocs.length + clientActionComunique.length;

  // Final dossier items
  const finalDossierItems = project.deliverables.filter(
    (d) => d.isFinalDossier || d.category === 'Alvará / Licença' || d.category === 'RRT / CAU'
  );

  const totalDays =
    project.responsibilityDays.office +
    project.responsibilityDays.client +
    project.responsibilityDays.publicOrgan;

  const handleSimulateDocUpload = async (docId: string, docTitle: string) => {
    const slug = docTitle
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-zA-Z0-9]+/g, '_')
      .slice(0, 26);
    await clientUploadDoc(project.id, docId, `${slug}_Enviado.pdf`);
  };

  const handleRealFileUpload = async (
    docId: string,
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    if (file) {
      await clientUploadDoc(project.id, docId, file.name);
    }
    e.target.value = '';
  };

  const handleConfirmFormalApproval = async () => {
    if (!confirmApprovalStage) return;
    const comment = commentByStage[confirmApprovalStage.key] || '';
    const log = await approveStageFormally(project.id, confirmApprovalStage.key, comment);
    if (log) setRecentReceipt(log);
    setConfirmApprovalStage(null);
  };

  const scrollToSection = (id: string) => {
    const el = document.getElementById(id);
    if (el) el.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <div className="min-h-screen bg-[#F8F7F4] text-[#18181B]">
      {/* White-Label Client Portal Header */}
      <header className="bg-white border-b border-[#E4E4E7]">
        <div className="max-w-[1120px] mx-auto px-4 sm:px-6 py-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <p className="text-xs text-[#52525B]">
              Portal do Cliente · <span className="font-medium text-[#1F4E43]">Studio Vértice</span>
            </p>
            <h1 className="font-editorial text-2xl sm:text-3xl text-[#18181B] mt-0.5">
              {project.name}
            </h1>
            <p className="text-xs sm:text-sm text-[#52525B] mt-1">
              Olá, <strong className="text-[#18181B] font-medium">{project.clientName}</strong> ·{' '}
              {project.address}
            </p>
          </div>

          <div className="sm:text-right min-w-[210px]">
            <div className="flex sm:justify-end items-baseline gap-2">
              <span className="text-xs text-[#52525B]">Avanço geral da obra</span>
              <span className="font-mono text-lg font-semibold text-[#1F4E43] tabular-nums">
                {progressPercent}%
              </span>
            </div>
            <div className="mt-1.5 h-2 w-full rounded-full bg-zinc-100 overflow-hidden">
              <div
                style={{ width: `${progressPercent}%` }}
                className="h-full bg-[#1F4E43] transition-all duration-300"
              />
            </div>
            <p className="text-[11px] font-mono text-[#52525B] mt-1">
              {project.rrtPrincipal}
            </p>
          </div>
        </div>
      </header>

      <main className="max-w-[1120px] mx-auto px-4 sm:px-6 py-8 space-y-8">
        {/* Banner de Ação Imediata */}
        {totalAttentionCount > 0 ? (
          <section
            aria-label="Itens que precisam da sua atenção"
            className="rounded-xl border border-amber-300 bg-amber-50/70 p-5 sm:p-6"
          >
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-start gap-3">
                <AlertCircle className="w-5 h-5 text-amber-800 shrink-0 mt-0.5" />
                <div>
                  <h2 className="text-base font-semibold text-[#18181B]">
                    {totalAttentionCount}{' '}
                    {totalAttentionCount === 1
                      ? 'item precisa da sua atenção'
                      : 'itens precisam da sua atenção'}
                  </h2>
                  <p className="text-xs sm:text-sm text-[#52525B] mt-0.5">
                    Conclua as pendências abaixo para não travar o cronograma de aprovação nos órgãos
                    públicos.
                  </p>
                </div>
              </div>
            </div>

            <div className="mt-4 grid grid-cols-1 md:grid-cols-2 gap-3">
              {pendingApprovalStages.map((st) => (
                <div
                  key={st.key}
                  className="rounded-xl border border-amber-200 bg-white p-3.5 flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-amber-800">Aprovação de Etapa</p>
                    <p className="text-sm font-medium text-[#18181B] truncate">
                      {st.label} (v{st.version})
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => scrollToSection('secao-aprovacao')}
                    className="rounded-lg bg-[#1F4E43] px-3 py-1.5 text-xs font-medium text-white hover:bg-[#173C33] cursor-pointer whitespace-nowrap shrink-0"
                  >
                    Revisar e Aprovar
                  </button>
                </div>
              ))}

              {pendingDocs.map((doc) => (
                <div
                  key={doc.id}
                  className="rounded-xl border border-amber-200 bg-white p-3.5 flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-amber-800">
                      {doc.status === 'Recusado' ? 'Reenvio de Documento' : 'Documento Pendente'}
                    </p>
                    <p className="text-sm font-medium text-[#18181B] truncate">{doc.title}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => scrollToSection('secao-documentos')}
                    className="rounded-lg border border-[#E4E4E7] bg-[#F8F7F4] px-3 py-1.5 text-xs font-medium text-[#18181B] hover:bg-zinc-200/70 cursor-pointer whitespace-nowrap shrink-0"
                  >
                    Enviar PDF
                  </button>
                </div>
              ))}

              {clientActionComunique.map((com) => (
                <div
                  key={com.id}
                  className="rounded-xl border border-red-200 bg-white p-3.5 flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-red-700">
                      Exigência {com.organ} · vence em {com.deadlineDays}d
                    </p>
                    <p className="text-xs text-[#18181B] line-clamp-2 mt-0.5">{com.description}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => scrollToSection('secao-timeline')}
                    className="rounded-lg bg-red-700 px-3 py-1.5 text-xs font-medium text-white hover:bg-red-800 cursor-pointer whitespace-nowrap shrink-0"
                  >
                    Ver Detalhes
                  </button>
                </div>
              ))}
            </div>
          </section>
        ) : (
          <section className="rounded-xl border border-emerald-200 bg-emerald-50/60 p-5 flex items-center gap-3">
            <CheckCircle2 className="w-5 h-5 text-emerald-700 shrink-0" />
            <div>
              <h2 className="text-sm font-semibold text-[#18181B]">
                Tudo em dia por aqui — nenhuma ação pendente da sua parte
              </h2>
              <p className="text-xs text-[#52525B] mt-0.5">
                {alvaraIssued
                  ? 'Seu Alvará de Construção já foi emitido. Todos os documentos aprovados estão disponíveis no Cofre Final abaixo.'
                  : 'Nossa equipe técnica e os órgãos públicos estão dando andamento às próximas etapas.'}
              </p>
            </div>
          </section>
        )}

        {/* Recibo de Aceite Formal recém-registrado */}
        {recentReceipt && (
          <div className="rounded-xl border border-emerald-300 bg-white p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-start gap-3">
              <ShieldCheck className="w-5 h-5 text-[#1F4E43] shrink-0 mt-0.5" />
              <div>
                <p className="text-sm font-semibold text-[#18181B]">{recentReceipt.action}</p>
                <p className="text-xs text-[#52525B] mt-0.5">{recentReceipt.details}</p>
                <p className="text-[11px] font-mono text-[#1F4E43] mt-1">
                  Carimbo Jurídico: {recentReceipt.timestamp} · IP {recentReceipt.ipAddress}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setRecentReceipt(null)}
              className="text-xs text-[#52525B] hover:text-[#18181B] self-end sm:self-center cursor-pointer"
            >
              Fechar aviso
            </button>
          </div>
        )}

        {/* Visualizador & Aprovação Formal de Etapa */}
        {pendingApprovalStages.length > 0 && (
          <section id="secao-aprovacao" className="space-y-4">
            <div>
              <h2 className="font-editorial text-xl text-[#18181B]">
                Aprovação Formal de Etapa
              </h2>
              <p className="text-xs sm:text-sm text-[#52525B] mt-0.5">
                Revise a prancha vigente e registre seu aceite formal para liberar a próxima fase do
                projeto.
              </p>
            </div>

            {pendingApprovalStages.map((stage) => {
              const fileName =
                stage.deliverableName || `${stage.label.replace(/\s+/g, '_')}_v${stage.version}.pdf`;
              return (
                <div
                  key={stage.key}
                  className="rounded-xl border border-[#1F4E43]/40 bg-white p-6 space-y-5"
                >
                  <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <StatusBadge status="Aguardando Aprovação" compact />
                        <span className="font-mono text-xs text-[#52525B]">
                          Revisão v{stage.version || 1}
                        </span>
                      </div>
                      <h3 className="font-editorial text-xl text-[#18181B] mt-2">
                        {stage.label}
                      </h3>
                      <p className="text-sm text-[#52525B] mt-1">{stage.description}</p>
                    </div>

                    <button
                      type="button"
                      onClick={() =>
                        setPreviewDoc({
                          title: stage.label,
                          fileName,
                          version: `v${stage.version || 1}`,
                          rrt: project.rrtPrincipal,
                        })
                      }
                      className="inline-flex items-center gap-2 rounded-xl border border-[#E4E4E7] bg-[#F8F7F4] px-4 py-2.5 text-xs font-medium text-[#18181B] hover:bg-zinc-200/70 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                    >
                      <Eye className="w-4 h-4 text-[#1F4E43]" />
                      Visualizar Prancha ({fileName})
                    </button>
                  </div>

                  <div className="border-t border-[#E4E4E7] pt-4 space-y-3">
                    <div>
                      <label
                        htmlFor={`comment-${stage.key}`}
                        className="block text-xs font-medium text-[#52525B] mb-1"
                      >
                        Comentário ou observação opcional para o arquiteto
                      </label>
                      <input
                        id={`comment-${stage.key}`}
                        type="text"
                        value={commentByStage[stage.key] || ''}
                        onChange={(e) =>
                          setCommentByStage((prev) => ({ ...prev, [stage.key]: e.target.value }))
                        }
                        placeholder="Ex: Layout da suíte master e cozinha aprovados conforme apresentado."
                        className="w-full rounded-xl border border-[#E4E4E7] bg-[#F8F7F4] px-4 py-2.5 text-sm text-[#18181B] focus:outline-none focus:border-[#1F4E43]"
                      />
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <p className="text-xs text-[#52525B]">
                        Para validade documental, o aceite registra data, hora e IP no Histórico
                        Jurídico.
                      </p>
                      <button
                        type="button"
                        onClick={() => setConfirmApprovalStage(stage)}
                        className="inline-flex items-center gap-2 rounded-xl bg-[#1F4E43] px-5 py-3 text-sm font-medium text-white hover:bg-[#173C33] transition-colors cursor-pointer whitespace-nowrap"
                      >
                        <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                        Aprovar {stage.label} Formalmente
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </section>
        )}

        {/* Timeline Visual Dupla (Estilo Rastreio) */}
        <section id="secao-timeline" className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Lado A: Etapas Técnicas */}
          <div className="lg:col-span-6 rounded-xl border border-[#E4E4E7] bg-white p-6">
            <div className="pb-4 border-b border-[#E4E4E7]">
              <h2 className="font-editorial text-lg text-[#18181B]">
                Linha do Tempo do Projeto
              </h2>
              <p className="text-xs text-[#52525B] mt-0.5">
                Acompanhe cada fase criativa e técnica desenvolvida pelo escritório.
              </p>
            </div>

            <ol className="mt-5 space-y-4">
              {project.technicalStages.map((stage, idx) => {
                const isDone = stage.status === 'Aprovada';
                const isWaiting = stage.status === 'Aguardando Aprovação';
                const isRunning = stage.status === 'Em Andamento';
                return (
                  <li key={stage.key} className="flex items-start gap-3.5">
                    <span
                      className={`w-7 h-7 rounded-full border flex items-center justify-center text-xs font-mono shrink-0 mt-0.5 tabular-nums ${
                        isDone
                          ? 'border-emerald-600 bg-emerald-600 text-white'
                          : isWaiting
                          ? 'border-amber-500 bg-amber-50 text-amber-800 font-semibold'
                          : isRunning
                          ? 'border-[#1F4E43] bg-[#1F4E43] text-white'
                          : 'border-zinc-300 bg-white text-zinc-400'
                      }`}
                    >
                      {idx + 1}
                    </span>

                    <div className="flex-1 min-w-0 pb-4 border-b border-zinc-100 last:border-b-0">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="text-sm font-semibold text-[#18181B]">
                          {stage.label}
                        </span>
                        <StatusBadge status={stage.status} compact />
                      </div>
                      <p className="text-xs text-[#52525B] mt-1">{stage.description}</p>
                      {stage.approvedAt && (
                        <p className="text-[11px] font-mono text-emerald-700 mt-1">
                          Aprovada formalmente em {stage.approvedAt}
                        </p>
                      )}
                    </div>
                  </li>
                );
              })}
            </ol>
          </div>

          {/* Lado B: Rastreio nos Órgãos Públicos */}
          <div className="lg:col-span-6 rounded-xl border border-[#E4E4E7] bg-white p-6 flex flex-col justify-between">
            <div>
              <div className="pb-4 border-b border-[#E4E4E7]">
                <h2 className="font-editorial text-lg text-[#18181B] flex items-center gap-2">
                  <Landmark className="w-4 h-4 text-[#1F4E43]" />
                  Rastreio nos Órgãos Públicos
                </h2>
                <p className="text-xs text-[#52525B] mt-0.5">
                  Transparência total sobre protocolos externos e com quem está o prazo atual.
                </p>
              </div>

              <div className="mt-4 space-y-3">
                {project.legalTracks
                  .filter((l) => l.status !== 'Não Aplicável')
                  .map((organ) => (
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

                      {organ.protocolNumber && (
                        <p className="text-xs font-mono text-[#18181B] mt-2">
                          Protocolado sob nº <strong>{organ.protocolNumber}</strong>
                          {organ.daysElapsed !== undefined && (
                            <span className="text-[#52525B]">
                              {' '}
                              há {organ.daysElapsed} dias (análise externa)
                            </span>
                          )}
                        </p>
                      )}
                      {organ.notes && (
                        <p className="text-xs text-[#52525B] mt-1">{organ.notes}</p>
                      )}
                    </div>
                  ))}
              </div>

              {/* Active Comunique-se notice if any */}
              {project.comuniqueSes.some((c) => c.status === 'Ativo') && (
                <div className="mt-4 space-y-2">
                  {project.comuniqueSes
                    .filter((c) => c.status === 'Ativo')
                    .map((com) => (
                      <div
                        key={com.id}
                        className="rounded-xl border border-red-200 bg-red-50/70 p-4 text-xs"
                      >
                        <div className="flex items-center justify-between gap-2 font-semibold text-red-800">
                          <span className="flex items-center gap-1.5">
                            <AlertTriangle className="w-4 h-4" />
                            Exigência Ativa — {com.organ}
                          </span>
                          <span className="font-mono">Prazo: {com.deadlineDays} dias</span>
                        </div>
                        <p className="text-[#18181B] mt-1.5 leading-relaxed">{com.description}</p>
                      </div>
                    ))}
                </div>
              )}
            </div>

            {/* Time Responsibility Breakdown */}
            <div className="mt-6 pt-4 border-t border-[#E4E4E7]">
              <div className="flex items-center justify-between text-xs mb-2">
                <span className="font-medium text-[#18181B] flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5 text-[#1F4E43]" />
                  Distribuição de Tempo do Processo ({totalDays} dias)
                </span>
              </div>
              <div className="grid grid-cols-3 gap-2 text-center font-mono text-xs tabular-nums">
                <div className="rounded-lg bg-[#F8F7F4] border border-[#E4E4E7] p-2">
                  <span className="block text-[11px] font-sans text-[#52525B]">Escritório</span>
                  <span className="font-semibold text-[#1F4E43]">
                    {project.responsibilityDays.office}d
                  </span>
                </div>
                <div className="rounded-lg bg-[#F8F7F4] border border-[#E4E4E7] p-2">
                  <span className="block text-[11px] font-sans text-[#52525B]">Cliente</span>
                  <span className="font-semibold text-amber-700">
                    {project.responsibilityDays.client}d
                  </span>
                </div>
                <div className="rounded-lg bg-[#F8F7F4] border border-[#E4E4E7] p-2">
                  <span className="block text-[11px] font-sans text-[#52525B]">Órgãos</span>
                  <span className="font-semibold text-indigo-700">
                    {project.responsibilityDays.publicOrgan}d
                  </span>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Central de Envio de Documentos */}
        <section id="secao-documentos" className="rounded-xl border border-[#E4E4E7] bg-white p-6">
          <div className="pb-4 border-b border-[#E4E4E7]">
            <h2 className="font-editorial text-xl text-[#18181B]">
              Central de Envio de Documentos
            </h2>
            <p className="text-xs sm:text-sm text-[#52525B] mt-0.5">
              Envie os documentos solicitados para que possamos protocolar seu projeto na Prefeitura
              e demais órgãos.
            </p>
          </div>

          <div className="divide-y divide-zinc-100 mt-2">
            {project.clientDocuments.map((doc) => {
              const needsUpload = doc.status === 'Pendente' || doc.status === 'Recusado';
              return (
                <div
                  key={doc.id}
                  className="py-4 flex flex-col md:flex-row md:items-center justify-between gap-4"
                >
                  <div className="space-y-1 max-w-2xl">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-semibold text-[#18181B]">{doc.title}</span>
                      <StatusBadge status={doc.status} compact />
                    </div>
                    <p className="text-xs text-[#52525B] leading-relaxed">{doc.helperText}</p>
                    {doc.fileName && (
                      <p className="text-xs font-mono text-[#1F4E43]">
                        Arquivo enviado: {doc.fileName} ({doc.uploadedAt})
                      </p>
                    )}
                    {doc.rejectionReason && (
                      <p className="text-xs text-rose-800 bg-rose-50 border border-rose-200 rounded-lg px-3 py-2 mt-1">
                        Ajuste solicitado pelo arquiteto: {doc.rejectionReason}
                      </p>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    {needsUpload ? (
                      <>
                        <button
                          type="button"
                          onClick={() => handleSimulateDocUpload(doc.id, doc.title)}
                          className="inline-flex items-center gap-1.5 rounded-xl bg-[#1F4E43] px-4 py-2.5 text-xs font-medium text-white hover:bg-[#173C33] transition-colors cursor-pointer whitespace-nowrap"
                        >
                          <Upload className="w-3.5 h-3.5" />
                          Enviar Documento (Simular Upload PDF)
                        </button>
                        <label className="inline-flex items-center gap-1.5 rounded-xl border border-[#E4E4E7] bg-white px-3 py-2.5 text-xs font-medium text-[#18181B] hover:bg-zinc-50 cursor-pointer whitespace-nowrap">
                          Selecionar Arquivo
                          <input
                            type="file"
                            className="sr-only"
                            onChange={(e) => handleRealFileUpload(doc.id, e)}
                          />
                        </label>
                      </>
                    ) : (
                      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#52525B]">
                        <FileCheck2 className="w-4 h-4 text-[#1F4E43]" />
                        {doc.status === 'Validado' ? 'Conferido pelo escritório' : 'Em conferência'}
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Cofre Final (Dossiê da Obra) */}
        <section className="rounded-xl border border-[#E4E4E7] bg-white p-6">
          <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[#E4E4E7]">
            <div>
              <h2 className="font-editorial text-xl text-[#18181B] flex items-center gap-2">
                <Archive className="w-4 h-4 text-[#1F4E43]" />
                Cofre Final (Dossiê da Obra)
              </h2>
              <p className="text-xs sm:text-sm text-[#52525B] mt-0.5">
                Acervo definitivo de RRTs, plantas aprovadas, licenças e Alvará de Construção.
              </p>
            </div>
            <span className="font-mono text-xs text-[#52525B] tabular-nums">
              {finalDossierItems.length} documentos oficiais
            </span>
          </div>

          {finalDossierItems.length === 0 ? (
            <div className="py-8 text-center text-sm text-[#52525B]">
              Os documentos definitivos (RRTs, plantas carimbadas e Alvará) aparecerão aqui à medida
              que forem emitidos.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-4">
              {finalDossierItems.map((item) => (
                <div
                  key={item.id}
                  className="rounded-xl border border-[#E4E4E7] bg-[#F8F7F4] p-4 flex items-center justify-between gap-4"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 text-xs text-[#1F4E43] font-medium">
                      <FileText className="w-3.5 h-3.5 shrink-0" />
                      <span>{item.category}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono">v{item.version}</span>
                    </div>
                    <p className="text-sm font-semibold text-[#18181B] mt-1 truncate">
                      {item.title}
                    </p>
                    <p className="text-[11px] font-mono text-[#52525B] mt-0.5 truncate">
                      {item.fileName}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() =>
                      setPreviewDoc({
                        title: item.title,
                        fileName: item.fileName,
                        version: `v${item.version}`,
                        rrt: item.rrtNumber ? `RRT CAU nº ${item.rrtNumber}` : project.rrtPrincipal,
                      })
                    }
                    className="inline-flex items-center gap-1.5 rounded-lg border border-[#E4E4E7] bg-white px-3 py-2 text-xs font-medium text-[#18181B] hover:bg-zinc-50 cursor-pointer whitespace-nowrap shrink-0"
                  >
                    <Download className="w-3.5 h-3.5 text-[#1F4E43]" />
                    Abrir / Baixar
                  </button>
                </div>
              ))}
            </div>
          )}
        </section>
      </main>

      {/* Modal de Confirmação Jurídica de Aprovação Formal */}
      {confirmApprovalStage && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-zinc-950/60 p-4 backdrop-blur-[2px]"
          role="dialog"
          aria-modal="true"
          aria-label="Confirmação jurídica de aprovação de etapa"
        >
          <div className="w-full max-w-lg rounded-xl border border-[#E4E4E7] bg-white p-6 shadow-xl space-y-5">
            <div className="flex items-start justify-between gap-4">
              <div className="flex items-center gap-2.5">
                <ShieldCheck className="w-5 h-5 text-[#1F4E43] shrink-0" />
                <h3 className="font-editorial text-xl text-[#18181B]">
                  Confirmar Aprovação Formal
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setConfirmApprovalStage(null)}
                className="text-zinc-400 hover:text-zinc-700 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="rounded-xl border border-[#E4E4E7] bg-[#F8F7F4] p-4 text-xs space-y-1.5">
              <p>
                <span className="text-[#52525B]">Etapa selecionada:</span>{' '}
                <strong className="text-[#18181B]">
                  {confirmApprovalStage.label} (v{confirmApprovalStage.version || 1})
                </strong>
              </p>
              <p>
                <span className="text-[#52525B]">Documento vigente:</span>{' '}
                <span className="font-mono text-[#18181B]">
                  {confirmApprovalStage.deliverableName ||
                    `${confirmApprovalStage.label.replace(/\s+/g, '_')}_v${
                      confirmApprovalStage.version || 1
                    }.pdf`}
                </span>
              </p>
              {commentByStage[confirmApprovalStage.key]?.trim() && (
                <p>
                  <span className="text-[#52525B]">Seu comentário:</span>{' '}
                  <span className="text-[#18181B]">
                    "{commentByStage[confirmApprovalStage.key].trim()}"
                  </span>
                </p>
              )}
            </div>

            <p className="text-sm text-[#52525B] leading-relaxed">
              Ao confirmar, você aprova formalmente a solução técnica apresentada nesta etapa e{' '}
              <strong className="text-[#18181B]">
                libera o escritório para avançar para a próxima fase do projeto
              </strong>
              . Este aceite será gravado no Histórico Jurídico com data, hora exata e endereço IP.
            </p>

            <div className="flex justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setConfirmApprovalStage(null)}
                className="rounded-xl border border-[#E4E4E7] bg-white px-4 py-2.5 text-xs font-medium text-[#18181B] hover:bg-zinc-50 cursor-pointer"
              >
                Voltar para Revisão
              </button>
              <button
                type="button"
                onClick={handleConfirmFormalApproval}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#1F4E43] px-5 py-2.5 text-xs font-medium text-white hover:bg-[#173C33] cursor-pointer"
              >
                <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                Registrar Aprovação de {confirmApprovalStage.label}
              </button>
            </div>
          </div>
        </div>
      )}

      <InstitutionalFooter
        onOpenModal={onOpenLegalModal}
        onReopenCookieBanner={onReopenCookies}
      />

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
