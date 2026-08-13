import React, { useEffect, useState } from 'react';
import { 
  BusinessHourDocument, 
  BlockedDateDocument, 
  WeekdayId, 
  TimePeriod 
} from '../../types';
import { dbService } from '../../services/db';
import { WEEKDAYS_ORDER, settingsService } from '../../services/settingsService';
import { formatShortDate, formatDisplayDate, timeToMinutes, doesOverlap } from '../../utils/date';
import { Button } from '../../components/common/Button';
import { BlockedDateModal } from '../../components/admin/BlockedDateModal';
import { 
  Clock, 
  Calendar, 
  Plus, 
  Trash2, 
  Edit2, 
  CheckCircle2, 
  AlertCircle, 
  Lock, 
  Power,
  Search,
  CalendarOff
} from 'lucide-react';

const WEEKDAY_NAMES: Record<WeekdayId, string> = {
  monday: 'Segunda-feira',
  tuesday: 'Terça-feira',
  wednesday: 'Quarta-feira',
  thursday: 'Quinta-feira',
  friday: 'Sexta-feira',
  saturday: 'Sábado',
  sunday: 'Domingo',
};

export const AdminHoursPage: React.FC = () => {
  // Estados para Horários Semanais
  const [businessHours, setBusinessHours] = useState<BusinessHourDocument[]>([]);
  const [isHoursLoading, setIsHoursLoading] = useState(true);
  const [isSavingHours, setIsSavingHours] = useState(false);
  const [hoursFeedback, setHoursFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  // Estados para Datas Bloqueadas
  const [blockedDates, setBlockedDates] = useState<BlockedDateDocument[]>([]);
  const [isBlockedLoading, setIsBlockedLoading] = useState(true);
  const [blockedSearchQuery, setBlockedSearchQuery] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [blockedDateToEdit, setBlockedDateToEdit] = useState<BlockedDateDocument | null>(null);
  const [blockedDateToDelete, setBlockedDateToDelete] = useState<BlockedDateDocument | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [blockedFeedback, setBlockedFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  const loadData = async () => {
    try {
      setIsHoursLoading(true);
      setIsBlockedLoading(true);

      const [hoursList, blockedList] = await Promise.all([
        dbService.getBusinessHours(),
        dbService.getBlockedDates(),
      ]);

      setBusinessHours(hoursList);
      setBlockedDates(blockedList);
    } catch (err: any) {
      console.error('Erro ao carregar dados de expediente e bloqueios:', err);
    } finally {
      setIsHoursLoading(false);
      setIsBlockedLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  // --- HANDLERS DE HORÁRIOS SEMANAIS ---

  const handleToggleDayActive = (weekday: WeekdayId, active: boolean) => {
    setBusinessHours((prev) =>
      prev.map((day) => {
        if (day.weekday === weekday) {
          // Se for ativado e não possuir períodos, insere um período padrão para facilitar a edição
          const newPeriods = active && day.periods.length === 0
            ? [{ start: '09:00', end: '18:00' }]
            : day.periods;

          return { ...day, active, periods: newPeriods };
        }
        return day;
      })
    );
  };

  const handleAddDayPeriod = (weekday: WeekdayId) => {
    setBusinessHours((prev) =>
      prev.map((day) => {
        if (day.weekday === weekday) {
          const lastPeriod = day.periods[day.periods.length - 1];
          const defaultStart = lastPeriod ? lastPeriod.end : '09:00';
          const defaultEnd = lastPeriod ? '20:00' : '18:00';

          return {
            ...day,
            periods: [...day.periods, { start: defaultStart, end: defaultEnd }],
          };
        }
        return day;
      })
    );
  };

  const handleRemoveDayPeriod = (weekday: WeekdayId, index: number) => {
    setBusinessHours((prev) =>
      prev.map((day) => {
        if (day.weekday === weekday) {
          return {
            ...day,
            periods: day.periods.filter((_, i) => i !== index),
          };
        }
        return day;
      })
    );
  };

  const handleDayPeriodChange = (
    weekday: WeekdayId,
    index: number,
    field: 'start' | 'end',
    value: string
  ) => {
    setBusinessHours((prev) =>
      prev.map((day) => {
        if (day.weekday === weekday) {
          const updatedPeriods = day.periods.map((p, i) =>
            i === index ? { ...p, [field]: value } : p
          );
          return { ...day, periods: updatedPeriods };
        }
        return day;
      })
    );
  };

  const handleSaveBusinessHours = async () => {
    setHoursFeedback(null);

    // Validações (PARTE 4)
    for (const day of businessHours) {
      if (!day.active) continue;

      const dayName = WEEKDAY_NAMES[day.weekday];

      if (day.periods.length === 0) {
        setHoursFeedback({
          type: 'error',
          message: `${dayName}: Para manter o atendimento ativo, adicione ao menos um período de horário.`,
        });
        return;
      }

      for (let i = 0; i < day.periods.length; i++) {
        const p = day.periods[i];
        if (!p.start || !p.end) {
          setHoursFeedback({
            type: 'error',
            message: `${dayName}: Informe os horários de início e fim no período ${i + 1}.`,
          });
          return;
        }

        const startMins = timeToMinutes(p.start);
        const endMins = timeToMinutes(p.end);

        if (startMins === endMins) {
          setHoursFeedback({
            type: 'error',
            message: `${dayName}: No período ${i + 1} (${p.start} - ${p.end}), o horário inicial é igual ao final.`,
          });
          return;
        }

        if (startMins > endMins) {
          setHoursFeedback({
            type: 'error',
            message: `${dayName}: No período ${i + 1} (${p.start} - ${p.end}), o horário inicial (${p.start}) é posterior ao horário final (${p.end}).`,
          });
          return;
        }
      }

      // Validação de sobreposição entre períodos no mesmo dia
      for (let i = 0; i < day.periods.length; i++) {
        for (let j = i + 1; j < day.periods.length; j++) {
          if (doesOverlap(day.periods[i].start, day.periods[i].end, day.periods[j].start, day.periods[j].end)) {
            setHoursFeedback({
              type: 'error',
              message: `${dayName}: Existe sobreposição de horários entre o período ${i + 1} (${day.periods[i].start} - ${day.periods[i].end}) e o período ${j + 1} (${day.periods[j].start} - ${day.periods[j].end}).`,
            });
            return;
          }
        }
      }
    }

    try {
      setIsSavingHours(true);
      await dbService.saveBusinessHours(businessHours);
      setHoursFeedback({
        type: 'success',
        message: 'Horários salvos com sucesso.',
      });
      await loadData();
    } catch (err: any) {
      console.error('Erro ao salvar horários:', err);
      setHoursFeedback({
        type: 'error',
        message: err.message || 'Erro ao salvar os horários no Firestore.',
      });
    } finally {
      setIsSavingHours(false);
    }
  };

  // --- HANDLERS DE DATAS BLOQUEADAS ---

  const handleOpenAddBlocked = () => {
    setBlockedDateToEdit(null);
    setIsModalOpen(true);
  };

  const handleOpenEditBlocked = (item: BlockedDateDocument) => {
    setBlockedDateToEdit(item);
    setIsModalOpen(true);
  };

  const handleDeleteBlockedConfirm = async () => {
    if (!blockedDateToDelete) return;

    try {
      setIsDeleting(true);
      setBlockedFeedback(null);
      await dbService.deleteBlockedDate(blockedDateToDelete.id);
      setBlockedFeedback({
        type: 'success',
        message: `Bloqueio da data ${formatShortDate(blockedDateToDelete.date)} removido com sucesso.`,
      });
      setBlockedDateToDelete(null);
      await loadData();
    } catch (err: any) {
      console.error('Erro ao excluir data bloqueada:', err);
      setBlockedFeedback({
        type: 'error',
        message: err.message || 'Erro ao remover bloqueio de data.',
      });
    } finally {
      setIsDeleting(false);
    }
  };

  const filteredBlockedDates = blockedDates.filter(
    (b) =>
      b.date.includes(blockedSearchQuery) ||
      b.reason.toLowerCase().includes(blockedSearchQuery.toLowerCase()) ||
      formatShortDate(b.date).includes(blockedSearchQuery)
  );

  return (
    <div className="space-y-8">
      {/* Header Principal */}
      <div>
        <h1 className="text-2xl font-serif italic text-[#5D4037]">Horários de Funcionamento & Bloqueios</h1>
        <p className="text-xs text-[#A68A8A] mt-0.5">
          Configure a jornada semanal do estúdio e registre datas de folga, férias ou feriados.
        </p>
      </div>

      {/* SEÇÃO 1: HORÁRIOS DE FUNCIONAMENTO */}
      <section className="bg-white/60 backdrop-blur-xl rounded-3xl border border-white/80 shadow-2xs p-5 sm:p-6 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-white/60 pb-4">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-2xl bg-[#E8C1C1]/25 border border-[#E8C1C1]/50 text-[#8B5E5E] flex items-center justify-center shrink-0">
              <Clock className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-serif italic text-[#5D4037]">Horários de Funcionamento</h2>
              <p className="text-xs text-[#A68A8A]">
                Defina os intervalos de atendimento por dia da semana.
              </p>
            </div>
          </div>

          <Button
            onClick={handleSaveBusinessHours}
            isLoading={isSavingHours}
            disabled={isSavingHours}
            leftIcon={<CheckCircle2 className="w-4 h-4" />}
          >
            {isSavingHours ? 'Salvando...' : 'Salvar horários'}
          </Button>
        </div>

        {/* Feedback Alert para Horários */}
        {hoursFeedback && (
          <div
            className={`p-4 rounded-2xl border text-xs sm:text-sm font-medium flex items-start gap-3 animate-fadeIn ${
              hoursFeedback.type === 'success'
                ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                : 'bg-rose-50 text-rose-800 border-rose-200'
            }`}
          >
            {hoursFeedback.type === 'success' ? (
              <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
            ) : (
              <AlertCircle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
            )}
            <div className="flex-1 min-w-0">{hoursFeedback.message}</div>
            <button
              onClick={() => setHoursFeedback(null)}
              className="text-xs font-bold opacity-70 hover:opacity-100"
            >
              Fechar
            </button>
          </div>
        )}

        {/* Lista dos 7 Dias da Semana */}
        {isHoursLoading ? (
          <div className="space-y-3">
            {[1, 2, 3, 4, 5, 6, 7].map((i) => (
              <div key={i} className="h-16 bg-white/40 animate-pulse rounded-2xl border border-white/60" />
            ))}
          </div>
        ) : (
          <div className="space-y-3">
            {WEEKDAYS_ORDER.map((weekdayKey) => {
              const day = businessHours.find((d) => d.weekday === weekdayKey) || {
                id: weekdayKey,
                weekday: weekdayKey,
                active: false,
                periods: [],
              };

              return (
                <div
                  key={weekdayKey}
                  className={`p-4 rounded-2xl border transition-all space-y-3 ${
                    day.active
                      ? 'bg-white/80 border-white/90 shadow-2xs'
                      : 'bg-stone-100/40 border-stone-200/50 opacity-70'
                  }`}
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <label className="relative inline-flex items-center cursor-pointer">
                        <input
                          type="checkbox"
                          checked={day.active}
                          onChange={(e) => handleToggleDayActive(weekdayKey, e.target.checked)}
                          className="sr-only peer"
                        />
                        <div className="w-11 h-6 bg-stone-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-stone-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-[#8B5E5E]"></div>
                      </label>

                      <div>
                        <span className="font-serif font-bold text-[#5D4037] text-base">
                          {WEEKDAY_NAMES[weekdayKey]}
                        </span>
                        <span
                          className={`ml-3 text-[11px] font-bold px-2.5 py-0.5 rounded-full ${
                            day.active
                              ? 'bg-emerald-100 text-emerald-800'
                              : 'bg-stone-200 text-stone-600'
                          }`}
                        >
                          {day.active ? 'Ativo' : 'Fechado'}
                        </span>
                      </div>
                    </div>

                    {day.active && (
                      <button
                        type="button"
                        onClick={() => handleAddDayPeriod(weekdayKey)}
                        className="text-xs font-semibold text-[#8B5E5E] hover:text-[#5D4037] flex items-center gap-1 self-start sm:self-auto bg-white/70 hover:bg-white px-3 py-1.5 rounded-xl border border-white shadow-2xs transition-colors"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        Adicionar período
                      </button>
                    )}
                  </div>

                  {/* Períodos de Horário */}
                  {day.active ? (
                    day.periods.length === 0 ? (
                      <div className="text-xs text-amber-800 bg-amber-50/80 p-3 rounded-xl border border-amber-200 flex items-center justify-between">
                        <span>Nenhum período cadastrado para este dia.</span>
                        <button
                          onClick={() => handleAddDayPeriod(weekdayKey)}
                          className="font-bold underline text-amber-900"
                        >
                          + Adicionar período
                        </button>
                      </div>
                    ) : (
                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 pt-2">
                        {day.periods.map((period, index) => (
                          <div
                            key={index}
                            className="flex items-center gap-2 p-2 rounded-xl bg-stone-50 border border-stone-200/80 text-xs shadow-2xs"
                          >
                            <input
                              type="time"
                              value={period.start}
                              onChange={(e) =>
                                handleDayPeriodChange(weekdayKey, index, 'start', e.target.value)
                              }
                              className="px-2 py-1 rounded-lg bg-white border border-stone-200 font-semibold text-[#5D4037]"
                            />
                            <span className="text-[#A68A8A]">─</span>
                            <input
                              type="time"
                              value={period.end}
                              onChange={(e) =>
                                handleDayPeriodChange(weekdayKey, index, 'end', e.target.value)
                              }
                              className="px-2 py-1 rounded-lg bg-white border border-stone-200 font-semibold text-[#5D4037]"
                            />
                            <button
                              type="button"
                              onClick={() => handleRemoveDayPeriod(weekdayKey, index)}
                              className="p-1 text-stone-400 hover:text-rose-600 transition-colors ml-auto"
                              title="Remover Período"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        ))}
                      </div>
                    )
                  ) : (
                    <p className="text-xs text-[#A68A8A] italic">Dia sem expediente de atendimento.</p>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* SEÇÃO 2: DATAS BLOQUEADAS */}
      <section className="bg-white/60 backdrop-blur-xl rounded-3xl border border-white/80 shadow-2xs p-5 sm:p-6 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-white/60 pb-4">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-2xl bg-[#E8C1C1]/25 border border-[#E8C1C1]/50 text-[#8B5E5E] flex items-center justify-center shrink-0">
              <CalendarOff className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-serif italic text-[#5D4037]">Datas Bloqueadas</h2>
              <p className="text-xs text-[#A68A8A]">
                Bloqueie dias inteiros ou períodos específicos para impedimento de agendamentos.
              </p>
            </div>
          </div>

          <Button
            onClick={handleOpenAddBlocked}
            leftIcon={<Plus className="w-4 h-4" />}
          >
            + Bloquear data
          </Button>
        </div>

        {/* Feedback Alert para Datas Bloqueadas */}
        {blockedFeedback && (
          <div
            className={`p-4 rounded-2xl border text-xs sm:text-sm font-medium flex items-start gap-3 animate-fadeIn ${
              blockedFeedback.type === 'success'
                ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                : 'bg-rose-50 text-rose-800 border-rose-200'
            }`}
          >
            {blockedFeedback.type === 'success' ? (
              <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
            ) : (
              <AlertCircle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
            )}
            <div className="flex-1 min-w-0">{blockedFeedback.message}</div>
            <button
              onClick={() => setBlockedFeedback(null)}
              className="text-xs font-bold opacity-70 hover:opacity-100"
            >
              Fechar
            </button>
          </div>
        )}

        {/* Campo de Busca se houver bloqueios */}
        {blockedDates.length > 0 && (
          <div className="relative max-w-md">
            <Search className="w-4 h-4 text-[#A68A8A] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={blockedSearchQuery}
              onChange={(e) => setBlockedSearchQuery(e.target.value)}
              placeholder="Buscar por data (DD/MM/AAAA ou YYYY-MM-DD) ou motivo..."
              className="w-full pl-10 pr-4 py-2.5 rounded-2xl bg-white/70 border border-white/80 text-sm text-[#5D4037] placeholder-[#A68A8A] focus:outline-none focus:ring-2 focus:ring-[#8B5E5E]/40"
            />
          </div>
        )}

        {/* Lista de Datas Bloqueadas: Loading / Empty / Tabela / Cards */}
        {isBlockedLoading ? (
          <div className="space-y-3">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-16 bg-white/40 animate-pulse rounded-2xl border border-white/60" />
            ))}
          </div>
        ) : blockedDates.length === 0 ? (
          /* Empty State */
          <div className="text-center py-10 px-6 bg-white/50 rounded-3xl border border-white/80 space-y-3">
            <div className="w-12 h-12 rounded-2xl bg-[#E8C1C1]/20 border border-[#E8C1C1]/40 flex items-center justify-center mx-auto text-[#8B5E5E]">
              <Lock className="w-6 h-6" />
            </div>
            <div className="space-y-1 max-w-sm mx-auto">
              <h3 className="font-serif font-bold text-[#5D4037] text-base">
                Nenhuma data bloqueada.
              </h3>
              <p className="text-xs text-[#A68A8A]">
                Cadastre folgas, férias ou horários específicos para que não fiquem disponíveis para os clientes.
              </p>
            </div>
            <Button onClick={handleOpenAddBlocked} leftIcon={<Plus className="w-4 h-4" />}>
              + Bloquear data
            </Button>
          </div>
        ) : filteredBlockedDates.length === 0 ? (
          /* Sem resultados na busca */
          <div className="text-center py-8 bg-white/40 rounded-2xl border border-white/60 p-4">
            <p className="text-sm font-semibold text-[#5D4037]">Nenhuma data bloqueada encontrada.</p>
            <p className="text-xs text-[#A68A8A] mt-1">Tente pesquisar com outros termos.</p>
          </div>
        ) : (
          <div className="bg-white/70 backdrop-blur-xl rounded-3xl border border-white/80 shadow-2xs overflow-hidden">
            {/* Tabela Desktop */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-white/60 text-[11px] font-bold text-[#A68A8A] uppercase tracking-wider bg-white/40">
                    <th className="py-3.5 px-5">Data</th>
                    <th className="py-3.5 px-4">Tipo</th>
                    <th className="py-3.5 px-4">Períodos</th>
                    <th className="py-3.5 px-4">Motivo</th>
                    <th className="py-3.5 px-5 text-right">Ações</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/40 text-sm">
                  {filteredBlockedDates.map((item) => {
                    const todayStr = new Date().toISOString().split('T')[0];
                    const isPast = item.date < todayStr;

                    return (
                      <tr
                        key={item.id}
                        className={`hover:bg-white/60 transition-colors ${
                          isPast ? 'opacity-60 bg-stone-100/30' : ''
                        }`}
                      >
                        {/* Data */}
                        <td className="py-4 px-5 whitespace-nowrap">
                          <div>
                            <span className="font-serif font-bold text-[#5D4037] text-sm block">
                              {formatShortDate(item.date)}
                            </span>
                            <span className="text-[11px] text-[#A68A8A]">
                              {formatDisplayDate(item.date).split(',')[0]}
                            </span>
                          </div>
                        </td>

                        {/* Tipo */}
                        <td className="py-4 px-4 whitespace-nowrap">
                          <span
                            className={`inline-flex items-center text-[11px] font-bold px-2.5 py-1 rounded-full border ${
                              item.allDay
                                ? 'bg-rose-100 text-rose-800 border-rose-200'
                                : 'bg-amber-100 text-amber-800 border-amber-200'
                            }`}
                          >
                            {item.allDay ? 'Dia inteiro' : 'Parcial'}
                          </span>
                        </td>

                        {/* Períodos */}
                        <td className="py-4 px-4 text-xs font-semibold text-[#5D4037]">
                          {item.allDay || item.periods.length === 0 ? (
                            <span className="text-[#A68A8A] font-normal">─</span>
                          ) : (
                            <div className="flex flex-wrap gap-1">
                              {item.periods.map((p, idx) => (
                                <span
                                  key={idx}
                                  className="bg-stone-100 px-2 py-0.5 rounded-lg text-[#5D4037] border border-stone-200"
                                >
                                  {p.start} - {p.end}
                                </span>
                              ))}
                            </div>
                          )}
                        </td>

                        {/* Motivo */}
                        <td className="py-4 px-4 text-xs text-[#5D4037] max-w-xs truncate font-medium">
                          {item.reason}
                        </td>

                        {/* Ações */}
                        <td className="py-4 px-5 text-right whitespace-nowrap">
                          <div className="flex items-center justify-end gap-1.5">
                            <button
                              onClick={() => handleOpenEditBlocked(item)}
                              className="p-2 text-[#5D4037] hover:text-[#8B5E5E] bg-white hover:bg-stone-50 border border-white/80 rounded-xl transition-colors shadow-2xs"
                              title="Editar Bloqueio"
                            >
                              <Edit2 className="w-4 h-4" />
                            </button>

                            <button
                              onClick={() => setBlockedDateToDelete(item)}
                              className="p-2 text-rose-600 hover:text-rose-800 bg-rose-50 hover:bg-rose-100 border border-rose-200 rounded-xl transition-colors shadow-2xs"
                              title="Excluir Bloqueio"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Cards Mobile */}
            <div className="md:hidden divide-y divide-white/60">
              {filteredBlockedDates.map((item) => (
                <div key={item.id} className="p-4 space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <span className="font-serif font-bold text-[#5D4037] text-base block">
                        {formatShortDate(item.date)}
                      </span>
                      <span className="text-xs text-[#A68A8A]">
                        {formatDisplayDate(item.date).split(',')[0]}
                      </span>
                    </div>

                    <span
                      className={`inline-flex items-center text-[10px] font-bold px-2.5 py-0.5 rounded-full ${
                        item.allDay
                          ? 'bg-rose-100 text-rose-800 border border-rose-200'
                          : 'bg-amber-100 text-amber-800 border border-amber-200'
                      }`}
                    >
                      {item.allDay ? 'Dia inteiro' : 'Parcial'}
                    </span>
                  </div>

                  <p className="text-xs font-semibold text-[#5D4037]">
                    Motivo: <span className="font-normal text-[#A68A8A]">{item.reason}</span>
                  </p>

                  {!item.allDay && item.periods.length > 0 && (
                    <div className="text-xs flex flex-wrap gap-1 pt-1">
                      <span className="text-[#A68A8A] font-medium">Horários:</span>
                      {item.periods.map((p, idx) => (
                        <span
                          key={idx}
                          className="bg-stone-100 px-2 py-0.5 rounded-md text-[#5D4037] font-semibold border border-stone-200"
                        >
                          {p.start} - {p.end}
                        </span>
                      ))}
                    </div>
                  )}

                  <div className="flex items-center justify-end gap-2 pt-2 border-t border-white/50">
                    <button
                      onClick={() => handleOpenEditBlocked(item)}
                      className="p-1.5 text-[#5D4037] bg-white border border-white/80 rounded-xl"
                      title="Editar"
                    >
                      <Edit2 className="w-4 h-4" />
                    </button>

                    <button
                      onClick={() => setBlockedDateToDelete(item)}
                      className="p-1.5 text-rose-600 bg-rose-50 border border-rose-200 rounded-xl"
                      title="Excluir"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </section>

      {/* Modal de Criação / Edição de Data Bloqueada */}
      <BlockedDateModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onSuccess={loadData}
        blockedDateToEdit={blockedDateToEdit}
      />

      {/* Modal de Confirmação de Exclusão de Bloqueio */}
      {blockedDateToDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-stone-900/40 backdrop-blur-xs animate-fadeIn">
          <div className="bg-white rounded-3xl p-6 max-w-md w-full shadow-2xl border border-white/80 space-y-4">
            <div className="flex items-center gap-3 text-rose-600">
              <AlertCircle className="w-6 h-6 shrink-0" />
              <h3 className="font-serif font-bold text-lg text-[#5D4037]">
                Remover Bloqueio de Data
              </h3>
            </div>

            <p className="text-xs sm:text-sm text-[#A68A8A] leading-relaxed">
              Tem certeza que deseja remover o bloqueio para a data{' '}
              <strong className="text-[#5D4037]">
                {formatShortDate(blockedDateToDelete.date)}
              </strong>{' '}
              ({blockedDateToDelete.reason})?
            </p>

            <div className="flex items-center justify-end gap-3 pt-2">
              <Button
                variant="ghost"
                onClick={() => setBlockedDateToDelete(null)}
                disabled={isDeleting}
              >
                Cancelar
              </Button>

              <button
                onClick={handleDeleteBlockedConfirm}
                disabled={isDeleting}
                className="px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white rounded-2xl font-bold text-xs shadow-md transition-colors disabled:opacity-50"
              >
                {isDeleting ? 'Removendo...' : 'Sim, Remover'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
