import React from 'react';
import { Building2, Compass, Layers, LogIn, LogOut, UserCheck } from 'lucide-react';
import { useStudio } from '../context/StudioContext';
import { AppView } from '../types/aec';

export const DemoSwitcherBar: React.FC = () => {
  const {
    currentUser,
    authLoading,
    setIsAuthModalOpen,
    logout,
    activeView,
    setActiveView,
    projects,
    activeProjectId,
    setActiveProjectId,
    leads,
  } = useStudio();

  const isStaff =
    currentUser?.tipoConta === 'admin' || currentUser?.tipoConta === 'arquiteto';
  const newLeadsCount = leads.filter((l) => l.status === 'Novo Briefing').length;

  const visibleTabs: {
    id: AppView;
    label: string;
    shortLabel: string;
    icon: React.ComponentType<{ className?: string }>;
  }[] = [
    {
      id: 'vitrine',
      label: isStaff ? 'Visão 1: Vitrine & Briefing' : 'Vitrine & Briefing',
      shortLabel: 'Vitrine',
      icon: Compass,
    },
  ];

  if (isStaff) {
    visibleTabs.push({
      id: 'arquiteto',
      label: 'Visão 2: Painel do Arquiteto',
      shortLabel: 'Backoffice',
      icon: Layers,
    });
  }

  if (currentUser) {
    visibleTabs.push({
      id: 'cliente',
      label: isStaff ? 'Visão 3: Portal do Cliente' : 'Meu Portal de Obras',
      shortLabel: 'Portal',
      icon: UserCheck,
    });
  }

  const roleLabel =
    currentUser?.tipoConta === 'admin'
      ? 'Admin'
      : currentUser?.tipoConta === 'arquiteto'
      ? 'Arquiteto'
      : 'Cliente';

  return (
    <div className="fixed top-0 inset-x-0 z-40 bg-[#18181B] text-zinc-100 border-b border-zinc-800">
      <div className="max-w-[1440px] mx-auto px-3 sm:px-6 h-12 flex items-center justify-between gap-3">
        <div className="hidden lg:flex items-center gap-2 text-xs text-zinc-400 whitespace-nowrap shrink-0">
          <Building2 className="w-3.5 h-3.5 text-zinc-300" aria-hidden="true" />
          <span className="font-medium text-zinc-200">Studio Vértice</span>
          {currentUser && (
            <>
              <span aria-hidden="true">·</span>
              <span className="text-zinc-300">
                {currentUser.nome} ({roleLabel})
              </span>
            </>
          )}
        </div>

        {/* Role-aware View Switcher */}
        <nav
          aria-label="Alternar área da plataforma"
          className="flex items-center gap-1 bg-zinc-900/90 p-1 rounded-lg border border-zinc-800 overflow-x-auto"
        >
          {visibleTabs.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeView === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveView(tab.id)}
                className={`inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  isActive
                    ? 'bg-[#1F4E43] text-white shadow-sm'
                    : 'text-zinc-300 hover:text-white hover:bg-zinc-800'
                }`}
              >
                <Icon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span className="hidden sm:inline">{tab.label}</span>
                <span className="sm:hidden">{tab.shortLabel}</span>
                {tab.id === 'arquiteto' && newLeadsCount > 0 && (
                  <span className="ml-0.5 font-mono text-[10px] px-1.5 py-0.2 rounded bg-amber-500/20 text-amber-300 tabular-nums">
                    +{newLeadsCount}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {/* Right Controls: Project Selector (Visão 3) + Auth Button */}
        <div className="flex items-center gap-2 shrink-0">
          {activeView === 'cliente' && projects.length > 0 && (
            <div className="flex items-center gap-2">
              <label
                htmlFor="demo-active-project"
                className="hidden md:inline text-[11px] text-zinc-400 whitespace-nowrap"
              >
                {isStaff ? 'Projeto Ativo:' : 'Minha Obra:'}
              </label>
              <select
                id="demo-active-project"
                value={activeProjectId}
                onChange={(e) => setActiveProjectId(e.target.value)}
                className="bg-zinc-900 border border-zinc-700 text-zinc-100 text-xs rounded-md px-2.5 py-1.5 max-w-[155px] sm:max-w-[220px] truncate focus:outline-none focus:ring-2 focus:ring-[#1F4E43] cursor-pointer"
              >
                {projects.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} ({p.clientName.split(' ')[0]})
                  </option>
                ))}
              </select>
            </div>
          )}

          {!authLoading &&
            (currentUser ? (
              <button
                type="button"
                onClick={logout}
                className="inline-flex items-center gap-1.5 rounded-md border border-zinc-700 bg-zinc-900 px-2.5 py-1.5 text-xs font-medium text-zinc-200 hover:bg-zinc-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Sair</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setIsAuthModalOpen(true)}
                className="inline-flex items-center gap-1.5 rounded-md bg-[#1F4E43] px-3 py-1.5 text-xs font-medium text-white hover:bg-[#173C33] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <LogIn className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Entrar / Criar Conta</span>
              </button>
            ))}
        </div>
      </div>
    </div>
  );
};
