import { BusinessHour, BlockedDate, Appointment } from '../types';

export function formatCurrency(amount: number): string {
  if (!amount || amount === 0) return 'Preço no local';
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  }).format(amount);
}

export function timeToMinutes(timeStr: string): number {
  const [hours, minutes] = timeStr.split(':').map(Number);
  return hours * 60 + minutes;
}

export function minutesToTime(totalMinutes: number): string {
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  const hStr = String(hours).padStart(2, '0');
  const mStr = String(minutes).padStart(2, '0');
  return `${hStr}:${mStr}`;
}

export function addMinutesToTime(startTime: string, minutes: number): string {
  const startMins = timeToMinutes(startTime);
  return minutesToTime(startMins + minutes);
}

/**
 * Verifica se dois intervalos [startA, endA) e [startB, endB) se sobrepõem
 */
export function doesOverlap(
  startA: string,
  endA: string,
  startB: string,
  endB: string
): boolean {
  const a1 = timeToMinutes(startA);
  const a2 = timeToMinutes(endA);
  const b1 = timeToMinutes(startB);
  const b2 = timeToMinutes(endB);

  // Há sobreposição se a1 < b2 E a2 > b1
  return a1 < b2 && a2 > b1;
}

export const WEEKDAYS_PT = [
  'Domingo',
  'Segunda-feira',
  'Terça-feira',
  'Quarta-feira',
  'Quinta-feira',
  'Sexta-feira',
  'Sábado',
];

export function getWeekdayName(weekdayIndex: number): string {
  return WEEKDAYS_PT[weekdayIndex] || '';
}

export function formatDisplayDate(dateStr: string): string {
  if (!dateStr) return '';
  const [year, month, day] = dateStr.split('-').map(Number);
  const dateObj = new Date(year, month - 1, day);
  const weekday = WEEKDAYS_PT[dateObj.getDay()];
  
  const monthNames = [
    'Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho',
    'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'
  ];
  
  return `${weekday}, ${day} de ${monthNames[month - 1]} de ${year}`;
}

export function formatShortDate(dateStr: string): string {
  if (!dateStr) return '';
  const [year, month, day] = dateStr.split('-');
  return `${day}/${month}/${year}`;
}

/**
 * Motor de Disponibilidade:
 * Calcula os horários de início disponíveis em uma data para um procedimento com determinada duração.
 */
export function calculateAvailableSlots(
  dateStr: string,
  durationMinutes: number,
  businessHours: BusinessHour[],
  blockedDates: BlockedDate[],
  existingAppointments: Appointment[]
): { slots: string[]; reason?: string } {
  if (!dateStr) return { slots: [], reason: 'Nenhuma data selecionada.' };

  // 1. Verificar se a data está bloqueada
  const isBlocked = blockedDates.some((b) => b.date === dateStr);
  if (isBlocked) {
    const blockReason = blockedDates.find((b) => b.date === dateStr)?.reason || 'Data bloqueada na agenda.';
    return { slots: [], reason: `Atendimento indisponível nesta data: ${blockReason}` };
  }

  // 2. Determinar dia da semana
  const [year, month, day] = dateStr.split('-').map(Number);
  const dateObj = new Date(year, month - 1, day);
  const weekday = dateObj.getDay();

  // 3. Obter horário de funcionamento para o dia da semana
  const daySchedule = businessHours.find((bh) => bh.weekday === weekday && bh.active);
  if (!daySchedule) {
    return { slots: [], reason: `Não há atendimento em ${WEEKDAYS_PT[weekday]}s.` };
  }

  const workStartMins = timeToMinutes(daySchedule.start_time);
  const workEndMins = timeToMinutes(daySchedule.end_time);

  // 4. Filtrar agendamentos existentes ativos na mesma data
  const dayAppointments = existingAppointments.filter(
    (app) => app.appointment_date === dateStr && app.status !== 'cancelado'
  );

  // 5. Testar slots de 30 em 30 minutos dentro do expediente
  const slots: string[] = [];
  const stepMins = 30;

  // Se a data selecionada for HOJE, não mostrar horários passados
  const now = new Date();
  const todayStr = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
  const currentMins = now.getHours() * 60 + now.getMinutes();

  for (let slotMins = workStartMins; slotMins + durationMinutes <= workEndMins; slotMins += stepMins) {
    const slotStartTime = minutesToTime(slotMins);
    const slotEndTime = minutesToTime(slotMins + durationMinutes);

    // Se for hoje e o horário já passou, ignora
    if (dateStr === todayStr && slotMins <= currentMins + 15) {
      continue;
    }

    // Verificar se este intervalo [slotStartTime, slotEndTime) conflita com algum agendamento do dia
    const hasConflict = dayAppointments.some((app) =>
      doesOverlap(slotStartTime, slotEndTime, app.start_time, app.end_time)
    );

    if (!hasConflict) {
      slots.push(slotStartTime);
    }
  }

  if (slots.length === 0) {
    return { slots: [], reason: 'Todos os horários para esta data já estão ocupados.' };
  }

  return { slots };
}
