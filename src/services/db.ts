import { Client, Procedure, BusinessHour, BlockedDate, Appointment, AppointmentStatus, PaymentStatus } from '../types';
import { clientService } from './clientService';
import { procedureService } from './procedureService';
import { appointmentService } from './appointmentService';
import { availabilityService } from './availabilityService';
import { settingsService } from './settingsService';

/**
 * dbService - Fachada que unifica o acesso aos serviços do Firebase Firestore.
 */
export const dbService = {
  // CLIENTES
  async getClients(): Promise<Client[]> {
    return clientService.getAllClients();
  },

  async getClientByCpf(cpf: string): Promise<Client | null> {
    return clientService.findByCPF(cpf);
  },

  async getClientById(id: string): Promise<Client | null> {
    return clientService.getById(id);
  },

  async createClient(data: Omit<Client, 'id' | 'created_at' | 'updated_at'>): Promise<Client> {
    return clientService.createClient(data);
  },

  async updateClient(id: string, data: Partial<Client>): Promise<Client> {
    await clientService.updateClient(id, data);
    const updated = await clientService.getById(id);
    if (!updated) throw new Error('Cliente não encontrado após atualização');
    return updated;
  },

  async deleteClient(id: string): Promise<void> {
    return clientService.deleteClient(id);
  },

  // PROCEDIMENTOS
  async getProcedures(activeOnly = false): Promise<Procedure[]> {
    return procedureService.getAll(activeOnly);
  },

  async getProcedureById(id: string): Promise<Procedure | null> {
    return procedureService.getById(id);
  },

  async createProcedure(data: {
    name: string;
    description?: string;
    durationMinutes: number;
    price: number;
    active?: boolean;
    imageUrl?: string;
  }): Promise<Procedure> {
    return procedureService.create(data);
  },

  async updateProcedure(
    id: string,
    data: {
      name?: string;
      description?: string;
      durationMinutes?: number;
      duration_minutes?: number;
      price?: number;
      active?: boolean;
      imageUrl?: string;
      image_url?: string;
    }
  ): Promise<void> {
    const durationMinutes = data.durationMinutes ?? data.duration_minutes;
    const imageUrl = data.imageUrl ?? data.image_url;

    return procedureService.update(id, {
      name: data.name,
      description: data.description,
      durationMinutes: durationMinutes,
      price: data.price,
      active: data.active,
      imageUrl: imageUrl,
    });
  },

  async toggleProcedureActive(id: string, active: boolean): Promise<void> {
    return procedureService.toggleActive(id, active);
  },

  async deleteProcedure(id: string): Promise<void> {
    return procedureService.delete(id);
  },

  // CONFIGURAÇÕES E HORÁRIOS
  async getBusinessHours(): Promise<any[]> {
    return settingsService.getBusinessHours();
  },

  async saveBusinessHours(hours: any[]): Promise<void> {
    return settingsService.saveBusinessHours(hours);
  },

  async updateBusinessHours(hours: any[]): Promise<void> {
    return settingsService.saveBusinessHours(hours);
  },

  async getBlockedDates(): Promise<any[]> {
    return settingsService.getBlockedDates();
  },

  async saveBlockedDate(data: {
    id?: string;
    date: string;
    allDay: boolean;
    reason: string;
    periods: any[];
  }): Promise<any> {
    return settingsService.saveBlockedDate(data);
  },

  async addBlockedDate(date: string, reason: string): Promise<any> {
    return settingsService.saveBlockedDate({
      date,
      allDay: true,
      reason,
      periods: [],
    });
  },

  async removeBlockedDate(id: string): Promise<void> {
    return settingsService.deleteBlockedDate(id);
  },

  async deleteBlockedDate(id: string): Promise<void> {
    return settingsService.deleteBlockedDate(id);
  },

  // AGENDAMENTOS
  async getAppointments(): Promise<Appointment[]> {
    return appointmentService.getAll();
  },

  async getAppointmentsByDate(dateStr: string): Promise<Appointment[]> {
    return appointmentService.getByDate(dateStr);
  },

  async createAppointment(data: {
    clientId: string;
    procedureId: string;
    date: string;
    startTime: string;
  }): Promise<Appointment> {
    const procedure = await procedureService.getById(data.procedureId);
    if (!procedure) throw new Error('Procedimento não encontrado');

    const [hours, mins] = data.startTime.split(':').map(Number);
    const totalMins = hours * 60 + mins + procedure.duration_minutes;
    const endHours = Math.floor(totalMins / 60);
    const endMins = totalMins % 60;
    const endTime = `${String(endHours).padStart(2, '0')}:${String(endMins).padStart(2, '0')}`;

    return appointmentService.createAppointment({
      clientId: data.clientId,
      procedureId: data.procedureId,
      appointmentDate: data.date,
      startTime: data.startTime,
      endTime,
      totalPrice: procedure.price,
    });
  },

  async updateAppointmentStatus(
    id: string,
    status: AppointmentStatus,
    paymentStatus?: PaymentStatus
  ): Promise<Appointment> {
    await appointmentService.updateStatus(id, status, paymentStatus);
    const apps = await appointmentService.getAll();
    const updated = apps.find((a) => a.id === id);
    if (!updated) throw new Error('Agendamento não encontrado');
    return updated;
  },

  // MOTOR DE DISPONIBILIDADE
  async getAvailableTimeSlots(procedureId: string, dateStr: string) {
    return availabilityService.getAvailableTimeSlots(procedureId, dateStr);
  },
};
