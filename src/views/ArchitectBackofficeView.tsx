import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Building2,
  CheckCircle2,
  ChevronRight,
  FolderKanban,
  Inbox,
  LayoutDashboard,
  Loader2,
  Menu,
  Search,
  ShieldCheck,
  Trash2,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import { useStudio } from '../context/StudioContext';
import { LeadStatus } from '../types/aec';
import { StatusBadge } from '../components/StatusBadge';
import { ProjectWorkspace } from '../components/backoffice/ProjectWorkspace';

export const ArchitectBackofficeView: React.FC = () => {
  const {
    currentUser,
    architectTab,
    setArchitectTab,
    setWorkspaceSubTab,
    projects,
    activeProjectId,
    setActiveProjectId,
    leads,
    selectedLeadId,
    setSelectedLeadId,
    teamMembers,
    isLoadingData,
    dataError,
    updateLeadViability,
    convertLeadToProject,
    addTeamMemberAction,
    updateTeamMemberAction,
    deleteTeamMemberAction,
  } = useStudio();

  const isAdmin = currentUser?.tipoConta === 'admin';

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [leadFilter, setLeadFilter] = useState<'Todos' | LeadStatus>('Todos');
  const [leadSearch, setLeadSearch] = useState('');

  // Viability form local state synced with selected lead
  const selectedLead = leads.find((l) => l.id === selectedLeadId) || leads[0] || null;
  const [zoning, setZoning] = useState('');
  const [occupancyRate, setOccupancyRate] = useState('');
  const [far, setFar] = useState('');
  const [setbacks, setSetbacks] = useState('');
  const [summary, setSummary] = useState('');

  // Convert modal
  const [showConvertModal, setShowConvertModal] = useState(false);
  const [convName, setConvName] = useState('');
  const [convAddress, setConvAddress] = useState('');
  const [convClientEmail, setConvClientEmail] = useState('');
  const [convIptu, setConvIptu] = useState('');
  const [convMatricula, setConvMatricula] = useState('');

  // Team Allowlist form (Admin)
  const [newMemberName, setNewMemberName] = useState('');
  const [newMemberEmail, setNewMemberEmail] = useState('');
  const [newMemberCau, setNewMemberCau] = useState('');
  const [newMemberRole, setNewMemberRole] = useState<'arquiteto' | 'admin'>('arquiteto');
  const [savingTeamMember, setSavingTeamMember] = useState(false);

  useEffect(() => {
    if (selectedLead) {
      setZoning(selectedLead.viability.zoning);
      setOccupancyRate(selectedLead.viability.occupancyRate);
      setFar(selectedLead.viability.far);
      setSetbacks(selectedLead.viability.setbacks);
      setSummary(selectedLead.viability.summary);
    }
  }, [selectedLead?.id]);

  const activeProject = projects.find((p) => p.id === activeProjectId) || projects[0];

  // Live KPIs
  const activeProjectsCount = projects.length;
  const pendingStageApprovals = projects.reduce(
    (sum, p) =>
      sum + p.technicalStages.filter((s) => s.status === 'Aguardando Aprovação').length,
    0
  );
  const docsAwaitingValidation = projects.reduce(
    (sum, p) => sum + p.clientDocuments.filter((d) => d.status === 'Em Análise').length,
    0
  );
  const activeComuniqueItems = projects.flatMap((p) =>
    p.comuniqueSes
      .filter((c) => c.status === 'Ativo')
      .map((c) => ({ project: p, item: c }))
  );
  const minDeadline = activeComuniqueItems.reduce(
    (min, x) => Math.min(min, x.item.deadlineDays),
    Infinity
  );

  // Urgent Actions feed computed from live global state
  const urgentActions: {
    id: string;
    title: string;
    subtitle: string;
    badge: string;
    tone: 'comunique' | 'cliente' | 'prefeitura';
    onClick: () => void;
  }[] = [];

  activeComuniqueItems.forEach(({ project, item }) => {
    urgentActions.push({
      id: `urg-com-${item.id}`,
      title: `Comunique-se ativo (${item.organ}) — ${project.name}`,
      subtitle: item.description,
      badge: `Vence em ${item.deadlineDays} dias`,
      tone: 'comunique',
      onClick: () => {
        setActiveProjectId(project.id);
        setArchitectTab('workspace');
        setWorkspaceSubTab('protocolos');
      },
    });
  });

  projects.forEach((p) => {
    const waitingDocs = p.clientDocuments.filter((d) => d.status === 'Em Análise');
    waitingDocs.forEach((doc) => {
      urgentActions.push({
        id: `urg-doc-${doc.id}`,
        title: `Validar documento recebido — ${p.name}`,
        subtitle: `${doc.title} (${doc.fileName || 'Arquivo anexado'}) enviado por ${p.clientName}.`,
        badge: 'Aguardando Validação',
        tone: 'prefeitura',
        onClick: () => {
          setActiveProjectId(p.id);
          setArchitectTab('workspace');
          setWorkspaceSubTab('cofre');
        },
      });
    });

    const waitingStages = p.technicalStages.filter((s) => s.status === 'Aguardando Aprovação');
    waitingStages.forEach((st) => {
      urgentActions.push({
        id: `urg-st-${p.id}-${st.key}`,
        title: `Aguardando aceite do cliente — ${p.name}`,
        subtitle: `${st.label} (v${st.version}) enviado para aprovação formal de ${p.clientName}.`,
        badge: 'Aguardando Cliente',
        tone: 'cliente',
        onClick: () => {
          setActiveProjectId(p.id);
          setArchitectTab('workspace');
          setWorkspaceSubTab('trilhas');
        },
      });
    });
  });

  leads
    .filter((l) => l.status === 'Novo Briefing')
    .forEach((lead) => {
      urgentActions.push({
        id: `urg-lead-${lead.id}`,
        title: `Novo briefing aguardando viabilidade — ${lead.clientName}`,
        subtitle: `${lead.demandType} (${lead.estimatedAreaM2} m²) em ${lead.cityNeighborhood}.`,
        badge: 'Novo Briefing',
        tone: 'prefeitura',
        onClick: () => {
          setSelectedLeadId(lead.id);
          setArchitectTab('leads');
        },
      });
    });

  const filteredLeads = leads.filter((l) => {
    const matchesStatus = leadFilter === 'Todos' || l.status === leadFilter;
    const q = leadSearch.trim().toLowerCase();
    const matchesQuery =
      !q ||
      l.clientName.toLowerCase().includes(q) ||
      l.cityNeighborhood.toLowerCase().includes(q) ||
      l.demandType.toLowerCase().includes(q);
    return matchesStatus && matchesQuery;
  });

  const handleSaveViability = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedLead) return;
    updateLeadViability(selectedLead.id, {
      zoning,
      occupancyRate,
      far,
      setbacks,
      summary,
    });
  };

  const openConvertDialog = () => {
    if (!selectedLead) return;
    setConvName(
      `${selectedLead.demandType === 'Reforma Comercial' ? 'Comercial' : 'Residência'} ${
        selectedLead.clientName.split(' ')[0]
      } · ${selectedLead.cityNeighborhood.split('/')[0].trim()}`
    );
    setConvAddress(`${selectedLead.cityNeighborhood}`);
    setConvClientEmail(selectedLead.clientEmail);
    setConvIptu('');
    setConvMatricula('');
    setShowConvertModal(true);
  };

  const handleConfirmConvert = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedLead) return;
    await convertLeadToProject(selectedLead.id, {
      projectName: convName,
      address: convAddress,
      iptuNumber: convIptu,
      matriculaNumber: convMatricula,
      clientEmail: convClientEmail.trim().toLowerCase() || selectedLead.clientEmail,
    });
    setShowConvertModal(false);
  };

  const handleAddTeamMember = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMemberName.trim() || !newMemberEmail.trim()) return;
    setSavingTeamMember(true);
    try {
      const ok = await addTeamMemberAction({
        nomeCompleto: newMemberName.trim(),
        email: newMemberEmail.trim().toLowerCase(),
        registroCau: newMemberCau.trim() || undefined,
        perfil: newMemberRole,
      });
      if (ok) {
        setNewMemberName('');
        setNewMemberEmail('');
        setNewMemberCau('');
        setNewMemberRole('arquiteto');
      }
    } finally {
      setSavingTeamMember(false);
    }
  };

  const SidebarContent = (
    <div className="flex flex-col h-full justify-between">
      <div className="space-y-6">
        <div className="px-3 pt-2">
          <p className="font-editorial text-lg font-medium text-[#18181B]">Studio Vértice</p>
          <p className="text-xs text-[#52525B]">Backoffice Operacional</p>
        </div>

        <nav aria-label="Menu do escritório" className="space-y-1">
          <button
            type="button"
            onClick={() => {
              setArchitectTab('dashboard');
              setMobileMenuOpen(false);
            }}
            className={`w-full flex items-center justify-between gap-2 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors cursor-pointer ${
              architectTab === 'dashboard'
                ? 'bg-[#1F4E43] text-white'
                : 'text-[#52525B] hover:bg-zinc-100 hover:text-[#18181B]'
            }`}
          >
            <span className="flex items-center gap-2.5">
              <LayoutDashboard className="w-4 h-4 shrink-0" />
              Torre de Controle
            </span>
          </button>

          <button
            type="button"
            onClick={() => {
              setArchitectTab('leads');
              setMobileMenuOpen(false);
            }}
            className={`w-full flex items-center justify-between gap-2 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors cursor-pointer ${
              architectTab === 'leads'
                ? 'bg-[#1F4E43] text-white'
                : 'text-[#52525B] hover:bg-zinc-100 hover:text-[#18181B]'
            }`}
          >
            <span className="flex items-center gap-2.5">
              <Inbox className="w-4 h-4 shrink-0" />
              Leads & Viabilidade
            </span>
            <span
              className={`font-mono text-xs px-1.5 py-0.5 rounded tabular-nums ${
                architectTab === 'leads'
                  ? 'bg-white/20 text-white'
                  : 'bg-zinc-100 text-[#18181B]'
              }`}
            >
              {leads.filter((l) => l.status !== 'Convertido').length}
            </span>
          </button>

          <button
            type="button"
            onClick={() => {
              setArchitectTab('equipe');
              setMobileMenuOpen(false);
            }}
            className={`w-full flex items-center justify-between gap-2 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors cursor-pointer ${
              architectTab === 'equipe'
                ? 'bg-[#1F4E43] text-white'
                : 'text-[#52525B] hover:bg-zinc-100 hover:text-[#18181B]'
            }`}
          >
            <span className="flex items-center gap-2.5">
              <Users className="w-4 h-4 shrink-0" />
              Equipe & Permissões
            </span>
            <span
              className={`font-mono text-xs px-1.5 py-0.5 rounded tabular-nums ${
                architectTab === 'equipe'
                  ? 'bg-white/20 text-white'
                  : 'bg-zinc-100 text-[#18181B]'
              }`}
            >
              {teamMembers.filter((m) => m.ativo).length}
            </span>
          </button>
        </nav>

        <div>
          <p className="px-3 text-xs font-medium text-[#52525B] mb-2">
            Projetos Ativos ({projects.length})
          </p>
          <div className="space-y-1">
            {projects.map((p) => {
              const isSelected = architectTab === 'workspace' && activeProject?.id === p.id;
              const hasComunique = p.comuniqueSes.some((c) => c.status === 'Ativo');
              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => {
                    setActiveProjectId(p.id);
                    setArchitectTab('workspace');
                    setMobileMenuOpen(false);
                  }}
                  className={`w-full text-left rounded-lg px-3 py-2 transition-colors cursor-pointer ${
                    isSelected
                      ? 'bg-[#18181B] text-white'
                      : 'text-[#18181B] hover:bg-zinc-100'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold truncate">{p.name}</span>
                    {hasComunique && (
                      <AlertTriangle
                        className={`w-3.5 h-3.5 shrink-0 ${
                          isSelected ? 'text-amber-300' : 'text-red-600'
                        }`}
                        aria-label="Comunique-se ativo"
                      />
                    )}
                  </div>
                  <p
                    className={`text-[11px] truncate mt-0.5 ${
                      isSelected ? 'text-zinc-300' : 'text-[#52525B]'
                    }`}
                  >
                    {p.clientName}
                  </p>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      <div className="px-3 pt-4 border-t border-[#E4E4E7] text-[11px] text-[#52525B]">
        <p className="font-medium text-[#18181B] truncate">{currentUser?.nome || 'Equipe Studio Vértice'}</p>
        <p className="font-mono mt-0.5 truncate">{currentUser?.email}</p>
        <p className="font-mono text-[#1F4E43] mt-0.5">
          {currentUser?.tipoConta === 'admin' ? 'Perfil: Administrador' : 'Perfil: Arquiteto'}
          {(() => {
            const cau = teamMembers.find(
              (m) => m.email.toLowerCase() === currentUser?.email.toLowerCase()
            )?.registroCau;
            return cau ? ` · ${cau}` : '';
          })()}
        </p>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#F8F7F4] text-[#18181B]">
      <div className="max-w-[1440px] mx-auto flex min-h-[calc(100vh-48px)]">
        {/* Desktop Sidebar */}
        <aside className="hidden lg:block w-64 shrink-0 border-r border-[#E4E4E7] bg-white p-4">
          {SidebarContent}
        </aside>

        {/* Mobile Drawer */}
        {mobileMenuOpen && (
          <div className="fixed inset-0 z-50 lg:hidden flex">
            <div
              className="fixed inset-0 bg-zinc-950/50"
              onClick={() => setMobileMenuOpen(false)}
            />
            <aside className="relative w-72 max-w-[85vw] bg-white h-full p-4 border-r border-[#E4E4E7] z-10 overflow-y-auto">
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                aria-label="Fechar menu"
                className="absolute top-3 right-3 h-8 w-8 rounded-lg border border-[#E4E4E7] flex items-center justify-center text-zinc-600"
              >
                <X className="w-4 h-4" />
              </button>
              {SidebarContent}
            </aside>
          </div>
        )}

        {/* Main Content Viewport */}
        <main className="flex-1 min-w-0 p-4 sm:p-6 lg:p-8">
          {/* Mobile Backoffice Bar */}
          <div className="lg:hidden flex items-center justify-between gap-3 mb-5 pb-3 border-b border-[#E4E4E7]">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="inline-flex items-center gap-2 rounded-lg border border-[#E4E4E7] bg-white px-3 py-2 text-xs font-medium text-[#18181B]"
            >
              <Menu className="w-4 h-4" />
              Menu Backoffice
            </button>
            <span className="text-xs font-mono text-[#52525B]">
              {architectTab === 'dashboard' && 'Torre de Controle'}
              {architectTab === 'leads' && 'Leads & Viabilidade'}
              {architectTab === 'equipe' && 'Equipe & Permissões'}
              {architectTab === 'workspace' && activeProject?.name}
            </span>
          </div>

          {dataError && (
            <div
              role="alert"
              className="mb-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-medium text-red-800"
            >
              {dataError}
            </div>
          )}

          {isLoadingData && projects.length === 0 && (
            <div className="mb-5 rounded-xl border border-[#E4E4E7] bg-white p-6 flex items-center gap-3 text-sm text-[#52525B]">
              <Loader2 className="w-4 h-4 animate-spin text-[#1F4E43]" />
              Carregando projetos e leads do escritório...
            </div>
          )}

          {/* 1. TORRE DE CONTROLE (DASHBOARD) */}
          {architectTab === 'dashboard' && (
            <div className="space-y-6">
              <div>
                <h1 className="font-editorial text-2xl sm:text-3xl text-[#18181B]">
                  Torre de Controle
                </h1>
                <p className="text-sm text-[#52525B] mt-1">
                  Visão consolidada de prazos, aprovações de clientes e exigências em órgãos públicos.
                </p>
              </div>

              {/* 4 KPI Cards */}
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
                <div className="rounded-xl border border-[#E4E4E7] bg-white p-5">
                  <p className="text-xs text-[#52525B]">Projetos Ativos</p>
                  <p className="font-mono text-3xl font-semibold text-[#18181B] mt-2 tabular-nums">
                    {activeProjectsCount}
                  </p>
                  <p className="text-xs text-[#52525B] mt-2">
                    Em andamento técnico e aprovação legal
                  </p>
                </div>

                <div className="rounded-xl border border-[#E4E4E7] bg-white p-5">
                  <p className="text-xs text-[#52525B]">Aprovações de Etapa Pendentes</p>
                  <p className="font-mono text-3xl font-semibold text-amber-700 mt-2 tabular-nums">
                    {pendingStageApprovals}
                  </p>
                  <p className="text-xs text-[#52525B] mt-2">
                    Aguardando aceite formal no Portal do Cliente
                  </p>
                </div>

                <div className="rounded-xl border border-[#E4E4E7] bg-white p-5">
                  <p className="text-xs text-[#52525B]">Documentos Aguardando Validação</p>
                  <p className="font-mono text-3xl font-semibold text-indigo-700 mt-2 tabular-nums">
                    {docsAwaitingValidation}
                  </p>
                  <p className="text-xs text-[#52525B] mt-2">
                    Enviados pelo cliente para conferência
                  </p>
                </div>

                <div className="rounded-xl border border-[#E4E4E7] bg-white p-5">
                  <p className="text-xs text-[#52525B]">Alertas de Comunique-se</p>
                  <div className="flex items-baseline gap-2 mt-2">
                    <p className="font-mono text-3xl font-semibold text-red-700 tabular-nums">
                      {activeComuniqueItems.length}
                    </p>
                    {activeComuniqueItems.length > 0 && Number.isFinite(minDeadline) && (
                      <span className="font-mono text-xs font-semibold text-red-700">
                        (menor prazo: {minDeadline}d)
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-[#52525B] mt-2">
                    Exigências com prazo fatal correndo
                  </p>
                </div>
              </div>

              {/* Ações Urgentes Clicáveis */}
              <div className="rounded-xl border border-[#E4E4E7] bg-white p-6">
                <div className="flex items-center justify-between gap-4 pb-4 border-b border-[#E4E4E7]">
                  <div>
                    <h2 className="text-base font-semibold text-[#18181B]">
                      Fila de Ações Urgentes
                    </h2>
                    <p className="text-xs text-[#52525B] mt-0.5">
                      Clique em qualquer item para ir diretamente à tela de resolução.
                    </p>
                  </div>
                  <span className="font-mono text-xs text-[#52525B] tabular-nums">
                    {urgentActions.length} itens
                  </span>
                </div>

                {urgentActions.length === 0 ? (
                  <div className="py-8 text-center text-sm text-[#52525B]">
                    Nenhuma pendência crítica no momento.
                  </div>
                ) : (
                  <div className="divide-y divide-zinc-100 mt-2">
                    {urgentActions.map((act) => (
                      <button
                        key={act.id}
                        type="button"
                        onClick={act.onClick}
                        className="w-full py-3.5 px-2 -mx-2 rounded-lg hover:bg-[#F8F7F4] transition-colors flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-left cursor-pointer"
                      >
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="text-sm font-semibold text-[#18181B]">
                              {act.title}
                            </span>
                            <StatusBadge status={act.badge} toneOverride={act.tone} compact />
                          </div>
                          <p className="text-xs text-[#52525B] mt-1 line-clamp-1">{act.subtitle}</p>
                        </div>
                        <span className="inline-flex items-center gap-1 text-xs font-medium text-[#1F4E43] whitespace-nowrap shrink-0">
                          Resolver
                          <ChevronRight className="w-4 h-4" />
                        </span>
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* Carteira de Projetos Ativos */}
              <div className="rounded-xl border border-[#E4E4E7] bg-white p-6">
                <h2 className="text-base font-semibold text-[#18181B] pb-4 border-b border-[#E4E4E7]">
                  Carteira de Projetos Ativos
                </h2>
                <div className="overflow-x-auto mt-2">
                  <table className="w-full text-left border-collapse text-sm">
                    <thead>
                      <tr className="border-b border-[#E4E4E7] text-xs text-[#52525B]">
                        <th className="py-2.5 pr-4 font-medium">Projeto / Obra</th>
                        <th className="py-2.5 px-4 font-medium">Cliente</th>
                        <th className="py-2.5 px-4 font-medium">Etapa Atual</th>
                        <th className="py-2.5 px-4 font-medium">Status Legal Principal</th>
                        <th className="py-2.5 px-4 font-medium text-right">Tempo Total</th>
                        <th className="py-2.5 pl-4 font-medium text-right">Ação</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-zinc-100">
                      {projects.map((p) => {
                        const currentStage =
                          p.technicalStages.find(
                            (s) =>
                              s.status === 'Aguardando Aprovação' || s.status === 'Em Andamento'
                          ) || p.technicalStages[p.technicalStages.length - 1];
                        const prefTrack =
                          p.legalTracks.find((l) => l.organKey === 'prefeitura') ||
                          p.legalTracks[0];
                        const days =
                          p.responsibilityDays.office +
                          p.responsibilityDays.client +
                          p.responsibilityDays.publicOrgan;
                        return (
                          <tr key={p.id} className="hover:bg-zinc-50/70">
                            <td className="py-3 pr-4">
                              <p className="font-semibold text-[#18181B]">{p.name}</p>
                              <p className="text-xs text-[#52525B]">{p.cityNeighborhood}</p>
                            </td>
                            <td className="py-3 px-4 text-xs text-[#18181B]">{p.clientName}</td>
                            <td className="py-3 px-4 text-xs text-[#18181B]">
                              {currentStage.label}
                            </td>
                            <td className="py-3 px-4">
                              <StatusBadge status={prefTrack.status} compact />
                            </td>
                            <td className="py-3 px-4 text-right font-mono text-xs tabular-nums text-[#18181B]">
                              {days}d
                            </td>
                            <td className="py-3 pl-4 text-right">
                              <button
                                type="button"
                                onClick={() => {
                                  setActiveProjectId(p.id);
                                  setArchitectTab('workspace');
                                }}
                                className="inline-flex items-center gap-1 rounded-lg border border-[#E4E4E7] bg-white px-3 py-1.5 text-xs font-medium text-[#18181B] hover:bg-zinc-50 cursor-pointer whitespace-nowrap"
                              >
                                Abrir Workspace
                              </button>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* 2. LEADS & ESTUDO DE VIABILIDADE */}
          {architectTab === 'leads' && (
            <div className="space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
                <div>
                  <h1 className="font-editorial text-2xl sm:text-3xl text-[#18181B]">
                    Leads & Estudo de Viabilidade
                  </h1>
                  <p className="text-sm text-[#52525B] mt-1">
                    Briefings recebidos pela Vitrine Pública prontos para análise de zoneamento e
                    conversão em obra.
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                {/* Lead List */}
                <div className="lg:col-span-5 rounded-xl border border-[#E4E4E7] bg-white p-5 space-y-4">
                  <div className="relative">
                    <Search className="w-4 h-4 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={leadSearch}
                      onChange={(e) => setLeadSearch(e.target.value)}
                      placeholder="Buscar cliente, bairro ou tipologia..."
                      className="w-full rounded-lg border border-[#E4E4E7] bg-[#F8F7F4] pl-9 pr-3 py-2 text-xs text-[#18181B] focus:outline-none focus:border-[#1F4E43]"
                    />
                  </div>

                  <div className="flex items-center gap-1 overflow-x-auto pb-1">
                    {(['Todos', 'Novo Briefing', 'Em Viabilidade', 'Convertido'] as const).map(
                      (st) => (
                        <button
                          key={st}
                          type="button"
                          onClick={() => setLeadFilter(st)}
                          className={`px-2.5 py-1 rounded-md text-xs font-medium whitespace-nowrap cursor-pointer ${
                            leadFilter === st
                              ? 'bg-[#18181B] text-white'
                              : 'bg-zinc-100 text-[#52525B] hover:text-[#18181B]'
                          }`}
                        >
                          {st}
                        </button>
                      )
                    )}
                  </div>

                  <div className="space-y-2">
                    {filteredLeads.length === 0 ? (
                      <p className="py-8 text-center text-xs text-[#52525B]">
                        Nenhum lead encontrado neste filtro.
                      </p>
                    ) : (
                      filteredLeads.map((lead) => {
                        const isSelected = selectedLead?.id === lead.id;
                        return (
                          <button
                            key={lead.id}
                            type="button"
                            onClick={() => setSelectedLeadId(lead.id)}
                            className={`w-full text-left rounded-xl border p-4 transition-colors cursor-pointer ${
                              isSelected
                                ? 'border-[#1F4E43] bg-[#1F4E43]/[0.04]'
                                : 'border-[#E4E4E7] bg-white hover:border-zinc-300'
                            }`}
                          >
                            <div className="flex items-start justify-between gap-2">
                              <span className="text-sm font-semibold text-[#18181B]">
                                {lead.clientName}
                              </span>
                              <StatusBadge status={lead.status} compact />
                            </div>
                            <p className="text-xs text-[#52525B] mt-1">
                              {lead.demandType} · {lead.propertyType} ·{' '}
                              <span className="font-mono tabular-nums">
                                {lead.estimatedAreaM2} m²
                              </span>
                            </p>
                            <div className="flex items-center justify-between text-[11px] text-[#52525B] mt-2">
                              <span>{lead.cityNeighborhood}</span>
                              <span className="font-mono">{lead.createdAt}</span>
                            </div>
                          </button>
                        );
                      })
                    )}
                  </div>
                </div>

                {/* Lead Detail + Viability Form */}
                <div className="lg:col-span-7 rounded-xl border border-[#E4E4E7] bg-white p-6">
                  {selectedLead ? (
                    <div className="space-y-6">
                      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 pb-4 border-b border-[#E4E4E7]">
                        <div>
                          <div className="flex flex-wrap items-center gap-2">
                            <h2 className="font-editorial text-xl text-[#18181B]">
                              {selectedLead.clientName}
                            </h2>
                            <StatusBadge status={selectedLead.status} compact />
                          </div>
                          <p className="text-xs text-[#52525B] mt-1">
                            {selectedLead.clientEmail} · {selectedLead.clientWhatsApp}
                          </p>
                        </div>

                        {selectedLead.status === 'Convertido' && selectedLead.convertedProjectId ? (
                          <button
                            type="button"
                            onClick={() => {
                              setActiveProjectId(selectedLead.convertedProjectId!);
                              setArchitectTab('workspace');
                            }}
                            className="inline-flex items-center gap-1.5 rounded-lg bg-[#18181B] px-4 py-2 text-xs font-medium text-white hover:bg-zinc-800 cursor-pointer whitespace-nowrap shrink-0"
                          >
                            <FolderKanban className="w-3.5 h-3.5" />
                            Abrir Projeto Convertido
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={openConvertDialog}
                            className="inline-flex items-center gap-1.5 rounded-lg bg-[#1F4E43] px-4 py-2 text-xs font-medium text-white hover:bg-[#173C33] cursor-pointer whitespace-nowrap shrink-0"
                          >
                            Converter em Projeto Ativo
                            <ArrowRight className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>

                      {/* Briefing Data Grid */}
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 rounded-xl border border-[#E4E4E7] bg-[#F8F7F4] p-4 text-xs">
                        <div>
                          <span className="text-[#52525B] block">Demanda</span>
                          <span className="font-semibold text-[#18181B] mt-0.5 block">
                            {selectedLead.demandType}
                          </span>
                        </div>
                        <div>
                          <span className="text-[#52525B] block">Localização</span>
                          <span className="font-semibold text-[#18181B] mt-0.5 block">
                            {selectedLead.cityNeighborhood}
                          </span>
                        </div>
                        <div>
                          <span className="text-[#52525B] block">Área / Investimento</span>
                          <span className="font-mono font-semibold text-[#18181B] mt-0.5 block tabular-nums">
                            {selectedLead.estimatedAreaM2} m²
                          </span>
                          <span className="text-[11px] text-[#52525B]">
                            {selectedLead.investmentRange}
                          </span>
                        </div>
                        <div>
                          <span className="text-[#52525B] block">Condomínio</span>
                          <span className="font-semibold text-[#18181B] mt-0.5 block">
                            {selectedLead.inCondominium
                              ? selectedLead.condominiumName || 'Sim'
                              : 'Não'}
                          </span>
                        </div>
                      </div>

                      <div className="text-xs space-y-1">
                        <span className="font-medium text-[#18181B]">Documentos em mãos:</span>{' '}
                        <span className="text-[#52525B]">
                          {selectedLead.docsInHand.join(', ')}
                        </span>
                        {selectedLead.attachedFiles.length > 0 && (
                          <div className="flex flex-wrap gap-2 mt-1.5">
                            {selectedLead.attachedFiles.map((f, i) => (
                              <span
                                key={i}
                                className="font-mono text-[11px] bg-[#F8F7F4] border border-[#E4E4E7] rounded px-2 py-1 text-[#18181B]"
                              >
                                {f}
                              </span>
                            ))}
                          </div>
                        )}
                      </div>

                      {/* Viability Form */}
                      <form
                        onSubmit={handleSaveViability}
                        className="border-t border-[#E4E4E7] pt-5 space-y-4"
                      >
                        <h3 className="text-sm font-semibold text-[#18181B]">
                          Estudo de Viabilidade & Zoneamento Municipal
                        </h3>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                          <div>
                            <label
                              htmlFor="v-zoning"
                              className="block text-xs font-medium text-[#52525B] mb-1"
                            >
                              Zoneamento / Lei de Uso do Solo
                            </label>
                            <input
                              id="v-zoning"
                              type="text"
                              value={zoning}
                              onChange={(e) => setZoning(e.target.value)}
                              placeholder="Ex: ZER-1 / Regimento Interno"
                              className="w-full rounded-lg border border-[#E4E4E7] px-3 py-2 text-sm"
                            />
                          </div>
                          <div>
                            <label
                              htmlFor="v-to"
                              className="block text-xs font-medium text-[#52525B] mb-1"
                            >
                              Taxa de Ocupação (TO)
                            </label>
                            <input
                              id="v-to"
                              type="text"
                              value={occupancyRate}
                              onChange={(e) => setOccupancyRate(e.target.value)}
                              placeholder="Ex: 50% (Máx. 240 m²)"
                              className="w-full rounded-lg border border-[#E4E4E7] px-3 py-2 text-sm"
                            />
                          </div>
                          <div>
                            <label
                              htmlFor="v-ca"
                              className="block text-xs font-medium text-[#52525B] mb-1"
                            >
                              Coeficiente de Aproveitamento (CA)
                            </label>
                            <input
                              id="v-ca"
                              type="text"
                              value={far}
                              onChange={(e) => setFar(e.target.value)}
                              placeholder="Ex: 1.0 (Até 480 m²)"
                              className="w-full rounded-lg border border-[#E4E4E7] px-3 py-2 text-sm"
                            />
                          </div>
                          <div>
                            <label
                              htmlFor="v-rec"
                              className="block text-xs font-medium text-[#52525B] mb-1"
                            >
                              Recuos Obrigatórios
                            </label>
                            <input
                              id="v-rec"
                              type="text"
                              value={setbacks}
                              onChange={(e) => setSetbacks(e.target.value)}
                              placeholder="Ex: Frontal 4m | Laterais 1,5m"
                              className="w-full rounded-lg border border-[#E4E4E7] px-3 py-2 text-sm"
                            />
                          </div>
                        </div>

                        <div>
                          <label
                            htmlFor="v-sum"
                            className="block text-xs font-medium text-[#52525B] mb-1"
                          >
                            Notas Técnicas & Parecer Preliminar
                          </label>
                          <textarea
                            id="v-sum"
                            rows={3}
                            value={summary}
                            onChange={(e) => setSummary(e.target.value)}
                            placeholder="Registre restrições de altura, taxa de permeabilidade, necessidade de VISA ou Bombeiros..."
                            className="w-full rounded-lg border border-[#E4E4E7] p-3 text-sm"
                          />
                        </div>

                        <div className="flex justify-end">
                          <button
                            type="submit"
                            className="inline-flex items-center gap-1.5 rounded-lg border border-[#E4E4E7] bg-[#F8F7F4] px-4 py-2 text-xs font-medium text-[#18181B] hover:bg-zinc-200/70 cursor-pointer"
                          >
                            <CheckCircle2 className="w-3.5 h-3.5 text-[#1F4E43]" />
                            Salvar Notas de Viabilidade
                          </button>
                        </div>
                      </form>
                    </div>
                  ) : (
                    <div className="py-12 text-center text-sm text-[#52525B]">
                      Selecione um lead para analisar a viabilidade.
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* 3. WORKSPACE DO PROJETO */}
          {architectTab === 'workspace' && activeProject && (
            <ProjectWorkspace project={activeProject} />
          )}

          {/* 4. EQUIPE & PERMISSÕES (ALLOWLIST DE ARQUITETOS) */}
          {architectTab === 'equipe' && (
            <div className="space-y-6">
              <div>
                <h1 className="font-editorial text-2xl sm:text-3xl text-[#18181B]">
                  Equipe & Permissões (Allowlist)
                </h1>
                <p className="text-sm text-[#52525B] mt-1">
                  Somente os e-mails autorizados nesta lista acessam o Painel do Arquiteto. Contas
                  públicas criadas fora dela entram exclusivamente como Cliente.
                </p>
              </div>

              {isAdmin ? (
                <form
                  onSubmit={handleAddTeamMember}
                  className="rounded-xl border border-[#E4E4E7] bg-white p-6 space-y-4"
                >
                  <div className="flex items-center justify-between gap-2 pb-3 border-b border-[#E4E4E7]">
                    <h2 className="text-sm font-semibold text-[#18181B] flex items-center gap-2">
                      <UserPlus className="w-4 h-4 text-[#1F4E43]" />
                      Autorizar Novo E-mail de Arquiteto ou Administrador
                    </h2>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                    <div>
                      <label htmlFor="tm-name" className="block text-xs font-medium text-[#52525B] mb-1">
                        Nome Completo *
                      </label>
                      <input
                        id="tm-name"
                        type="text"
                        required
                        value={newMemberName}
                        onChange={(e) => setNewMemberName(e.target.value)}
                        placeholder="Ex: Arq. Lucas Mendes"
                        className="w-full rounded-lg border border-[#E4E4E7] px-3 py-2 text-sm text-[#18181B]"
                      />
                    </div>
                    <div>
                      <label htmlFor="tm-email" className="block text-xs font-medium text-[#52525B] mb-1">
                        E-mail Google Autorizado *
                      </label>
                      <input
                        id="tm-email"
                        type="email"
                        required
                        value={newMemberEmail}
                        onChange={(e) => setNewMemberEmail(e.target.value)}
                        placeholder="arquiteto@gmail.com"
                        className="w-full rounded-lg border border-[#E4E4E7] px-3 py-2 text-sm font-mono text-[#18181B]"
                      />
                    </div>
                    <div>
                      <label htmlFor="tm-cau" className="block text-xs font-medium text-[#52525B] mb-1">
                        Registro CAU (opcional)
                      </label>
                      <input
                        id="tm-cau"
                        type="text"
                        value={newMemberCau}
                        onChange={(e) => setNewMemberCau(e.target.value)}
                        placeholder="Ex: CAU/SP A102345-0"
                        className="w-full rounded-lg border border-[#E4E4E7] px-3 py-2 text-sm font-mono text-[#18181B]"
                      />
                    </div>
                    <div>
                      <label htmlFor="tm-role" className="block text-xs font-medium text-[#52525B] mb-1">
                        Perfil de Acesso *
                      </label>
                      <select
                        id="tm-role"
                        value={newMemberRole}
                        onChange={(e) => setNewMemberRole(e.target.value as 'arquiteto' | 'admin')}
                        className="w-full rounded-lg border border-[#E4E4E7] bg-white px-3 py-2 text-sm text-[#18181B]"
                      >
                        <option value="arquiteto">Arquiteto (Backoffice)</option>
                        <option value="admin">Administrador (Total)</option>
                      </select>
                    </div>
                  </div>

                  <div className="flex justify-end">
                    <button
                      type="submit"
                      disabled={savingTeamMember}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-[#1F4E43] px-4 py-2 text-xs font-medium text-white hover:bg-[#173C33] disabled:opacity-60 cursor-pointer"
                    >
                      <UserPlus className="w-3.5 h-3.5" />
                      {savingTeamMember ? 'Autorizando...' : 'Autorizar E-mail na Equipe'}
                    </button>
                  </div>
                </form>
              ) : (
                <div className="rounded-xl border border-[#E4E4E7] bg-white p-4 text-xs text-[#52525B] flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4 text-[#1F4E43] shrink-0" />
                  <span>
                    Modo somente leitura: apenas usuários com perfil <strong>Administrador</strong>{' '}
                    podem incluir ou remover e-mails da equipe autorizada.
                  </span>
                </div>
              )}

              <div className="rounded-xl border border-[#E4E4E7] bg-white p-6">
                <h2 className="text-base font-semibold text-[#18181B] pb-4 border-b border-[#E4E4E7]">
                  E-mails Autorizados do Escritório ({teamMembers.length})
                </h2>

                <div className="overflow-x-auto mt-2">
                  <table className="w-full text-left border-collapse text-sm">
                    <thead>
                      <tr className="border-b border-[#E4E4E7] text-xs text-[#52525B]">
                        <th className="py-2.5 pr-4 font-medium">Profissional</th>
                        <th className="py-2.5 px-4 font-medium">E-mail Autorizado</th>
                        <th className="py-2.5 px-4 font-medium">CAU</th>
                        <th className="py-2.5 px-4 font-medium">Perfil</th>
                        <th className="py-2.5 px-4 font-medium">Status</th>
                        {isAdmin && <th className="py-2.5 pl-4 font-medium text-right">Ações</th>}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-zinc-100">
                      {teamMembers.map((member) => {
                        const isSelf =
                          member.email.toLowerCase() === currentUser?.email.toLowerCase();
                        return (
                          <tr key={member.id} className="hover:bg-zinc-50/70">
                            <td className="py-3 pr-4 font-medium text-[#18181B]">
                              {member.nomeCompleto}
                              {isSelf && (
                                <span className="ml-2 text-[11px] font-mono text-[#1F4E43]">
                                  (Você)
                                </span>
                              )}
                            </td>
                            <td className="py-3 px-4 font-mono text-xs text-[#18181B]">
                              {member.email}
                            </td>
                            <td className="py-3 px-4 font-mono text-xs text-[#52525B]">
                              {member.registroCau || '—'}
                            </td>
                            <td className="py-3 px-4">
                              {isAdmin && !isSelf ? (
                                <select
                                  aria-label={`Perfil de ${member.email}`}
                                  value={member.perfil}
                                  onChange={(e) =>
                                    updateTeamMemberAction(member.id, {
                                      perfil: e.target.value as 'admin' | 'arquiteto',
                                    })
                                  }
                                  className="rounded-lg border border-[#E4E4E7] bg-white px-2.5 py-1 text-xs font-medium text-[#18181B]"
                                >
                                  <option value="arquiteto">Arquiteto</option>
                                  <option value="admin">Admin</option>
                                </select>
                              ) : (
                                <span className="font-mono text-xs text-[#1F4E43] font-medium">
                                  {member.perfil === 'admin' ? 'Admin' : 'Arquiteto'}
                                </span>
                              )}
                            </td>
                            <td className="py-3 px-4">
                              {isAdmin && !isSelf ? (
                                <button
                                  type="button"
                                  onClick={() =>
                                    updateTeamMemberAction(member.id, { ativo: !member.ativo })
                                  }
                                  className={`rounded-md border px-2.5 py-1 text-xs font-medium cursor-pointer ${
                                    member.ativo
                                      ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                                      : 'border-zinc-200 bg-zinc-100 text-zinc-600'
                                  }`}
                                >
                                  {member.ativo ? 'Ativo' : 'Suspenso'}
                                </button>
                              ) : (
                                <span className="text-xs font-medium text-emerald-800">
                                  {member.ativo ? 'Ativo' : 'Suspenso'}
                                </span>
                              )}
                            </td>
                            {isAdmin && (
                              <td className="py-3 pl-4 text-right">
                                <button
                                  type="button"
                                  disabled={isSelf}
                                  onClick={() => deleteTeamMemberAction(member.id)}
                                  aria-label={`Remover ${member.email} da equipe`}
                                  className="inline-flex items-center gap-1 rounded-lg border border-rose-200 px-2.5 py-1 text-xs font-medium text-rose-700 hover:bg-rose-50 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                  Remover
                                </button>
                              </td>
                            )}
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}
        </main>
      </div>

      {/* Modal: Converter Lead em Projeto Ativo */}
      {showConvertModal && selectedLead && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-zinc-950/60 p-4"
          role="dialog"
          aria-modal="true"
        >
          <form
            onSubmit={handleConfirmConvert}
            className="w-full max-w-md rounded-xl border border-[#E4E4E7] bg-white p-6 shadow-xl space-y-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-semibold text-[#18181B] flex items-center gap-2">
                <Building2 className="w-4 h-4 text-[#1F4E43]" />
                Converter Lead em Projeto Ativo
              </h3>
              <button
                type="button"
                onClick={() => setShowConvertModal(false)}
                className="text-zinc-400 hover:text-zinc-700 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <p className="text-xs text-[#52525B]">
              Um checklist padrão (Trilha Técnica + Trilha Legal + Slots de Documentos) será criado e
              o cliente terá acesso imediato pelo Portal do Cliente (Visão 3).
            </p>

            <div>
              <label htmlFor="conv-name" className="block text-xs font-medium text-[#52525B] mb-1">
                Nome da Obra / Projeto *
              </label>
              <input
                id="conv-name"
                type="text"
                required
                value={convName}
                onChange={(e) => setConvName(e.target.value)}
                className="w-full rounded-lg border border-[#E4E4E7] px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label htmlFor="conv-addr" className="block text-xs font-medium text-[#52525B] mb-1">
                Endereço Completo
              </label>
              <input
                id="conv-addr"
                type="text"
                value={convAddress}
                onChange={(e) => setConvAddress(e.target.value)}
                className="w-full rounded-lg border border-[#E4E4E7] px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label htmlFor="conv-email" className="block text-xs font-medium text-[#52525B] mb-1">
                E-mail do Cliente para Acesso ao Portal *
              </label>
              <input
                id="conv-email"
                type="email"
                required
                value={convClientEmail}
                onChange={(e) => setConvClientEmail(e.target.value)}
                placeholder="cliente@empresa.com.br"
                className="w-full rounded-lg border border-[#E4E4E7] px-3 py-2 text-sm font-mono"
              />
            </div>

            <div>
              <label htmlFor="conv-iptu" className="block text-xs font-medium text-[#52525B] mb-1">
                Número do IPTU (Inscrição Cadastral)
              </label>
              <input
                id="conv-iptu"
                type="text"
                value={convIptu}
                onChange={(e) => setConvIptu(e.target.value)}
                placeholder="Ex: 041.112.0089-4"
                className="w-full rounded-lg border border-[#E4E4E7] px-3 py-2 text-sm font-mono"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowConvertModal(false)}
                className="rounded-lg border border-[#E4E4E7] px-4 py-2 text-xs font-medium text-[#18181B] cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="submit"
                className="rounded-lg bg-[#1F4E43] px-4 py-2 text-xs font-medium text-white hover:bg-[#173C33] cursor-pointer"
              >
                Criar Projeto Ativo
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
