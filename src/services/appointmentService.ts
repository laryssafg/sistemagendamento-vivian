import { 
  collection, 
  doc, 
  getDoc, 
  getDocs, 
  query, 
  where, 
  setDoc, 
  updateDoc, 
  runTransaction,
  orderBy 
} from 'firebase/firestore';
import { db } from '../firebase/config';
import { Appointment, AppointmentStatus, PaymentStatus, Procedure } from '../types';
import { clientService } from './clientService';
import { procedureService } from './procedureService';
import { doesOverlap } from '../utils/date';

const COLLECTION = 'appointments';

export const appointmentService = {
  /**
   * Cria agendamento com validação concorrente usando Firestore Transaction
   */
  async createAppointment(data: {
    clientId: string;
    procedureId: string;
    appointmentDate: string; // YYYY-MM-DD
    startTime: string; // "14:00"
    endTime: string; // "16:00"
    totalPrice: number;
    notes?: string;
  }): Promise<Appointment> {
    const newDocRef = doc(collection(db, COLLECTION));

    // Executa transação do Firestore para prevenir conflito duplo (Race Condition)
    await runTransaction(db, async (transaction) => {
      // 1. Buscar agendamentos existentes no mesmo dia
      const q = query(
        collection(db, COLLECTION),
        where('appointmentDate', '==', data.appointmentDate)
      );
      const existingSnaps = await getDocs(q);

      // 2. Verificar sobreposição com agendamentos ativos/confirmados/pendentes
      for (const d of existingSnaps.docs) {
        const app = d.data();
        if (app.status === 'cancelled' || app.status === 'cancelado') continue;

        const existingStart = app.startTime || app.start_time;
        const existingEnd = app.endTime || app.end_time;

        if (doesOverlap(data.startTime, data.endTime, existingStart, existingEnd)) {
          throw new Error('Este horário acabou de ser reservado por outra pessoa. Por favor, escolha outro horário.');
        }
      }

      // 3. Tudo livre -> calcula valores do sinal (50%)
      const depositPercentage = 50;
      const depositAmount = Number((data.totalPrice * 0.5).toFixed(2));
      const remainingAmount = Number((data.totalPrice - depositAmount).toFixed(2));
      const now = new Date().toISOString();

      const payload = {
        clientId: data.clientId,
        client_id: data.clientId,
        procedureId: data.procedureId,
        procedure_id: data.procedureId,
        appointmentDate: data.appointmentDate,
        appointment_date: data.appointmentDate,
        startTime: data.startTime,
        start_time: data.startTime,
        endTime: data.endTime,
        end_time: data.endTime,
        totalPrice: data.totalPrice,
        total_price: data.totalPrice,
        depositPercentage,
        deposit_percentage: depositPercentage,
        depositAmount,
        deposit_amount: depositAmount,
        remainingAmount,
        remaining_amount: remainingAmount,
        status: 'pending_payment',
        paymentStatus: 'pending',
        payment_status: 'pending',
        notes: data.notes || '',
        createdAt: now,
        created_at: now,
        updatedAt: now,
        updated_at: now,
      };

      // 4. Grava no documento
      transaction.set(newDocRef, payload);
    });

    // Buscar dados populados de cliente e procedimento
    const client = await clientService.getById(data.clientId);
    let procedure: Procedure | null = null;

    if (data.procedureId.includes(',')) {
      const ids = data.procedureId.split(',');
      const procs = (await Promise.all(ids.map((id) => procedureService.getById(id)))).filter(Boolean) as Procedure[];
      if (procs.length > 0) {
        procedure = {
          id: data.procedureId,
          name: procs.map((p) => p.name).join(' + '),
          description: procs.map((p) => p.name).join(', '),
          duration_minutes: procs.reduce((acc, p) => acc + p.duration_minutes, 0),
          price: data.totalPrice,
          active: true,
          image_url: procs[0]?.image_url || '',
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        };
      }
    } else {
      procedure = await procedureService.getById(data.procedureId);
    }

    const now = new Date().toISOString();
    return {
      id: newDocRef.id,
      client_id: data.clientId,
      client: client || undefined,
      procedure_id: data.procedureId,
      procedure: procedure || undefined,
      appointment_date: data.appointmentDate,
      start_time: data.startTime,
      end_time: data.endTime,
      total_price: data.totalPrice,
      deposit_percentage: 50,
      deposit_amount: Number((data.totalPrice * 0.5).toFixed(2)),
      remaining_amount: Number((data.totalPrice * 0.5).toFixed(2)),
      status: 'aguardando_pagamento',
      payment_status: 'pending',
      notes: data.notes || '',
      created_at: now,
      updated_at: now,
    };
  },

  /**
   * Buscar agendamentos por data específica
   */
  async getByDate(dateStr: string): Promise<Appointment[]> {
    try {
      const q = query(
        collection(db, COLLECTION),
        where('appointmentDate', '==', dateStr)
      );
      const snap = await getDocs(q);

      const appointments: Appointment[] = [];
      for (const d of snap.docs) {
        const data = d.data();
        const client = await clientService.getById(data.clientId || data.client_id).catch(() => null);
        const procedure = await procedureService.getById(data.procedureId || data.procedure_id).catch(() => null);

        appointments.push({
          id: d.id,
          client_id: data.clientId || data.client_id,
          client: client || undefined,
          procedure_id: data.procedureId || data.procedure_id,
          procedure: procedure || undefined,
          appointment_date: data.appointmentDate || data.appointment_date,
          start_time: data.startTime || data.start_time,
          end_time: data.endTime || data.end_time,
          total_price: Number(data.totalPrice || data.total_price || 0),
          deposit_percentage: Number(data.depositPercentage || data.deposit_percentage || 50),
          deposit_amount: Number(data.depositAmount || data.deposit_amount || 0),
          remaining_amount: Number(data.remainingAmount || data.remaining_amount || 0),
          status: (data.status === 'pending_payment' ? 'aguardando_pagamento' : data.status) as AppointmentStatus,
          payment_status: (data.paymentStatus || data.payment_status || 'pending') as PaymentStatus,
          payment_id: data.paymentId || data.payment_id,
          payment_preference_id: data.paymentPreferenceId || data.payment_preference_id,
          paid_at: data.paidAt || data.paid_at,
          notes: data.notes || '',
          created_at: data.createdAt || data.created_at || new Date().toISOString(),
          updated_at: data.updatedAt || data.updated_at || new Date().toISOString(),
        });
      }

      return appointments;
    } catch {
      return [];
    }
  },

  /**
   * Buscar todos os agendamentos (Painel Admin)
   */
  async getAll(): Promise<Appointment[]> {
    let snap;
    try {
      const q = query(collection(db, COLLECTION), orderBy('appointmentDate', 'desc'));
      snap = await getDocs(q);
    } catch {
      snap = await getDocs(collection(db, COLLECTION));
    }

    const clientsMap = new Map();
    const proceduresMap = new Map();

    const allClients = await clientService.getAllClients();
    allClients.forEach((c) => clientsMap.set(c.id, c));

    const allProcedures = await procedureService.getAll(false);
    allProcedures.forEach((p) => proceduresMap.set(p.id, p));

    return snap.docs.map((d) => {
      const data = d.data();
      const cid = data.clientId || data.client_id;
      const pid = data.procedureId || data.procedure_id;

      return {
        id: d.id,
        client_id: cid,
        client: clientsMap.get(cid),
        procedure_id: pid,
        procedure: proceduresMap.get(pid),
        appointment_date: data.appointmentDate || data.appointment_date,
        start_time: data.startTime || data.start_time,
        end_time: data.endTime || data.end_time,
        total_price: Number(data.totalPrice || data.total_price || 0),
        deposit_percentage: Number(data.depositPercentage || data.deposit_percentage || 50),
        deposit_amount: Number(data.depositAmount || data.deposit_amount || 0),
        remaining_amount: Number(data.remainingAmount || data.remaining_amount || 0),
        status: (data.status === 'pending_payment' ? 'aguardando_pagamento' : data.status) as AppointmentStatus,
        payment_status: (data.paymentStatus || data.payment_status || 'pending') as PaymentStatus,
        payment_id: data.paymentId || data.payment_id,
        payment_preference_id: data.paymentPreferenceId || data.payment_preference_id,
        paid_at: data.paidAt || data.paid_at,
        notes: data.notes || '',
        created_at: data.createdAt || data.created_at || new Date().toISOString(),
        updated_at: data.updatedAt || data.updated_at || new Date().toISOString(),
      };
    });
  },

  /**
   * Atualizar status e pagamento do agendamento
   */
  async updateStatus(
    id: string, 
    status: AppointmentStatus, 
    paymentStatus?: PaymentStatus
  ): Promise<void> {
    const docRef = doc(db, COLLECTION, id);
    const now = new Date().toISOString();

    const updatePayload: Record<string, any> = {
      status,
      updatedAt: now,
      updated_at: now,
    };

    if (paymentStatus) {
      updatePayload.paymentStatus = paymentStatus;
      updatePayload.payment_status = paymentStatus;
      if (paymentStatus === 'paid') {
        updatePayload.paidAt = now;
        updatePayload.paid_at = now;
      }
    }

    await updateDoc(docRef, updatePayload);
  },
};
