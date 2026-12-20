import React, { useEffect, useState } from 'react';
import { Lock, LogOut, ShieldCheck, UserRound, X } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { ADMIN_EMAIL, formatCurrency } from '../lib/firebase';

export function AuthModal() {
  const {
    authModalOpen,
    authModalTab,
    closeAuthModal,
    isAdmin,
    firebaseUser,
    playerAccount,
    signInAdminGoogle,
    signOutAdmin,
    registerPlayer,
    loginPlayer,
    logoutPlayer,
  } = useAuth();

  const [tab, setTab] = useState<'player' | 'admin'>(authModalTab);
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    setTab(authModalTab);
    setError('');
  }, [authModalTab, authModalOpen]);

  if (!authModalOpen) return null;

  const handlePlayerSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (mode === 'register' && password !== confirmPassword) {
      setError('Mật khẩu xác nhận không khớp.');
      return;
    }
    setLoading(true);
    try {
      if (mode === 'register') {
        await registerPlayer(username, password);
      } else {
        await loginPlayer(username, password);
      }
      setUsername('');
      setPassword('');
      setConfirmPassword('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Đã có lỗi xảy ra.');
    } finally {
      setLoading(false);
    }
  };

  const handleAdminSignIn = async () => {
    setError('');
    setLoading(true);
    try {
      await signInAdminGoogle();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thể đăng nhập bằng Google.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4">
      <div className="w-full max-w-md bg-white border border-[#E5E0D8] overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#E5E0D8]">
          <h2 className="font-display text-xl font-semibold text-[#181615]">
            Cổng đăng nhập
          </h2>
          <button
            type="button"
            onClick={closeAuthModal}
            className="p-1.5 text-[#66605A] hover:text-[#181615] transition-colors cursor-pointer"
            aria-label="Đóng"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-2 border-b border-[#E5E0D8] bg-[#F9F7F4]">
          <button
            type="button"
            onClick={() => {
              setTab('player');
              setError('');
            }}
            className={`flex items-center justify-center gap-2 py-3 text-sm font-medium transition-colors cursor-pointer whitespace-nowrap ${
              tab === 'player'
                ? 'bg-white text-[#7C2332] border-b-2 border-[#7C2332]'
                : 'text-[#66605A] hover:text-[#181615]'
            }`}
          >
            <UserRound className="w-4 h-4" />
            Người chơi
          </button>
          <button
            type="button"
            onClick={() => {
              setTab('admin');
              setError('');
            }}
            className={`flex items-center justify-center gap-2 py-3 text-sm font-medium transition-colors cursor-pointer whitespace-nowrap ${
              tab === 'admin'
                ? 'bg-white text-[#7C2332] border-b-2 border-[#7C2332]'
                : 'text-[#66605A] hover:text-[#181615]'
            }`}
          >
            <ShieldCheck className="w-4 h-4" />
            Quản trị viên
          </button>
        </div>

        <div className="p-6">
          {error && (
            <div className="mb-4 px-4 py-3 bg-[#7C2332]/8 border border-[#7C2332]/25 text-sm text-[#7C2332]">
              {error}
            </div>
          )}

          {tab === 'player' ? (
            playerAccount ? (
              <div className="space-y-4">
                <div className="p-4 bg-[#F9F7F4] border border-[#E5E0D8]">
                  <p className="text-xs text-[#66605A] mb-1">Đang đăng nhập</p>
                  <p className="text-base font-semibold text-[#181615]">
                    {playerAccount.displayUsername}
                  </p>
                  <div className="mt-3 pt-3 border-t border-[#E5E0D8] grid grid-cols-2 gap-4 text-sm">
                    <div>
                      <p className="text-xs text-[#66605A]">Số dư tiền</p>
                      <p className="font-mono tabular-nums font-medium text-[#181615]">
                        {formatCurrency(playerAccount.balance)} đ
                      </p>
                    </div>
                    <div>
                      <p className="text-xs text-[#66605A]">Điểm hoạt động</p>
                      <p className="font-mono tabular-nums font-medium text-[#181615]">
                        {formatCurrency(playerAccount.points)} điểm
                      </p>
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    logoutPlayer();
                    closeAuthModal();
                  }}
                  className="w-full flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium border border-[#E5E0D8] text-[#181615] hover:bg-[#F9F7F4] transition-colors cursor-pointer"
                >
                  <LogOut className="w-4 h-4" />
                  Đăng xuất tài khoản người chơi
                </button>
              </div>
            ) : (
              <div>
                <p className="text-xs text-[#66605A] leading-relaxed mb-4">
                  Người chơi chỉ cần <strong className="font-medium text-[#181615]">tên đăng nhập và mật khẩu</strong>. Không yêu cầu Gmail, Facebook hay thông tin cá nhân thật.
                </p>

                <div className="flex gap-1 p-1 bg-[#F1EDE7] mb-5">
                  <button
                    type="button"
                    onClick={() => {
                      setMode('login');
                      setError('');
                    }}
                    className={`flex-1 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                      mode === 'login'
                        ? 'bg-white text-[#181615]'
                        : 'text-[#66605A] hover:text-[#181615]'
                    }`}
                  >
                    Đăng nhập
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setMode('register');
                      setError('');
                    }}
                    className={`flex-1 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                      mode === 'register'
                        ? 'bg-white text-[#181615]'
                        : 'text-[#66605A] hover:text-[#181615]'
                    }`}
                  >
                    Đăng ký mới
                  </button>
                </div>

                <form onSubmit={handlePlayerSubmit} className="space-y-4">
                  <div>
                    <label className="block text-xs font-medium text-[#181615] mb-1.5">
                      Tên đăng nhập
                    </label>
                    <input
                      type="text"
                      required
                      minLength={3}
                      maxLength={40}
                      value={username}
                      onChange={(e) => setUsername(e.target.value)}
                      placeholder="vd: ngoc_anh_rp"
                      className="w-full px-3 py-2 text-sm bg-white border border-[#E5E0D8] focus:outline-none focus:border-[#7C2332]"
                    />
                    <p className="mt-1 text-[11px] text-[#66605A]">
                      3–40 ký tự chữ không dấu, số hoặc dấu gạch dưới (_).
                    </p>
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-[#181615] mb-1.5">
                      Mật khẩu
                    </label>
                    <input
                      type="password"
                      required
                      minLength={6}
                      maxLength={128}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Tối thiểu 6 ký tự"
                      className="w-full px-3 py-2 text-sm bg-white border border-[#E5E0D8] focus:outline-none focus:border-[#7C2332]"
                    />
                  </div>

                  {mode === 'register' && (
                    <div>
                      <label className="block text-xs font-medium text-[#181615] mb-1.5">
                        Xác nhận mật khẩu
                      </label>
                      <input
                        type="password"
                        required
                        minLength={6}
                        maxLength={128}
                        value={confirmPassword}
                        onChange={(e) => setConfirmPassword(e.target.value)}
                        placeholder="Nhập lại mật khẩu"
                        className="w-full px-3 py-2 text-sm bg-white border border-[#E5E0D8] focus:outline-none focus:border-[#7C2332]"
                      />
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={loading}
                    className="w-full py-2.5 text-sm font-medium bg-[#7C2332] text-white hover:bg-[#631B27] disabled:opacity-60 transition-colors cursor-pointer"
                  >
                    {loading
                      ? 'Đang xử lý...'
                      : mode === 'register'
                        ? 'Tạo tài khoản'
                        : 'Đăng nhập'}
                  </button>
                </form>
              </div>
            )
          ) : (
            <div className="space-y-4">
              {isAdmin ? (
                <>
                  <div className="p-4 bg-[#F9F7F4] border border-[#E5E0D8]">
                    <p className="text-xs text-[#66605A] mb-1">Đã xác thực quyền quản trị</p>
                    <p className="text-sm font-semibold text-[#181615] font-mono break-all">
                      {firebaseUser?.email}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={async () => {
                      await signOutAdmin();
                      closeAuthModal();
                    }}
                    className="w-full flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium border border-[#E5E0D8] text-[#181615] hover:bg-[#F9F7F4] transition-colors cursor-pointer"
                  >
                    <LogOut className="w-4 h-4" />
                    Đăng xuất quyền quản trị
                  </button>
                </>
              ) : (
                <>
                  <div className="flex items-start gap-3 p-4 bg-[#F9F7F4] border border-[#E5E0D8]">
                    <Lock className="w-4 h-4 text-[#7C2332] shrink-0 mt-0.5" />
                    <p className="text-xs text-[#66605A] leading-relaxed">
                      Khu vực dành riêng cho Quản trị viên. Hệ thống chỉ chấp nhận đăng nhập Google bằng duy nhất địa chỉ{' '}
                      <span className="font-mono text-[#181615]">{ADMIN_EMAIL}</span>. Mọi Gmail khác đều bị từ chối truy cập.
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled={loading}
                    onClick={handleAdminSignIn}
                    className="w-full py-2.5 text-sm font-medium bg-[#181615] text-white hover:bg-[#2F2B28] disabled:opacity-60 transition-colors cursor-pointer"
                  >
                    {loading ? 'Đang xác thực...' : 'Đăng nhập Quản trị bằng Google'}
                  </button>
                </>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
