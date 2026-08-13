import React, { useState } from 'react';
import { Client } from '../../types';
import { dbService } from '../../services/db';
import { formatCPF, validateCPF, cleanCPF } from '../../utils/cpf';
import { formatPhone, validatePhone, cleanPhone } from '../../utils/phone';
import { UserCheck, UserPlus, ShieldCheck, Search, CheckCircle2 } from 'lucide-react';
import { Button } from '../common/Button';

interface Step4ClientFormProps {
  initialCpf?: string;
  initialClientData?: Partial<Client>;
  onClientReady: (client: Client) => void;
  onNext: () => void;
  onBack: () => void;
}

export const Step4ClientForm: React.FC<Step4ClientFormProps> = ({
  initialCpf = '',
  initialClientData,
  onClientReady,
  onNext,
  onBack,
}) => {
  const [cpf, setCpf] = useState(initialCpf ? formatCPF(initialCpf) : '');
  const [cpfError, setCpfError] = useState<string | null>(null);
  const [isSearching, setIsSearching] = useState(false);
  const [clientFound, setClientFound] = useState<Client | null>(null);
  const [isNewClient, setIsNewClient] = useState(false);

  // Form Fields
  const [fullName, setFullName] = useState(initialClientData?.full_name || '');
  const [phone, setPhone] = useState(initialClientData?.phone ? formatPhone(initialClientData.phone) : '');
  const [whatsapp, setWhatsapp] = useState(initialClientData?.whatsapp ? formatPhone(initialClientData.whatsapp) : '');
  const [email, setEmail] = useState(initialClientData?.email || '');
  const [birthDate, setBirthDate] = useState(initialClientData?.birth_date || '');
  const [sameAsPhone, setSameAsPhone] = useState(true);
  const [formErrors, setFormErrors] = useState<Record<string, string>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Handle CPF Search
  const handleCpfChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const formatted = formatCPF(e.target.value);
    setCpf(formatted);
    setCpfError(null);
    setClientFound(null);
    setIsNewClient(false);
  };

  const handleConsultCpf = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const raw = cleanCPF(cpf);

    if (!raw) {
      setCpfError('Informe o CPF para prosseguir.');
      return;
    }

    if (!validateCPF(raw)) {
      setCpfError('CPF inválido. Verifique os números digitados.');
      return;
    }

    try {
      setIsSearching(true);
      setCpfError(null);
      const existingClient = await dbService.getClientByCpf(raw);

      if (existingClient) {
        setClientFound(existingClient);
        setIsNewClient(false);
        setFullName(existingClient.full_name);
        setPhone(formatPhone(existingClient.phone));
        setWhatsapp(formatPhone(existingClient.whatsapp));
        setEmail(existingClient.email);
        setBirthDate(existingClient.birth_date || '');
      } else {
        setClientFound(null);
        setIsNewClient(true);
      }
    } catch (err) {
      console.error('Erro na consulta de CPF:', err);
      setCpfError('Erro ao consultar CPF. Tente novamente.');
    } finally {
      setIsSearching(false);
    }
  };

  // Preencher WhatsApp automaticamente ao alterar Telefone
  const handlePhoneChange = (val: string) => {
    const formatted = formatPhone(val);
    setPhone(formatted);
    if (sameAsPhone) {
      setWhatsapp(formatted);
    }
  };

  const validateForm = (): boolean => {
    const errors: Record<string, string> = {};

    if (!fullName.trim() || fullName.trim().split(' ').length < 2) {
      errors.fullName = 'Informe seu nome completo (nome e sobrenome).';
    }

    if (!validatePhone(phone)) {
      errors.phone = 'Telefone inválido. Ex: (11) 98765-4321';
    }

    if (!validatePhone(whatsapp)) {
      errors.whatsapp = 'WhatsApp inválido.';
    }

    if (!email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      errors.email = 'E-mail inválido.';
    }

    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!validateForm()) return;

    try {
      setIsSubmitting(true);
      const rawCpf = cleanCPF(cpf);

      let clientObj: Client;

      if (clientFound) {
        // Atualizar dados do cliente se houver alterações
        clientObj = await dbService.updateClient(clientFound.id, {
          full_name: fullName.trim(),
          phone: cleanPhone(phone),
          whatsapp: cleanPhone(whatsapp),
          email: email.trim().toLowerCase(),
          birth_date: birthDate || undefined,
        });
      } else {
        // Criar novo cliente
        clientObj = await dbService.createClient({
          cpf: rawCpf,
          full_name: fullName.trim(),
          phone: cleanPhone(phone),
          whatsapp: cleanPhone(whatsapp),
          email: email.trim().toLowerCase(),
          birth_date: birthDate || undefined,
        });
      }

      onClientReady(clientObj);
      onNext();
    } catch (err: any) {
      console.error('Erro no cadastro do cliente:', err);
      setCpfError(err.message || 'Erro ao salvar cadastro do cliente.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="text-center max-w-xl mx-auto space-y-2">
        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#E8C1C1]/30 text-[#8B5E5E] border border-[#E8C1C1]/50 text-xs font-semibold">
          <ShieldCheck className="w-3.5 h-3.5" />
          Passo 4 de 5
        </span>
        <h2 className="text-2xl sm:text-3xl font-serif italic text-[#5D4037]">
          Identificação do Cliente
        </h2>
        <p className="text-[#A68A8A] text-sm">
          Informe seu CPF para consultarmos ou realizarmos seu cadastro seguro.
        </p>
      </div>

      <div className="max-w-xl mx-auto bg-white/60 backdrop-blur-xl rounded-3xl border border-white/80 p-5 sm:p-6 shadow-sm space-y-6">
        {/* Bloco de Consulta por CPF */}
        <div>
          <label className="block text-xs font-semibold text-[#5D4037] uppercase tracking-wider mb-2">
            CPF (Apenas números)
          </label>
          <div className="flex gap-2">
            <div className="relative flex-1">
              <input
                type="text"
                value={cpf}
                onChange={handleCpfChange}
                placeholder="000.000.000-00"
                maxLength={14}
                className={`w-full px-4 py-3 rounded-2xl glass-input text-sm text-[#5D4037] focus:outline-none transition-all ${
                  cpfError ? 'border-rose-400' : ''
                }`}
              />
            </div>
            <Button
              type="button"
              onClick={handleConsultCpf}
              isLoading={isSearching}
              variant="secondary"
              leftIcon={<Search className="w-4 h-4" />}
            >
              Consultar
            </Button>
          </div>
          {cpfError && <p className="text-xs text-rose-600 font-medium mt-1.5">{cpfError}</p>}
        </div>

        {/* Status da Consulta */}
        {clientFound && (
          <div className="bg-emerald-100/70 border border-emerald-200/80 p-4 rounded-2xl flex items-start gap-3 backdrop-blur-md animate-fadeIn">
            <CheckCircle2 className="w-5 h-5 text-emerald-800 shrink-0 mt-0.5" />
            <div>
              <h4 className="text-sm font-semibold text-emerald-950">
                Bem-vinda de volta, {clientFound.full_name}!
              </h4>
              <p className="text-xs text-emerald-900 mt-0.5">
                Localizamos seu cadastro. Confirme seus dados de contato abaixo antes de finalizar.
              </p>
            </div>
          </div>
        )}

        {isNewClient && (
          <div className="bg-[#E8C1C1]/30 border border-[#E8C1C1]/60 p-4 rounded-2xl flex items-start gap-3 backdrop-blur-md animate-fadeIn">
            <UserPlus className="w-5 h-5 text-[#8B5E5E] shrink-0 mt-0.5" />
            <div>
              <h4 className="text-sm font-semibold text-[#5D4037]">Primeiro agendamento?</h4>
              <p className="text-xs text-[#8B5E5E] mt-0.5">
                Não encontramos nenhum cadastro prévio para este CPF. Preencha seus dados rápidos para concluir!
              </p>
            </div>
          </div>
        )}

        {/* Formulário de Dados */}
        {(clientFound || isNewClient) && (
          <form onSubmit={handleSubmit} className="space-y-4 pt-4 border-t border-white/60 animate-fadeIn">
            <div>
              <label className="block text-xs font-semibold text-[#5D4037] mb-1">
                Nome Completo <span className="text-[#8B5E5E]">*</span>
              </label>
              <input
                type="text"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Ex: Maria da Silva"
                className={`w-full px-4 py-2.5 rounded-2xl glass-input text-sm text-[#5D4037] ${
                  formErrors.fullName ? 'border-rose-400' : ''
                }`}
              />
              {formErrors.fullName && <p className="text-xs text-rose-600 mt-1">{formErrors.fullName}</p>}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-[#5D4037] mb-1">
                  Telefone / Celular <span className="text-[#8B5E5E]">*</span>
                </label>
                <input
                  type="text"
                  value={phone}
                  onChange={(e) => handlePhoneChange(e.target.value)}
                  placeholder="(11) 98765-4321"
                  maxLength={15}
                  className={`w-full px-4 py-2.5 rounded-2xl glass-input text-sm text-[#5D4037] ${
                    formErrors.phone ? 'border-rose-400' : ''
                  }`}
                />
                {formErrors.phone && <p className="text-xs text-rose-600 mt-1">{formErrors.phone}</p>}
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#5D4037] mb-1">
                  WhatsApp <span className="text-[#8B5E5E]">*</span>
                </label>
                <input
                  type="text"
                  value={whatsapp}
                  onChange={(e) => setWhatsapp(formatPhone(e.target.value))}
                  placeholder="(11) 98765-4321"
                  maxLength={15}
                  disabled={sameAsPhone}
                  className={`w-full px-4 py-2.5 rounded-2xl glass-input text-sm text-[#5D4037] ${
                    sameAsPhone ? 'opacity-60 cursor-not-allowed' : ''
                  } ${formErrors.whatsapp ? 'border-rose-400' : ''}`}
                />
                <div className="flex items-center gap-1.5 mt-1.5">
                  <input
                    type="checkbox"
                    id="samePhone"
                    checked={sameAsPhone}
                    onChange={(e) => {
                      setSameAsPhone(e.target.checked);
                      if (e.target.checked) setWhatsapp(phone);
                    }}
                    className="rounded-lg text-[#8B5E5E] focus:ring-[#E8C1C1] h-3.5 w-3.5"
                  />
                  <label htmlFor="samePhone" className="text-[11px] text-[#A68A8A] cursor-pointer font-medium">
                    Mesmo número do celular
                  </label>
                </div>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#5D4037] mb-1">
                E-mail <span className="text-[#8B5E5E]">*</span>
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="seu.email@exemplo.com"
                className={`w-full px-4 py-2.5 rounded-2xl glass-input text-sm text-[#5D4037] ${
                  formErrors.email ? 'border-rose-400' : ''
                }`}
              />
              {formErrors.email && <p className="text-xs text-rose-600 mt-1">{formErrors.email}</p>}
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#5D4037] mb-1">
                Data de Nascimento <span className="text-[#A68A8A] font-normal">(opcional)</span>
              </label>
              <input
                type="date"
                value={birthDate}
                onChange={(e) => setBirthDate(e.target.value)}
                className="w-full px-4 py-2.5 rounded-2xl glass-input text-sm text-[#5D4037]"
              />
            </div>

            <div className="pt-4 flex justify-end">
              <Button type="submit" isLoading={isSubmitting} size="lg" className="w-full sm:w-auto">
                Revisar Agendamento &rarr;
              </Button>
            </div>
          </form>
        )}
      </div>

      {/* Navegação */}
      <div className="flex items-center justify-between pt-4 border-t border-white/60 max-w-xl mx-auto">
        <Button variant="outline" onClick={onBack}>
          &larr; Voltar
        </Button>
      </div>
    </div>
  );
};
