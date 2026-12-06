import React from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  FileCheck2,
  Hourglass,
  XCircle,
} from 'lucide-react';

type BadgeTone =
  | 'prefeitura'
  | 'cliente'
  | 'comunique'
  | 'aprovado'
  | 'pendente'
  | 'recusado';

const TONE_MAP: Record<
  BadgeTone,
  { bg: string; text: string; border: string; icon: React.ComponentType<{ className?: string }> }
> = {
  prefeitura: {
    bg: 'bg-indigo-50',
    text: 'text-indigo-800',
    border: 'border-indigo-200/80',
    icon: Clock,
  },
  cliente: {
    bg: 'bg-amber-50',
    text: 'text-amber-800',
    border: 'border-amber-200/80',
    icon: Hourglass,
  },
  comunique: {
    bg: 'bg-red-50',
    text: 'text-red-800',
    border: 'border-red-200/90',
    icon: AlertTriangle,
  },
  aprovado: {
    bg: 'bg-emerald-50',
    text: 'text-emerald-800',
    border: 'border-emerald-200/80',
    icon: CheckCircle2,
  },
  pendente: {
    bg: 'bg-zinc-100',
    text: 'text-zinc-700',
    border: 'border-zinc-200',
    icon: FileCheck2,
  },
  recusado: {
    bg: 'bg-rose-50',
    text: 'text-rose-800',
    border: 'border-rose-200/90',
    icon: XCircle,
  },
};

export function resolveStatusTone(status: string): BadgeTone {
  const s = status.toLowerCase();
  if (s.includes('comunique') || s.includes('atraso') || s.includes('fatal')) {
    return 'comunique';
  }
  if (s.includes('recusado')) {
    return 'recusado';
  }
  if (
    s.includes('alvará') ||
    s.includes('alvara') ||
    s.includes('aprovad') ||
    s.includes('validado') ||
    s.includes('deferido') ||
    s.includes('respondido') ||
    s.includes('convertido')
  ) {
    return 'aprovado';
  }
  if (
    s.includes('aguardando') ||
    s.includes('andamento') ||
    s.includes('viabilidade')
  ) {
    return 'cliente';
  }
  if (s.includes('análise') || s.includes('analise') || s.includes('prefeitura') || s.includes('novo')) {
    return 'prefeitura';
  }
  return 'pendente';
}

interface StatusBadgeProps {
  status: string;
  toneOverride?: BadgeTone;
  compact?: boolean;
}

export const StatusBadge: React.FC<StatusBadgeProps> = ({
  status,
  toneOverride,
  compact = false,
}) => {
  const tone = toneOverride ?? resolveStatusTone(status);
  const style = TONE_MAP[tone];
  const Icon = style.icon;

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-md border font-medium whitespace-nowrap shrink-0 ${style.bg} ${style.text} ${style.border} ${
        compact ? 'px-2 py-0.5 text-[11px]' : 'px-2.5 py-1 text-xs'
      }`}
    >
      <Icon className={compact ? 'w-3 h-3 shrink-0' : 'w-3.5 h-3.5 shrink-0'} />
      <span>{status}</span>
    </span>
  );
};
