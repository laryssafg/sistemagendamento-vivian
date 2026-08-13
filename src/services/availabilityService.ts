import { procedureService } from './procedureService';
import { settingsService } from './settingsService';
import { appointmentService } from './appointmentService';
import { calculateAvailableSlots } from '../utils/date';

export const availabilityService = {
  /**
   * Calcula horários disponíveis para um ou múltiplos procedimentos / duração e uma data
   */
  async getAvailableTimeSlots(
    procedureId: string, 
    dateStr: string
  ): Promise<{ slots: string[]; reason?: string }> {
    if (!procedureId || !dateStr) {
      return { slots: [], reason: 'Procedimento ou data inválidos.' };
    }

    let duration = 60;

    // Se for múltiplos procedimentos concatenados por vírgula
    if (procedureId.includes(',')) {
      const ids = procedureId.split(',');
      const procedures = await Promise.all(
        ids.map((id) => procedureService.getById(id))
      );
      duration = procedures.reduce(
        (sum, p) => sum + (p?.duration_minutes || 0),
        0
      ) || 60;
    } else {
      const procedure = await procedureService.getById(procedureId);
      if (!procedure) {
        return { slots: [], reason: 'Procedimento não encontrado.' };
      }
      duration = procedure.duration_minutes;
    }

    // 2. Buscar horários de funcionamento
    const businessHours = await settingsService.getBusinessHours();

    // 3. Buscar datas bloqueadas
    const blockedDates = await settingsService.getBlockedDates();

    // 4. Buscar agendamentos do dia
    const appointments = await appointmentService.getByDate(dateStr);

    // 5. Calcular e retornar slots de disponibilidade
    return calculateAvailableSlots(
      dateStr,
      duration,
      businessHours,
      blockedDates,
      appointments
    );
  },
};
