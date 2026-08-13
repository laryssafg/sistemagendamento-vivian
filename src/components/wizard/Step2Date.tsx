import React, { useEffect, useState } from 'react';
import { Procedure, BusinessHour, BlockedDate } from '../../types';
import { dbService } from '../../services/db';
import { formatDisplayDate, WEEKDAYS_PT } from '../../utils/date';
import { Calendar as CalendarIcon, ArrowLeft, ArrowRight, AlertCircle } from 'lucide-react';
import { Button } from '../common/Button';

interface Step2DateProps {
  selectedProcedure: Procedure;
  selectedDate?: string;
  onSelectDate: (dateStr: string) => void;
  onNext: () => void;
  onBack: () => void;
}

export const Step2Date: React.FC<Step2DateProps> = ({
  selectedProcedure,
  selectedDate,
  onSelectDate,
  onNext,
  onBack,
}) => {
  const [businessHours, setBusinessHours] = useState<BusinessHour[]>([]);
  const [blockedDates, setBlockedDates] = useState<BlockedDate[]>([]);
  const [currentMonth, setCurrentMonth] = useState<Date>(new Date());
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    async function loadConfig() {
      try {
        setIsLoading(true);
        const [bh, bd] = await Promise.all([
          dbService.getBusinessHours(),
          dbService.getBlockedDates(),
        ]);
        setBusinessHours(bh);
        setBlockedDates(bd);
      } catch (err) {
        console.error('Erro ao carregar agenda:', err);
      } finally {
        setIsLoading(false);
      }
    }
    loadConfig();
  }, []);

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  // Navegação de mês no calendário
  const prevMonth = () => {
    const d = new Date(currentMonth.getFullYear(), currentMonth.getMonth() - 1, 1);
    if (d >= new Date(today.getFullYear(), today.getMonth(), 1)) {
      setCurrentMonth(d);
    }
  };

  const nextMonth = () => {
    const d = new Date(currentMonth.getFullYear(), currentMonth.getMonth() + 1, 1);
    setCurrentMonth(d);
  };

  // Gerar dias do calendário do mês atual
  const year = currentMonth.getFullYear();
  const month = currentMonth.getMonth();
  const firstDayIndex = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();

  const calendarDays: Array<{
    dateStr: string;
    dayNum: number;
    isPast: boolean;
    isClosedDay: boolean;
    isBlocked: boolean;
    blockReason?: string;
  }> = [];

  for (let i = 1; i <= daysInMonth; i++) {
    const dateObj = new Date(year, month, i);
    dateObj.setHours(0, 0, 0, 0);

    const mStr = String(month + 1).padStart(2, '0');
    const dStr = String(i).padStart(2, '0');
    const dateStr = `${year}-${mStr}-${dStr}`;

    const isPast = dateObj < today;
    const weekday = dateObj.getDay();

    // Verifica se atende nesse dia da semana
    const dayBh = businessHours.find((b) => b.weekday === weekday);
    const isClosedDay = !dayBh || !dayBh.active;

    // Verifica bloqueio de data
    const block = blockedDates.find((b) => b.date === dateStr);
    const isBlocked = Boolean(block);

    calendarDays.push({
      dateStr,
      dayNum: i,
      isPast,
      isClosedDay,
      isBlocked,
      blockReason: block?.reason,
    });
  }

  const monthNames = [
    'Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho',
    'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'
  ];

  return (
    <div className="space-y-6">
      <div className="text-center max-w-xl mx-auto space-y-2">
        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#E8C1C1]/30 text-[#8B5E5E] border border-[#E8C1C1]/50 text-xs font-semibold">
          <CalendarIcon className="w-3.5 h-3.5" />
          Passo 2 de 5
        </span>
        <h2 className="text-2xl sm:text-3xl font-serif italic text-[#5D4037]">
          Selecione a Data do Atendimento
        </h2>
        <p className="text-[#A68A8A] text-sm">
          Procedimento selecionado:{' '}
          <span className="font-semibold text-[#8B5E5E]">{selectedProcedure.name}</span> ({selectedProcedure.duration_minutes} min)
        </p>
      </div>

      {/* Calendário */}
      <div className="bg-white/60 backdrop-blur-xl rounded-3xl border border-white/80 p-4 sm:p-6 shadow-sm max-w-xl mx-auto">
        {/* Mês & Ano */}
        <div className="flex items-center justify-between pb-4 mb-4 border-b border-white/60">
          <h3 className="text-base font-serif font-bold text-[#5D4037]">
            {monthNames[month]} {year}
          </h3>
          <div className="flex items-center gap-1">
            <button
              onClick={prevMonth}
              className="p-2 rounded-xl text-[#8B5E5E] hover:bg-white/60 transition-colors disabled:opacity-30"
              disabled={year === today.getFullYear() && month === today.getMonth()}
              aria-label="Mês anterior"
            >
              <ArrowLeft className="w-4 h-4" />
            </button>
            <button
              onClick={nextMonth}
              className="p-2 rounded-xl text-[#8B5E5E] hover:bg-white/60 transition-colors"
              aria-label="Próximo mês"
            >
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>

        {isLoading ? (
          <div className="h-64 bg-white/40 animate-pulse rounded-2xl flex items-center justify-center text-xs text-[#A68A8A]">
            Carregando disponibilidade...
          </div>
        ) : (
          <div>
            {/* Dias da semana */}
            <div className="grid grid-cols-7 gap-1 text-center mb-2">
              {['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'].map((d, idx) => (
                <div key={d} className={`text-xs font-semibold py-1 ${idx === 0 ? 'text-[#A68A8A]/60' : 'text-[#8B5E5E]'}`}>
                  {d}
                </div>
              ))}
            </div>

            {/* Grid dos Dias */}
            <div className="grid grid-cols-7 gap-1.5">
              {/* Espaços vazios antes do 1º dia */}
              {Array.from({ length: firstDayIndex }).map((_, idx) => (
                <div key={`empty-${idx}`} className="h-10 sm:h-12" />
              ))}

              {calendarDays.map((item) => {
                const isDisabled = item.isPast || item.isClosedDay || item.isBlocked;
                const isSelected = item.dateStr === selectedDate;

                return (
                  <button
                    key={item.dateStr}
                    type="button"
                    disabled={isDisabled}
                    onClick={() => onSelectDate(item.dateStr)}
                    title={
                      item.isBlocked
                        ? `Indisponível: ${item.blockReason}`
                        : item.isClosedDay
                        ? 'Sem expediente neste dia'
                        : undefined
                    }
                    className={`h-10 sm:h-12 rounded-2xl flex flex-col items-center justify-center text-sm font-medium transition-all duration-150 relative ${
                      isSelected
                        ? 'bg-[#8B5E5E] text-white font-bold shadow-md ring-2 ring-[#E8C1C1] scale-105'
                        : isDisabled
                        ? 'text-[#A68A8A]/40 bg-white/20 cursor-not-allowed line-through'
                        : 'text-[#5D4037] bg-white/70 hover:bg-white hover:text-[#8B5E5E] border border-white/80 shadow-2xs'
                    }`}
                  >
                    <span>{item.dayNum}</span>
                    {item.isBlocked && !isSelected && (
                      <span className="w-1 h-1 rounded-full bg-rose-400 absolute bottom-1" />
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Legenda */}
        <div className="mt-6 pt-4 border-t border-white/60 flex flex-wrap items-center justify-center gap-4 text-xs text-[#A68A8A]">
          <div className="flex items-center gap-1.5">
            <span className="w-3 h-3 rounded-full bg-[#8B5E5E]" />
            <span>Selecionado</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="w-3 h-3 rounded-full bg-white/80 border border-white" />
            <span>Disponível</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="w-3 h-3 rounded-full bg-white/30 text-[#A68A8A] flex items-center justify-center font-bold text-[9px]">
              &times;
            </span>
            <span>Indisponível</span>
          </div>
        </div>
      </div>

      {selectedDate && (
        <div className="max-w-xl mx-auto bg-white/80 border border-white p-4 rounded-2xl text-center text-sm text-[#5D4037] font-medium shadow-xs animate-fadeIn backdrop-blur-md">
          Data selecionada: <span className="font-bold text-[#8B5E5E]">{formatDisplayDate(selectedDate)}</span>
        </div>
      )}

      {/* Navegação */}
      <div className="flex items-center justify-between pt-4 border-t border-white/60 max-w-xl mx-auto">
        <Button variant="outline" onClick={onBack}>
          &larr; Voltar
        </Button>
        <Button onClick={onNext} disabled={!selectedDate} size="lg">
          Ver Horários Disponíveis &rarr;
        </Button>
      </div>
    </div>
  );
};
