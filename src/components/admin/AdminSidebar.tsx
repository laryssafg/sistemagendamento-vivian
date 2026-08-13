import React from 'react';
import {
  LayoutDashboard,
  CalendarDays,
  Users,
  Sparkles,
  Clock,
  LogOut,
  ExternalLink,
  Database,
  Flame,
  X,
} from 'lucide-react';
import { AdminUser } from '../../types';

interface AdminSidebarProps {
  currentTab: string;
  onSelectTab: (tab: string) => void;
  user: AdminUser | null;
  onLogout: () => void;
  isOpenMobile?: boolean;
  onCloseMobile?: () => void;
  onOpenSqlModal: () => void;
}

export const AdminSidebar: React.FC<AdminSidebarProps> = ({
  currentTab,
  onSelectTab,
  user,
  onLogout,
  isOpenMobile = false,
  onCloseMobile,
  onOpenSqlModal,
}) => {
  const menuItems = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'agendamentos', label: 'Agendamentos', icon: CalendarDays },
    { id: 'clientes', label: 'Clientes', icon: Users },
    { id: 'procedimentos', label: 'Procedimentos', icon: Sparkles },
    { id: 'horarios', label: 'Horários', icon: Clock },
  ];

  const sidebarContent = (
    <div className="h-full flex flex-col justify-between bg-white/40 backdrop-blur-xl border-r border-white/60 w-64 p-6 shadow-sm">
      <div className="space-y-6">
        {/* Brand */}
        <div className="flex items-center gap-3 pb-4 border-b border-white/40">
          <div className="w-10 h-10 rounded-2xl overflow-hidden border border-white/80 shadow-xs shrink-0 bg-white">
            <img
              src="https://i.imgur.com/fEXf4WQ.jpeg"
              alt="Logo Vih Ensina Nails"
              className="w-full h-full object-cover"
              referrerPolicy="no-referrer"
            />
          </div>
          <div className="flex-1 min-w-0">
            <h1 className="text-xl font-serif italic text-[#8B5E5E] tracking-tight truncate">Vih Ensina Nails</h1>
            <p className="text-[10px] uppercase tracking-[0.2em] text-[#A68A8A] mt-0.5 font-semibold">
              Studio de Manicure
            </p>
          </div>
          {isOpenMobile && (
            <button onClick={onCloseMobile} className="p-1 rounded-lg text-[#A68A8A] hover:bg-white/60 sm:hidden">
              <X className="w-5 h-5" />
            </button>
          )}
        </div>

        {/* Menu Navigation */}
        <nav className="space-y-1.5">
          {menuItems.map((item) => {
            const Icon = item.icon;
            const isActive = currentTab === item.id;

            return (
              <button
                key={item.id}
                onClick={() => {
                  onSelectTab(item.id);
                  if (isOpenMobile && onCloseMobile) onCloseMobile();
                }}
                className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-2xl font-medium text-sm transition-all duration-200 ${
                  isActive
                    ? 'bg-[#E8C1C1]/35 text-[#8B5E5E] font-semibold border border-white/80 shadow-2xs backdrop-blur-md'
                    : 'text-[#A68A8A] hover:bg-white/50 hover:text-[#8B5E5E]'
                }`}
              >
                <div
                  className={`w-7 h-7 rounded-lg flex items-center justify-center transition-colors ${
                    isActive ? 'bg-[#E8C1C1]/50 text-[#8B5E5E]' : 'text-[#A68A8A]'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                </div>
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>
      </div>

      {/* Footer Info & External Links */}
      <div className="space-y-3 pt-4 border-t border-white/40">
        <a
          href="/"
          target="_blank"
          rel="noopener noreferrer"
          className="flex items-center justify-between px-3.5 py-2.5 rounded-2xl text-xs font-medium text-[#8B5E5E] bg-white/50 hover:bg-white/80 transition-all border border-white/70 shadow-2xs backdrop-blur-md"
        >
          <span>Área de Agendamento</span>
          <ExternalLink className="w-3.5 h-3.5" />
        </a>

        <button
          onClick={onOpenSqlModal}
          className="w-full flex items-center gap-2 px-3.5 py-2 rounded-2xl text-xs font-medium text-[#A68A8A] hover:text-[#8B5E5E] hover:bg-white/40 transition-colors"
        >
          <Flame className="w-3.5 h-3.5 text-amber-600" />
          <span>Infraestrutura Firebase</span>
        </button>

        {user && (
          <div className="flex items-center justify-between pt-2 px-1 border-t border-white/30">
            <div className="min-w-0">
              <p className="text-xs font-bold text-[#5D4037] truncate">{user.name}</p>
              <p className="text-[10px] text-[#A68A8A] truncate">{user.email}</p>
            </div>
            <button
              onClick={onLogout}
              className="p-1.5 text-[#A68A8A] hover:text-rose-600 hover:bg-rose-50/60 rounded-xl transition-colors"
              title="Sair da Conta"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        )}
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block h-screen sticky top-0 shrink-0">
        {sidebarContent}
      </aside>

      {/* Mobile Drawer Overlay */}
      {isOpenMobile && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="fixed inset-0 bg-stone-900/50 backdrop-blur-xs" onClick={onCloseMobile} />
          <div className="relative z-10 w-64 h-full animate-slideInLeft">{sidebarContent}</div>
        </div>
      )}
    </>
  );
};
