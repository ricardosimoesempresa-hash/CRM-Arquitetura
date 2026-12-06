/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { CheckCircle2 } from 'lucide-react';
import { StudioProvider, useStudio } from './context/StudioContext';
import { DemoSwitcherBar } from './components/DemoSwitcherBar';
import { PublicShowcaseView } from './views/PublicShowcaseView';
import { ArchitectBackofficeView } from './views/ArchitectBackofficeView';
import { ClientPortalView } from './views/ClientPortalView';

const AppShell: React.FC = () => {
  const { activeView, toastMessage } = useStudio();

  return (
    <div className="min-h-screen bg-[#F8F7F4] pt-12">
      <DemoSwitcherBar />

      {activeView === 'vitrine' && <PublicShowcaseView />}
      {activeView === 'arquiteto' && <ArchitectBackofficeView />}
      {activeView === 'cliente' && <ClientPortalView />}

      {toastMessage && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-5 right-5 z-50 max-w-sm rounded-xl border border-zinc-800 bg-[#18181B] px-4 py-3 text-xs font-medium text-white shadow-lg flex items-center gap-2.5"
        >
          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>{toastMessage}</span>
        </div>
      )}
    </div>
  );
};

export default function App() {
  return (
    <StudioProvider>
      <AppShell />
    </StudioProvider>
  );
}
