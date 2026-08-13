import React, { useEffect, useState } from 'react';
import { Procedure } from '../../types';
import { dbService } from '../../services/db';
import { formatCurrency } from '../../utils/date';
import { ProcedureModal } from '../../components/admin/ProcedureModal';
import { Button } from '../../components/common/Button';
import { 
  Plus, 
  Clock, 
  Edit2, 
  Trash2, 
  Power, 
  Search, 
  AlertCircle, 
  CheckCircle2, 
  Sparkles, 
  Scissors
} from 'lucide-react';

export const AdminProceduresPage: React.FC = () => {
  const [procedures, setProcedures] = useState<Procedure[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [procedureToEdit, setProcedureToEdit] = useState<Procedure | null>(null);

  // Estados para alertas e confirmações
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(null);
  const [procedureToDelete, setProcedureToDelete] = useState<Procedure | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const loadProcedures = async () => {
    try {
      setIsLoading(true);
      setFeedback(null);
      const list = await dbService.getProcedures(false); // Carrega todos os procedimentos (ativos e inativos)
      setProcedures(list);
    } catch (err: any) {
      console.error('Erro ao carregar procedimentos:', err);
      setFeedback({
        type: 'error',
        message: 'Erro ao carregar lista de procedimentos do Firestore.',
      });
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadProcedures();
  }, []);

  const handleOpenAdd = () => {
    setProcedureToEdit(null);
    setIsModalOpen(true);
  };

  const handleOpenEdit = (proc: Procedure) => {
    setProcedureToEdit(proc);
    setIsModalOpen(true);
  };

  const handleToggleActive = async (proc: Procedure) => {
    try {
      setFeedback(null);
      await dbService.toggleProcedureActive(proc.id, !proc.active);
      setFeedback({
        type: 'success',
        message: `Procedimento "${proc.name}" foi ${!proc.active ? 'ativado' : 'desativado'} com sucesso.`,
      });
      await loadProcedures();
    } catch (err: any) {
      console.error('Erro ao alterar status:', err);
      setFeedback({
        type: 'error',
        message: err.message || 'Erro ao alterar status do procedimento.',
      });
    }
  };

  const handleDeleteConfirm = async () => {
    if (!procedureToDelete) return;

    try {
      setIsDeleting(true);
      setFeedback(null);
      await dbService.deleteProcedure(procedureToDelete.id);
      setFeedback({
        type: 'success',
        message: `Procedimento "${procedureToDelete.name}" foi excluído com sucesso.`,
      });
      setProcedureToDelete(null);
      await loadProcedures();
    } catch (err: any) {
      console.error('Erro ao excluir procedimento:', err);
      setFeedback({
        type: 'error',
        message: err.message || 'Não foi possível excluir o procedimento.',
      });
    } finally {
      setIsDeleting(false);
    }
  };

  const formatDurationDisplay = (mins: number) => {
    if (!mins || mins <= 0) return '0 min';
    if (mins < 60) return `${mins} min`;
    const h = Math.floor(mins / 60);
    const m = mins % 60;
    if (m === 0) return `${h}h (${mins} min)`;
    return `${h}h ${m}min (${mins} min)`;
  };

  const filteredProcedures = procedures.filter(
    (p) =>
      p.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      p.description.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-serif italic text-[#5D4037]">Procedimentos</h1>
          <p className="text-xs text-[#A68A8A] mt-0.5">
            Cadastre e gerencie os procedimentos oferecidos pela manicure.
          </p>
        </div>
        <Button onClick={handleOpenAdd} leftIcon={<Plus className="w-4 h-4" />}>
          + Novo procedimento
        </Button>
      </div>

      {/* Alerta de Feedback (Sucesso / Erro) */}
      {feedback && (
        <div
          className={`p-4 rounded-2xl border text-xs sm:text-sm font-medium flex items-start gap-3 animate-fadeIn ${
            feedback.type === 'success'
              ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
              : 'bg-rose-50 text-rose-800 border-rose-200'
          }`}
        >
          {feedback.type === 'success' ? (
            <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
          ) : (
            <AlertCircle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
          )}
          <div className="flex-1 min-w-0">{feedback.message}</div>
          <button
            onClick={() => setFeedback(null)}
            className="text-xs font-bold opacity-70 hover:opacity-100"
          >
            Fechar
          </button>
        </div>
      )}

      {/* Barra de Busca quando houver itens */}
      {procedures.length > 0 && (
        <div className="relative max-w-md">
          <Search className="w-4 h-4 text-[#A68A8A] absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Buscar por nome ou descrição..."
            className="w-full pl-10 pr-4 py-2.5 rounded-2xl bg-white/70 border border-white/80 text-sm text-[#5D4037] placeholder-[#A68A8A] focus:outline-none focus:ring-2 focus:ring-[#8B5E5E]/40"
          />
        </div>
      )}

      {/* Estados da Interface: Loading / Empty / Tabela */}
      {isLoading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-20 bg-white/40 backdrop-blur-md animate-pulse rounded-2xl border border-white/60" />
          ))}
        </div>
      ) : procedures.length === 0 ? (
        /* Empty State */
        <div className="text-center py-12 px-6 bg-white/60 backdrop-blur-xl rounded-3xl border border-white/80 shadow-2xs space-y-4">
          <div className="w-16 h-16 rounded-3xl bg-[#E8C1C1]/20 border border-[#E8C1C1]/40 flex items-center justify-center mx-auto text-[#8B5E5E]">
            <Scissors className="w-8 h-8" />
          </div>
          <div className="space-y-1 max-w-sm mx-auto">
            <h3 className="font-serif font-bold text-[#5D4037] text-lg">
              Nenhum procedimento cadastrado.
            </h3>
            <p className="text-xs text-[#A68A8A]">
              Cadastre os procedimentos oferecidos no estúdio para disponibilizá-los aos clientes no agendamento.
            </p>
          </div>
          <Button onClick={handleOpenAdd} leftIcon={<Plus className="w-4 h-4" />}>
            + Novo procedimento
          </Button>
        </div>
      ) : filteredProcedures.length === 0 ? (
        /* Sem resultados na busca */
        <div className="text-center py-8 bg-white/50 rounded-2xl border border-white/70 p-4">
          <p className="text-sm font-semibold text-[#5D4037]">Nenhum procedimento encontrado na busca.</p>
          <p className="text-xs text-[#A68A8A] mt-1">Tente pesquisar com outros termos.</p>
        </div>
      ) : (
        /* Tabela e Lista Responsiva */
        <div className="bg-white/60 backdrop-blur-xl rounded-3xl border border-white/80 shadow-2xs overflow-hidden">
          {/* Visualização em Tabela no Desktop */}
          <div className="hidden md:block overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-white/60 text-[11px] font-bold text-[#A68A8A] uppercase tracking-wider bg-white/40">
                  <th className="py-3.5 px-5">Procedimento</th>
                  <th className="py-3.5 px-4">Descrição</th>
                  <th className="py-3.5 px-4">Duração</th>
                  <th className="py-3.5 px-4">Preço</th>
                  <th className="py-3.5 px-4">Status</th>
                  <th className="py-3.5 px-5 text-right">Ações</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/40 text-sm">
                {filteredProcedures.map((proc) => (
                  <tr
                    key={proc.id}
                    className={`hover:bg-white/50 transition-colors ${
                      !proc.active ? 'opacity-60 bg-stone-100/30' : ''
                    }`}
                  >
                    {/* Nome + Imagem */}
                    <td className="py-4 px-5">
                      <div className="flex items-center gap-3">
                        {proc.image_url ? (
                          <img
                            src={proc.image_url}
                            alt={proc.name}
                            className="w-10 h-10 rounded-xl object-cover border border-white/80 shrink-0"
                          />
                        ) : (
                          <div className="w-10 h-10 rounded-xl bg-[#E8C1C1]/20 text-[#8B5E5E] flex items-center justify-center shrink-0 border border-white/80 font-bold text-xs">
                            <Sparkles className="w-4 h-4" />
                          </div>
                        )}
                        <div>
                          <p className="font-serif font-bold text-[#5D4037] text-sm leading-tight">
                            {proc.name}
                          </p>
                        </div>
                      </div>
                    </td>

                    {/* Descrição */}
                    <td className="py-4 px-4 max-w-xs text-xs text-[#A68A8A] truncate">
                      {proc.description || <span className="italic text-stone-400">Sem descrição</span>}
                    </td>

                    {/* Duração */}
                    <td className="py-4 px-4 text-xs font-medium text-[#5D4037] whitespace-nowrap">
                      <div className="flex items-center gap-1.5">
                        <Clock className="w-3.5 h-3.5 text-[#8B5E5E]" />
                        <span>{formatDurationDisplay(proc.duration_minutes)}</span>
                      </div>
                    </td>

                    {/* Preço */}
                    <td className="py-4 px-4 font-bold text-[#8B5E5E] text-sm whitespace-nowrap">
                      {formatCurrency(proc.price)}
                    </td>

                    {/* Status */}
                    <td className="py-4 px-4 whitespace-nowrap">
                      <span
                        className={`inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-1 rounded-full border ${
                          proc.active
                            ? 'bg-emerald-100/80 text-emerald-800 border-emerald-200'
                            : 'bg-stone-200/80 text-stone-600 border-stone-300'
                        }`}
                      >
                        {proc.active ? 'Ativo' : 'Inativo'}
                      </span>
                    </td>

                    {/* Ações */}
                    <td className="py-4 px-5 text-right whitespace-nowrap">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          onClick={() => handleToggleActive(proc)}
                          className={`p-2 rounded-xl text-xs font-semibold transition-colors ${
                            proc.active
                              ? 'text-amber-700 hover:bg-amber-100/60'
                              : 'text-emerald-700 hover:bg-emerald-100/60'
                          }`}
                          title={proc.active ? 'Desativar Procedimento' : 'Ativar Procedimento'}
                        >
                          <Power className="w-4 h-4" />
                        </button>

                        <button
                          onClick={() => handleOpenEdit(proc)}
                          className="p-2 text-[#5D4037] hover:text-[#8B5E5E] bg-white/70 hover:bg-white border border-white/80 rounded-xl transition-colors shadow-2xs"
                          title="Editar Procedimento"
                        >
                          <Edit2 className="w-4 h-4" />
                        </button>

                        <button
                          onClick={() => setProcedureToDelete(proc)}
                          className="p-2 text-rose-600 hover:text-rose-800 bg-rose-50 hover:bg-rose-100/80 border border-rose-200 rounded-xl transition-colors shadow-2xs"
                          title="Excluir Procedimento"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Visualização em Cards no Mobile */}
          <div className="md:hidden divide-y divide-white/60">
            {filteredProcedures.map((proc) => (
              <div
                key={proc.id}
                className={`p-4 space-y-3 ${!proc.active ? 'opacity-70 bg-stone-100/20' : ''}`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-3">
                    {proc.image_url && (
                      <img
                        src={proc.image_url}
                        alt={proc.name}
                        className="w-12 h-12 rounded-xl object-cover border border-white"
                      />
                    )}
                    <div>
                      <h3 className="font-serif font-bold text-[#5D4037] text-base leading-snug">
                        {proc.name}
                      </h3>
                      <p className="text-xs text-[#A68A8A] line-clamp-1 mt-0.5">{proc.description}</p>
                    </div>
                  </div>

                  <span
                    className={`inline-flex items-center text-[10px] font-bold px-2 py-0.5 rounded-full shrink-0 ${
                      proc.active ? 'bg-emerald-100 text-emerald-800' : 'bg-stone-200 text-stone-700'
                    }`}
                  >
                    {proc.active ? 'Ativo' : 'Inativo'}
                  </span>
                </div>

                <div className="flex items-center justify-between text-xs pt-1">
                  <span className="text-[#A68A8A] flex items-center gap-1 font-medium">
                    <Clock className="w-3.5 h-3.5 text-[#8B5E5E]" />
                    {formatDurationDisplay(proc.duration_minutes)}
                  </span>
                  <span className="text-base font-extrabold text-[#8B5E5E]">
                    {formatCurrency(proc.price)}
                  </span>
                </div>

                <div className="flex items-center justify-end gap-2 pt-2 border-t border-white/50">
                  <button
                    onClick={() => handleToggleActive(proc)}
                    className="text-xs font-semibold px-3 py-1.5 rounded-xl border border-white/80 bg-white/60 text-[#5D4037]"
                  >
                    {proc.active ? 'Desativar' : 'Ativar'}
                  </button>

                  <button
                    onClick={() => handleOpenEdit(proc)}
                    className="p-1.5 text-[#5D4037] bg-white border border-white/80 rounded-xl"
                    title="Editar"
                  >
                    <Edit2 className="w-4 h-4" />
                  </button>

                  <button
                    onClick={() => setProcedureToDelete(proc)}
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

      {/* Modal de Confirmação de Exclusão */}
      {procedureToDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-stone-900/40 backdrop-blur-xs animate-fadeIn">
          <div className="bg-white rounded-3xl p-6 max-w-md w-full shadow-2xl border border-white/80 space-y-4">
            <div className="flex items-center gap-3 text-rose-600">
              <AlertCircle className="w-6 h-6 shrink-0" />
              <h3 className="font-serif font-bold text-lg text-[#5D4037]">
                Excluir Procedimento
              </h3>
            </div>

            <p className="text-xs sm:text-sm text-[#A68A8A] leading-relaxed">
              Tem certeza que deseja excluir permanentemente o procedimento{' '}
              <strong className="text-[#5D4037]">"{procedureToDelete.name}"</strong>?
            </p>

            <p className="text-xs text-amber-800 bg-amber-50 p-3 rounded-2xl border border-amber-200">
              ⚠️ Caso este procedimento possua agendamentos históricos, o sistema impedirá a exclusão e orientará desativá-lo.
            </p>

            <div className="flex items-center justify-end gap-3 pt-2">
              <Button
                variant="ghost"
                onClick={() => setProcedureToDelete(null)}
                disabled={isDeleting}
              >
                Cancelar
              </Button>

              <button
                onClick={handleDeleteConfirm}
                disabled={isDeleting}
                className="px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white rounded-2xl font-bold text-xs shadow-md transition-colors disabled:opacity-50"
              >
                {isDeleting ? 'Excluindo...' : 'Sim, Excluir'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal Cadastro/Edição */}
      <ProcedureModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        procedureToEdit={procedureToEdit}
        onSave={loadProcedures}
      />
    </div>
  );
};

