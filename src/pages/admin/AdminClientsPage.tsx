import React, { useEffect, useState } from 'react';
import { Client, Appointment } from '../../types';
import { dbService } from '../../services/db';
import { formatCPF } from '../../utils/cpf';
import { formatPhone } from '../../utils/phone';
import { formatCurrency, formatDisplayDate, formatShortDate } from '../../utils/date';
import { Modal } from '../../components/common/Modal';
import { Badge } from '../../components/common/Badge';
import { Search, Users, Calendar, History, MessageCircle, Edit3 } from 'lucide-react';

export const AdminClientsPage: React.FC = () => {
  const [clients, setClients] = useState<Client[]>([]);
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');

  // Cliente Selecionado para Ver Histórico/Editar
  const [selectedClient, setSelectedClient] = useState<Client | null>(null);

  const loadData = async () => {
    try {
      setIsLoading(true);
      const [cls, apps] = await Promise.all([
        dbService.getClients(),
        dbService.getAppointments(),
      ]);
      setClients(cls);
      setAppointments(apps);
    } catch (err) {
      console.error('Erro ao carregar clientes:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const filteredClients = clients.filter((c) => {
    if (!searchTerm.trim()) return true;
    const q = searchTerm.toLowerCase();
    const matchName = c.full_name.toLowerCase().includes(q);
    const matchCpf = c.cpf.includes(q.replace(/\D/g, ''));
    const matchPhone = c.phone.includes(q.replace(/\D/g, ''));
    const matchEmail = c.email.toLowerCase().includes(q);
    return matchName || matchCpf || matchPhone || matchEmail;
  });

  // Agendamentos do Cliente Selecionado
  const selectedClientApps = selectedClient
    ? appointments.filter((a) => a.client_id === selectedClient.id)
    : [];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-serif italic text-[#5D4037]">Carteira de Clientes</h1>
        <p className="text-xs text-[#A68A8A] mt-0.5">
          Consulte informações cadastrais e o histórico completo de agendamentos de cada cliente.
        </p>
      </div>

      {/* Busca */}
      <div className="bg-white/60 backdrop-blur-xl p-4 rounded-3xl border border-white/80 shadow-2xs">
        <div className="relative max-w-md">
          <Search className="w-4 h-4 text-[#A68A8A] absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Buscar por nome, CPF, telefone ou e-mail..."
            className="w-full pl-9 pr-4 py-2 text-xs rounded-2xl glass-input text-[#5D4037]"
          />
        </div>
      </div>

      {/* Tabela de Clientes */}
      <div className="bg-white/60 backdrop-blur-xl rounded-3xl border border-white/80 shadow-2xs overflow-hidden">
        {isLoading ? (
          <div className="p-12 text-center text-xs text-[#A68A8A]">Carregando lista de clientes...</div>
        ) : filteredClients.length === 0 ? (
          <div className="p-12 text-center text-xs text-[#A68A8A]">Nenhum cliente localizado.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-white/40 border-b border-white/60 text-[11px] font-semibold text-[#A68A8A] uppercase tracking-wider">
                <tr>
                  <th className="px-5 py-3">Cliente</th>
                  <th className="px-5 py-3">CPF</th>
                  <th className="px-5 py-3">WhatsApp / Telefone</th>
                  <th className="px-5 py-3">E-mail</th>
                  <th className="px-5 py-3 text-center">Agendamentos</th>
                  <th className="px-5 py-3 text-right">Ação</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/60">
                {filteredClients.map((client) => {
                  const clientApps = appointments.filter((a) => a.client_id === client.id);

                  return (
                    <tr key={client.id} className="hover:bg-white/50 transition-colors">
                      <td className="px-5 py-4 font-semibold text-[#5D4037] whitespace-nowrap">
                        {client.full_name}
                      </td>
                      <td className="px-5 py-4 font-mono text-xs text-[#8B5E5E] whitespace-nowrap">
                        {formatCPF(client.cpf)}
                      </td>
                      <td className="px-5 py-4 text-[#5D4037] whitespace-nowrap">
                        <div className="flex items-center gap-1.5">
                          <span>{formatPhone(client.whatsapp || client.phone)}</span>
                          <a
                            href={`https://wa.me/55${(client.whatsapp || client.phone).replace(/\D/g, '')}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-emerald-800 hover:bg-emerald-100/70 p-1 rounded-lg transition-colors"
                            title="Conversar no WhatsApp"
                          >
                            <MessageCircle className="w-3.5 h-3.5" />
                          </a>
                        </div>
                      </td>
                      <td className="px-5 py-4 text-[#A68A8A] text-xs whitespace-nowrap truncate max-w-xs">
                        {client.email}
                      </td>
                      <td className="px-5 py-4 text-center whitespace-nowrap">
                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-bold bg-[#E8C1C1]/30 text-[#8B5E5E] border border-[#E8C1C1]/50">
                          {clientApps.length}
                        </span>
                      </td>
                      <td className="px-5 py-4 text-right whitespace-nowrap">
                        <button
                          onClick={() => setSelectedClient(client)}
                          className="inline-flex items-center gap-1 text-xs font-semibold text-[#5D4037] hover:text-[#8B5E5E] bg-white/70 hover:bg-white border border-white/80 px-3 py-1.5 rounded-xl transition-colors shadow-2xs"
                        >
                          <History className="w-3.5 h-3.5" /> Ver Histórico
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Modal de Histórico do Cliente */}
      <Modal
        isOpen={Boolean(selectedClient)}
        onClose={() => setSelectedClient(null)}
        title={selectedClient ? `Histórico de ${selectedClient.full_name}` : ''}
        maxWidth="lg"
      >
        {selectedClient && (
          <div className="space-y-4">
            {/* Ficha rápida do Cliente */}
            <div className="bg-white/50 p-3.5 rounded-2xl border border-white/70 text-xs grid grid-cols-2 gap-2 shadow-2xs">
              <div>
                <span className="text-[#A68A8A] block">CPF:</span>
                <span className="font-semibold text-[#5D4037]">{formatCPF(selectedClient.cpf)}</span>
              </div>
              <div>
                <span className="text-[#A68A8A] block">WhatsApp:</span>
                <span className="font-semibold text-[#5D4037]">{formatPhone(selectedClient.whatsapp)}</span>
              </div>
              <div>
                <span className="text-[#A68A8A] block">E-mail:</span>
                <span className="font-semibold text-[#5D4037] truncate block">{selectedClient.email}</span>
              </div>
              <div>
                <span className="text-[#A68A8A] block">Data de Nascimento:</span>
                <span className="font-semibold text-[#5D4037]">
                  {selectedClient.birth_date ? formatShortDate(selectedClient.birth_date) : 'Não informada'}
                </span>
              </div>
            </div>

            {/* Lista de Atendimentos do Cliente */}
            <div>
              <h4 className="text-xs font-semibold text-[#A68A8A] uppercase tracking-wider mb-2">
                Agendamentos da Cliente ({selectedClientApps.length})
              </h4>

              {selectedClientApps.length === 0 ? (
                <p className="text-xs text-[#A68A8A] py-4 text-center">Nenhum histórico encontrado para esta cliente.</p>
              ) : (
                <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
                  {selectedClientApps.map((app) => (
                    <div
                      key={app.id}
                      className="p-3.5 rounded-2xl border border-white/80 bg-white/60 backdrop-blur-md flex items-center justify-between text-xs shadow-2xs"
                    >
                      <div>
                        <span className="font-serif font-bold text-[#5D4037] block text-sm">{app.procedure?.name}</span>
                        <span className="text-[#A68A8A]">
                          {formatDisplayDate(app.appointment_date)} às {app.start_time}
                        </span>
                      </div>
                      <div className="text-right">
                        <span className="font-bold text-[#8B5E5E] block text-sm">{formatCurrency(app.total_price)}</span>
                        <Badge status={app.status} className="mt-0.5" />
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
};
