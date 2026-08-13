export type AppointmentStatus = 'aguardando_pagamento' | 'confirmado' | 'concluido' | 'cancelado';
export type PaymentStatus = 'pending' | 'paid' | 'refunded' | 'failed';

export interface Client {
  id: string;
  name: string;
  cpf: string;
  phone: string;
  email: string;
  birthDate: string | null;
  createdAt: string;
  updatedAt: string;
  // Aliases para retrocompatibilidade
  full_name?: string;
  whatsapp?: string;
  birth_date?: string | null;
  created_at?: string;
  updated_at?: string;
}

export interface Procedure {
  id: string;
  name: string;
  description: string;
  duration_minutes: number;
  price: number;
  active: boolean;
  image_url?: string;
  created_at: string;
  updated_at: string;
}

export type WeekdayId = 'monday' | 'tuesday' | 'wednesday' | 'thursday' | 'friday' | 'saturday' | 'sunday';

export interface TimePeriod {
  start: string; // "09:00"
  end: string;   // "12:00"
}

export interface BusinessHourDocument {
  id: WeekdayId;
  weekday: WeekdayId;
  active: boolean;
  periods: TimePeriod[];
  updatedAt?: any;
}

export interface BlockedDateDocument {
  id: string;
  date: string; // YYYY-MM-DD
  allDay: boolean;
  reason: string;
  periods: TimePeriod[];
  createdAt?: any;
  updatedAt?: any;
}

export interface BusinessHour {
  id: string;
  weekday: WeekdayId | number;
  weekday_name?: string;
  start_time?: string;
  end_time?: string;
  active: boolean;
  periods?: TimePeriod[];
  updatedAt?: any;
}

export interface BlockedDate {
  id: string;
  date: string; // YYYY-MM-DD
  allDay?: boolean;
  reason: string;
  periods?: TimePeriod[];
  created_at?: string;
  createdAt?: any;
  updatedAt?: any;
}

export interface Appointment {
  id: string;
  client_id: string;
  client?: Client;
  procedure_id: string;
  procedure?: Procedure;
  appointment_date: string; // YYYY-MM-DD
  start_time: string; // "14:00"
  end_time: string;   // "16:00"
  total_price: number;
  deposit_percentage: number; // default 50
  deposit_amount: number;
  remaining_amount: number;
  status: AppointmentStatus;
  payment_status: PaymentStatus;
  payment_id?: string;
  payment_preference_id?: string;
  paid_at?: string;
  notes?: string;
  created_at: string;
  updated_at: string;
}

export interface AdminUser {
  id: string;
  uid: string;
  email: string;
  name: string;
  role: 'admin';
  active: boolean;
  createdAt?: string;
}

export interface BookingState {
  procedure?: Procedure;
  selectedDate?: string; // YYYY-MM-DD
  selectedTimeSlot?: string; // "14:00"
  clientCpf?: string;
  clientData?: Partial<Client>;
  isExistingClient?: boolean;
}
