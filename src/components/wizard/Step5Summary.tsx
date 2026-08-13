import React, { useState } from 'react';
import { Procedure, Client, Appointment } from '../../types';
import { dbService } from '../../services/db';
import { formatCurrency, formatDisplayDate, addMinutesToTime } from '../../utils/date';
import { formatCPF } from '../../utils/cpf';
import { formatPhone } from '../../utils/phone';
import { CheckCircle, Calendar, Clock, User, DollarSign, AlertCircle, ShieldCheck } from 'lucide-react';
import { Button } from '../common/Button';

interface Step5SummaryProps {
  procedure: Procedure;
  dateStr: string;
  timeSlot: string;
  client: Client;
  onSuccess: (appointment: Appointment) => void;
  onBackToSlots: () => void;
  onBack: () => void;
}

export const Step5Summary: React.FC<Step5SummaryProps> = ({
  procedure,
  dateStr,
  timeSlot,
  client,
  onSuccess,
  onBackToSlots,
  onBack,
}) => {
  const [isConfirming, setIsConfirming] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const endTime = addMinutesToTime(timeSlot, procedure.duration_minutes);
  const totalPrice = procedure.price;
  const depositAmount = totalPrice * 0.5;
  const remainingAmount = totalPrice - depositAmount;

  const handleConfirmBooking = async () => {
    try {
      setIsConfirming(true);
      setErrorMessage(null);

      // Chamada que re-valida e cria o agendamento no banco
      const appointment = await dbService.createAppointment({
        clientId: client.id,
        procedureId: procedure.id,
        date: dateStr,
        startTime: timeSlot,
      });

      onSuccess(appointment);
    } catch (err: any) {
      console.error('Erro ao confirmar agendamento:', err);
      setErrorMessage(
        err.message || 'Esse horário acabou de ser reservado. Por favor, escolha outro horário.'
      );
    } finally {
      setIsConfirming(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="text-center max-w-xl mx-auto space-y-2">
        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#E8C1C1]/30 text-[#8B5E5E] border border-[#E8C1C1]/50 text-xs font-semibold">
          <CheckCircle className="w-3.5 h-3.5" />
          Passo 5 de 5
        </span>
        <h2 className="text-2xl sm:text-3xl font-serif italic text-[#5D4037]">
          Revise e Confirme seu Agendamento
        </h2>
        <p className="text-[#A68A8A] text-sm">
          Confira todos os detalhes do seu horário antes de finalizar a reserva.
        </p>
      </div>

      <div className="max-w-xl mx-auto bg-white/60 backdrop-blur-xl rounded-3xl border border-white/80 shadow-sm overflow-hidden divide-y divide-white/60">
        {/* Bloco Cliente */}
        <div className="p-5 sm:p-6 bg-white/30">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#A68A8A] mb-3">
            <User className="w-4 h-4 text-[#8B5E5E]" />
            Dados da Cliente
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
            <div>
              <p className="text-xs text-[#A68A8A]">Nome Completo</p>
              <p className="font-semibold text-[#5D4037]">{client.full_name}</p>
            </div>
            <div>
              <p className="text-xs text-[#A68A8A]">CPF</p>
              <p className="font-medium text-[#5D4037]">{formatCPF(client.cpf)}</p>
            </div>
            <div>
              <p className="text-xs text-[#A68A8A]">WhatsApp / Telefone</p>
              <p className="font-medium text-[#5D4037]">{formatPhone(client.whatsapp)}</p>
            </div>
            <div>
              <p className="text-xs text-[#A68A8A]">E-mail</p>
              <p className="font-medium text-[#5D4037] truncate">{client.email}</p>
            </div>
          </div>
        </div>

        {/* Bloco Serviço e Horário */}
        <div className="p-5 sm:p-6 space-y-4">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#A68A8A]">
            <Calendar className="w-4 h-4 text-[#8B5E5E]" />
            Procedimento & Horário
          </div>

          <div className="bg-white/70 border border-white/90 p-4 rounded-2xl flex items-start gap-4 shadow-2xs backdrop-blur-md">
            {procedure.image_url && (
              <img
                src={procedure.image_url}
                alt={procedure.name}
                className="w-16 h-16 rounded-xl object-cover shrink-0 border border-white"
              />
            )}
            <div className="flex-1 min-w-0">
              <h3 className="font-serif font-bold text-[#5D4037] text-base">{procedure.name}</h3>
              <p className="text-xs text-[#A68A8A] mt-0.5">{procedure.description}</p>
              <div className="flex items-center gap-3 mt-2 text-xs text-[#5D4037] font-medium">
                <span className="flex items-center gap-1">
                  <Clock className="w-3.5 h-3.5 text-[#8B5E5E]" />
                  {procedure.duration_minutes} min
                </span>
                <span className="text-[#8B5E5E] font-bold">{formatCurrency(procedure.price)}</span>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 text-sm pt-1">
            <div className="p-3.5 rounded-2xl bg-white/50 border border-white/70 shadow-2xs">
              <p className="text-xs text-[#A68A8A]">Data Agendada</p>
              <p className="font-semibold text-[#5D4037] mt-0.5">{formatDisplayDate(dateStr)}</p>
            </div>
            <div className="p-3.5 rounded-2xl bg-white/50 border border-white/70 shadow-2xs">
              <p className="text-xs text-[#A68A8A]">Horário do Atendimento</p>
              <p className="font-semibold text-[#8B5E5E] mt-0.5">
                {timeSlot} às {endTime}
              </p>
            </div>
          </div>
        </div>

        {/* Bloco Valores e Sinal */}
        <div className="p-5 sm:p-6 space-y-3 bg-white/30">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#A68A8A] mb-2">
            <DollarSign className="w-4 h-4 text-[#8B5E5E]" />
            Resumo Financeiro
          </div>

          <div className="flex items-center justify-between text-sm text-[#5D4037]">
            <span>Valor do Procedimento:</span>
            <span className="font-semibold">{formatCurrency(totalPrice)}</span>
          </div>

          <div className="flex items-center justify-between text-sm text-[#8B5E5E] bg-white/80 p-3.5 rounded-2xl border border-white/90 shadow-2xs backdrop-blur-md">
            <div>
              <span className="font-bold block text-[#5D4037]">Sinal de Reserva (50%):</span>
              <span className="text-[11px] text-[#A68A8A]">Garante o bloqueio do horário na agenda</span>
            </div>
            <span className="font-extrabold text-base text-[#8B5E5E]">{formatCurrency(depositAmount)}</span>
          </div>

          <div className="flex items-center justify-between text-xs text-[#A68A8A] pt-1">
            <span>Restante a ser pago no atendimento:</span>
            <span className="font-semibold text-[#5D4037]">{formatCurrency(remainingAmount)}</span>
          </div>
        </div>
      </div>

      {/* Alerta de erro de conflito */}
      {errorMessage && (
        <div className="max-w-xl mx-auto p-4 rounded-2xl bg-rose-100/90 border border-rose-300 text-rose-900 text-sm flex items-start gap-3 backdrop-blur-md animate-fadeIn">
          <AlertCircle className="w-5 h-5 text-rose-700 shrink-0 mt-0.5" />
          <div className="flex-1">
            <p className="font-semibold">{errorMessage}</p>
            <button
              onClick={onBackToSlots}
              className="text-xs font-bold underline mt-1.5 text-rose-800 hover:text-rose-950 block"
            >
              Clique aqui para voltar e escolher outro horário disponível &rarr;
            </button>
          </div>
        </div>
      )}

      {/* Garantia / Nota de Segurança */}
      <div className="max-w-xl mx-auto flex items-center justify-center gap-2 text-xs text-[#A68A8A]">
        <ShieldCheck className="w-4 h-4 text-emerald-600" />
        <span className="font-medium">Seu horário será reservado imediatamente ao confirmar.</span>
      </div>

      {/* Navegação */}
      <div className="flex items-center justify-between pt-4 border-t border-white/60 max-w-xl mx-auto">
        <Button variant="outline" onClick={onBack}>
          &larr; Voltar
        </Button>
        <Button
          onClick={handleConfirmBooking}
          isLoading={isConfirming}
          size="lg"
          className="w-full sm:w-auto"
        >
          Confirmar Agendamento &rarr;
        </Button>
      </div>
    </div>
  );
};
