import React, { useEffect, useState } from 'react';
import { Appointment, AppointmentStatus } from '../../types';
import { dbService } from '../../services/db';
import { formatCurrency, formatDisplayDate, formatShortDate } from '../../utils/date';
import { formatCPF } from '../../utils/cpf';
import { formatPhone } from '../../utils/phone';
import { Badge } from '../../components/common/Badge';
import { AppointmentDetailsModal } from '../../components/admin/AppointmentDetailsModal';
import { Search, Calendar, Filter, Eye, RefreshCw } from 'lucide-react';

export const AdminAppointmentsPage: React.FC = () => {
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [selectedAppointment, setSelectedAppointment] = useState<Appointment | null>(null);

  // Filtros
  const [periodFilter, setPeriodFilter] = useState<'todos' | 'hoje' | 'amanha' | 'semana' | 'mes'>('todos');
  const [statusFilter, setStatusFilter] = useState<string>('todos');
  const [searchTerm, setSearchTerm] = useState<string>('');

  const loadAppointments = async () => {
    try {
      setIsLoading(true);
      const list = await dbService.getAppointments();
      setAppointments(list);
    } catch (err) {
      console.error('Erro ao buscar agendamentos:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadAppointments();
  }, []);

  // Datas para filtro
  const todayObj = new Date();
  const todayStr = todayObj.toISOString().split('T')[0];

  const tomorrowObj = new Date(todayObj);
  tomorrowObj.setDate(tomorrowObj.getDate() + 1);
  const tomorrowStr = tomorrowObj.toISOString().split('T')[0];

  // Aplicar Filtros
  const filteredAppointments = appointments.filter((app) => {
    // 1. Filtro de Período
    if (periodFilter === 'hoje' && app.appointment_date !== todayStr) return false;
    if (periodFilter === 'amanha' && app.appointment_date !== tomorrowStr) return false;
    if (periodFilter === 'semana') {
      const appDate = new Date(app.appointment_date);
      const diffDays = (appDate.getTime() - todayObj.getTime()) / (1000 * 3600 * 24);
      if (diffDays < 0 || diffDays > 7) return false;
    }
    if (periodFilter === 'mes') {
      const appMonth = app.appointment_date.slice(0, 7);
      const curMonth = todayStr.slice(0, 7);
      if (appMonth !== curMonth) return false;
    }

    // 2. Filtro de Status
    if (statusFilter !== 'todos' && app.status !== statusFilter) return false;

    // 3. Busca por Texto (Nome, CPF, Telefone, Procedimento)
    if (searchTerm.trim()) {
      const q = searchTerm.toLowerCase();
      const matchName = app.client?.full_name.toLowerCase().includes(q);
      const matchCpf = app.client?.cpf.includes(q.replace(/\D/g, ''));
      const matchPhone = app.client?.phone.includes(q.replace(/\D/g, ''));
      const matchProc = app.procedure?.name.toLowerCase().includes(q);
      return matchName || matchCpf || matchPhone || matchProc;
    }

    return true;
  });

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-serif italic text-[#5D4037]">Gerenciamento de Agendamentos</h1>
          <p className="text-xs text-[#A68A8A] mt-0.5">
            Filtre, consulte e gerencie todos os horários e pagamentos de clientes.
          </p>
        </div>
        <button
          onClick={loadAppointments}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-2xl bg-white/70 hover:bg-white border border-white/80 text-xs font-semibold text-[#5D4037] transition-all shadow-2xs backdrop-blur-md self-start"
        >
          <RefreshCw className="w-3.5 h-3.5 text-[#8B5E5E]" />
          Atualizar Lista
        </button>
      </div>

      {/* Barra de Filtros e Busca */}
      <div className="bg-white/60 backdrop-blur-xl p-4 rounded-3xl border border-white/80 shadow-2xs space-y-3">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {/* Input de Busca */}
          <div className="relative">
            <Search className="w-4 h-4 text-[#A68A8A] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Buscar cliente, CPF ou procedimento..."
              className="w-full pl-9 pr-4 py-2 text-xs rounded-2xl glass-input text-[#5D4037]"
            />
          </div>

          {/* Filtro por Período */}
          <div className="flex items-center gap-1 overflow-x-auto pb-1 sm:pb-0">
            {[
              { id: 'todos', label: 'Todos' },
              { id: 'hoje', label: 'Hoje' },
              { id: 'amanha', label: 'Amanhã' },
              { id: 'semana', label: 'Esta Semana' },
              { id: 'mes', label: 'Este Mês' },
            ].map((p) => (
              <button
                key={p.id}
                onClick={() => setPeriodFilter(p.id as any)}
                className={`px-3 py-1.5 rounded-xl text-xs font-medium whitespace-nowrap transition-all ${
                  periodFilter === p.id
                    ? 'bg-[#8B5E5E] text-white font-semibold shadow-xs'
                    : 'bg-white/50 text-[#5D4037] hover:bg-white/80 border border-white/60'
                }`}
              >
                {p.label}
              </button>
            ))}
          </div>

          {/* Filtro por Status */}
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3 py-2 text-xs rounded-2xl glass-input text-[#5D4037] focus:outline-none"
          >
            <option value="todos">Todos os Status</option>
            <option value="aguardando_pagamento">Aguardando Pagamento</option>
            <option value="confirmado">Confirmado</option>
            <option value="concluido">Concluído</option>
            <option value="cancelado">Cancelado</option>
          </select>
        </div>
      </div>

      {/* Tabela de Agendamentos */}
      <div className="bg-white/60 backdrop-blur-xl rounded-3xl border border-white/80 shadow-2xs overflow-hidden">
        {isLoading ? (
          <div className="p-12 text-center text-xs text-[#A68A8A]">Carregando agendamentos...</div>
        ) : filteredAppointments.length === 0 ? (
          <div className="p-12 text-center text-xs text-[#A68A8A] space-y-1">
            <p className="font-semibold text-[#5D4037] text-sm">Nenhum agendamento encontrado.</p>
            <p>Tente ajustar os filtros ou o termo de busca acima.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-white/40 border-b border-white/60 text-[11px] font-semibold text-[#A68A8A] uppercase tracking-wider">
                <tr>
                  <th className="px-5 py-3">Data & Horário</th>
                  <th className="px-5 py-3">Cliente</th>
                  <th className="px-5 py-3">Procedimento</th>
                  <th className="px-5 py-3">Valor Total</th>
                  <th className="px-5 py-3">Sinal (50%)</th>
                  <th className="px-5 py-3">Status</th>
                  <th className="px-5 py-3 text-right">Ação</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/60">
                {filteredAppointments.map((app) => (
                  <tr key={app.id} className="hover:bg-white/50 transition-colors">
                    <td className="px-5 py-4 whitespace-nowrap">
                      <div className="font-semibold text-[#5D4037]">{formatShortDate(app.appointment_date)}</div>
                      <div className="text-xs font-bold text-[#8B5E5E]">{app.start_time} - {app.end_time}</div>
                    </td>

                    <td className="px-5 py-4 whitespace-nowrap">
                      <div className="font-semibold text-[#5D4037]">{app.client?.full_name}</div>
                      <div className="text-xs text-[#A68A8A]">CPF: {formatCPF(app.client?.cpf || '')}</div>
                    </td>

                    <td className="px-5 py-4 whitespace-nowrap">
                      <div className="font-medium text-[#5D4037]">{app.procedure?.name}</div>
                      <div className="text-xs text-[#A68A8A]">{app.procedure?.duration_minutes} minutos</div>
                    </td>

                    <td className="px-5 py-4 font-semibold text-[#5D4037] whitespace-nowrap">
                      {formatCurrency(app.total_price)}
                    </td>

                    <td className="px-5 py-4 font-medium text-[#8B5E5E] whitespace-nowrap">
                      {formatCurrency(app.deposit_amount)}
                    </td>

                    <td className="px-5 py-4 whitespace-nowrap">
                      <Badge status={app.status} />
                    </td>

                    <td className="px-5 py-4 text-right whitespace-nowrap">
                      <button
                        onClick={() => setSelectedAppointment(app)}
                        className="inline-flex items-center gap-1 text-xs font-semibold text-[#8B5E5E] hover:text-[#5D4037] bg-white/70 hover:bg-white border border-white/80 px-3 py-1.5 rounded-xl transition-colors shadow-2xs"
                      >
                        <Eye className="w-3.5 h-3.5" /> Detalhes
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
        onUpdate={loadAppointments}
      />
    </div>
  );
};
