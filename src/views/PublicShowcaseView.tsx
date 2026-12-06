import React, { useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Building,
  Check,
  CheckCircle2,
  FilePlus2,
  MapPin,
  Paperclip,
  Scale,
  Trash2,
  X,
} from 'lucide-react';
import { PORTFOLIO_CASES } from '../data/initialData';
import { useStudio } from '../context/StudioContext';
import { Lead, PortfolioCase } from '../types/aec';
import { InstitutionalFooter, LegalModalType } from '../components/LegalCompliance';

const DEMAND_OPTIONS: {
  value: Lead['demandType'];
  title: string;
  desc: string;
}[] = [
  {
    value: 'Construção Nova',
    title: 'Construção Nova',
    desc: 'Projeto completo do zero com aprovação de Alvará em Prefeitura e Condomínio.',
  },
  {
    value: 'Reforma Comercial',
    title: 'Reforma Comercial',
    desc: 'Clínicas, restaurantes, escritórios e lojas com adequação Bombeiros e VISA.',
  },
  {
    value: 'Regularização de Obra',
    title: 'Regularização de Obra',
    desc: 'Anistia, as-built, averbação de área construída e emissão de Habite-se.',
  },
  {
    value: 'Interiores',
    title: 'Interiores & RRT Reforma',
    desc: 'Arquitetura de interiores com laudo NBR 16280 para aprovação em condomínio.',
  },
];

const PROPERTY_TYPES: Lead['propertyType'][] = [
  'Terreno',
  'Casa',
  'Sala Comercial',
  'Galpão',
];

const DOC_OPTIONS = [
  'Matrícula do Imóvel',
  'Carnê de IPTU',
  'Levantamento Topográfico',
  'Nenhum ainda',
];

const INVESTMENT_RANGES = [
  'Até R$ 500 mil',
  'R$ 500 mil a R$ 1,5 mi',
  'R$ 1,5 mi a R$ 4 mi',
  'Acima de R$ 4 mi',
];

interface PublicShowcaseViewProps {
  onOpenLegalModal: (type: LegalModalType) => void;
  onReopenCookies: () => void;
}

