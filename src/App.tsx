import React, { useEffect, useState } from 'react';
import { AdminUser } from './types';
import { authService } from './services/auth';
import { PublicBookingPage } from './pages/PublicBookingPage';
import { AdminLoginPage } from './pages/admin/AdminLoginPage';
import { AdminDashboardPage } from './pages/admin/AdminDashboardPage';
import { AdminAppointmentsPage } from './pages/admin/AdminAppointmentsPage';
import { AdminClientsPage } from './pages/admin/AdminClientsPage';
import { AdminProceduresPage } from './pages/admin/AdminProceduresPage';
import { AdminHoursPage } from './pages/admin/AdminHoursPage';
import { AdminSidebar } from './components/admin/AdminSidebar';
import { SqlSchemaModal } from './components/admin/SqlSchemaModal';
import { Menu } from 'lucide-react';

export default function App() {
  const [pathname, setPathname] = useState(window.location.pathname);
  const [currentUser, setCurrentUser] = useState<AdminUser | null>(null);
  const [isAuthChecking, setIsAuthChecking] = useState(true);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isSqlModalOpen, setIsSqlModalOpen] = useState(false);

  // Mapear rota da URL para a aba atual
  const getTabFromPath = (path: string) => {
    if (path.includes('/admin/hours') || path.includes('/admin/horarios')) return 'horarios';
    if (path.includes('/admin/procedures') || path.includes('/admin/procedimentos')) return 'procedimentos';
    if (path.includes('/admin/clients') || path.includes('/admin/clientes')) return 'clientes';
    if (path.includes('/admin/appointments') || path.includes('/admin/agendamentos')) return 'agendamentos';
    return 'dashboard';
  };

  const [currentTab, setCurrentTab] = useState(() => getTabFromPath(window.location.pathname));

  useEffect(() => {
    const handlePopState = () => {
      const path = window.location.pathname;
      setPathname(path);
      setCurrentTab(getTabFromPath(path));
    };
    window.addEventListener('popstate', handlePopState);

    // Initial session load
    authService.getCurrentUser().then((user) => {
      setCurrentUser(user);
      setIsAuthChecking(false);
    });

    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  const navigateTo = (path: string) => {
    window.history.pushState({}, '', path);
    setPathname(path);
    setCurrentTab(getTabFromPath(path));
  };

  const handleSelectTab = (tab: string) => {
    setCurrentTab(tab);
    let targetPath = '/admin/dashboard';
    if (tab === 'horarios') targetPath = '/admin/hours';
    if (tab === 'procedimentos') targetPath = '/admin/procedures';
    if (tab === 'clientes') targetPath = '/admin/clients';
    if (tab === 'agendamentos') targetPath = '/admin/appointments';

    window.history.pushState({}, '', targetPath);
    setPathname(targetPath);
  };

  const handleLogout = async () => {
    await authService.logout();
    setCurrentUser(null);
    navigateTo('/');
  };

  const isLoginRoute = pathname === '/login' || pathname === '/admin/login';
  const isAdminRoute = pathname.startsWith('/admin') || isLoginRoute;

  if (isAuthChecking) {
    return (
      <div className="min-h-screen bg-[#FAF7F6] flex items-center justify-center p-4">
        <div className="bg-white/60 backdrop-blur-xl border border-white/80 p-8 rounded-3xl shadow-xl text-center space-y-3">
          <div className="w-10 h-10 border-3 border-[#E8C1C1] border-t-[#8B5E5E] rounded-full animate-spin mx-auto" />
          <p className="text-xs font-semibold text-[#8B5E5E]">Verificando autenticação...</p>
        </div>
      </div>
    );
  }

  // Rota de Login ou /admin sem usuário autenticado
  if (isLoginRoute && !currentUser) {
    return (
      <AdminLoginPage
        onLoginSuccess={(user) => {
          setCurrentUser(user);
          navigateTo('/admin/dashboard');
        }}
      />
    );
  }

  // Se for rota /admin mas não estiver autenticado como admin
  if (isAdminRoute) {
    if (!currentUser) {
      return (
        <AdminLoginPage
          onLoginSuccess={(user) => {
            setCurrentUser(user);
            navigateTo('/admin/dashboard');
          }}
        />
      );
    }

    return (
      <div className="min-h-screen bg-[#FAF7F6] flex flex-col lg:flex-row font-sans">
        {/* Mobile Header Bar */}
        <div className="lg:hidden bg-white/60 backdrop-blur-md border-b border-white/60 p-4 flex items-center justify-between sticky top-0 z-30">
          <div className="flex items-center gap-2">
            <button
              onClick={() => setIsMobileMenuOpen(true)}
              className="p-2 rounded-xl text-[#8B5E5E] hover:bg-white/60"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="w-7 h-7 rounded-xl overflow-hidden border border-white/80 shadow-xs bg-white shrink-0">
              <img
                src="https://i.imgur.com/fEXf4WQ.jpeg"
                alt="Logo Vih Ensina Nails"
                className="w-full h-full object-cover"
                referrerPolicy="no-referrer"
              />
            </div>
            <span className="font-serif italic font-bold text-[#8B5E5E]">Vih Ensina Nails</span>
          </div>
          <button
            onClick={() => navigateTo('/')}
            className="text-xs font-semibold text-[#8B5E5E] bg-[#E8C1C1]/30 border border-[#E8C1C1]/50 px-3 py-1.5 rounded-xl"
          >
            Ver Site Público
          </button>
        </div>

        {/* Sidebar */}
        <AdminSidebar
          currentTab={currentTab}
          onSelectTab={handleSelectTab}
          user={currentUser}
          onLogout={handleLogout}
          isOpenMobile={isMobileMenuOpen}
          onCloseMobile={() => setIsMobileMenuOpen(false)}
          onOpenSqlModal={() => setIsSqlModalOpen(true)}
        />

        {/* Main Content Area */}
        <main className="flex-1 p-4 sm:p-8 max-w-7xl mx-auto w-full">
          {currentTab === 'dashboard' && <AdminDashboardPage />}
          {currentTab === 'agendamentos' && <AdminAppointmentsPage />}
          {currentTab === 'clientes' && <AdminClientsPage />}
          {currentTab === 'procedimentos' && <AdminProceduresPage />}
          {currentTab === 'horarios' && <AdminHoursPage />}
        </main>

        <SqlSchemaModal
          isOpen={isSqlModalOpen}
          onClose={() => setIsSqlModalOpen(false)}
        />
      </div>
    );
  }

  // Renderiza a Página de Agendamento Pública
  return <PublicBookingPage />;
}
