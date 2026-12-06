import React, { useEffect, useState } from 'react';
import { Cookie, FileText, ShieldCheck, X } from 'lucide-react';

export type LegalModalType = 'termos' | 'privacidade' | null;

interface LegalModalProps {
  openModal: LegalModalType;
  onClose: () => void;
}

export const LegalDocumentModal: React.FC<LegalModalProps> = ({ openModal, onClose }) => {
  if (!openModal) return null;

  const isTerms = openModal === 'termos';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-zinc-950/60 p-4 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="legal-modal-title"
    >
      <div className="w-full max-w-2xl max-h-[85vh] flex flex-col rounded-xl border border-[#E4E4E7] bg-white shadow-xl overflow-hidden">
        <div className="flex items-center justify-between gap-4 border-b border-[#E4E4E7] px-6 py-4">
          <div className="flex items-center gap-2.5">
            {isTerms ? (
              <FileText className="w-5 h-5 text-[#1F4E43] shrink-0" aria-hidden="true" />
            ) : (
              <ShieldCheck className="w-5 h-5 text-[#1F4E43] shrink-0" aria-hidden="true" />
            )}
            <h2 id="legal-modal-title" className="font-editorial text-xl text-[#18181B]">
              {isTerms
                ? 'Termos de Uso da Plataforma'
                : 'Política de Privacidade e Proteção de Dados (LGPD)'}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar documento legal"
            className="h-9 w-9 rounded-lg border border-[#E4E4E7] flex items-center justify-center text-zinc-700 hover:bg-zinc-100 cursor-pointer"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        <div className="p-6 overflow-y-auto space-y-4 text-sm text-[#52525B] leading-relaxed">
          {isTerms ? (
            <>
              <p className="text-xs font-mono text-[#1F4E43]">
                Versão Base B2B AEC · Adequada para Escritórios de Arquitetura e Legalização
              </p>
              <div>
                <h3 className="font-semibold text-[#18181B]">1. Objeto e Escopo de Gestão</h3>
                <p className="mt-1">
                  Esta plataforma destina-se ao acompanhamento transparente de projetos
                  arquitetônicos e processos de aprovação legal junto a Prefeituras, Corpo de
                  Bombeiros, Vigilância Sanitária e Condomínios, incluindo a guarda digital de
                  pranchas técnicas, RRTs, matrículas e carnês de IPTU.
                </p>
              </div>
              <div>
                <h3 className="font-semibold text-[#18181B]">
                  2. Validade das Aprovações Formais de Etapa
                </h3>
                <p className="mt-1">
                  Ao acionar o comando de aprovação formal no Portal do Cliente, o contratante
                  atesta ciência do conteúdo da prancha vigente e autoriza o avanço para a fase
                  subsequente. Cada aceite é registrado com carimbo de data, hora e endereço IP no
                  Histórico Jurídico para fins de rastreabilidade contratual.
                </p>
              </div>
              <div>
                <h3 className="font-semibold text-[#18181B]">
                  3. Prazos de Órgãos Públicos e Exigências (Comunique-se)
                </h3>
                <p className="mt-1">
                  O escritório responsabiliza-se pelos prazos internos de elaboração técnica e
                  protocolo. Os prazos de análise externa dependem exclusivamente dos respectivos
                  órgãos públicos ou associações de condomínio, sendo exibidos separadamente no
                  indicador de tempo por responsável.
                </p>
              </div>
              <div>
                <h3 className="font-semibold text-[#18181B]">
                  4. Propriedade Intelectual e RRT
                </h3>
                <p className="mt-1">
                  Todas as pranchas e estudos preliminares disponibilizados permanecem protegidos
                  pela Lei de Direitos Autorais (Lei nº 9.610/1998) e vinculados ao Registro de
                  Responsabilidade Técnica (RRT/CAU) emitido pelo responsável técnico.
                </p>
              </div>
            </>
          ) : (
            <>
              <p className="text-xs font-mono text-[#1F4E43]">
                Conformidade com a Lei Geral de Proteção de Dados (Lei nº 13.709/2018)
              </p>
              <div>
                <h3 className="font-semibold text-[#18181B]">
                  1. Minimização e Finalidade da Coleta
                </h3>
                <p className="mt-1">
                  Coletamos apenas os dados estritamente necessários para análise de viabilidade
                  urbanística, formalização de protocolos e contato comercial: nome, e-mail,
                  WhatsApp, endereço/IPTU do imóvel e documentos comprobatórios de titularidade
                  (Matrícula, IPTU, RG/CPF ou Contrato Social).
                </p>
              </div>
              <div>
                <h3 className="font-semibold text-[#18181B]">
                  2. Guarda Segura de Documentos Sensíveis
                </h3>
                <p className="mt-1">
                  Documentos enviados no Cofre Digital (como matrícula imobiliária e identificação
                  dos proprietários) têm acesso restrito aos arquitetos autorizados do escritório e
                  ao titular da obra, sendo utilizados exclusivamente para instrução de processos
                  legais e emissão de RRT/Alvará.
                </p>
              </div>
              <div>
                <h3 className="font-semibold text-[#18181B]">
                  3. Registro de Auditoria e Segurança
                </h3>
                <p className="mt-1">
                  Para segurança jurídica de ambas as partes, uploads, validações e aprovações de
                  etapa registram data, hora e IP em trilha de auditoria imutável.
                </p>
              </div>
              <div>
                <h3 className="font-semibold text-[#18181B]">
                  4. Direitos do Titular e Contato do Encarregado (DPO)
                </h3>
                <p className="mt-1">
                  Você pode solicitar confirmação, correção, portabilidade ou eliminação de dados
                  pessoais (observados os prazos legais de guarda técnica do CAU) através do canal
                  privacidade@studiovertice.arq.br.
                </p>
              </div>
            </>
          )}
        </div>

        <div className="border-t border-[#E4E4E7] bg-[#F8F7F4] px-6 py-4 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl bg-[#18181B] px-5 py-2.5 text-xs font-medium text-white hover:bg-zinc-800 cursor-pointer"
          >
            Fechar Documento
          </button>
        </div>
      </div>
    </div>
  );
};

