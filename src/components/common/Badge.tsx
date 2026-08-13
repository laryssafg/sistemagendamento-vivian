import React from 'react';
import { AppointmentStatus, PaymentStatus } from '../../types';

interface BadgeProps {
  status?: AppointmentStatus | PaymentStatus | string;
  variant?: 'rose' | 'amber' | 'emerald' | 'stone' | 'sky';
  children?: React.ReactNode;
  className?: string;
}

export const Badge: React.FC<BadgeProps> = ({ status, variant, children, className = '' }) => {
  let styleClass = 'bg-white/60 text-[#5D4037] border-white/80';
  let label = children;

  if (status === 'aguardando_pagamento' || status === 'pending') {
    styleClass = 'bg-amber-100/70 text-amber-900 border-amber-200/80 backdrop-blur-xs';
    label = label || (status === 'pending' ? 'Pendente' : 'Aguardando Sinal');
  } else if (status === 'confirmado' || status === 'paid') {
    styleClass = 'bg-emerald-100/70 text-emerald-900 border-emerald-200/80 backdrop-blur-xs';
    label = label || (status === 'paid' ? 'Pago' : 'Confirmado');
  } else if (status === 'concluido') {
    styleClass = 'bg-sky-100/70 text-sky-900 border-sky-200/80 backdrop-blur-xs';
    label = label || 'Concluído';
  } else if (status === 'cancelado' || status === 'failed') {
    styleClass = 'bg-rose-100/70 text-rose-900 border-rose-200/80 backdrop-blur-xs';
    label = label || (status === 'failed' ? 'Falhou' : 'Cancelado');
  } else if (variant === 'rose') {
    styleClass = 'bg-[#E8C1C1]/30 text-[#8B5E5E] border-[#E8C1C1]/50 backdrop-blur-xs';
  } else if (variant === 'amber') {
    styleClass = 'bg-amber-100/70 text-amber-900 border-amber-200';
  } else if (variant === 'emerald') {
    styleClass = 'bg-emerald-100/70 text-emerald-900 border-emerald-200';
  } else if (variant === 'stone') {
    styleClass = 'bg-white/60 text-[#5D4037] border-white/80';
  }

  return (
    <span
      className={`inline-flex items-center px-2.5 py-1 text-xs font-semibold rounded-full border shadow-2xs ${styleClass} ${className}`}
    >
      {label}
    </span>
  );
};
