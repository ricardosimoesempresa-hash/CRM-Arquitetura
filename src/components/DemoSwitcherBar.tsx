import React from 'react';
import { Building2, Compass, Layers, UserCheck } from 'lucide-react';
import { useStudio } from '../context/StudioContext';
import { AppView } from '../types/aec';

const VIEW_TABS: { id: AppView; label: string; shortLabel: string; icon: React.ComponentType<{ className?: string }> }[] = [
  {
    id: 'vitrine',
    label: 'Visão 1: Vitrine & Briefing',
    shortLabel: '1. Vitrine',
    icon: Compass,
  },
  {
    id: 'arquiteto',
    label: 'Visão 2: Painel do Arquiteto',
    shortLabel: '2. Backoffice',
    icon: Layers,
  },
  {
    id: 'cliente',
    label: 'Visão 3: Portal do Cliente',
    shortLabel: '3. Cliente',
    icon: UserCheck,
  },
];

export const DemoSwitcherBar: React.FC = () => {
  const {
    activeView,
    setActiveView,
    projects,
    activeProjectId,
    setActiveProjectId,
    leads,
  } = useStudio();

  const newLeadsCount = leads.filter((l) => l.status === 'Novo Briefing').length;

  return (
    <div className="fixed top-0 inset-x-0 z-40 bg-[#18181B] text-zinc-100 border-b border-zinc-800">
      <div className="max-w-[1440px] mx-auto px-3 sm:px-6 h-12 flex items-center justify-between gap-3">
        <div className="hidden lg:flex items-center gap-2 text-xs text-zinc-400 whitespace-nowrap shrink-0">
          <Building2 className="w-3.5 h-3.5 text-zinc-300" />
          <span className="font-medium text-zinc-200">Modo Demonstração</span>
          <span aria-hidden="true">·</span>
          <span>Estado compartilhado em tempo real</span>
        </div>

        {/* 3-View Switcher */}
        <nav
          aria-label="Alternar visão do sistema"
          className="flex items-center gap-1 bg-zinc-900/90 p-1 rounded-lg border border-zinc-800 overflow-x-auto"
        >
          {VIEW_TABS.map((tab) => {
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
                <Icon className="w-3.5 h-3.5 shrink-0" />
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

        {/* Active Project Selector for View 3 */}
        <div className="flex items-center gap-2 shrink-0">
          {activeView === 'cliente' ? (
            <div className="flex items-center gap-2">
              <label
                htmlFor="demo-active-project"
                className="hidden md:inline text-[11px] text-zinc-400 whitespace-nowrap"
              >
                Projeto Ativo:
              </label>
              <select
                id="demo-active-project"
                value={activeProjectId}
                onChange={(e) => setActiveProjectId(e.target.value)}
                className="bg-zinc-900 border border-zinc-700 text-zinc-100 text-xs rounded-md px-2.5 py-1.5 max-w-[175px] sm:max-w-[240px] truncate focus:outline-none focus:ring-2 focus:ring-[#1F4E43] cursor-pointer"
              >
                {projects.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} ({p.clientName.split(' ')[0]})
                  </option>
                ))}
              </select>
            </div>
          ) : (
            <span className="hidden md:inline text-[11px] font-mono text-zinc-400 whitespace-nowrap">
              {projects.length} obras · {leads.length} leads
            </span>
          )}
        </div>
      </div>
    </div>
  );
};
