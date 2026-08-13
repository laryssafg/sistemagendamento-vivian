import React, { useEffect, useState } from 'react';
import { Procedure } from '../../types';
import { dbService } from '../../services/db';
import { formatCurrency } from '../../utils/date';
import { Clock, Check, Sparkles, Search, Layers, ArrowRight } from 'lucide-react';
import { Button } from '../common/Button';

interface Step1ProcedureProps {
  selectedProcedures?: Procedure[];
  selectedProcedureId?: string;
  onToggleProcedure?: (procedure: Procedure) => void;
  onSelect?: (procedure: Procedure) => void;
  onNext: () => void;
}

export const Step1Procedure: React.FC<Step1ProcedureProps> = ({
  selectedProcedures = [],
  selectedProcedureId,
  onToggleProcedure,
  onSelect,
  onNext,
}) => {
  const [procedures, setProcedures] = useState<Procedure[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    async function loadProcedures() {
      try {
        setIsLoading(true);
        const list = await dbService.getProcedures(true); // Apenas ativos
        setProcedures(list);
      } catch (err) {
        console.error('Erro ao carregar procedimentos:', err);
      } finally {
        setIsLoading(false);
      }
    }
    loadProcedures();
  }, []);

  // Compatibilidade com ambos os formatos de estado
  const currentSelectedList: Procedure[] = selectedProcedures.length > 0
    ? selectedProcedures
    : selectedProcedureId
    ? procedures.filter((p) => p.id === selectedProcedureId)
    : [];

  const isSelected = (procId: string) => {
    return currentSelectedList.some((p) => p.id === procId);
  };

  const handleCardClick = (proc: Procedure) => {
    if (onToggleProcedure) {
      onToggleProcedure(proc);
    } else if (onSelect) {
      onSelect(proc);
    }
  };

  const totalDuration = currentSelectedList.reduce((acc, p) => acc + p.duration_minutes, 0);
  const totalPrice = currentSelectedList.reduce((acc, p) => acc + p.price, 0);

  // Filtragem rápida
  const filteredProcedures = procedures.filter((proc) =>
    proc.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    proc.description.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="space-y-6 relative pb-20">
      <div className="text-center max-w-xl mx-auto space-y-2">
        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#E8C1C1]/30 text-[#8B5E5E] border border-[#E8C1C1]/50 text-xs font-semibold">
          <Sparkles className="w-3.5 h-3.5" />
          Passo 1 de 5
        </span>
        <h2 className="text-2xl sm:text-3xl font-serif italic text-[#5D4037]">
          Escolha os Procedimentos Desejados
        </h2>
        <p className="text-[#A68A8A] text-sm">
          Você pode selecionar <strong>um ou mais serviços</strong> para o seu atendimento.
        </p>
      </div>

      {/* Barra de Busca e Resumo Superior */}
      <div className="space-y-3 max-w-2xl mx-auto">
        <div className="relative">
          <Search className="w-4 h-4 text-[#A68A8A] absolute left-4 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Buscar procedimento (ex: Fibra, Gel, Pedicure, Spa)..."
            className="w-full pl-10 pr-4 py-3 rounded-2xl bg-white/70 border border-white/90 text-sm text-[#5D4037] placeholder-[#A68A8A] focus:outline-none focus:ring-2 focus:ring-[#8B5E5E]/40 backdrop-blur-md shadow-2xs"
          />
          {searchQuery && (
            <button
              onClick={() => setSearchQuery('')}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-bold text-[#A68A8A] hover:text-[#5D4037] px-2 py-1"
            >
              Limpar
            </button>
          )}
        </div>

        {/* Resumo no Topo se houver seleção */}
        {currentSelectedList.length > 0 && (
          <div className="bg-[#8B5E5E] text-white p-4 rounded-2xl shadow-sm flex items-center justify-between gap-3 animate-fadeIn">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-9 h-9 rounded-xl bg-white/20 flex items-center justify-center shrink-0 font-bold text-sm">
                {currentSelectedList.length}
              </div>
              <div className="min-w-0">
                <span className="text-xs text-[#E8C1C1] font-semibold block uppercase tracking-wider">
                  {currentSelectedList.length === 1 ? '1 Procedimento Selecionado' : `${currentSelectedList.length} Procedimentos Selecionados`}
                </span>
                <p className="text-xs sm:text-sm font-bold truncate">
                  {currentSelectedList.map((p) => p.name).join(' + ')}
                </p>
              </div>
            </div>

            <Button
              onClick={onNext}
              size="sm"
              className="bg-white text-[#8B5E5E] hover:bg-[#FAF7F6] shrink-0 font-bold text-xs"
            >
              Avançar &rarr;
            </Button>
          </div>
        )}
      </div>

      {/* Grid dos Procedimentos */}
      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-32 bg-white/40 animate-pulse rounded-3xl border border-white/60" />
          ))}
        </div>
      ) : filteredProcedures.length === 0 ? (
        <div className="text-center py-10 bg-white/40 rounded-3xl border border-white/60 p-6">
          <Layers className="w-8 h-8 text-[#A68A8A] mx-auto mb-2" />
          <p className="text-sm font-medium text-[#5D4037]">Nenhum procedimento encontrado.</p>
          <p className="text-xs text-[#A68A8A] mt-1">Tente buscar por outros termos.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredProcedures.map((proc) => {
            const active = isSelected(proc.id);

            return (
              <div
                key={proc.id}
                onClick={() => handleCardClick(proc)}
                className={`relative group cursor-pointer p-5 rounded-3xl border transition-all duration-200 flex flex-col justify-between ${
                  active
                    ? 'border-[#8B5E5E] bg-white/90 ring-2 ring-[#8B5E5E] shadow-md backdrop-blur-xl'
                    : 'border-white/80 bg-white/60 hover:bg-white/80 hover:border-white shadow-xs backdrop-blur-md'
                }`}
              >
                <div className="flex gap-4 items-start">
                  {proc.image_url && (
                    <div className="w-20 h-20 rounded-2xl overflow-hidden shrink-0 bg-[#FAF7F6] border border-white/80 shadow-2xs relative">
                      <img
                        src={proc.image_url}
                        alt={proc.name}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                        loading="lazy"
                      />
                      {active && (
                        <div className="absolute inset-0 bg-[#8B5E5E]/20 backdrop-blur-[1px] flex items-center justify-center">
                          <Check className="w-6 h-6 text-white stroke-[3] drop-shadow-md" />
                        </div>
                      )}
                    </div>
                  )}

                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="text-base font-serif font-bold text-[#5D4037] group-hover:text-[#8B5E5E] transition-colors leading-snug">
                        {proc.name}
                      </h3>
                      <div
                        className={`w-6 h-6 rounded-full flex items-center justify-center shrink-0 transition-all ${
                          active
                            ? 'bg-[#8B5E5E] text-white shadow-xs'
                            : 'border-2 border-[#A68A8A]/40 group-hover:border-[#8B5E5E]'
                        }`}
                      >
                        {active && <Check className="w-3.5 h-3.5 stroke-[3]" />}
                      </div>
                    </div>

                    <p className="text-xs text-[#A68A8A] mt-1 line-clamp-2 leading-relaxed">
                      {proc.description}
                    </p>

                    <div className="flex items-center justify-between mt-3 pt-2.5 border-t border-white/60">
                      <div className="flex items-center text-xs text-[#A68A8A] gap-1 font-medium">
                        <Clock className="w-3.5 h-3.5 text-[#A68A8A]" />
                        {proc.duration_minutes} minutos
                      </div>

                      <div className="text-sm font-bold text-[#8B5E5E]">
                        {formatCurrency(proc.price)}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Botão de Rodapé Padrão */}
      <div className="flex justify-end pt-4 border-t border-white/60">
        <Button
          onClick={onNext}
          disabled={currentSelectedList.length === 0}
          size="lg"
          className="w-full sm:w-auto"
        >
          Continuar para Escolher Data &rarr;
        </Button>
      </div>

      {/* BARRA FLUTUANTE FIXA NA TELA PARA NÂO PRECISAR ROLAR ATÉ O FIM */}
      {currentSelectedList.length > 0 && (
        <div className="fixed bottom-4 left-4 right-4 max-w-xl mx-auto z-50 bg-[#5D4037]/95 text-white p-4 sm:p-4 rounded-3xl shadow-2xl border border-white/30 flex items-center justify-between gap-3 backdrop-blur-2xl animate-slideUp">
          <div className="min-w-0 flex-1">
            <span className="text-[11px] text-[#E8C1C1] font-semibold uppercase tracking-wider block">
              {currentSelectedList.length} {currentSelectedList.length === 1 ? 'Procedimento Selecionado' : 'Procedimentos Selecionados'}
            </span>
            <div className="flex items-center gap-2 text-sm sm:text-base font-bold text-white mt-0.5">
              <span>{formatCurrency(totalPrice)}</span>
              <span className="text-[#E8C1C1]">&bull;</span>
              <span className="text-xs text-white/90 font-medium">{totalDuration} min</span>
            </div>
          </div>

          <Button
            onClick={onNext}
            size="lg"
            className="bg-[#E8C1C1] text-[#5D4037] hover:bg-white shrink-0 font-bold shadow-md hover:scale-105 transition-all text-xs sm:text-sm px-5"
          >
            Avançar <ArrowRight className="w-4 h-4 ml-1 inline" />
          </Button>
        </div>
      )}
    </div>
  );
};
