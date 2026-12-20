import React, { useEffect, useState } from 'react';
import {
  collection,
  doc,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  updateDoc,
} from 'firebase/firestore';
import { ArrowRight } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import {
  ADMIN_EMAIL,
  db,
  formatCurrency,
  formatDateTime,
  handleFirestoreError,
  OperationType,
} from '../lib/firebase';
import { AdminLockBanner, EmptyState } from '../components/EmptyState';
import type { PageId, PlayerAccount } from '../types';

interface AdminPageProps {
  onNavigate: (page: PageId) => void;
}

export function AdminPage({ onNavigate }: AdminPageProps) {
  const { isAdmin } = useAuth();
  const [accounts, setAccounts] = useState<PlayerAccount[]>([]);
  const [pendingStats, setPendingStats] = useState(0);
  const [pendingDossiers, setPendingDossiers] = useState(0);
  const [pendingOrders, setPendingOrders] = useState(0);
  const [pendingProducts, setPendingProducts] = useState(0);
  const [editMap, setEditMap] = useState<Record<string, { balance: string; points: string }>>({});
  const [feedback, setFeedback] = useState('');

  useEffect(() => {
    if (!isAdmin) return;
    const u1 = onSnapshot(
      query(collection(db, 'playerAccounts'), limit(150)),
      (snap) => {
        const list = snap.docs.map((d) => d.data() as PlayerAccount);
        setAccounts(list);
        const map: Record<string, { balance: string; points: string }> = {};
        list.forEach((a) => {
          map[a.usernameKey] = {
            balance: String(a.balance),
            points: String(a.points),
          };
        });
        setEditMap(map);
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'playerAccounts'),
    );
    const u2 = onSnapshot(
      query(collection(db, 'statRequests'), limit(150)),
      (snap) => {
        setPendingStats(snap.docs.filter((d) => d.data().status === 'pending').length);
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'statRequests'),
    );
    const u3 = onSnapshot(
      query(collection(db, 'dossiers'), limit(150)),
      (snap) => {
        setPendingDossiers(snap.docs.filter((d) => d.data().status === 'pending').length);
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'dossiers'),
    );
    const u4 = onSnapshot(
      query(collection(db, 'waterArmyOrders'), limit(150)),
      (snap) => {
        setPendingOrders(snap.docs.filter((d) => d.data().status === 'pending').length);
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'waterArmyOrders'),
    );
    const u5 = onSnapshot(
      query(collection(db, 'products'), limit(150)),
      (snap) => {
        setPendingProducts(snap.docs.filter((d) => d.data().status === 'pending').length);
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'products'),
    );
    return () => {
      u1();
      u2();
      u3();
      u4();
      u5();
    };
  }, [isAdmin]);

  if (!isAdmin) {
    return (
      <AdminLockBanner
        title="Bảng điều khiển chỉ dành cho Quản trị viên"
        description={`Vui lòng đăng nhập Google bằng đúng địa chỉ ${ADMIN_EMAIL} để quản lý toàn bộ hệ thống.`}
      />
    );
  }

  const handleSaveAccount = async (acc: PlayerAccount) => {
    const edited = editMap[acc.usernameKey];
    if (!edited) return;
    const balance = Number(edited.balance);
    const points = Number(edited.points);
    if (Number.isNaN(balance) || Number.isNaN(points)) return;
    try {
      await updateDoc(doc(db, 'playerAccounts', acc.usernameKey), {
        balance,
        points,
        updatedAt: serverTimestamp(),
      });
      setFeedback(`Đã cập nhật số dư cho ${acc.displayUsername}.`);
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `playerAccounts/${acc.usernameKey}`);
    }
  };

  const toggleAccountStatus = async (acc: PlayerAccount) => {
    try {
      await updateDoc(doc(db, 'playerAccounts', acc.usernameKey), {
        status: acc.status === 'active' ? 'suspended' : 'active',
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `playerAccounts/${acc.usernameKey}`);
    }
  };

  const queueCards: { label: string; count: number; target: PageId }[] = [
    { label: 'Phiếu chờ quay chỉ số', count: pendingStats, target: 'stats' },
    { label: 'Hồ sơ chờ duyệt', count: pendingDossiers, target: 'dossiers' },
    { label: 'Đơn thuỷ quân chờ duyệt', count: pendingOrders, target: 'water-army' },
    { label: 'Sản phẩm chờ phát hành', count: pendingProducts, target: 'products' },
  ];

  return (
    <div className="space-y-8">
      <div className="border-b border-[#E5E0D8] pb-6">
        <p className="text-xs font-mono text-[#7C2332] mb-2">{ADMIN_EMAIL}</p>
        <h1 className="font-display text-3xl font-semibold text-[#181615]">
          Bảng điều khiển Quản trị
        </h1>
        <p className="text-sm text-[#66605A] mt-1.5">
          Theo dõi hàng chờ phê duyệt và điều chỉnh trực tiếp số dư tiền, điểm hoạt động của tài khoản người chơi.
        </p>
      </div>

      {feedback && (
        <div className="px-4 py-3 bg-white border border-[#E5E0D8] text-sm text-[#181615]">
          {feedback}
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {queueCards.map((c) => (
          <button
            key={c.target}
            type="button"
            onClick={() => onNavigate(c.target)}
            className="text-left bg-white border border-[#E5E0D8] p-5 hover:border-[#7C2332]/60 transition-colors cursor-pointer"
          >
            <p className="font-mono tabular-nums text-3xl font-semibold text-[#181615]">
              {c.count}
            </p>
            <p className="text-xs text-[#66605A] mt-1 mb-3">{c.label}</p>
            <span className="inline-flex items-center gap-1 text-xs font-medium text-[#7C2332]">
              Xử lý ngay
              <ArrowRight className="w-3.5 h-3.5" />
            </span>
          </button>
        ))}
      </div>

      <section className="space-y-4">
        <h2 className="font-display text-2xl font-semibold text-[#181615]">
          Tài khoản người chơi ({accounts.length})
        </h2>
        {accounts.length === 0 ? (
          <EmptyState
            title="Chưa có tài khoản người chơi nào"
            description="Khi người chơi đăng ký bằng tên đăng nhập và mật khẩu, danh sách quản lý ví tiền/điểm sẽ xuất hiện tại đây."
          />
        ) : (
          <div className="bg-white border border-[#E5E0D8] overflow-x-auto">
            <table className="w-full text-left border-collapse min-w-[720px]">
              <thead>
                <tr className="border-b border-[#E5E0D8] bg-[#F9F7F4] text-xs font-medium text-[#66605A]">
                  <th className="py-3 px-4">Tên đăng nhập</th>
                  <th className="py-3 px-4">Trạng thái</th>
                  <th className="py-3 px-4">Tiền (đ)</th>
                  <th className="py-3 px-4">Điểm</th>
                  <th className="py-3 px-4">Ngày tạo</th>
                  <th className="py-3 px-4 text-right">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5E0D8] text-sm">
                {accounts.map((acc) => {
                  const vals = editMap[acc.usernameKey] || {
                    balance: String(acc.balance),
                    points: String(acc.points),
                  };
                  return (
                    <tr key={acc.usernameKey}>
                      <td className="py-3 px-4">
                        <p className="font-medium text-[#181615]">{acc.displayUsername}</p>
                        <p className="text-[11px] font-mono text-[#66605A]">
                          {acc.usernameKey} · {formatCurrency(acc.balance)} đ
                        </p>
                      </td>
                      <td className="py-3 px-4 text-xs">
                        <span
                          className={
                            acc.status === 'active'
                              ? 'text-[#14532D] font-medium'
                              : 'text-[#7C2332] font-medium'
                          }
                        >
                          {acc.status === 'active' ? 'Hoạt động' : 'Tạm khoá'}
                        </span>
                      </td>
                      <td className="py-3 px-4">
                        <input
                          type="number"
                          value={vals.balance}
                          onChange={(e) =>
                            setEditMap((prev) => ({
                              ...prev,
                              [acc.usernameKey]: { ...vals, balance: e.target.value },
                            }))
                          }
                          className="w-36 px-2.5 py-1.5 text-xs font-mono tabular-nums border border-[#E5E0D8]"
                        />
                      </td>
                      <td className="py-3 px-4">
                        <input
                          type="number"
                          value={vals.points}
                          onChange={(e) =>
                            setEditMap((prev) => ({
                              ...prev,
                              [acc.usernameKey]: { ...vals, points: e.target.value },
                            }))
                          }
                          className="w-24 px-2.5 py-1.5 text-xs font-mono tabular-nums border border-[#E5E0D8]"
                        />
                      </td>
                      <td className="py-3 px-4 text-xs font-mono tabular-nums text-[#66605A]">
                        {formatDateTime(acc.createdAt)}
                      </td>
                      <td className="py-3 px-4 text-right space-x-2 whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => handleSaveAccount(acc)}
                          className="px-3 py-1.5 text-xs font-medium bg-[#181615] text-white cursor-pointer"
                        >
                          Lưu quỹ
                        </button>
                        <button
                          type="button"
                          onClick={() => toggleAccountStatus(acc)}
                          className="px-3 py-1.5 text-xs border border-[#E5E0D8] text-[#66605A] cursor-pointer"
                        >
                          {acc.status === 'active' ? 'Khoá' : 'Mở khoá'}
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
