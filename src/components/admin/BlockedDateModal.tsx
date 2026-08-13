import React, { useState, useEffect } from 'react';
import { BlockedDateDocument, TimePeriod } from '../../types';
import { dbService } from '../../services/db';
import { Button } from '../common/Button';
import { timeToMinutes, doesOverlap } from '../../utils/date';
import { X, Plus, Trash2, Calendar, AlertCircle } from 'lucide-react';

interface BlockedDateModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  blockedDateToEdit?: BlockedDateDocument | null;
}

export const BlockedDateModal: React.FC<BlockedDateModalProps> = ({
  isOpen,
  onClose,
  onSuccess,
  blockedDateToEdit,
}) => {
  const [date, setDate] = useState('');
  const [reason, setReason] = useState('');
  const [allDay, setAllDay] = useState(true);
  const [periods, setPeriods] = useState<TimePeriod[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    if (blockedDateToEdit) {
      setDate(blockedDateToEdit.date || '');
      setReason(blockedDateToEdit.reason || '');
      setAllDay(blockedDateToEdit.allDay ?? true);
      setPeriods(blockedDateToEdit.periods || []);
    } else {
      // Data inicial padrão: hoje em YYYY-MM-DD
      const today = new Date().toISOString().split('T')[0];
      setDate(today);
      setReason('');
      setAllDay(true);
      setPeriods([{ start: '09:00', end: '12:00' }]);
    }
    setError(null);
  }, [blockedDateToEdit, isOpen]);

  if (!isOpen) return null;

  const handleAddPeriod = () => {
    setPeriods((prev) => [...prev, { start: '13:00', end: '17:00' }]);
  };

  const handleRemovePeriod = (index: number) => {
    setPeriods((prev) => prev.filter((_, i) => i !== index));
  };

  const handlePeriodChange = (index: number, field: 'start' | 'end', value: string) => {
    setPeriods((prev) =>
      prev.map((p, i) => (i === index ? { ...p, [field]: value } : p))
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    // 1. Validação de Data
    if (!date) {
      setError('A data do bloqueio é obrigatória.');
      return;
    }

    // 2. Validação de Motivo
    if (!reason.trim()) {
      setError('O motivo do bloqueio é obrigatório.');
      return;
    }

    // 3. Validação de Períodos Parciais
    if (!allDay) {
      if (periods.length === 0) {
        setError('Adicione pelo menos um período para bloqueio parcial ou selecione "Dia inteiro".');
        return;
      }

      for (let i = 0; i < periods.length; i++) {
        const p = periods[i];
        if (!p.start || !p.end) {
          setError(`No período ${i + 1}, informe os horários inicial e final.`);
          return;
        }

        const startMins = timeToMinutes(p.start);
        const endMins = timeToMinutes(p.end);

        if (startMins === endMins) {
          setError(`No período ${i + 1} (${p.start} - ${p.end}), o horário inicial não pode ser igual ao final.`);
          return;
        }

        if (startMins > endMins) {
          setError(`No período ${i + 1} (${p.start} - ${p.end}), o horário inicial não pode ser posterior ao final.`);
          return;
        }
      }

      // Validação de sobreposição entre períodos
      for (let i = 0; i < periods.length; i++) {
        for (let j = i + 1; j < periods.length; j++) {
          if (doesOverlap(periods[i].start, periods[i].end, periods[j].start, periods[j].end)) {
            setError(
              `Existe sobreposição entre o período ${i + 1} (${periods[i].start} - ${periods[i].end}) e o período ${j + 1} (${periods[j].start} - ${periods[j].end}).`
            );
            return;
          }
        }
      }
    }

    try {
      setIsLoading(true);
      await dbService.saveBlockedDate({
        id: blockedDateToEdit?.id,
        date,
        allDay,
        reason: reason.trim(),
        periods: allDay ? [] : periods,
      });

      onSuccess();
      onClose();
    } catch (err: any) {
      console.error('Erro ao salvar data bloqueada:', err);
      setError(err.message || 'Erro ao salvar data bloqueada no Firestore.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-stone-900/40 backdrop-blur-xs animate-fadeIn">
      <div className="bg-white rounded-3xl max-w-md w-full shadow-2xl border border-white/80 overflow-hidden flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="flex items-center justify-between p-5 border-b border-stone-100 bg-stone-50/50">
          <div className="flex items-center gap-2 text-[#5D4037]">
            <Calendar className="w-5 h-5 text-[#8B5E5E]" />
            <h2 className="font-serif font-bold text-lg">
              {blockedDateToEdit ? 'Editar Data Bloqueada' : 'Bloquear Data'}
            </h2>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-xl text-[#A68A8A] hover:bg-stone-100 hover:text-[#5D4037] transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <form onSubmit={handleSubmit} className="p-5 space-y-4 overflow-y-auto flex-1">
          {error && (
            <div className="p-3.5 bg-rose-50 border border-rose-200 text-rose-800 text-xs rounded-2xl flex items-start gap-2.5">
              <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
              <div className="flex-1">{error}</div>
            </div>
          )}

          {/* Campo Data */}
          <div>
            <label className="block text-xs font-bold text-[#5D4037] mb-1">
              Data do Bloqueio *
            </label>
            <input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              required
              className="w-full px-3.5 py-2.5 text-xs rounded-2xl bg-stone-50 border border-stone-200 text-[#5D4037] focus:outline-none focus:ring-2 focus:ring-[#8B5E5E]/40"
            />
          </div>

          {/* Campo Motivo */}
          <div>
            <label className="block text-xs font-bold text-[#5D4037] mb-1">
              Motivo do Bloqueio *
            </label>
            <input
              type="text"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="Ex: Férias, Feriado, Compromisso pessoal"
              required
              className="w-full px-3.5 py-2.5 text-xs rounded-2xl bg-stone-50 border border-stone-200 text-[#5D4037] focus:outline-none focus:ring-2 focus:ring-[#8B5E5E]/40"
            />
          </div>

          {/* Tipo de Bloqueio: Dia inteiro vs Parcial */}
          <div className="p-3.5 rounded-2xl bg-stone-50 border border-stone-200/80 space-y-3">
            <label className="flex items-center justify-between cursor-pointer">
              <span className="text-xs font-bold text-[#5D4037]">Bloquear o dia inteiro?</span>
              <input
                type="checkbox"
                checked={allDay}
                onChange={(e) => setAllDay(e.target.checked)}
                className="w-4 h-4 rounded text-[#8B5E5E] focus:ring-[#8B5E5E] accent-[#8B5E5E]"
              />
            </label>

            {!allDay && (
              <div className="pt-2 border-t border-stone-200 space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold text-[#8B5E5E] uppercase tracking-wider">
                    Períodos Bloqueados
                  </span>
                  <button
                    type="button"
                    onClick={handleAddPeriod}
                    className="text-[11px] font-semibold text-[#8B5E5E] hover:underline flex items-center gap-1"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    Adicionar período
                  </button>
                </div>

                {periods.map((period, index) => (
                  <div key={index} className="flex items-center gap-2">
                    <input
                      type="time"
                      value={period.start}
                      onChange={(e) => handlePeriodChange(index, 'start', e.target.value)}
                      required
                      className="px-2.5 py-1.5 text-xs rounded-xl bg-white border border-stone-200 text-[#5D4037] font-semibold"
                    />
                    <span className="text-xs text-[#A68A8A]">até</span>
                    <input
                      type="time"
                      value={period.end}
                      onChange={(e) => handlePeriodChange(index, 'end', e.target.value)}
                      required
                      className="px-2.5 py-1.5 text-xs rounded-xl bg-white border border-stone-200 text-[#5D4037] font-semibold"
                    />
                    <button
                      type="button"
                      onClick={() => handleRemovePeriod(index)}
                      className="p-1 text-stone-400 hover:text-rose-600 transition-colors"
                      title="Remover Período"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Buttons */}
          <div className="flex items-center justify-end gap-3 pt-3 border-t border-stone-100">
            <Button type="button" variant="ghost" onClick={onClose} disabled={isLoading}>
              Cancelar
            </Button>
            <Button type="submit" isLoading={isLoading} disabled={isLoading}>
              {isLoading ? 'Salvando...' : 'Salvar Bloqueio'}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
};
