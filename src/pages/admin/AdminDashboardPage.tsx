import React, { useEffect, useState } from 'react';
import { Appointment, Client } from '../../types';
import { dbService } from '../../services/db';
import { formatCurrency, formatDisplayDate } from '../../utils/date';
import { Badge } from '../../components/common/Badge';
import { AppointmentDetailsModal } from '../../components/admin/AppointmentDetailsModal';
import {
  CalendarDays,
  Clock,
  Users,
  DollarSign,
  TrendingUp,
  Sparkles,
  ChevronRight,
  Eye,
} from 'lucide-react';

export const AdminDashboardPage: React.FC = () => {
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [clients, setClients] = useState<Client[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [selectedAppointment, setSelectedAppointment] = useState<Appointment | null>(null);

  const loadDashboardData = async () => {
    try {
      setIsLoading(true);
      const [allApps, allClients] = await Promise.all([
        dbService.getAppointments(),
        dbService.getClients(),
      ]);
      setAppointments(allApps);
      setClients(allClients);
    } catch (err) {
      console.error('Erro ao carregar dados do dashboard:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadDashboardData();
  }, []);

  const todayStr = new Date().toISOString().split('T')[0];

  // Metrics calculations
  const todayApps = appointments.filter(
    (app) => app.appointment_date === todayStr && app.status !== 'cancelado'
  );

  const futureApps = appointments.filter(
    (app) => app.appointment_date > todayStr && app.status !== 'cancelado'
  );

  const totalClientsCount = clients.length;

  const totalRevenue = appointments.reduce((acc, app) => {
    if (app.status === 'concluido' || app.payment_status === 'paid') {
      return acc + app.total_price;
    }
    return acc;
  }, 0);

  const totalDeposits = appointments.reduce((acc, app) => {
    if (app.status === 'confirmado' || app.status === 'concluido' || app.payment_status === 'paid') {
      return acc + (app.deposit_amount || 0);
    }
    return acc;
  }, 0);

  return (
    <div className="space-y-6">
      {/* Title */}
      <div>
        <h1 className="text-2xl font-serif italic text-[#5D4037]">Dashboard de Atendimentos</h1>
        <p className="text-xs text-[#A68A8A] mt-0.5">
          Resumo geral de agendamentos, clientes e receita do seu estúdio em tempo real.
        </p>
      </div>

      {/* Cards de Métricas Principais (5 Métricas da Etapa 7) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        {/* Card 1: Agendamentos Hoje */}
        <div className="bg-white/60 backdrop-blur-xl p-4 rounded-3xl border border-white/80 shadow-2xs space-y-2">
          <div className="flex items-center justify-between text-[#A68A8A]">
            <span className="text-[11px] font-semibold uppercase tracking-wider">Agendamentos Hoje</span>
            <div className="w-7 h-7 rounded-xl bg-[#E8C1C1]/30 text-[#8B5E5E] flex items-center justify-center">
              <CalendarDays className="w-3.5 h-3.5" />
            </div>
          </div>
          <p className="text-2xl font-serif italic text-[#5D4037]">{todayApps.length}</p>
          <p className="text-[10px] text-[#A68A8A]">Atendimentos para hoje</p>
        </div>

        {/* Card 2: Agendamentos Futuros */}
        <div className="bg-white/60 backdrop-blur-xl p-4 rounded-3xl border border-white/80 shadow-2xs space-y-2">
          <div className="flex items-center justify-between text-[#A68A8A]">
            <span className="text-[11px] font-semibold uppercase tracking-wider">Agendamentos Futuros</span>
            <div className="w-7 h-7 rounded-xl bg-[#E8C1C1]/30 text-[#8B5E5E] flex items-center justify-center">
              <Clock className="w-3.5 h-3.5" />
            </div>
          </div>
          <p className="text-2xl font-serif italic text-[#5D4037]">{futureApps.length}</p>
          <p className="text-[10px] text-[#A68A8A]">Próximas datas</p>
        </div>

        {/* Card 3: Total Clientes */}
        <div className="bg-white/60 backdrop-blur-xl p-4 rounded-3xl border border-white/80 shadow-2xs space-y-2">
          <div className="flex items-center justify-between text-[#A68A8A]">
            <span className="text-[11px] font-semibold uppercase tracking-wider">Total Clientes</span>
            <div className="w-7 h-7 rounded-xl bg-sky-100/70 text-sky-800 flex items-center justify-center">
              <Users className="w-3.5 h-3.5" />
            </div>
          </div>
          <p className="text-2xl font-serif italic text-[#5D4037]">{totalClientsCount}</p>
          <p className="text-[10px] text-[#A68A8A]">Clientes cadastradas</p>
        </div>

        {/* Card 4: Faturamento */}
        <div className="bg-white/60 backdrop-blur-xl p-4 rounded-3xl border border-white/80 shadow-2xs space-y-2">
          <div className="flex items-center justify-between text-[#A68A8A]">
            <span className="text-[11px] font-semibold uppercase tracking-wider">Faturamento</span>
            <div className="w-7 h-7 rounded-xl bg-emerald-100/70 text-emerald-800 flex items-center justify-center">
              <DollarSign className="w-3.5 h-3.5" />
            </div>
          </div>
          <p className="text-2xl font-serif italic text-emerald-800">{formatCurrency(totalRevenue)}</p>
          <p className="text-[10px] text-[#A68A8A]">Concluídos e pagos</p>
        </div>

        {/* Card 5: Sinais Recebidos */}
        <div className="bg-white/60 backdrop-blur-xl p-4 rounded-3xl border border-white/80 shadow-2xs space-y-2">
          <div className="flex items-center justify-between text-[#A68A8A]">
            <span className="text-[11px] font-semibold uppercase tracking-wider">Sinais Recebidos</span>
            <div className="w-7 h-7 rounded-xl bg-amber-100/70 text-amber-800 flex items-center justify-center">
              <TrendingUp className="w-3.5 h-3.5" />
            </div>
          </div>
          <p className="text-2xl font-serif italic text-amber-800">{formatCurrency(totalDeposits)}</p>
          <p className="text-[10px] text-[#A68A8A]">Sinais confirmados</p>
        </div>
      </div>

      {/* Seção Agenda de Hoje */}
      <div className="bg-white/60 backdrop-blur-xl rounded-3xl border border-white/80 shadow-2xs overflow-hidden">
        <div className="p-5 border-b border-white/60 flex items-center justify-between">
          <div>
            <h2 className="text-base font-serif italic text-[#5D4037]">Agenda de Hoje</h2>
            <p className="text-xs text-[#A68A8A]">{formatDisplayDate(todayStr)}</p>
          </div>
          <span className="text-xs font-semibold text-[#8B5E5E] bg-[#E8C1C1]/30 px-3 py-1 rounded-full border border-[#E8C1C1]/50">
            {todayApps.length} Atendimento(s)
          </span>
        </div>

        {isLoading ? (
          <div className="p-8 text-center text-xs text-[#A68A8A]">Carregando agendamentos...</div>
        ) : todayApps.length === 0 ? (
          <div className="p-12 text-center space-y-2">
            <Sparkles className="w-8 h-8 text-[#E8C1C1] mx-auto" />
            <p className="text-sm font-semibold text-[#5D4037]">Nenhum atendimento agendado para hoje.</p>
            <p className="text-xs text-[#A68A8A]">Sua agenda está livre para a data atual.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-white/40 border-b border-white/60 text-[11px] font-semibold text-[#A68A8A] uppercase tracking-wider">
                <tr>
                  <th className="px-5 py-3">Horário</th>
                  <th className="px-5 py-3">Cliente</th>
                  <th className="px-5 py-3">Procedimento</th>
                  <th className="px-5 py-3">Duração</th>
                  <th className="px-5 py-3">Valor Total</th>
                  <th className="px-5 py-3">Status</th>
                  <th className="px-5 py-3 text-right">Ações</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/60">
                {todayApps.map((app) => (
                  <tr key={app.id} className="hover:bg-white/50 transition-colors">
                    <td className="px-5 py-4 font-bold text-[#8B5E5E] whitespace-nowrap">
                      {app.start_time} - {app.end_time}
                    </td>
                    <td className="px-5 py-4 font-medium text-[#5D4037] whitespace-nowrap">
                      {app.client?.full_name}
                    </td>
                    <td className="px-5 py-4 text-[#5D4037] whitespace-nowrap">
                      {app.procedure?.name}
                    </td>
                    <td className="px-5 py-4 text-[#A68A8A] whitespace-nowrap">
                      {app.procedure?.duration_minutes} min
                    </td>
                    <td className="px-5 py-4 font-semibold text-[#5D4037] whitespace-nowrap">
                      {formatCurrency(app.total_price)}
                    </td>
                    <td className="px-5 py-4 whitespace-nowrap">
                      <Badge status={app.status} />
                    </td>
                    <td className="px-5 py-4 text-right whitespace-nowrap">
                      <button
                        onClick={() => setSelectedAppointment(app)}
                        className="inline-flex items-center gap-1 text-xs font-semibold text-[#8B5E5E] hover:text-[#5D4037] bg-white/70 hover:bg-white border border-white/80 px-3 py-1.5 rounded-xl transition-colors shadow-2xs"
                      >
                        <Eye className="w-3.5 h-3.5" /> Ver Detalhes
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Modal de Detalhes */}
      <AppointmentDetailsModal
        isOpen={Boolean(selectedAppointment)}
        onClose={() => setSelectedAppointment(null)}
        appointment={selectedAppointment}
        onUpdate={loadDashboardData}
      />
    </div>
  );
};