export const PublicShowcaseView: React.FC<PublicShowcaseViewProps> = ({
  onOpenLegalModal,
  onReopenCookies,
}) => {
  const {
    currentUser,
    setIsAuthModalOpen,
    addLeadFromBriefing,
    setActiveView,
    setArchitectTab,
  } = useStudio();

  const [selectedCase, setSelectedCase] = useState<PortfolioCase | null>(null);
  const [heroImgFailed, setHeroImgFailed] = useState(false);
  const [failedCaseImgs, setFailedCaseImgs] = useState<Record<string, boolean>>({});

  // Multi-step Briefing State
  const [step, setStep] = useState<number>(1);
  const [demandType, setDemandType] = useState<Lead['demandType']>('Construção Nova');
  const [cityNeighborhood, setCityNeighborhood] = useState('');
  const [propertyType, setPropertyType] = useState<Lead['propertyType']>('Terreno');
  const [inCondominium, setInCondominium] = useState<boolean>(true);
  const [condominiumName, setCondominiumName] = useState('');
  const [docsInHand, setDocsInHand] = useState<string[]>(['Matrícula do Imóvel', 'Carnê de IPTU']);
  const [attachedFiles, setAttachedFiles] = useState<string[]>([]);
  const [estimatedAreaM2, setEstimatedAreaM2] = useState<string>('380');
  const [investmentRange, setInvestmentRange] = useState<string>('R$ 1,5 mi a R$ 4 mi');
  const [clientName, setClientName] = useState('');
  const [clientEmail, setClientEmail] = useState('');
  const [clientWhatsApp, setClientWhatsApp] = useState('');
  const [lgpdConsent, setLgpdConsent] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submittedLead, setSubmittedLead] = useState<Lead | null>(null);

  const toggleDocOption = (option: string) => {
    if (option === 'Nenhum ainda') {
      setDocsInHand(['Nenhum ainda']);
      return;
    }
    setDocsInHand((prev) => {
      const filtered = prev.filter((item) => item !== 'Nenhum ainda');
      if (filtered.includes(option)) {
        return filtered.filter((item) => item !== option);
      }
      return [...filtered, option];
    });
  };

  const handleSimulateAttach = () => {
    const samples = [
      'Matricula_Imovel_Atualizada.pdf',
      'Carne_IPTU_2026.pdf',
      'Topografia_Planialtimetrica.pdf',
      'Planta_Base_Condominio.pdf',
    ];
    const nextFile = samples[attachedFiles.length % samples.length];
    if (!attachedFiles.includes(nextFile)) {
      setAttachedFiles((prev) => [...prev, nextFile]);
    } else {
      setAttachedFiles((prev) => [...prev, `Anexo_${prev.length + 1}.pdf`]);
    }
  };

  const handleRealFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setAttachedFiles((prev) => [...prev, file.name]);
    }
    e.target.value = '';
  };

  const handleNextStep = () => {
    setFormError(null);
    if (step === 2 && !cityNeighborhood.trim()) {
      setFormError('Informe a cidade e o bairro do imóvel para continuarmos.');
      return;
    }
    setStep((prev) => Math.min(4, prev + 1));
  };

  const handleSubmitBriefing = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (!clientName.trim() || !clientEmail.trim() || !clientWhatsApp.trim()) {
      setFormError('Preencha nome completo, e-mail e WhatsApp para receber seu estudo.');
      return;
    }
    if (!clientEmail.includes('@')) {
      setFormError('Informe um endereço de e-mail válido.');
      return;
    }
    if (!lgpdConsent) {
      setFormError(
        'É necessário concordar com a Política de Privacidade e autorizar o uso dos dados para análise do projeto.'
      );
      return;
    }

    setIsSubmitting(true);
    try {
      const areaParsed = Math.max(20, Number(estimatedAreaM2) || 200);
      const created = await addLeadFromBriefing({
        demandType,
        cityNeighborhood: cityNeighborhood.trim(),
        propertyType,
        inCondominium,
        condominiumName: inCondominium ? condominiumName.trim() || undefined : undefined,
        docsInHand: docsInHand.length > 0 ? docsInHand : ['Nenhum ainda'],
        attachedFiles,
        estimatedAreaM2: areaParsed,
        investmentRange,
        clientName: clientName.trim(),
        clientEmail: clientEmail.trim(),
        clientWhatsApp: clientWhatsApp.trim(),
      });

      if (created) {
        setSubmittedLead(created);
      } else {
        setFormError('Não foi possível registrar o briefing. Verifique seus dados e tente novamente.');
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const resetBriefing = () => {
    setSubmittedLead(null);
    setStep(1);
    setCityNeighborhood('');
    setCondominiumName('');
    setAttachedFiles([]);
    setClientName('');
    setClientEmail('');
    setClientWhatsApp('');
    setLgpdConsent(false);
    setFormError(null);
  };

  const scrollToBriefing = () => {
    const el = document.getElementById('briefing-inteligente');
    if (el) el.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <div className="min-h-screen bg-[#F8F7F4] text-[#18181B]">
      {/* Studio Public Top Bar (3-zone contract) */}
      <header className="border-b border-[#E4E4E7] bg-[#F8F7F4]/95 backdrop-blur-sm">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
          <a
            href="#topo-vitrine"
            className="font-editorial text-xl font-medium tracking-tight text-[#18181B] whitespace-nowrap shrink-0"
          >
            Studio Vértice
          </a>

          <nav
            aria-label="Navegação do escritório"
            className="hidden md:flex items-center gap-7 text-sm font-medium text-[#52525B]"
          >
            <a href="#metodologia" className="hover:text-[#18181B] transition-colors whitespace-nowrap shrink-0">
              Metodologia
            </a>
            <a href="#portfolio" className="hover:text-[#18181B] transition-colors whitespace-nowrap shrink-0">
              Portfólio
            </a>
            <a href="#aprovacoes" className="hover:text-[#18181B] transition-colors whitespace-nowrap shrink-0">
              Aprovações
            </a>
            <a href="#briefing-inteligente" className="hover:text-[#18181B] transition-colors whitespace-nowrap shrink-0">
              Briefing
            </a>
          </nav>

          <div className="shrink-0">
            <button
              type="button"
              onClick={scrollToBriefing}
              className="rounded-lg bg-[#1F4E43] px-4 py-2 text-xs sm:text-sm font-medium text-white hover:bg-[#173C33] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Iniciar Briefing
            </button>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section id="topo-vitrine" className="max-w-[1200px] mx-auto px-4 sm:px-6 pt-12 pb-14 lg:pt-16 lg:pb-20">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
          <div className="lg:col-span-6 flex flex-col justify-between">
            <div>
              <p className="text-xs sm:text-sm text-[#52525B] mb-4">
                Studio Vértice Arquitetura & Legalização <span aria-hidden="true">·</span>{' '}
                <span className="font-mono text-[#18181B]">CAU/SP PJ-48291-0</span>
              </p>

              <h1 className="font-editorial text-[clamp(2.2rem,3.8vw,3.45rem)] leading-[1.08] tracking-tight font-normal text-[#18181B]">
                Projetamos seu espaço e resolvemos toda a burocracia de aprovação
              </h1>

              <p className="mt-5 text-base sm:text-[17px] leading-relaxed text-[#52525B] max-w-[54ch]">
                Da concepção arquitetônica ao Alvará emitido. Conduzimos em paralelo o projeto
                técnico e os processos em Prefeitura, Corpo de Bombeiros, Vigilância Sanitária e
                Condomínios com acompanhamento jurídico em tempo real.
              </p>
            </div>

            <div className="mt-8 flex flex-wrap items-center gap-4">
              <button
                type="button"
                onClick={scrollToBriefing}
                className="inline-flex items-center gap-2 rounded-xl bg-[#1F4E43] px-6 py-3.5 text-sm font-medium text-white hover:bg-[#173C33] transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                Iniciar Briefing Inteligente
                <ArrowRight className="w-4 h-4" />
              </button>
              <a
                href="#portfolio"
                className="inline-flex items-center gap-2 rounded-xl border border-[#E4E4E7] bg-white px-5 py-3.5 text-sm font-medium text-[#18181B] hover:bg-zinc-50 transition-colors whitespace-nowrap shrink-0"
              >
                Ver Obras Aprovadas
              </a>
            </div>
          </div>

          <div className="lg:col-span-6">
            <div className="h-full min-h-[280px] rounded-xl border border-[#E4E4E7] bg-white overflow-hidden relative">
              {!heroImgFailed ? (
                <img
                  src="/src/assets/images/hero_studio_architecture_1796524111882.jpg"
                  alt="Pavilhão contemporâneo projetado pelo Studio Vértice em concreto aparente e madeira freijó"
                  referrerPolicy="no-referrer"
                  onError={() => setHeroImgFailed(true)}
                  className="w-full h-full object-cover min-h-[300px] lg:min-h-[400px]"
                />
              ) : (
                <div className="w-full h-full min-h-[340px] bg-gradient-to-br from-zinc-100 to-zinc-200 flex flex-col items-center justify-center p-8 text-center">
                  <Building className="w-10 h-10 text-[#1F4E43] mb-3" />
                  <p className="font-editorial text-lg text-[#18181B]">Studio Vértice</p>
                  <p className="text-xs text-[#52525B]">Arquitetura Contemporânea & Legalização</p>
                </div>
              )}
              <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 via-black/40 to-transparent p-5 text-white">
                <p className="text-xs text-zinc-200">
                  Sede Studio Vértice · Alto de Pinheiros, São Paulo
                </p>
                <p className="text-sm font-medium mt-0.5">
                  Arquitetura autoral integrada à engenharia legal e licenciamento
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Full-Width Feature Capabilities Strip below hero split (no fabricated social proof) */}
        <div className="mt-10 grid grid-cols-1 md:grid-cols-3 border border-[#E4E4E7] rounded-xl bg-white divide-y md:divide-y-0 md:divide-x divide-[#E4E4E7]">
          <div className="p-5 sm:p-6">
            <p className="font-mono text-xs font-semibold text-[#1F4E43]">01 · Fluxo Unificado</p>
            <p className="text-sm font-semibold text-[#18181B] mt-1.5">
              Projeto Legal e Executivo integrados
            </p>
            <p className="text-xs text-[#52525B] mt-1 leading-relaxed">
              Prefeitura, Corpo de Bombeiros, Vigilância Sanitária e Condomínios acompanhados em
              paralelo no mesmo cronograma.
            </p>
          </div>
          <div className="p-5 sm:p-6">
            <p className="font-mono text-xs font-semibold text-[#1F4E43]">02 · Gestão de Exigências</p>
            <p className="text-sm font-semibold text-[#18181B] mt-1.5">
              Controle de Comunique-se com prazo fatal
            </p>
            <p className="text-xs text-[#52525B] mt-1 leading-relaxed">
              Cada protocolo municipal tem contagem de dias por responsável, separando prazos do
              escritório, cliente e órgão público.
            </p>
          </div>
          <div className="p-5 sm:p-6">
            <p className="font-mono text-xs font-semibold text-[#1F4E43]">03 · Cofre & Auditoria</p>
            <p className="text-sm font-semibold text-[#18181B] mt-1.5">
              Aceite formal de etapas com validade documental
            </p>
            <p className="text-xs text-[#52525B] mt-1 leading-relaxed">
              Cada prancha, RRT, matrícula e aprovação de etapa fica registrada com carimbo de data,
              hora e endereço IP.
            </p>
          </div>
        </div>
      </section>

      {/* Metodologia Dual-Track */}
      <section id="metodologia" className="border-t border-[#E4E4E7] bg-white py-14 lg:py-16">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6">
          <div className="max-w-2xl">
            <p className="text-xs font-mono text-[#1F4E43]">Método Dual-Track</p>
            <h2 className="font-editorial text-2xl sm:text-3xl font-normal text-[#18181B] mt-2">
              Design e legislação caminham juntos desde o primeiro traço
            </h2>
          </div>

          <div className="mt-10 grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="rounded-xl border border-[#E4E4E7] bg-[#F8F7F4] p-6">
              <p className="font-mono text-xs text-[#52525B]">01. Viabilidade Urbanística</p>
              <h3 className="text-base font-semibold text-[#18181B] mt-2">
                Estudo de Zoneamento antes da compra ou reforma
              </h3>
              <p className="text-sm text-[#52525B] leading-relaxed mt-2">
                Conferimos Taxa de Ocupação, Coeficiente de Aproveitamento, recuos e restrições de
                condomínio antes de iniciar qualquer prancha.
              </p>
            </div>

            <div className="rounded-xl border border-[#E4E4E7] bg-[#F8F7F4] p-6">
              <p className="font-mono text-xs text-[#52525B]">02. Trilha Técnica & Legal Paralela</p>
              <h3 className="text-base font-semibold text-[#18181B] mt-2">
                Protocolos simultâneos em todos os órgãos
              </h3>
              <p className="text-sm text-[#52525B] leading-relaxed mt-2">
                Enquanto detalhamos o Executivo para obra, nossa equipe acompanha Prefeitura,
                Bombeiros (AVCB/CLCB) e COVISA sem gargalos.
              </p>
            </div>

            <div className="rounded-xl border border-[#E4E4E7] bg-[#F8F7F4] p-6">
              <p className="font-mono text-xs text-[#52525B]">03. Transparência no Portal</p>
              <h3 className="text-base font-semibold text-[#18181B] mt-2">
                Saiba exatamente com quem está o prazo
              </h3>
              <p className="text-sm text-[#52525B] leading-relaxed mt-2">
                Você acompanha pelo Portal do Cliente quantos dias estão com o escritório, com o
                órgão público ou aguardando um documento seu.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Portfólio com Ficha Técnica de Bastidores */}
      <section id="portfolio" className="max-w-[1200px] mx-auto px-4 sm:px-6 py-16">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
          <div>
            <p className="text-xs font-mono text-[#1F4E43]">Portfólio & Espaço para Casos Reais</p>
            <h2 className="font-editorial text-2xl sm:text-3xl font-normal text-[#18181B] mt-2">
              Exemplos demonstrativos de dossiê técnico e legal
            </h2>
          </div>
          <p className="text-sm text-[#52525B] max-w-md">
            Estudos ilustrativos de tipologia. Clique em qualquer cartão para abrir a estrutura da
            ficha técnica (zoneamento, RRT e etapas legais) reservada aos projetos reais do escritório.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {PORTFOLIO_CASES.map((item) => {
            const hasPhoto = Boolean(item.imageUrl) && !failedCaseImgs[item.id];
            return (
              <article
                key={item.id}
                className="rounded-xl border border-[#E4E4E7] bg-white overflow-hidden flex flex-col justify-between transition-colors hover:border-zinc-300"
              >
                <div>
                  <div className="aspect-[16/10] bg-zinc-100 border-b border-[#E4E4E7] overflow-hidden">
                    {hasPhoto ? (
                      <img
                        src={item.imageUrl}
                        alt={`${item.title} — ${item.location}`}
                        referrerPolicy="no-referrer"
                        onError={() =>
                          setFailedCaseImgs((prev) => ({ ...prev, [item.id]: true }))
                        }
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="w-full h-full blueprint-grid bg-[#F8F7F4] p-6 flex flex-col justify-between">
                        <div className="flex items-center justify-between text-xs font-mono text-[#52525B]">
                          <span>{item.zoningCode}</span>
                          <span>{item.rrtCode}</span>
                        </div>
                        <div className="my-auto">
                          <p className="font-editorial text-2xl text-[#18181B]">{item.title}</p>
                          <p className="text-sm text-[#52525B] mt-1">{item.behindTheScenes.timelineBreakdown}</p>
                        </div>
                        <div className="flex items-center justify-between text-xs text-[#1F4E43] font-medium">
                          <span>Prancha Executiva & AVCB Definitivo</span>
                          <span className="font-mono tabular-nums">{item.areaM2} m²</span>
                        </div>
                      </div>
                    )}
                  </div>

                  <div className="p-6">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-[#52525B]">
                      <span>{item.typology}</span>
                      <span aria-hidden="true">·</span>
                      <span>{item.location}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono tabular-nums text-[#18181B]">{item.areaM2} m²</span>
                    </div>

                    <h3 className="font-editorial text-xl text-[#18181B] mt-2">{item.title}</h3>
                    <p className="text-sm text-[#52525B] leading-relaxed mt-2">{item.summary}</p>
                  </div>
                </div>

                <div className="px-6 pb-6 pt-3 border-t border-zinc-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex items-center gap-2 text-xs font-medium text-[#1F4E43]">
                    <CheckCircle2 className="w-4 h-4 shrink-0" />
                    <span>{item.approvalHighlight}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setSelectedCase(item)}
                    className="text-xs font-semibold text-[#18181B] hover:text-[#1F4E43] underline underline-offset-4 whitespace-nowrap shrink-0 cursor-pointer text-left sm:text-right"
                  >
                    Ver Ficha Técnica
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      </section>

      {/* Órgãos Atendidos */}
      <section id="aprovacoes" className="border-y border-[#E4E4E7] bg-white py-12">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-5">
            <p className="text-xs font-mono text-[#1F4E43]">Escopo Regulatório</p>
            <h2 className="font-editorial text-2xl font-normal text-[#18181B] mt-1">
              Gestão completa de aprovações e exigências
            </h2>
          </div>
          <div className="lg:col-span-7 grid grid-cols-2 sm:grid-cols-4 gap-4">
            {[
              { title: 'Prefeituras', sub: 'Alvará, Aprova Rápido e Habite-se' },
              { title: 'Bombeiros', sub: 'CLCB, PT e emissão de AVCB' },
              { title: 'VISA / COVISA', sub: 'LTA sanitário e RDC 50' },
              { title: 'Condomínios', sub: 'Análise prévia e NBR 16280' },
            ].map((organ) => (
              <div key={organ.title} className="rounded-xl border border-[#E4E4E7] bg-[#F8F7F4] p-4">
                <p className="text-sm font-semibold text-[#18181B]">{organ.title}</p>
                <p className="text-xs text-[#52525B] mt-1 leading-snug">{organ.sub}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Multi-Step Smart Briefing Form */}
      <section id="briefing-inteligente" className="max-w-[960px] mx-auto px-4 sm:px-6 py-16">
        <div className="text-center max-w-2xl mx-auto mb-10">
          <p className="text-xs font-mono text-[#1F4E43]">Briefing Inteligente em 4 Passos</p>
          <h2 className="font-editorial text-2xl sm:text-3xl font-normal text-[#18181B] mt-2">
            Receba um pré-diagnóstico de viabilidade e prazo de aprovação
          </h2>
          <p className="text-sm text-[#52525B] mt-2">
            Ao concluir, seu briefing entra instantaneamente na fila de viabilidade técnica do
            nosso escritório.
          </p>
        </div>

        <div className="rounded-xl border border-[#E4E4E7] bg-white p-6 sm:p-8">
          {submittedLead ? (
            <div className="py-6 text-center max-w-lg mx-auto">
              <div className="w-12 h-12 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 flex items-center justify-center mx-auto">
                <CheckCircle2 className="w-6 h-6" />
              </div>
              <h3 className="font-editorial text-2xl text-[#18181B] mt-4">
                Briefing registrado com sucesso
              </h3>
              <p className="text-sm text-[#52525B] mt-2 leading-relaxed">
                Obrigado, <strong className="text-[#18181B]">{submittedLead.clientName}</strong>.
                Os dados para{' '}
                <strong className="text-[#18181B]">
                  {submittedLead.demandType} ({submittedLead.estimatedAreaM2} m²)
                </strong>{' '}
                em {submittedLead.cityNeighborhood} já foram encaminhados ao nosso Painel Técnico.
              </p>

              <div className="mt-6 rounded-xl border border-[#E4E4E7] bg-[#F8F7F4] p-4 text-left text-xs space-y-1.5">
                <div className="flex justify-between">
                  <span className="text-[#52525B]">Protocolo de Briefing:</span>
                  <span className="font-mono font-semibold text-[#18181B]">
                    {submittedLead.id.toUpperCase()}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#52525B]">Imóvel / Condomínio:</span>
                  <span className="text-[#18181B] font-medium">
                    {submittedLead.propertyType} ·{' '}
                    {submittedLead.inCondominium
                      ? submittedLead.condominiumName || 'Condomínio Fechado'
                      : 'Via Pública'}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#52525B]">Documentos sinalizados:</span>
                  <span className="text-[#18181B] font-medium">
                    {submittedLead.docsInHand.join(', ')}
                  </span>
                </div>
              </div>

              <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
                {currentUser?.tipoConta === 'admin' || currentUser?.tipoConta === 'arquiteto' ? (
                  <button
                    type="button"
                    onClick={() => {
                      setArchitectTab('leads');
                      setActiveView('arquiteto');
                    }}
                    className="inline-flex items-center gap-2 rounded-xl bg-[#1F4E43] px-5 py-3 text-sm font-medium text-white hover:bg-[#173C33] transition-colors cursor-pointer whitespace-nowrap"
                  >
                    Abrir Lead no Painel do Arquiteto
                    <ArrowRight className="w-4 h-4" />
                  </button>
                ) : currentUser ? (
                  <button
                    type="button"
                    onClick={() => setActiveView('cliente')}
                    className="inline-flex items-center gap-2 rounded-xl bg-[#1F4E43] px-5 py-3 text-sm font-medium text-white hover:bg-[#173C33] transition-colors cursor-pointer whitespace-nowrap"
                  >
                    Acessar Portal do Cliente
                    <ArrowRight className="w-4 h-4" />
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => setIsAuthModalOpen(true)}
                    className="inline-flex items-center gap-2 rounded-xl bg-[#1F4E43] px-5 py-3 text-sm font-medium text-white hover:bg-[#173C33] transition-colors cursor-pointer whitespace-nowrap"
                  >
                    Criar Conta de Cliente para Acompanhar
                    <ArrowRight className="w-4 h-4" />
                  </button>
                )}
                <button
                  type="button"
                  onClick={resetBriefing}
                  className="inline-flex items-center gap-2 rounded-xl border border-[#E4E4E7] bg-white px-5 py-3 text-sm font-medium text-[#18181B] hover:bg-zinc-50 transition-colors cursor-pointer whitespace-nowrap"
                >
                  Enviar Novo Briefing
                </button>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmitBriefing}>
              {/* Step Progress Bar */}
              <div className="flex items-center justify-between gap-4 border-b border-[#E4E4E7] pb-5 mb-6">
                <div>
                  <p className="text-xs font-mono text-[#1F4E43] tabular-nums">
                    Passo {step} de 4
                  </p>
                  <h3 className="text-base font-semibold text-[#18181B] mt-0.5">
                    {step === 1 && 'Qual é o tipo de demanda?'}
                    {step === 2 && 'Localização e características do imóvel'}
                    {step === 3 && 'Documentação já disponível em mãos'}
                    {step === 4 && 'Escala da obra e dados de contato'}
                  </h3>
                </div>
                <div className="flex items-center gap-1.5" aria-hidden="true">
                  {[1, 2, 3, 4].map((num) => (
                    <span
                      key={num}
                      className={`h-1.5 rounded-full transition-all ${
                        num <= step ? 'w-7 bg-[#1F4E43]' : 'w-4 bg-zinc-200'
                      }`}
                    />
                  ))}
                </div>
              </div>

              {/* Step 1 */}
              {step === 1 && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {DEMAND_OPTIONS.map((opt) => {
                    const selected = demandType === opt.value;
                    return (
                      <button
                        key={opt.value}
                        type="button"
                        onClick={() => setDemandType(opt.value)}
                        className={`text-left rounded-xl border p-5 transition-colors cursor-pointer ${
                          selected
                            ? 'border-[#1F4E43] bg-[#1F4E43]/[0.04]'
                            : 'border-[#E4E4E7] bg-white hover:border-zinc-300'
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <span className="text-sm font-semibold text-[#18181B]">{opt.title}</span>
                          <span
                            className={`w-5 h-5 rounded-full border flex items-center justify-center ${
                              selected
                                ? 'border-[#1F4E43] bg-[#1F4E43] text-white'
                                : 'border-zinc-300'
                            }`}
                          >
                            {selected && <Check className="w-3 h-3" />}
                          </span>
                        </div>
                        <p className="text-xs text-[#52525B] mt-2 leading-relaxed">{opt.desc}</p>
                      </button>
                    );
                  })}
                </div>
              )}

              {/* Step 2 */}
              {step === 2 && (
                <div className="space-y-6">
                  <div>
                    <label
                      htmlFor="briefing-city"
                      className="block text-sm font-medium text-[#18181B] mb-1.5"
                    >
                      Cidade e Bairro do Imóvel *
                    </label>
                    <div className="relative">
                      <MapPin className="w-4 h-4 text-zinc-600 absolute left-3.5 top-1/2 -translate-y-1/2" aria-hidden="true" />
                      <input
                        id="briefing-city"
                        type="text"
                        value={cityNeighborhood}
                        onChange={(e) => setCityNeighborhood(e.target.value)}
                        placeholder="Ex: São Paulo / Jardins ou Barueri / Alphaville"
                        className="w-full rounded-xl border border-[#E4E4E7] bg-white pl-10 pr-4 py-2.5 text-sm text-[#18181B] focus:outline-none focus:border-[#1F4E43]"
                      />
                    </div>
                  </div>

                  <div>
                    <span className="block text-sm font-medium text-[#18181B] mb-2">
                      Tipo de Imóvel
                    </span>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                      {PROPERTY_TYPES.map((type) => (
                        <button
                          key={type}
                          type="button"
                          onClick={() => setPropertyType(type)}
                          className={`rounded-xl border px-3 py-2.5 text-sm font-medium transition-colors cursor-pointer ${
                            propertyType === type
                              ? 'border-[#1F4E43] bg-[#1F4E43] text-white'
                              : 'border-[#E4E4E7] bg-white text-[#18181B] hover:bg-zinc-50'
                          }`}
                        >
                          {type}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <span className="block text-sm font-medium text-[#18181B] mb-2">
                      O imóvel está localizado em Condomínio Fechado?
                    </span>
                    <div className="flex items-center gap-3">
                      {[
                        { val: true, label: 'Sim, em Condomínio Fechado' },
                        { val: false, label: 'Não, via pública' },
                      ].map((opt) => (
                        <button
                          key={String(opt.val)}
                          type="button"
                          onClick={() => setInCondominium(opt.val)}
                          className={`rounded-xl border px-4 py-2.5 text-sm font-medium transition-colors cursor-pointer ${
                            inCondominium === opt.val
                              ? 'border-[#1F4E43] bg-[#1F4E43]/[0.06] text-[#1F4E43]'
                              : 'border-[#E4E4E7] bg-white text-[#52525B] hover:text-[#18181B]'
                          }`}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>

                    {inCondominium && (
                      <div className="mt-3">
                        <label
                          htmlFor="briefing-condo"
                          className="block text-xs font-medium text-[#52525B] mb-1"
                        >
                          Nome do Condomínio / Edifício (opcional)
                        </label>
                        <input
                          id="briefing-condo"
                          type="text"
                          value={condominiumName}
                          onChange={(e) => setCondominiumName(e.target.value)}
                          placeholder="Ex: Tamboré 10, Alphaville Residencial 2..."
                          className="w-full rounded-xl border border-[#E4E4E7] bg-white px-4 py-2.5 text-sm text-[#18181B] focus:outline-none focus:border-[#1F4E43]"
                        />
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* Step 3 */}
              {step === 3 && (
                <div className="space-y-6">
                  <div>
                    <span className="block text-sm font-medium text-[#18181B] mb-2">
                      Quais documentos você já possui em mãos?
                    </span>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {DOC_OPTIONS.map((doc) => {
                        const checked = docsInHand.includes(doc);
                        return (
                          <button
                            key={doc}
                            type="button"
                            onClick={() => toggleDocOption(doc)}
                            className={`flex items-center gap-3 rounded-xl border px-4 py-3 text-left text-sm transition-colors cursor-pointer ${
                              checked
                                ? 'border-[#1F4E43] bg-[#1F4E43]/[0.04] text-[#18181B] font-medium'
                                : 'border-[#E4E4E7] bg-white text-[#52525B] hover:border-zinc-300'
                            }`}
                          >
                            <span
                              className={`w-4 h-4 rounded border flex items-center justify-center shrink-0 ${
                                checked
                                  ? 'border-[#1F4E43] bg-[#1F4E43] text-white'
                                  : 'border-zinc-300'
                              }`}
                            >
                              {checked && <Check className="w-3 h-3" />}
                            </span>
                            <span>{doc}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Simulated Attachment Box */}
                  <div className="rounded-xl border border-dashed border-zinc-300 bg-[#F8F7F4] p-5">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div>
                        <p className="text-sm font-medium text-[#18181B]">
                          Anexar documentos preliminares (opcional)
                        </p>
                        <p className="text-xs text-[#52525B] mt-0.5">
                          Aceita PDF ou DWG para acelerarmos o estudo de zoneamento.
                        </p>
                      </div>
                      <div className="flex flex-wrap items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={handleSimulateAttach}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-[#E4E4E7] bg-white px-3 py-2 text-xs font-medium text-[#18181B] hover:bg-zinc-50 transition-colors cursor-pointer whitespace-nowrap"
                        >
                          <FilePlus2 className="w-3.5 h-3.5 text-[#1F4E43]" />
                          Simular Anexo PDF
                        </button>
                        <label className="inline-flex items-center gap-1.5 rounded-lg bg-[#18181B] px-3 py-2 text-xs font-medium text-white hover:bg-zinc-800 transition-colors cursor-pointer whitespace-nowrap">
                          <Paperclip className="w-3.5 h-3.5" />
                          Selecionar Arquivo
                          <input
                            type="file"
                            className="sr-only"
                            onChange={handleRealFileSelect}
                          />
                        </label>
                      </div>
                    </div>

                    {attachedFiles.length > 0 && (
                      <ul className="mt-4 space-y-2 border-t border-zinc-200 pt-3">
                        {attachedFiles.map((file, idx) => (
                          <li
                            key={`${file}-${idx}`}
                            className="flex items-center justify-between gap-3 rounded-lg border border-[#E4E4E7] bg-white px-3 py-2 text-xs"
                          >
                            <span className="font-mono text-[#18181B] truncate">{file}</span>
                            <button
                              type="button"
                              onClick={() =>
                                setAttachedFiles((prev) => prev.filter((_, i) => i !== idx))
                              }
                              aria-label={`Remover ${file}`}
                              className="text-zinc-400 hover:text-red-600 cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                </div>
              )}

              {/* Step 4 */}
              {step === 4 && (
                <div className="space-y-5">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label
                        htmlFor="briefing-area"
                        className="block text-sm font-medium text-[#18181B] mb-1.5"
                      >
                        Área estimada (m²)
                      </label>
                      <input
                        id="briefing-area"
                        type="number"
                        min={15}
                        value={estimatedAreaM2}
                        onChange={(e) => setEstimatedAreaM2(e.target.value)}
                        className="w-full rounded-xl border border-[#E4E4E7] bg-white px-4 py-2.5 text-sm font-mono tabular-nums text-[#18181B] focus:outline-none focus:border-[#1F4E43]"
                      />
                    </div>
                    <div>
                      <label
                        htmlFor="briefing-invest"
                        className="block text-sm font-medium text-[#18181B] mb-1.5"
                      >
                        Faixa de investimento prevista na obra
                      </label>
                      <select
                        id="briefing-invest"
                        value={investmentRange}
                        onChange={(e) => setInvestmentRange(e.target.value)}
                        className="w-full rounded-xl border border-[#E4E4E7] bg-white px-4 py-2.5 text-sm text-[#18181B] focus:outline-none focus:border-[#1F4E43]"
                      >
                        {INVESTMENT_RANGES.map((range) => (
                          <option key={range} value={range}>
                            {range}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div>
                      <label
                        htmlFor="briefing-name"
                        className="block text-sm font-medium text-[#18181B] mb-1.5"
                      >
                        Nome completo *
                      </label>
                      <input
                        id="briefing-name"
                        type="text"
                        value={clientName}
                        onChange={(e) => setClientName(e.target.value)}
                        placeholder="Ex: Fernanda Oliveira"
                        className="w-full rounded-xl border border-[#E4E4E7] bg-white px-4 py-2.5 text-sm text-[#18181B] focus:outline-none focus:border-[#1F4E43]"
                      />
                    </div>
                    <div>
                      <label
                        htmlFor="briefing-email"
                        className="block text-sm font-medium text-[#18181B] mb-1.5"
                      >
                        E-mail *
                      </label>
                      <input
                        id="briefing-email"
                        type="email"
                        value={clientEmail}
                        onChange={(e) => setClientEmail(e.target.value)}
                        placeholder="nome@empresa.com.br"
                        className="w-full rounded-xl border border-[#E4E4E7] bg-white px-4 py-2.5 text-sm text-[#18181B] focus:outline-none focus:border-[#1F4E43]"
                      />
                    </div>
                    <div>
                      <label
                        htmlFor="briefing-whatsapp"
                        className="block text-sm font-medium text-[#18181B] mb-1.5"
                      >
                        WhatsApp *
                      </label>
                      <input
                        id="briefing-whatsapp"
                        type="tel"
                        value={clientWhatsApp}
                        onChange={(e) => setClientWhatsApp(e.target.value)}
                        placeholder="(11) 99999-0000"
                        className="w-full rounded-xl border border-[#E4E4E7] bg-white px-4 py-2.5 text-sm text-[#18181B] focus:outline-none focus:border-[#1F4E43]"
                      />
                    </div>
                  </div>

                  {/* Explicit LGPD Consent Checkbox (Unchecked by default) */}
                  <div className="rounded-xl border border-[#E4E4E7] bg-[#F8F7F4] p-4">
                    <label
                      htmlFor="briefing-lgpd-consent"
                      className="flex items-start gap-3 text-xs text-[#18181B] leading-relaxed cursor-pointer"
                    >
                      <input
                        id="briefing-lgpd-consent"
                        type="checkbox"
                        checked={lgpdConsent}
                        onChange={(e) => setLgpdConsent(e.target.checked)}
                        className="mt-0.5 h-4 w-4 rounded border-zinc-400 text-[#1F4E43] focus:ring-[#1F4E43] shrink-0 cursor-pointer"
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
                        </button>
                        , e autorizo o uso dos dados informados exclusivamente para análise de
                        viabilidade e retorno sobre este projeto (LGPD). *
                      </span>
                    </label>
                  </div>
                </div>
              )}

              {formError && (
                <p
                  role="alert"
                  className="mt-4 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-800"
                >
                  {formError}
                </p>
              )}

              {/* Navigation Footer */}
              <div className="mt-8 pt-5 border-t border-[#E4E4E7] flex items-center justify-between gap-4">
                {step > 1 ? (
                  <button
                    type="button"
                    onClick={() => {
                      setFormError(null);
                      setStep((prev) => prev - 1);
                    }}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-[#E4E4E7] bg-white px-4 py-2.5 text-sm font-medium text-[#18181B] hover:bg-zinc-50 transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <ArrowLeft className="w-4 h-4" />
                    Voltar
                  </button>
                ) : (
                  <span className="text-xs text-[#52525B]">
                    Leva menos de 2 minutos
                  </span>
                )}

                {step < 4 ? (
                  <button
                    type="button"
                    onClick={handleNextStep}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-[#1F4E43] px-5 py-2.5 text-sm font-medium text-white hover:bg-[#173C33] transition-colors cursor-pointer whitespace-nowrap"
                  >
                    Continuar
                    <ArrowRight className="w-4 h-4" />
                  </button>
                ) : (
                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="inline-flex items-center gap-2 rounded-xl bg-[#1F4E43] px-6 py-2.5 text-sm font-medium text-white hover:bg-[#173C33] disabled:opacity-60 transition-colors cursor-pointer whitespace-nowrap"
                  >
                    {isSubmitting ? 'Enviando Briefing...' : 'Enviar Briefing para Viabilidade'}
                    <CheckCircle2 className="w-4 h-4" />
                  </button>
                )}
              </div>
            </form>
          )}
        </div>
      </section>

      {/* Institutional & Legal Footer */}
      <InstitutionalFooter
        onOpenModal={onOpenLegalModal}
        onReopenCookieBanner={onReopenCookies}
      />

      {/* Portfolio Case Behind-The-Scenes Modal */}
      {selectedCase && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-zinc-950/60 p-4 backdrop-blur-[2px]"
          role="dialog"
          aria-modal="true"
          aria-label={`Ficha técnica de ${selectedCase.title}`}
        >
          <div className="w-full max-w-2xl rounded-xl border border-[#E4E4E7] bg-white overflow-hidden shadow-xl">
            <div className="flex items-start justify-between gap-4 border-b border-[#E4E4E7] px-6 py-4">
              <div>
                <p className="text-xs font-mono text-[#1F4E43]">
                  Ficha Técnica de Bastidores · {selectedCase.rrtCode}
                </p>
                <h3 className="font-editorial text-xl text-[#18181B] mt-0.5">
                  {selectedCase.title}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setSelectedCase(null)}
                aria-label="Fechar ficha técnica"
                className="h-9 w-9 rounded-lg border border-[#E4E4E7] flex items-center justify-center text-zinc-600 hover:bg-zinc-100 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-6 space-y-5">
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 rounded-xl border border-[#E4E4E7] bg-[#F8F7F4] p-4 text-xs">
                <div>
                  <span className="text-[#52525B] block">Localização</span>
                  <span className="font-semibold text-[#18181B] mt-0.5 block">
                    {selectedCase.location}
                  </span>
                </div>
                <div>
                  <span className="text-[#52525B] block">Área Legalizada</span>
                  <span className="font-mono font-semibold text-[#18181B] mt-0.5 block tabular-nums">
                    {selectedCase.areaM2} m²
                  </span>
                </div>
                <div className="col-span-2 sm:col-span-1">
                  <span className="text-[#52525B] block">Zoneamento</span>
                  <span className="font-mono font-semibold text-[#1F4E43] mt-0.5 block">
                    {selectedCase.zoningCode}
                  </span>
                </div>
              </div>

              <div className="space-y-4 text-sm">
                <div>
                  <h4 className="font-semibold text-[#18181B] flex items-center gap-1.5">
                    <Scale className="w-4 h-4 text-[#1F4E43]" />
                    Desafio Regulatório
                  </h4>
                  <p className="text-[#52525B] mt-1 leading-relaxed">
                    {selectedCase.behindTheScenes.challenge}
                  </p>
                </div>

                <div>
                  <h4 className="font-semibold text-[#18181B]">Estratégia de Aprovação</h4>
                  <p className="text-[#52525B] mt-1 leading-relaxed">
                    {selectedCase.behindTheScenes.solution}
                  </p>
                </div>

                <div className="rounded-xl border border-[#E4E4E7] bg-[#F8F7F4] p-4">
                  <p className="text-xs font-medium text-[#52525B]">
                    Cronograma Real por Órgão ({selectedCase.approvalDays} dias totais)
                  </p>
                  <p className="font-mono text-xs text-[#18181B] mt-1">
                    {selectedCase.behindTheScenes.timelineBreakdown}
                  </p>
                </div>
              </div>
            </div>

            <div className="border-t border-[#E4E4E7] px-6 py-4 flex items-center justify-between gap-4 bg-[#F8F7F4]">
              <span className="text-xs text-[#52525B]">
                Órgãos: {selectedCase.organsApproved.join(' · ')}
              </span>
              <button
                type="button"
                onClick={() => {
                  setSelectedCase(null);
                  scrollToBriefing();
                }}
                className="rounded-lg bg-[#1F4E43] px-4 py-2 text-xs font-medium text-white hover:bg-[#173C33] cursor-pointer whitespace-nowrap"
              >
                Solicitar Estudo Similar
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
