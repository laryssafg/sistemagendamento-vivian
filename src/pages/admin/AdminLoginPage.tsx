import React, { useState } from 'react';
import { authService } from '../../services/auth';
import { AdminUser } from '../../types';
import { Button } from '../../components/common/Button';
import { Sparkles, Lock, Mail, Key, ShieldCheck } from 'lucide-react';

interface AdminLoginPageProps {
  onLoginSuccess: (user: AdminUser) => void;
}

export const AdminLoginPage: React.FC<AdminLoginPageProps> = ({ onLoginSuccess }) => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !password) {
      setError('Preencha o e-mail e a senha.');
      return;
    }

    try {
      setIsLoading(true);
      setError(null);
      const user = await authService.login(email.trim(), password);
      onLoginSuccess(user);
    } catch (err: any) {
      console.error('Erro ao fazer login:', err);
      let errorMsg = err.message || 'Falha na autenticação. Verifique suas credenciais.';
      if (err.code === 'auth/invalid-credential' || err.code === 'auth/user-not-found' || err.code === 'auth/wrong-password') {
        errorMsg = 'E-mail ou senha incorretos.';
      }
      setError(errorMsg);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#FAF7F6] flex items-center justify-center p-4 font-sans">
      <div className="w-full max-w-md bg-white/60 backdrop-blur-2xl rounded-[32px] border border-white/80 shadow-2xl p-6 sm:p-8 space-y-6">
        <div className="text-center space-y-2">
          <div className="w-16 h-16 rounded-2xl overflow-hidden border border-white/80 shadow-xs mx-auto bg-white">
            <img
              src="https://i.imgur.com/fEXf4WQ.jpeg"
              alt="Logo Vih Ensina Nails"
              className="w-full h-full object-cover"
              referrerPolicy="no-referrer"
            />
          </div>
          <h1 className="text-2xl font-serif italic text-[#5D4037]">Painel Administrativo</h1>
          <p className="text-xs text-[#A68A8A]">
            Acesso restrito para gerenciamento do estúdio Vih Ensina Nails.
          </p>
        </div>

        {error && (
          <div className="p-3.5 bg-rose-100/80 border border-rose-200 text-rose-900 text-xs rounded-2xl font-medium backdrop-blur-md leading-relaxed">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-[#5D4037] mb-1">E-mail</label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-[#A68A8A]">
                <Mail className="w-4 h-4" />
              </div>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="seu.email@exemplo.com"
                required
                className="w-full pl-10 pr-4 py-3 rounded-2xl glass-input text-sm text-[#5D4037] focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#5D4037] mb-1">Senha</label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-[#A68A8A]">
                <Key className="w-4 h-4" />
              </div>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                required
                className="w-full pl-10 pr-4 py-3 rounded-2xl glass-input text-sm text-[#5D4037] focus:outline-none"
              />
            </div>
          </div>

          <Button type="submit" isLoading={isLoading} size="lg" className="w-full">
            Entrar
          </Button>
        </form>

        <div className="bg-white/50 backdrop-blur-md border border-white/70 p-3.5 rounded-2xl text-[11px] text-[#A68A8A] flex items-start gap-2 leading-relaxed">
          <ShieldCheck className="w-4 h-4 text-[#8B5E5E] shrink-0 mt-0.5" />
          <p>
            O acesso ao painel é exclusivo para contas autorizadas no Firebase Authentication com perfil registrado na coleção <code className="text-[#5D4037] font-mono">users</code>.
          </p>
        </div>
      </div>
    </div>
  );
};
