import React from 'react';
import { Appointment } from '../../types';
import { formatCurrency, formatDisplayDate } from '../../utils/date';
import { formatCPF } from '../../utils/cpf';
import { CheckCircle2, Calendar, Clock, Sparkles, MessageCircle, CreditCard, RotateCcw } from 'lucide-react';
import { Button } from '../common/Button';
import { Badge } from '../common/Badge';

interface Step6ConfirmationProps {
  appointment: Appointment;
  onNewBooking: () => void;
}

export const Step6Confirmation: React.FC<Step6ConfirmationProps> = ({
  appointment,
  onNewBooking,
}) => {
  const whatsappNumber = '5511988887777'; // Exemplo de WhatsApp do estúdio
  const messageText = encodeURIComponent(
    `Olá! Acabei de realizar o agendamento de *${appointment.procedure?.name}* para *${formatDisplayDate(appointment.appointment_date)}* às *${appointment.start_time}*.\n\nNome: ${appointment.client?.full_name}\nCPF: ${formatCPF(appointment.client?.cpf || '')}`
  );
  const whatsappUrl = `https://wa.me/${whatsappNumber}?text=${messageText}`;

  return (
    <div className="max-w-xl mx-auto space-y-6 animate-fadeIn py-4">
      {/* Top Banner */}
      <div className="text-center space-y-3">
        <div className="w-16 h-16 rounded-3xl bg-emerald-100/80 text-emerald-800 border border-emerald-200 flex items-center justify-center mx-auto shadow-sm backdrop-blur-md">
          <CheckCircle2 className="w-10 h-10 stroke-[2.5]" />
        </div>
        <div className="space-y-1">
          <span className="inline-flex items-center gap-1 text-xs font-semibold uppercase tracking-wider text-emerald-900 bg-emerald-100/70 px-3.5 py-1 rounded-full border border-emerald-200/80 backdrop-blur-xs">
            <Sparkles className="w-3.5 h-3.5" />
            Reserva Solicitada com Sucesso
          </span>
          <h2 className="text-2xl sm:text-3xl font-serif italic text-[#5D4037] pt-1">
            Agendamento Confirmado!
          </h2>
          <p className="text-[#A68A8A] text-sm max-w-md mx-auto">
            Obrigada, <span className="font-semibold text-[#5D4037]">{appointment.client?.full_name}</span>. Seu horário foi pré-reservado no nosso sistema.
          </p>
        </div>
      </div>

      {/* Cartão com detalhes */}
      <div className="bg-white/70 backdrop-blur-xl rounded-3xl border border-white/90 shadow-sm p-6 space-y-4">
        <div className="flex items-center justify-between pb-3 border-b border-white/60">
          <span className="text-xs font-semibold text-[#A68A8A] uppercase tracking-wider">Status Atual</span>
          <Badge status={appointment.status} />
        </div>

        <div className="space-y-3 text-sm">
          <div className="flex items-start justify-between">
            <span className="text-[#A68A8A]">Procedimento:</span>
            <span className="font-bold text-[#5D4037] text-right">{appointment.procedure?.name}</span>
          </div>

          <div className="flex items-center justify-between">
            <span className="text-[#A68A8A]">Data do Atendimento:</span>
            <span className="font-medium text-[#5D4037]">{formatDisplayDate(appointment.appointment_date)}</span>
          </div>

          <div className="flex items-center justify-between">
            <span className="text-[#A68A8A]">Horário:</span>
            <span className="font-bold text-[#8B5E5E]">
              {appointment.start_time} às {appointment.end_time}
            </span>
          </div>

          <div className="flex items-center justify-between pt-2 border-t border-white/60">
            <span className="text-[#A68A8A]">Valor Total:</span>
            <span className="font-semibold text-[#5D4037]">{formatCurrency(appointment.total_price)}</span>
          </div>

          <div className="flex items-center justify-between font-medium text-[#8B5E5E] bg-white/80 p-3 rounded-2xl border border-white/90 shadow-2xs backdrop-blur-md">
            <span className="text-[#5D4037] font-semibold">Sinal de Reserva (50%):</span>
            <span className="font-extrabold text-base text-[#8B5E5E]">{formatCurrency(appointment.deposit_amount)}</span>
          </div>
        </div>
      </div>

      {/* Caixa Preparada para Mercado Pago */}
      <div className="bg-white/50 backdrop-blur-md border border-white/70 rounded-3xl p-5 space-y-3 shadow-2xs">
        <div className="flex items-center gap-2 text-[#5D4037] font-semibold text-sm">
          <CreditCard className="w-4 h-4 text-[#8B5E5E]" />
          Pagamento do Sinal (Mercado Pago)
        </div>
        <p className="text-xs text-[#A68A8A] leading-relaxed">
          Para garantir e confirmar definitivamente seu horário, você poderá efetuar o pagamento do sinal de 50% ({formatCurrency(appointment.deposit_amount)}) via PIX ou Cartão.
        </p>
        <div className="p-3 bg-amber-100/70 border border-amber-200/80 rounded-2xl text-xs text-amber-900 font-medium flex items-center gap-2 backdrop-blur-xs">
          <span className="w-2 h-2 rounded-full bg-amber-500 shrink-0" />
          <span>Aguardando ativação do checkout de pagamento do Mercado Pago.</span>
        </div>
      </div>

      {/* Ações do Usuário */}
      <div className="flex flex-col sm:flex-row gap-3 pt-2">
        <a
          href={whatsappUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="flex-1"
        >
          <Button
            variant="success"
            className="w-full"
            leftIcon={<MessageCircle className="w-4 h-4" />}
          >
            Enviar Comprovante via WhatsApp
          </Button>
        </a>

        <Button
          variant="outline"
          onClick={onNewBooking}
          leftIcon={<RotateCcw className="w-4 h-4" />}
        >
          Novo Agendamento
        </Button>
      </div>
    </div>
  );
};
