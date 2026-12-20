import { useEffect, useState } from 'react';
import { Menu, ShieldCheck, UserRound } from 'lucide-react';
import { AuthModal } from './components/AuthModal';
import { ErrorBoundary } from './components/ErrorBoundary';
import { Sidebar } from './components/Sidebar';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import { testConnection } from './lib/firebase';
import { AdminPage } from './pages/AdminPage';
import { AnnouncementsPage } from './pages/AnnouncementsPage';
import { ConfessionsPage } from './pages/ConfessionsPage';
import { DossiersPage } from './pages/DossiersPage';
import { HomePage } from './pages/HomePage';
import { MissionsPage } from './pages/MissionsPage';
import { ProductsPage } from './pages/ProductsPage';
import { SocialPage } from './pages/SocialPage';
import { StatsPage } from './pages/StatsPage';
import { TaxSalaryPage } from './pages/TaxSalaryPage';
import { WaterArmyPage } from './pages/WaterArmyPage';
import type { PageId, WaterArmyTargetSource } from './types';

const PAGE_TITLES: Record<PageId, string> = {
  home: 'Trang chủ lưu trữ',
  announcements: 'Thông báo',
  stats: 'Chỉ số nghệ sĩ',
  dossiers: 'Hồ sơ báo danh',
  missions: 'Nhiệm vụ',
  social: 'Mạng xã hội OC',
  confessions: 'Confession ẩn danh',
  products: 'Sản phẩm giải trí',
  'water-army': 'Thuê thuỷ quân',
  'tax-salary': 'Thuế & Nhận lương',
  admin: 'Bảng điều khiển',
};

function AppShell() {
  const { isAdmin, playerAccount, openAuthModal } = useAuth();
  const [activePage, setActivePage] = useState<PageId>('home');
  const [mobileOpen, setMobileOpen] = useState(false);
  const [statCtx, setStatCtx] = useState<string | undefined>(undefined);
  const [waCtx, setWaCtx] = useState<{
    targetSource?: WaterArmyTargetSource;
    targetRef?: string;
  }>({});

  useEffect(() => {
    testConnection();
  }, []);

  const navigate = (
    page: PageId,
    ctx?: {
      statRequestId?: string;
      targetSource?: WaterArmyTargetSource;
      targetRef?: string;
    },
  ) => {
    if (ctx?.statRequestId) setStatCtx(ctx.statRequestId);
    if (ctx?.targetSource || ctx?.targetRef) {
      setWaCtx({ targetSource: ctx.targetSource, targetRef: ctx.targetRef });
    }
    setActivePage(page);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="min-h-screen flex bg-[#F9F7F4] text-[#181615]">
      <Sidebar
        activePage={activePage}
        onSelect={(p) => navigate(p)}
        mobileOpen={mobileOpen}
        onCloseMobile={() => setMobileOpen(false)}
      />

      <div className="flex-1 min-w-0 flex flex-col">
        {/* Clean single-row top bar */}
        <header className="h-14 sticky top-0 z-30 bg-[#F9F7F4]/95 backdrop-blur-sm border-b border-[#E5E0D8] px-4 sm:px-6 lg:px-10 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="lg:hidden p-2 -ml-2 text-[#181615] cursor-pointer"
              aria-label="Mở menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <span className="text-sm font-medium text-[#181615] truncate whitespace-nowrap">
              {PAGE_TITLES[activePage]}
            </span>
          </div>

          <button
            type="button"
            onClick={() => openAuthModal(isAdmin ? 'admin' : 'player')}
            className="inline-flex items-center gap-2 px-4 py-1.5 text-xs font-medium border border-[#E5E0D8] bg-white text-[#181615] hover:border-[#7C2332] transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            {isAdmin ? (
              <>
                <ShieldCheck className="w-3.5 h-3.5 text-[#7C2332]" />
                Quản trị viên
              </>
            ) : playerAccount ? (
              <>
                <UserRound className="w-3.5 h-3.5 text-[#7C2332]" />
                {playerAccount.displayUsername}
              </>
            ) : (
              'Đăng nhập'
            )}
          </button>
        </header>

        <main className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 lg:px-10 py-8 lg:py-10">
          {activePage === 'home' && <HomePage onNavigate={navigate} />}
          {activePage === 'announcements' && <AnnouncementsPage />}
          {activePage === 'stats' && <StatsPage onNavigate={navigate} />}
          {activePage === 'dossiers' && (
            <DossiersPage initialStatRequestId={statCtx} onNavigate={navigate} />
          )}
          {activePage === 'missions' && <MissionsPage />}
          {activePage === 'social' && <SocialPage onNavigate={navigate} />}
          {activePage === 'confessions' && <ConfessionsPage onNavigate={navigate} />}
          {activePage === 'products' && <ProductsPage />}
          {activePage === 'water-army' && (
            <WaterArmyPage
              initialTargetSource={waCtx.targetSource}
              initialTargetRef={waCtx.targetRef}
            />
          )}
          {activePage === 'tax-salary' && <TaxSalaryPage />}
          {activePage === 'admin' && <AdminPage onNavigate={navigate} />}
        </main>

        <footer className="border-t border-[#E5E0D8] px-4 sm:px-6 lg:px-10 py-5 text-xs text-[#66605A] flex flex-wrap items-center justify-between gap-2">
          <span>Vân Tiêu — Lưu trữ thế giới giải trí nhập vai</span>
          <span>Bảo mật danh tính thật · Quyền quản trị xác thực độc lập</span>
        </footer>
      </div>

      <AuthModal />
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <AuthProvider>
        <AppShell />
      </AuthProvider>
    </ErrorBoundary>
  );
}
