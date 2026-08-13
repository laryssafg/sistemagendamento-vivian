import React, { useEffect, useState } from 'react';
import { Procedure, BusinessHour, BlockedDate, Appointment } from '../../types';
import { dbService } from '../../services/db';
import { calculateAvailableSlots, formatDisplayDate, addMinutesToTime } from '../../utils/date';
import { Clock, Calendar, AlertTriangle, Check } from 'lucide-react';
import { Button } from '../common/Button';

interface Step3TimeSlotProps {
  selectedProcedure: Procedure;
  selectedDate: string;
  selectedTimeSlot?: string;
  onSelectTimeSlot: (slot: string) => void;
  onNext: () => void;
  onBack: () => void;
}

export const Step3TimeSlot: React.FC<Step3TimeSlotProps> = ({
  selectedProcedure,
  selectedDate,
  selectedTimeSlot,
  onSelectTimeSlot,
  onNext,
  onBack,
}) => {
  const [availableSlots, setAvailableSlots] = useState<string[]>([]);
  const [unavailableReason, setUnavailableReason] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    async function loadSlots() {
      try {
        setIsLoading(true);
        setUnavailableReason(null);

        const result = await dbService.getAvailableTimeSlots(
          selectedProcedure.id,
          selectedDate
        );

        if (result.slots && result.slots.length > 0) {
          setAvailableSlots(result.slots);
        } else {
          setAvailableSlots([]);
          setUnavailableReason(
            result.reason || 'Não encontramos horários disponíveis para esta data. Por favor, escolha outra data.'
          );
        }
      } catch (err) {
        console.error('Erro ao buscar horários:', err);
        setUnavailableReason('Erro ao carregar horários disponíveis.');
      } finally {
        setIsLoading(false);
      }
    }

    if (selectedDate && selectedProcedure) {
      loadSlots();
    }
  }, [selectedDate, selectedProcedure]);

  return (
    <div className="space-y-6">
      <div className="text-center max-w-xl mx-auto space-y-2">
        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#E8C1C1]/30 text-[#8B5E5E] border border-[#E8C1C1]/50 text-xs font-semibold">
          <Clock className="w-3.5 h-3.5" />
          Passo 3 de 5
        </span>
        <h2 className="text-2xl sm:text-3xl font-serif italic text-[#5D4037]">
          Escolha o Horário de Atendimento
        </h2>
        <p className="text-[#A68A8A] text-sm">
          <span className="font-semibold text-[#8B5E5E]">{formatDisplayDate(selectedDate)}</span> &bull; {selectedProcedure.name} ({selectedProcedure.duration_minutes} min)
        </p>
      </div>

      <div className="max-w-xl mx-auto bg-white/60 backdrop-blur-xl rounded-3xl border border-white/80 p-5 sm:p-6 shadow-sm">
        {isLoading ? (
          <div className="py-12 text-center space-y-3">
            <div className="w-8 h-8 border-3 border-[#8B5E5E] border-t-transparent rounded-full animate-spin mx-auto" />
            <p className="text-xs text-[#A68A8A]">Calculando horários livres considerando a duração de {selectedProcedure.duration_minutes} minutos...</p>
          </div>
        ) : unavailableReason ? (
          <div className="py-8 px-4 text-center space-y-3 bg-amber-50/70 rounded-2xl border border-amber-200/80 backdrop-blur-md">
            <AlertTriangle className="w-8 h-8 text-amber-700 mx-auto" />
            <p className="text-sm font-medium text-amber-900">{unavailableReason}</p>
            <Button variant="outline" size="sm" onClick={onBack}>
              Escolher outra data
            </Button>
          </div>
        ) : (
          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-[#A68A8A] mb-4">
              Horários de Início Disponíveis:
            </h3>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {availableSlots.map((slot) => {
                const isSelected = slot === selectedTimeSlot;
                const endTime = addMinutesToTime(slot, selectedProcedure.duration_minutes);

                return (
                  <button
                    key={slot}
                    type="button"
                    onClick={() => onSelectTimeSlot(slot)}
                    className={`p-3.5 rounded-2xl border text-center transition-all duration-150 flex flex-col items-center justify-center relative ${
                      isSelected
                        ? 'bg-[#8B5E5E] text-white border-[#8B5E5E] font-bold shadow-md ring-2 ring-[#E8C1C1] scale-[1.02]'
                        : 'bg-white/70 hover:bg-white text-[#5D4037] border-white/80 shadow-2xs backdrop-blur-xs'
                    }`}
                  >
                    <span className="text-base font-semibold">{slot}</span>
                    <span className={`text-[10px] mt-0.5 ${isSelected ? 'text-[#E8C1C1]' : 'text-[#A68A8A]'}`}>
                      até {endTime}
                    </span>
                    {isSelected && (
                      <div className="absolute top-1.5 right-1.5 w-4 h-4 rounded-full bg-white text-[#8B5E5E] flex items-center justify-center">
                        <Check className="w-3 h-3 stroke-[3]" />
                      </div>
                    )}
                  </button>
                );
              })}
            </div>

            {selectedTimeSlot && (
              <div className="mt-6 pt-4 border-t border-white/60 bg-white/80 backdrop-blur-md rounded-2xl p-3 text-center text-xs text-[#5D4037] font-medium shadow-2xs">
                Atendimento agendado de <span className="font-bold text-[#8B5E5E]">{selectedTimeSlot}</span> às{' '}
                <span className="font-bold text-[#8B5E5E]">{addMinutesToTime(selectedTimeSlot, selectedProcedure.duration_minutes)}</span> ({selectedProcedure.duration_minutes} min)
              </div>
            )}
          </div>
        )}
      </div>

      {/* Navegação */}
      <div className="flex items-center justify-between pt-4 border-t border-white/60 max-w-xl mx-auto">
        <Button variant="outline" onClick={onBack}>
          &larr; Voltar
        </Button>
        <Button onClick={onNext} disabled={!selectedTimeSlot} size="lg">
          Continuar para Seus Dados &rarr;
        </Button>
      </div>
    </div>
  );
};
