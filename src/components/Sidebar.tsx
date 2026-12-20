import React from 'react';
import {
  BookOpen,
  ClipboardCheck,
  Dices,
  EyeOff,
  FilePlus2,
  Film,
  Landmark,
  Megaphone,
  MessageSquareQuote,
  Settings2,
  ShieldAlert,
  Waves,
  X,
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import type { PageId } from '../types';

interface NavGroup {
  title: string;
  items: { id: PageId; label: string; icon: React.ComponentType<{ className?: string }>; adminOnly?: boolean }[];
}

const NAV_GROUPS: NavGroup[] = [
  {
    title: 'Cổng thông tin',
    items: [
      { id: 'home', label: 'Trang chủ lưu trữ', icon: BookOpen },
      { id: 'announcements', label: 'Thông báo', icon: Megaphone },
      { id: 'products', label: 'Sản phẩm giải trí', icon: Film },
    ],
  },
  {
    title: 'Hồ sơ & Chỉ số',
    items: [
      { id: 'stats', label: 'Chỉ số nghệ sĩ', icon: Dices },
      { id: 'dossiers', label: 'Hồ sơ báo danh', icon: FilePlus2 },
      { id: 'missions', label: 'Nhiệm vụ', icon: ClipboardCheck },
    ],
  },
  {
    title: 'Cộng đồng',
    items: [
      { id: 'social', label: 'Mạng xã hội OC', icon: MessageSquareQuote },
      { id: 'confessions', label: 'Confession ẩn danh', icon: EyeOff },
      { id: 'water-army', label: 'Thuê thuỷ quân', icon: Waves },
    ],
  },
  {
    title: 'Quản trị',
    items: [
      { id: 'tax-salary', label: 'Thuế & Nhận lương', icon: Landmark, adminOnly: true },
      { id: 'admin', label: 'Bảng điều khiển', icon: Settings2, adminOnly: true },
    ],
  },
];

interface SidebarProps {
  activePage: PageId;
  onSelect: (page: PageId) => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

export function Sidebar({ activePage, onSelect, mobileOpen, onCloseMobile }: SidebarProps) {
  const { isAdmin } = useAuth();

  const handleNav = (id: PageId) => {
    onSelect(id);
    onCloseMobile();
  };

  const content = (
    <div className="h-full flex flex-col bg-[#F9F7F4] border-r border-[#E5E0D8]">
      <div className="h-14 px-5 flex items-center justify-between border-b border-[#E5E0D8] shrink-0">
        <button
          type="button"
          onClick={() => handleNav('home')}
          className="font-display text-lg font-semibold tracking-tight text-[#181615] whitespace-nowrap cursor-pointer"
        >
          Vân Tiêu
        </button>
        <button
          type="button"
          onClick={onCloseMobile}
          className="lg:hidden p-1.5 text-[#66605A] hover:text-[#181615] cursor-pointer"
          aria-label="Đóng menu"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <nav className="flex-1 overflow-y-auto px-3 py-5 space-y-6">
        {NAV_GROUPS.map((group) => (
          <div key={group.title}>
            <p className="px-3 mb-2 text-[11px] font-medium text-[#66605A] tracking-wide">
              {group.title}
            </p>
            <div className="space-y-0.5">
              {group.items.map((item) => {
                const Icon = item.icon;
                const active = activePage === item.id;
                const locked = item.adminOnly && !isAdmin;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleNav(item.id)}
                    className={`w-full flex items-center justify-between gap-2 px-3 py-2 text-sm transition-colors cursor-pointer text-left ${
                      active
                        ? 'bg-white text-[#7C2332] font-medium border border-[#E5E0D8]'
                        : 'text-[#443F3A] hover:text-[#181615] hover:bg-[#F1EDE7]/70 border border-transparent'
                    }`}
                  >
                    <span className="flex items-center gap-2.5 min-w-0">
                      <Icon className="w-4 h-4 shrink-0" />
                      <span className="truncate whitespace-nowrap">{item.label}</span>
                    </span>
                    {locked && (
                      <ShieldAlert className="w-3.5 h-3.5 text-[#8A683B] shrink-0" />
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </nav>

      <div className="p-4 border-t border-[#E5E0D8] text-[11px] text-[#66605A] leading-relaxed">
        Lưu trữ nhập vai Showbiz · Bảo mật danh tính thật
      </div>
    </div>
  );

  return (
    <>
      <aside className="hidden lg:block w-64 shrink-0 h-screen sticky top-0">
        {content}
      </aside>
      {mobileOpen && (
        <div className="fixed inset-0 z-40 lg:hidden flex">
          <div className="fixed inset-0 bg-black/40" onClick={onCloseMobile} />
          <aside className="relative z-10 w-68 max-w-[85vw] h-full">{content}</aside>
        </div>
      )}
    </>
  );
}
