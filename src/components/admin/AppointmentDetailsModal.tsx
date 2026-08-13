import React, { useState } from 'react';
import { Appointment, AppointmentStatus, PaymentStatus } from '../../types';
import { Modal } from '../common/Modal';
import { Badge } from '../common/Badge';
import { Button } from '../common/Button';
import { formatCurrency, formatDisplayDate } from '../../utils/date';
import { formatCPF } from '../../utils/cpf';
import { formatPhone } from '../../utils/phone';
import { dbService } from '../../services/db';
import { Calendar, Clock, User, DollarSign, MessageCircle, Check, X, CheckCheck } from 'lucide-react';

interface AppointmentDetailsModalProps {
  isOpen: boolean;
  onClose: () => void;
  appointment: Appointment | null;
  onUpdate: () => void;
}

export const AppointmentDetailsModal: React.FC<AppointmentDetailsModalProps> = ({
  isOpen,
  onClose,
  appointment,
  onUpdate,
}) => {
  const [isUpdating, setIsUpdating] = useState(false);

  if (!appointment) return null;

  const handleStatusChange = async (newStatus: AppointmentStatus, paymentStatus?: PaymentStatus) => {
    try {
      setIsUpdating(true);
      await dbService.updateAppointmentStatus(appointment.id, newStatus, paymentStatus);
      onUpdate();
      onClose();
    } catch (err) {
      console.error('Erro ao atualizar status:', err);
    } finally {
      setIsUpdating(false);
    }
  };

  const whatsappPhone = appointment.client?.whatsapp || appointment.client?.phone || '';
  const messageText = encodeURIComponent(
    `Olá ${appointment.client?.full_name}! Entro em contato sobre seu agendamento de ${appointment.procedure?.name} no dia ${formatDisplayDate(appointment.appointment_date)} às ${appointment.start_time}.`
  );
  const whatsappUrl = `https://wa.me/55${whatsappPhone.replace(/\D/g, '')}?text=${messageText}`;

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Detalhes do Agendamento" maxWidth="lg">
      <div className="space-y-5">
        {/* Top Status */}
        <div className="flex items-center justify-between p-3.5 bg-white/50 backdrop-blur-md rounded-2xl border border-white/70 shadow-2xs">
          <div>
            <span className="text-xs text-[#A68A8A] block">Status Atual</span>
            <div className="flex items-center gap-2 mt-0.5">
              <Badge status={appointment.status} />
              <Badge status={appointment.payment_status} />
            </div>
          </div>
          <div className="text-right">
            <span className="text-xs text-[#A68A8A] block">ID Agendamento</span>
            <span className="font-mono text-xs font-semibold text-[#5D4037]">{appointment.id.slice(0, 10)}</span>
          </div>
        </div>

        {/* Cliente */}
        <div className="space-y-2">
          <h4 className="text-xs font-semibold text-[#A68A8A] uppercase tracking-wider flex items-center gap-1.5">
            <User className="w-3.5 h-3.5 text-[#8B5E5E]" />
            Dados da Cliente
          </h4>
          <div className="bg-white/60 backdrop-blur-md p-3.5 rounded-2xl border border-white/80 text-sm grid grid-cols-1 sm:grid-cols-2 gap-3 shadow-2xs">
            <div>
              <span className="text-xs text-[#A68A8A] block">Nome</span>
              <span className="font-semibold text-[#5D4037]">{appointment.client?.full_name}</span>
            </div>
            <div>
              <span className="text-xs text-[#A68A8A] block">CPF</span>
              <span className="font-medium text-[#5D4037]">{formatCPF(appointment.client?.cpf || '')}</span>
            </div>
            <div>
              <span className="text-xs text-[#A68A8A] block">Telefone / WhatsApp</span>
              <div className="flex items-center gap-2 mt-0.5">
                <span className="font-medium text-[#5D4037]">{formatPhone(whatsappPhone)}</span>
                {whatsappPhone && (
                  <a
                    href={whatsappUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="p-1 text-emerald-800 hover:bg-emerald-100/70 rounded-lg transition-colors"
                    title="Conversar no WhatsApp"
                  >
                    <MessageCircle className="w-4 h-4" />
                  </a>
                )}
              </div>
            </div>
            <div>
              <span className="text-xs text-[#A68A8A] block">E-mail</span>
              <span className="font-medium text-[#5D4037] truncate">{appointment.client?.email}</span>
            </div>
          </div>
        </div>

        {/* Procedimento e Horário */}
        <div className="space-y-2">
          <h4 className="text-xs font-semibold text-[#A68A8A] uppercase tracking-wider flex items-center gap-1.5">
            <Calendar className="w-3.5 h-3.5 text-[#8B5E5E]" />
            Procedimento e Horário
          </h4>
          <div className="bg-white/60 backdrop-blur-md p-3.5 rounded-2xl border border-white/80 text-sm space-y-2 shadow-2xs">
            <div className="flex justify-between items-center">
              <span className="font-serif font-bold text-[#5D4037]">{appointment.procedure?.name}</span>
              <span className="text-xs bg-[#E8C1C1]/30 text-[#8B5E5E] border border-[#E8C1C1]/50 px-2.5 py-0.5 rounded-full font-medium">
                {appointment.procedure?.duration_minutes} min
              </span>
            </div>
            <div className="flex items-center justify-between text-xs text-[#5D4037] pt-1.5 border-t border-white/60">
              <span className="flex items-center gap-1 text-[#A68A8A]">
                <Calendar className="w-3.5 h-3.5 text-[#A68A8A]" />
                {formatDisplayDate(appointment.appointment_date)}
              </span>
              <span className="flex items-center gap-1 font-semibold text-[#8B5E5E]">
                <Clock className="w-3.5 h-3.5 text-[#8B5E5E]" />
                {appointment.start_time} às {appointment.end_time}
              </span>
            </div>
          </div>
        </div>

        {/* Financeiro */}
        <div className="space-y-2">
          <h4 className="text-xs font-semibold text-[#A68A8A] uppercase tracking-wider flex items-center gap-1.5">
            <DollarSign className="w-3.5 h-3.5 text-[#8B5E5E]" />
            Resumo Financeiro
          </h4>
          <div className="bg-white/50 backdrop-blur-md p-3.5 rounded-2xl border border-white/70 text-sm space-y-1.5 shadow-2xs">
            <div className="flex justify-between text-xs text-[#5D4037]">
              <span>Valor Total:</span>
              <span className="font-bold text-[#5D4037]">{formatCurrency(appointment.total_price)}</span>
            </div>
            <div className="flex justify-between text-xs text-[#8B5E5E] font-medium">
              <span>Sinal Requerido (50%):</span>
              <span className="font-bold">{formatCurrency(appointment.deposit_amount)}</span>
            </div>
            <div className="flex justify-between text-xs text-[#A68A8A]">
              <span>Restante no Atendimento:</span>
              <span>{formatCurrency(appointment.remaining_amount)}</span>
            </div>
          </div>
        </div>

        {/* Ações de Alteração de Status */}
        <div className="pt-3 border-t border-white/60 space-y-2">
          <span className="text-xs font-semibold text-[#A68A8A] block uppercase">Ações do Agendamento</span>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            {appointment.status !== 'confirmado' && (
              <Button
                size="sm"
                variant="success"
                isLoading={isUpdating}
                onClick={() => handleStatusChange('confirmado', 'paid')}
                leftIcon={<Check className="w-4 h-4" />}
              >
                Confirmar (Sinal)
              </Button>
            )}

            {appointment.status !== 'concluido' && (
              <Button
                size="sm"
                variant="secondary"
                isLoading={isUpdating}
                onClick={() => handleStatusChange('concluido', 'paid')}
                leftIcon={<CheckCheck className="w-4 h-4" />}
              >
                Concluir
              </Button>
            )}

            {appointment.status !== 'cancelado' && (
              <Button
                size="sm"
                variant="danger"
                isLoading={isUpdating}
                onClick={() => handleStatusChange('cancelado')}
                leftIcon={<X className="w-4 h-4" />}
              >
                Cancelar
              </Button>
            )}
          </div>
        </div>
      </div>
    </Modal>
  );
};
