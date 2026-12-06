/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { CheckCircle2 } from 'lucide-react';
import { StudioProvider, useStudio } from './context/StudioContext';
import { DemoSwitcherBar } from './components/DemoSwitcherBar';
import { PublicShowcaseView } from './views/PublicShowcaseView';
import { ArchitectBackofficeView } from './views/ArchitectBackofficeView';
import { ClientPortalView } from './views/ClientPortalView';
import { AuthModal } from './components/AuthModal';
import {
  CookieConsentBanner,
  LegalDocumentModal,
  LegalModalType,
} from './components/LegalCompliance';

const AppShell: React.FC = () => {
  const {
    activeView,
    currentUser,
    isAuthModalOpen,
    setIsAuthModalOpen,
    toastMessage,
  } = useStudio();
  const [legalModal, setLegalModal] = useState<LegalModalType>(null);
  const [forceCookieBanner, setForceCookieBanner] = useState(false);

  const isStaff =
    currentUser?.tipoConta === 'admin' || currentUser?.tipoConta === 'arquiteto';

  return (
    <div className="min-h-screen bg-[#F8F7F4] pt-12">
      <DemoSwitcherBar />

      {activeView === 'vitrine' && (
        <PublicShowcaseView
          onOpenLegalModal={(type) => setLegalModal(type)}
          onReopenCookies={() => setForceCookieBanner(true)}
        />
      )}
      {activeView === 'arquiteto' && isStaff && <ArchitectBackofficeView />}
      {activeView === 'cliente' && currentUser && (
        <ClientPortalView
          onOpenLegalModal={(type) => setLegalModal(type)}
          onReopenCookies={() => setForceCookieBanner(true)}
        />
      )}

      <AuthModal
        isOpen={isAuthModalOpen}
        onClose={() => setIsAuthModalOpen(false)}
        onOpenLegalModal={(type) => setLegalModal(type)}
      />

      <LegalDocumentModal openModal={legalModal} onClose={() => setLegalModal(null)} />

      <CookieConsentBanner
        onOpenPrivacy={() => setLegalModal('privacidade')}
        forceOpen={forceCookieBanner}
        onDismissForce={() => setForceCookieBanner(false)}
      />

      {toastMessage && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-5 right-5 z-50 max-w-sm rounded-xl border border-zinc-800 bg-[#18181B] px-4 py-3 text-xs font-medium text-white shadow-lg flex items-center gap-2.5"
        >
          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" aria-hidden="true" />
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
