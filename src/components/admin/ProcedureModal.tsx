import React, { useState, useEffect } from 'react';
import { Procedure } from '../../types';
import { dbService } from '../../services/db';
import { Modal } from '../common/Modal';
import { Button } from '../common/Button';

interface ProcedureModalProps {
  isOpen: boolean;
  onClose: () => void;
  procedureToEdit?: Procedure | null;
  onSave: () => void;
}

export const ProcedureModal: React.FC<ProcedureModalProps> = ({
  isOpen,
  onClose,
  procedureToEdit,
  onSave,
}) => {
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [durationMinutes, setDurationMinutes] = useState(60);
  const [price, setPrice] = useState(50);
  const [active, setActive] = useState(true);
  const [imageUrl, setImageUrl] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (procedureToEdit) {
      setName(procedureToEdit.name);
      setDescription(procedureToEdit.description);
      setDurationMinutes(procedureToEdit.duration_minutes);
      setPrice(procedureToEdit.price);
      setActive(procedureToEdit.active);
      setImageUrl(procedureToEdit.image_url || '');
    } else {
      setName('');
      setDescription('');
      setDurationMinutes(60);
      setPrice(50);
      setActive(true);
      setImageUrl('');
    }
    setError(null);
  }, [procedureToEdit, isOpen]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    const trimmedName = name.trim();
    if (!trimmedName || trimmedName.length < 2) {
      setError('O nome do procedimento deve ter pelo menos 2 caracteres.');
      return;
    }

    const durationNum = Number(durationMinutes);
    if (!durationMinutes || isNaN(durationNum) || durationNum <= 0 || !Number.isInteger(durationNum)) {
      setError('A duração deve ser um número inteiro de minutos maior que 0 (ex: 60, 90, 120).');
      return;
    }

    const priceNum = Number(price);
    if (price === '' || isNaN(priceNum) || priceNum <= 0) {
      setError('O preço deve ser um valor numérico maior que R$ 0,00.');
      return;
    }

    try {
      setIsLoading(true);
      setError(null);

      if (procedureToEdit) {
        await dbService.updateProcedure(procedureToEdit.id, {
          name: trimmedName,
          description: description.trim(),
          durationMinutes: durationNum,
          price: priceNum,
          active,
          imageUrl: imageUrl.trim() || undefined,
        });
      } else {
        await dbService.createProcedure({
          name: trimmedName,
          description: description.trim(),
          durationMinutes: durationNum,
          price: priceNum,
          active,
          imageUrl: imageUrl.trim() || undefined,
        });
      }

      onSave();
      onClose();
    } catch (err: any) {
      console.error('Erro ao salvar procedimento:', err);
      setError(err.message || 'Erro ao salvar procedimento no Firestore.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={procedureToEdit ? 'Editar Procedimento' : 'Novo Procedimento'}
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <div className="p-3 bg-rose-100/70 text-[#8B5E5E] text-xs rounded-2xl border border-rose-200">
            {error}
          </div>
        )}

        <div>
          <label className="block text-xs font-semibold text-[#5D4037] mb-1">
            Nome do Procedimento <span className="text-[#8B5E5E]">*</span>
          </label>
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Ex: Alongamento em Gel"
            className="w-full px-3.5 py-2.5 rounded-2xl glass-input text-[#5D4037] text-sm"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-[#5D4037] mb-1">Descrição</label>
          <textarea
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            rows={3}
            placeholder="Detalhes do serviço prestado..."
            className="w-full px-3.5 py-2.5 rounded-2xl glass-input text-[#5D4037] text-sm"
          />
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-[#5D4037] mb-1">
              Duração (em minutos) <span className="text-[#8B5E5E]">*</span>
            </label>
            <input
              type="number"
              step="15"
              min="15"
              value={durationMinutes}
              onChange={(e) => setDurationMinutes(Number(e.target.value))}
              className="w-full px-3.5 py-2.5 rounded-2xl glass-input text-[#5D4037] text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#5D4037] mb-1">
              Preço (R$) <span className="text-[#8B5E5E]">*</span>
            </label>
            <input
              type="number"
              step="5"
              min="0"
              value={price}
              onChange={(e) => setPrice(Number(e.target.value))}
              className="w-full px-3.5 py-2.5 rounded-2xl glass-input text-[#5D4037] text-sm"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-[#5D4037] mb-1">
            URL da Imagem <span className="text-[#A68A8A] font-normal">(opcional)</span>
          </label>
          <input
            type="url"
            value={imageUrl}
            onChange={(e) => setImageUrl(e.target.value)}
            placeholder="https://images.unsplash.com/..."
            className="w-full px-3.5 py-2.5 rounded-2xl glass-input text-[#5D4037] text-sm"
          />
        </div>

        <div className="flex items-center gap-2 pt-2">
          <input
            type="checkbox"
            id="procActive"
            checked={active}
            onChange={(e) => setActive(e.target.checked)}
            className="rounded-lg text-[#8B5E5E] focus:ring-[#8B5E5E] h-4 w-4 accent-[#8B5E5E]"
          />
          <label htmlFor="procActive" className="text-sm font-medium text-[#5D4037] cursor-pointer">
            Procedimento ativo para agendamento online
          </label>
        </div>

        <div className="pt-4 flex justify-end gap-2 border-t border-white/60">
          <Button type="button" variant="ghost" onClick={onClose}>
            Cancelar
          </Button>
          <Button type="submit" isLoading={isLoading} disabled={isLoading}>
            {isLoading ? 'Salvando...' : 'Salvar'}
          </Button>
        </div>
      </form>
    </Modal>
  );
};