interface InstitutionalFooterProps {
  onOpenModal: (type: LegalModalType) => void;
  onReopenCookieBanner?: () => void;
}

export const InstitutionalFooter: React.FC<InstitutionalFooterProps> = ({
  onOpenModal,
  onReopenCookieBanner,
}) => {
  return (
    <footer className="border-t border-[#E4E4E7] bg-white py-10">
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6 space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-6 text-xs text-[#52525B]">
          <div className="md:col-span-6 space-y-1.5">
            <p className="text-sm font-semibold text-[#18181B]">
              Studio Vértice Arquitetura e Legalização Ltda.
            </p>
            <p>
              CNPJ: <span className="font-mono text-[#18181B]">00.000.000/0001-00</span>{' '}
              <span aria-hidden="true">·</span> Registro Profissional:{' '}
              <span className="font-mono text-[#18181B]">CAU/SP PJ-48291-0</span>
            </p>
            <p>
              Endereço: Av. Brigadeiro Faria Lima, 0000, Conj. 82 — Pinheiros, São Paulo/SP · CEP
              05426-000
            </p>
          </div>

          <div className="md:col-span-6 flex flex-col md:items-end justify-between gap-3">
            <nav aria-label="Links legais e institucionais" className="flex flex-wrap gap-5">
              <button
                type="button"
                onClick={() => onOpenModal('termos')}
                className="font-medium text-[#18181B] hover:text-[#1F4E43] underline underline-offset-4 cursor-pointer"
              >
                Termos de Uso
              </button>
              <button
                type="button"
                onClick={() => onOpenModal('privacidade')}
                className="font-medium text-[#18181B] hover:text-[#1F4E43] underline underline-offset-4 cursor-pointer"
              >
                Política de Privacidade (LGPD)
              </button>
              {onReopenCookieBanner && (
                <button
                  type="button"
                  onClick={onReopenCookieBanner}
                  className="font-medium text-[#52525B] hover:text-[#18181B] underline underline-offset-4 cursor-pointer"
                >
                  Preferências de Cookies
                </button>
              )}
            </nav>
            <p className="text-[11px] text-[#52525B]">
              Dados tratados conforme a Lei Geral de Proteção de Dados (Lei nº 13.709/2018).
            </p>
          </div>
        </div>
      </div>
    </footer>
  );
};

interface CookieConsentBannerProps {
  onOpenPrivacy: () => void;
  forceOpen?: boolean;
  onDismissForce?: () => void;
}

const COOKIE_STORAGE_KEY = 'sv_cookie_consent_v1';

export const CookieConsentBanner: React.FC<CookieConsentBannerProps> = ({
  onOpenPrivacy,
  forceOpen = false,
  onDismissForce,
}) => {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(COOKIE_STORAGE_KEY);
      if (!saved) {
        setVisible(true);
      }
    } catch {
      setVisible(true);
    }
  }, []);

  const handleSave = (choice: 'essential' | 'all') => {
    try {
      window.localStorage.setItem(COOKIE_STORAGE_KEY, choice);
    } catch {
      // ignore storage errors in restricted iframes
    }
    setVisible(false);
    if (onDismissForce) onDismissForce();
  };

  if (!visible && !forceOpen) return null;

  return (
    <aside
      aria-label="Aviso de privacidade e cookies"
      className="fixed bottom-4 left-4 right-4 sm:left-6 sm:right-auto sm:max-w-md z-30 rounded-xl border border-[#E4E4E7] bg-white p-4 shadow-lg"
    >
      <div className="flex items-start gap-3">
        <Cookie className="w-4 h-4 text-[#1F4E43] shrink-0 mt-0.5" aria-hidden="true" />
        <div className="text-xs text-[#52525B] leading-relaxed">
          <p className="font-semibold text-[#18181B]">Privacidade e Cookies</p>
          <p className="mt-1">
            Utilizamos cookies essenciais para manter sua sessão e preferências do portal. Consulte
            nossa{' '}
            <button
              type="button"
              onClick={onOpenPrivacy}
              className="font-medium text-[#1F4E43] underline underline-offset-2 cursor-pointer"
            >
              Política de Privacidade
            </button>
            .
          </p>
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => handleSave('essential')}
              className="rounded-lg border border-[#E4E4E7] bg-[#F8F7F4] px-3 py-1.5 text-xs font-medium text-[#18181B] hover:bg-zinc-200/70 cursor-pointer"
            >
              Apenas Essenciais
            </button>
            <button
              type="button"
              onClick={() => handleSave('all')}
              className="rounded-lg bg-[#1F4E43] px-3 py-1.5 text-xs font-medium text-white hover:bg-[#173C33] cursor-pointer"
            >
              Aceitar Cookies
            </button>
          </div>
        </div>
      </div>
    </aside>
  );
};
