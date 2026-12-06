import React, { useState } from 'react';
import { Building2, CheckCircle2, Lock, ShieldCheck, UserCheck, X } from 'lucide-react';
import { useStudio } from '../context/StudioContext';
import { LegalModalType } from './LegalCompliance';

interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  onOpenLegalModal: (type: LegalModalType) => void;
}

export const AuthModal: React.FC<AuthModalProps> = ({
  isOpen,
  onClose,
  onOpenLegalModal,
}) => {
  const { signInWithGoogle, authError, isSigningIn } = useStudio();
  const [lgpdChecked, setLgpdChecked] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleGoogleLogin = async (isClientRegistration: boolean) => {
    setLocalError(null);
    if (isClientRegistration && !lgpdChecked) {
      setLocalError(
        'Marque o consentimento da Política de Privacidade para criar sua conta de cliente.'
      );
      return;
    }
    const ok = await signInWithGoogle(lgpdChecked);
    if (ok) {
      onClose();
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-zinc-950/60 p-4 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="auth-modal-title"
    >
      <div className="w-full max-w-lg rounded-xl border border-[#E4E4E7] bg-white shadow-xl overflow-hidden">
        <div className="flex items-center justify-between gap-4 border-b border-[#E4E4E7] px-6 py-4">
          <div className="flex items-center gap-2.5">
            <Building2 className="w-5 h-5 text-[#1F4E43]" aria-hidden="true" />
            <div>
              <h2 id="auth-modal-title" className="font-editorial text-xl text-[#18181B]">
                Acesso ao Portal Studio Vértice
              </h2>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar janela de login"
            className="h-9 w-9 rounded-lg border border-[#E4E4E7] flex items-center justify-center text-zinc-700 hover:bg-zinc-100 cursor-pointer"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        <div className="p-6 space-y-5">
          {/* Architect / Existing User Sign-In */}
          <div className="rounded-xl border border-[#E4E4E7] bg-[#F8F7F4] p-4 space-y-3">
            <div className="flex items-start gap-3">
              <Lock className="w-4 h-4 text-[#1F4E43] shrink-0 mt-0.5" aria-hidden="true" />
              <div className="text-xs text-[#52525B] leading-relaxed">
                <p className="text-sm font-semibold text-[#18181B]">
                  Já possui acesso ou é Arquiteto autorizado?
                </p>
                <p className="mt-0.5">
                  E-mails cadastrados na lista de permissões do escritório entram automaticamente no{' '}
                  <strong className="text-[#18181B]">Painel do Arquiteto</strong>. Clientes já
                  cadastrados entram direto em suas obras.
                </p>
              </div>
            </div>

            <button
              type="button"
              disabled={isSigningIn}
              onClick={() => handleGoogleLogin(false)}
              className="w-full inline-flex items-center justify-center gap-2.5 rounded-xl bg-[#18181B] px-4 py-3 text-sm font-medium text-white hover:bg-zinc-800 disabled:opacity-60 transition-colors cursor-pointer"
            >
              <ShieldCheck className="w-4 h-4 text-emerald-400" aria-hidden="true" />
              {isSigningIn ? 'Autenticando...' : 'Entrar com Conta Google'}
            </button>
          </div>

          {/* Client-only Registration */}
          <div className="rounded-xl border border-[#E4E4E7] bg-white p-4 space-y-3">
            <div className="flex items-start gap-3">
              <UserCheck className="w-4 h-4 text-[#1F4E43] shrink-0 mt-0.5" aria-hidden="true" />
              <div className="text-xs text-[#52525B] leading-relaxed">
                <p className="text-sm font-semibold text-[#18181B]">
                  Novo Cliente? Criar Conta no Portal
                </p>
                <p className="mt-0.5">
                  O cadastro público cria exclusivamente acesso de{' '}
                  <strong className="text-[#18181B]">Cliente</strong> para acompanhar sua obra,
                  enviar documentos e aprovar etapas.
                </p>
              </div>
            </div>

            <label
              htmlFor="auth-lgpd-consent"
              className="flex items-start gap-2.5 rounded-lg border border-[#E4E4E7] bg-[#F8F7F4] p-3 text-xs text-[#18181B] leading-relaxed cursor-pointer"
            >
              <input
                id="auth-lgpd-consent"
                type="checkbox"
                checked={lgpdChecked}
                onChange={(e) => setLgpdChecked(e.target.checked)}
                className="mt-0.5 h-4 w-4 rounded border-zinc-400 text-[#1F4E43] shrink-0 cursor-pointer"
              />
              <span>
                Li e concordo com a{' '}
                <button
                  type="button"
                  onClick={() => onOpenLegalModal('privacidade')}
                  className="font-semibold text-[#1F4E43] underline underline-offset-2 cursor-pointer"
                >
                  Política de Privacidade
                </button>{' '}
                e os{' '}
                <button
                  type="button"
                  onClick={() => onOpenLegalModal('termos')}
                  className="font-semibold text-[#1F4E43] underline underline-offset-2 cursor-pointer"
                >
                  Termos de Uso
                </button>{' '}
                para criação da conta de cliente (LGPD). *
              </span>
            </label>

            <button
              type="button"
              disabled={isSigningIn}
              onClick={() => handleGoogleLogin(true)}
              className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#1F4E43] px-4 py-3 text-sm font-medium text-white hover:bg-[#173C33] disabled:opacity-60 transition-colors cursor-pointer"
            >
              <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
              {isSigningIn ? 'Criando acesso...' : 'Criar Conta de Cliente com Google'}
            </button>
          </div>

          {(localError || authError) && (
            <p
              role="alert"
              className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-800"
            >
              {localError || authError}
            </p>
          )}
        </div>
      </div>
    </div>
  );
};
