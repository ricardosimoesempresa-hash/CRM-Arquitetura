import React from 'react';
import { Download, FileText, X } from 'lucide-react';

interface BlueprintPreviewModalProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  fileName: string;
  projectName: string;
  clientName: string;
  areaM2: number;
  rrtCode: string;
  versionLabel?: string;
}

export const BlueprintPreviewModal: React.FC<BlueprintPreviewModalProps> = ({
  isOpen,
  onClose,
  title,
  fileName,
  projectName,
  clientName,
  areaM2,
  rrtCode,
  versionLabel = 'v1',
}) => {
  if (!isOpen) return null;

  const handleDownloadSummary = () => {
    const content = [
      'STUDIO VÉRTICE ARQUITETURA & LEGALIZAÇÃO — CAU/SP PJ-48291-0',
      '============================================================',
      `Documento: ${title}`,
      `Arquivo: ${fileName}`,
      `Projeto / Obra: ${projectName}`,
      `Cliente / Proprietário: ${clientName}`,
      `Área de Projeto: ${areaM2} m²`,
      `Responsabilidade Técnica: ${rrtCode}`,
      `Revisão: ${versionLabel}`,
      '',
      'Nota: Cópia digital para conferência técnica no Portal do Cliente.',
    ].join('\n');

    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = fileName.replace(/\.pdf$/i, '') + '_Ficha.txt';
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-zinc-950/60 p-4 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-label={`Visualização de ${fileName}`}
    >
      <div className="w-full max-w-4xl rounded-xl border border-zinc-200 bg-white shadow-xl overflow-hidden">
        <div className="flex items-center justify-between gap-4 border-b border-zinc-200 px-6 py-4">
          <div className="min-w-0">
            <div className="flex items-center gap-2 text-xs font-mono text-zinc-500">
              <FileText className="w-3.5 h-3.5 text-[#1F4E43]" />
              <span className="truncate">{fileName}</span>
              <span aria-hidden="true">·</span>
              <span>{versionLabel}</span>
            </div>
            <h3 className="text-base font-semibold text-zinc-900 truncate mt-0.5">{title}</h3>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleDownloadSummary}
              className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-200 bg-white px-3 py-2 text-xs font-medium text-zinc-800 hover:bg-zinc-50 transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <Download className="w-3.5 h-3.5" />
              Baixar Cópia
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Fechar visualizador"
              className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-zinc-200 text-zinc-600 hover:bg-zinc-100 transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Architectural Schematic Preview Canvas */}
        <div className="bg-[#F8F7F4] p-6">
          <div className="rounded-lg border border-zinc-300 bg-white p-5 blueprint-grid">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
              <div className="lg:col-span-9 border border-zinc-300 bg-white/95 p-4 flex flex-col justify-between min-h-[300px]">
                <div className="flex items-center justify-between text-[11px] font-mono text-zinc-500 border-b border-zinc-200 pb-2">
                  <span>PRANCHA TÉCNICA ARQUITETÔNICA — ESCALA 1:75</span>
                  <span>COTAS EM METROS</span>
                </div>

                {/* Clean Vector Architectural Plan Schematic */}
                <svg
                  viewBox="0 0 640 280"
                  className="w-full h-56 my-3"
                  role="img"
                  aria-label="Desenho esquemático de planta baixa arquitetônica"
                >
                  {/* Site boundary */}
                  <rect
                    x="24"
                    y="18"
                    width="592"
                    height="244"
                    fill="none"
                    stroke="#A1A1AA"
                    strokeWidth="1"
                    strokeDasharray="6 4"
                  />
                  {/* Dimension lines */}
                  <line x1="24" y1="10" x2="616" y2="10" stroke="#71717A" strokeWidth="0.8" />
                  <text x="320" y="8" textAnchor="middle" fontSize="9" fill="#52525B" fontFamily="monospace">
                    TESTADA 15,00 m · RECUO FRONTAL 4,00 m
                  </text>

                  {/* Main Building Perimeter */}
                  <rect
                    x="86"
                    y="46"
                    width="450"
                    height="186"
                    fill="#F8F7F4"
                    stroke="#18181B"
                    strokeWidth="2.5"
                  />
                  {/* Interior Partitions */}
                  <line x1="250" y1="46" x2="250" y2="232" stroke="#18181B" strokeWidth="1.5" />
                  <line x1="250" y1="138" x2="536" y2="138" stroke="#18181B" strokeWidth="1.5" />
                  <line x1="400" y1="46" x2="400" y2="138" stroke="#18181B" strokeWidth="1.5" />
                  <line x1="370" y1="138" x2="370" y2="232" stroke="#18181B" strokeWidth="1.5" />

                  {/* Glazing / Brise accent */}
                  <line x1="86" y1="80" x2="86" y2="195" stroke="#1F4E43" strokeWidth="4" />
                  <line x1="120" y1="232" x2="220" y2="232" stroke="#1F4E43" strokeWidth="4" />

                  {/* Room Labels */}
                  <text x="168" y="135" textAnchor="middle" fontSize="10" fontWeight="600" fill="#18181B" fontFamily="sans-serif">
                    ESTAR / RECEPÇÃO
                  </text>
                  <text x="168" y="150" textAnchor="middle" fontSize="8.5" fill="#52525B" fontFamily="monospace">
                    68,40 m² · PD 3,20 m
                  </text>

                  <text x="325" y="90" textAnchor="middle" fontSize="9.5" fontWeight="600" fill="#18181B" fontFamily="sans-serif">
                    ÁREA TÉCNICA
                  </text>
                  <text x="325" y="104" textAnchor="middle" fontSize="8" fill="#52525B" fontFamily="monospace">
                    24,10 m²
                  </text>

                  <text x="468" y="90" textAnchor="middle" fontSize="9.5" fontWeight="600" fill="#18181B" fontFamily="sans-serif">
                    SETOR PRIVATIVO
                  </text>
                  <text x="468" y="104" textAnchor="middle" fontSize="8" fill="#52525B" fontFamily="monospace">
                    32,50 m²
                  </text>

                  <text x="310" y="184" textAnchor="middle" fontSize="9.5" fontWeight="600" fill="#18181B" fontFamily="sans-serif">
                    CIRCULAÇÃO NBR 9050
                  </text>
                  <text x="453" y="184" textAnchor="middle" fontSize="9.5" fontWeight="600" fill="#18181B" fontFamily="sans-serif">
                    NÚCLEO ÚMIDO
                  </text>

                  {/* North arrow */}
                  <circle cx="585" cy="52" r="14" fill="none" stroke="#18181B" strokeWidth="1" />
                  <path d="M585 40 L590 54 L585 50 L580 54 Z" fill="#1F4E43" />
                  <text x="585" y="76" textAnchor="middle" fontSize="8" fill="#52525B" fontFamily="monospace">
                    N
                  </text>
                </svg>

                <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono text-zinc-500 border-t border-zinc-200 pt-2">
                  <span>ÁREA PROJETADA: {areaM2} m²</span>
                  <span>CONFERÊNCIA DE RECUOS E ACESSIBILIDADE OK</span>
                </div>
              </div>

              {/* Architectural Carimbo (Title Block) */}
              <div className="lg:col-span-3 border border-zinc-300 bg-white p-4 flex flex-col justify-between text-xs">
                <div className="space-y-3">
                  <div className="border-b border-zinc-200 pb-2.5">
                    <p className="font-semibold text-zinc-900">Studio Vértice</p>
                    <p className="text-[11px] text-zinc-500 font-mono">CAU/SP PJ-48291-0</p>
                  </div>
                  <div>
                    <p className="text-[11px] text-zinc-500">Empreendimento</p>
                    <p className="font-medium text-zinc-900 mt-0.5">{projectName}</p>
                  </div>
                  <div>
                    <p className="text-[11px] text-zinc-500">Contratante</p>
                    <p className="font-medium text-zinc-900 mt-0.5">{clientName}</p>
                  </div>
                  <div>
                    <p className="text-[11px] text-zinc-500">Conteúdo da Prancha</p>
                    <p className="font-medium text-zinc-900 mt-0.5">{title}</p>
                  </div>
                </div>

                <div className="border-t border-zinc-200 pt-3 mt-4 space-y-1.5 font-mono text-[11px]">
                  <div className="flex justify-between">
                    <span className="text-zinc-500">Revisão:</span>
                    <span className="font-semibold text-zinc-900">{versionLabel}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-zinc-500">Registro:</span>
                    <span className="font-semibold text-[#1F4E43]">{rrtCode}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-zinc-500">Área Total:</span>
                    <span className="font-semibold text-zinc-900 tabular-nums">{areaM2} m²</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
