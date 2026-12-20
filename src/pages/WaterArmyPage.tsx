import React, { useEffect, useState } from 'react';
import {
  collection,
  doc,
  getDoc,
  increment,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  writeBatch,
} from 'firebase/firestore';
import { CheckCircle2, Lock, Search, XCircle } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import {
  WATER_ARMY_DIRECTIONS,
  WATER_ARMY_PACKAGES,
  WATER_ARMY_SOURCES,
} from '../lib/constants';
import {
  db,
  formatCurrency,
  formatDateTime,
  generateDocId,
  handleFirestoreError,
  OperationType,
} from '../lib/firebase';
import { EmptyState } from '../components/EmptyState';
import type {
  OrderStatusNotice,
  PlayerAccount,
  WaterArmyDirection,
  WaterArmyOrder,
  WaterArmyTargetSource,
} from '../types';

interface WaterArmyPageProps {
  initialTargetSource?: WaterArmyTargetSource;
  initialTargetRef?: string;
}

export function WaterArmyPage({
  initialTargetSource,
  initialTargetRef,
}: WaterArmyPageProps) {
  const { isAdmin, playerAccount, openAuthModal } = useAuth();
  const [selectedPkgId, setSelectedPkgId] = useState(WATER_ARMY_PACKAGES[0].id);
  const [paymentMethod, setPaymentMethod] = useState<'balance' | 'points'>('balance');
  const [ocName, setOcName] = useState('');
  const [targetSource, setTargetSource] = useState<WaterArmyTargetSource>(
    initialTargetSource || 'social',
  );
  const [targetRef, setTargetRef] = useState(initialTargetRef || '');
  const [direction, setDirection] = useState<WaterArmyDirection>('boost');
  const [brief, setBrief] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [lastReceipt, setLastReceipt] = useState('');
  const [feedback, setFeedback] = useState('');
  const [error, setError] = useState('');

  // Receipt checker (single-doc lookup, zero list leak!)
  const [lookupCode, setLookupCode] = useState('');
  const [lookupResult, setLookupResult] = useState<OrderStatusNotice | null>(null);
  const [lookupMsg, setLookupMsg] = useState('');

  // Admin-only private orders list
  const [orders, setOrders] = useState<WaterArmyOrder[]>([]);
  const [loadingOrders, setLoadingOrders] = useState(false);
  const [rejectNotes, setRejectNotes] = useState<Record<string, string>>({});

  useEffect(() => {
    if (initialTargetSource) setTargetSource(initialTargetSource);
    if (initialTargetRef) setTargetRef(initialTargetRef);
  }, [initialTargetSource, initialTargetRef]);

  useEffect(() => {
    if (!isAdmin) {
      setOrders([]);
      return;
    }
    setLoadingOrders(true);
    const q = query(
      collection(db, 'waterArmyOrders'),
      orderBy('createdAt', 'desc'),
      limit(100),
    );
    const unsub = onSnapshot(
      q,
      (snap) => {
        setOrders(
          snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<WaterArmyOrder, 'id'>) })),
        );
        setLoadingOrders(false);
      },
      (err) => {
        setLoadingOrders(false);
        handleFirestoreError(err, OperationType.LIST, 'waterArmyOrders');
      },
    );
    return unsub;
  }, [isAdmin]);

  const selectedPkg =
    WATER_ARMY_PACKAGES.find((p) => p.id === selectedPkgId) || WATER_ARMY_PACKAGES[0];
  const price =
    paymentMethod === 'balance' ? selectedPkg.priceBalance : selectedPkg.pricePoints;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setFeedback('');
    if (!playerAccount) {
      openAuthModal('player');
      return;
    }
    setSubmitting(true);
    const orderId = generateDocId('wa');
    const receiptCode = generateDocId('TQ');
    try {
      const batch = writeBatch(db);
      batch.set(doc(db, 'waterArmyOrders', orderId), {
        receiptCode,
        playerUsernameKey: playerAccount.usernameKey,
        ocName: ocName.trim().slice(0, 150),
        packageId: selectedPkg.id,
        packageName: selectedPkg.name,
        paymentMethod,
        price,
        targetSource,
        targetRef: targetRef.trim().slice(0, 300),
        direction,
        brief: brief.trim().slice(0, 3000),
        status: 'pending',
        createdAt: serverTimestamp(),
      });
      batch.set(doc(db, 'orderStatuses', receiptCode), {
        receiptCode,
        status: 'pending',
        note: 'Đơn thuê thuỷ quân đang chờ Quản trị viên xem xét.',
        packageName: selectedPkg.name,
        updatedAt: serverTimestamp(),
      });
      await batch.commit();

      setLastReceipt(receiptCode);
      setLookupCode(receiptCode);
      setOcName('');
      setTargetRef('');
      setBrief('');
      setFeedback(
        `Đã gửi hồ sơ thuê thuỷ quân riêng tư. Lưu mã biên nhận để kiểm tra kết quả: ${receiptCode}`,
      );
    } catch (err) {
      setError('Không thể gửi đơn thuê thuỷ quân. Vui lòng thử lại.');
      handleFirestoreError(err, OperationType.WRITE, `waterArmyOrders/${orderId}`);
    } finally {
      setSubmitting(false);
    }
  };

  const handleLookup = async (e: React.FormEvent) => {
    e.preventDefault();
    setLookupResult(null);
    setLookupMsg('');
    const code = lookupCode.trim();
    if (!/^[a-zA-Z0-9_-]{4,64}$/.test(code)) {
      setLookupMsg('Mã biên nhận không hợp lệ.');
      return;
    }
    try {
      const snap = await getDoc(doc(db, 'orderStatuses', code));
      if (!snap.exists()) {
        setLookupMsg('Không tìm thấy đơn thuê với mã biên nhận này.');
        return;
      }
      setLookupResult(snap.data() as OrderStatusNotice);
    } catch (err) {
      setLookupMsg('Không thể tra cứu mã biên nhận.');
      handleFirestoreError(err, OperationType.GET, `orderStatuses/${code}`);
    }
  };

  const handleApproveOrder = async (order: WaterArmyOrder) => {
    if (!isAdmin) return;
    setError('');
    setFeedback('');
    try {
      const accSnap = await getDoc(doc(db, 'playerAccounts', order.playerUsernameKey));
      if (!accSnap.exists()) {
        setError(`Không tìm thấy tài khoản ${order.playerUsernameKey}.`);
        return;
      }
      const acc = accSnap.data() as PlayerAccount;
      const currentVal = order.paymentMethod === 'balance' ? acc.balance : acc.points;
      if (currentVal < order.price) {
        setError(
          `Tài khoản ${acc.displayUsername} không đủ ${
            order.paymentMethod === 'balance' ? 'tiền' : 'điểm'
          } (hiện có ${formatCurrency(currentVal)}, cần ${formatCurrency(order.price)}). Vui lòng nạp ở Bảng điều khiển hoặc từ chối đơn.`,
        );
        return;
      }

      const batch = writeBatch(db);
      const deductionField = order.paymentMethod === 'balance' ? 'balance' : 'points';
      batch.update(doc(db, 'playerAccounts', order.playerUsernameKey), {
        [deductionField]: increment(-order.price),
        updatedAt: serverTimestamp(),
      });
      batch.update(doc(db, 'waterArmyOrders', order.id), {
        status: 'approved',
        adminNote: `Đã duyệt và trừ trực tiếp ${formatCurrency(order.price)} ${
          order.paymentMethod === 'balance' ? 'đ' : 'điểm'
        }.`,
        reviewedAt: serverTimestamp(),
      });
      batch.update(doc(db, 'orderStatuses', order.receiptCode), {
        status: 'approved',
        note: `Đơn đã được Quản trị viên duyệt và trừ ${formatCurrency(order.price)} ${
          order.paymentMethod === 'balance' ? 'đ' : 'điểm'
        }.`,
        updatedAt: serverTimestamp(),
      });
      await batch.commit();
      setFeedback(`Đã duyệt đơn ${order.receiptCode} và trừ trực tiếp từ tài khoản ${acc.displayUsername}.`);
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `waterArmyOrders/${order.id}`);
    }
  };

  const handleRejectOrder = async (order: WaterArmyOrder) => {
    if (!isAdmin) return;
    setError('');
    setFeedback('');
    const reason =
      (rejectNotes[order.id] || '').trim() ||
      'Đơn thuê thuỷ quân của bạn không được chấp nhận.';
    try {
      const batch = writeBatch(db);
      batch.update(doc(db, 'waterArmyOrders', order.id), {
        status: 'rejected',
        adminNote: reason,
        reviewedAt: serverTimestamp(),
      });
      batch.update(doc(db, 'orderStatuses', order.receiptCode), {
        status: 'rejected',
        note: `Không được chấp nhận: ${reason}`,
        updatedAt: serverTimestamp(),
      });
      await batch.commit();
      setFeedback(`Đã từ chối đơn ${order.receiptCode} và gửi thông báo không được chấp nhận cho người chơi.`);
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `waterArmyOrders/${order.id}`);
    }
  };

  return (
    <div className="space-y-8">
      <div className="border-b border-[#E5E0D8] pb-6">
        <p className="text-xs font-medium text-[#7C2332] mb-2">
          Bảo mật tuyệt đối · Danh sách khách thuê chỉ Quản trị viên nắm giữ
        </p>
        <h1 className="font-display text-3xl font-semibold text-[#181615]">
          Dịch vụ thuê thuỷ quân
        </h1>
        <p className="text-sm text-[#66605A] mt-1.5 max-w-2xl leading-relaxed">
          Áp dụng cho Mạng xã hội OC, Confession ẩn danh và Sản phẩm giải trí. Nếu được duyệt, tiền hoặc điểm sẽ bị trừ trực tiếp từ tài khoản người chơi; nếu từ chối, hệ thống gửi thông báo không được chấp nhận.
        </p>
      </div>

      {feedback && (
        <div className="px-4 py-3 bg-white border border-[#E5E0D8] text-sm text-[#181615]">
          {feedback}
        </div>
      )}
      {error && (
        <div className="px-4 py-3 bg-[#7C2332]/8 border border-[#7C2332]/25 text-sm text-[#7C2332]">
          {error}
        </div>
      )}

      {/* Pricing Table */}
      <section className="space-y-4">
        <h2 className="font-display text-2xl font-semibold text-[#181615]">
          Bảng giá niêm yết
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {WATER_ARMY_PACKAGES.map((pkg) => {
            const active = selectedPkgId === pkg.id;
            return (
              <button
                key={pkg.id}
                type="button"
                onClick={() => setSelectedPkgId(pkg.id)}
                className={`text-left p-5 bg-white border transition-colors cursor-pointer flex flex-col justify-between ${
                  active ? 'border-[#7C2332]' : 'border-[#E5E0D8] hover:border-[#8A683B]/60'
                }`}
              >
                <div>
                  <p className="text-xs text-[#66605A] mb-1">{pkg.tier}</p>
                  <h3 className="font-display text-lg font-semibold text-[#181615]">
                    {pkg.name}
                  </h3>
                  <div className="mt-3 pt-3 border-t border-[#E5E0D8] space-y-1 font-mono tabular-nums text-xs">
                    <p className="text-[#181615] font-medium">
                      {formatCurrency(pkg.priceBalance)} đ
                    </p>
                    <p className="text-[#66605A]">
                      hoặc {formatCurrency(pkg.pricePoints)} điểm
                    </p>
                  </div>
                  <p className="mt-3 text-xs text-[#443F3A] leading-relaxed">{pkg.scope}</p>
                </div>
                <p className="mt-3 text-[11px] text-[#66605A]">{pkg.effect}</p>
              </button>
            );
          })}
        </div>
      </section>

      {/* Booking Form + Receipt Lookup */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <form
          onSubmit={handleSubmit}
          className="lg:col-span-8 bg-white border border-[#E5E0D8] p-6 space-y-4"
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="font-display text-xl font-semibold text-[#181615]">
              Hồ sơ thuê thuỷ quân
            </h2>
            <span className="font-mono tabular-nums text-sm font-medium text-[#7C2332]">
              {selectedPkg.name}: {formatCurrency(price)}{' '}
              {paymentMethod === 'balance' ? 'đ' : 'điểm'}
            </span>
          </div>

          {!playerAccount && (
            <div className="p-3.5 bg-[#F9F7F4] border border-[#E5E0D8] flex flex-wrap items-center justify-between gap-3">
              <p className="text-xs text-[#66605A]">
                Đăng nhập tài khoản người chơi để đối soát và trừ tiền/điểm khi đơn được duyệt.
              </p>
              <button
                type="button"
                onClick={() => openAuthModal('player')}
                className="px-3 py-1.5 text-xs font-medium bg-[#7C2332] text-white cursor-pointer"
              >
                Đăng nhập
              </button>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-[#181615] mb-1.5">
                Tên OC đứng đơn (bí mật)
              </label>
              <input
                type="text"
                required
                value={ocName}
                onChange={(e) => setOcName(e.target.value)}
                placeholder="Chỉ Quản trị viên nhìn thấy"
                className="w-full px-3 py-2 text-sm border border-[#E5E0D8] focus:outline-none focus:border-[#7C2332]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#181615] mb-1.5">
                Phương thức thanh toán
              </label>
              <select
                value={paymentMethod}
                onChange={(e) => setPaymentMethod(e.target.value as 'balance' | 'points')}
                className="w-full px-3 py-2 text-sm border border-[#E5E0D8] bg-white focus:outline-none focus:border-[#7C2332]"
              >
                <option value="balance">
                  Trừ tiền ({formatCurrency(selectedPkg.priceBalance)} đ)
                </option>
                <option value="points">
                  Trừ điểm ({formatCurrency(selectedPkg.pricePoints)} điểm)
                </option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-[#181615] mb-1.5">
                Kênh mục tiêu
              </label>
              <select
                value={targetSource}
                onChange={(e) => setTargetSource(e.target.value as WaterArmyTargetSource)}
                className="w-full px-3 py-2 text-sm border border-[#E5E0D8] bg-white focus:outline-none focus:border-[#7C2332]"
              >
                {Object.entries(WATER_ARMY_SOURCES).map(([k, v]) => (
                  <option key={k} value={k}>
                    {v}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-[#181615] mb-1.5">
                Định hướng dư luận
              </label>
              <select
                value={direction}
                onChange={(e) => setDirection(e.target.value as WaterArmyDirection)}
                className="w-full px-3 py-2 text-sm border border-[#E5E0D8] bg-white focus:outline-none focus:border-[#7C2332]"
              >
                {Object.entries(WATER_ARMY_DIRECTIONS).map(([k, v]) => (
                  <option key={k} value={k}>
                    {v}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#181615] mb-1.5">
              Mã bài viết / Đường dẫn mục tiêu
            </label>
            <input
              type="text"
              required
              value={targetRef}
              onChange={(e) => setTargetRef(e.target.value)}
              placeholder="vd: CFS-1024 hoặc MXH soc_xxxx"
              className="w-full px-3 py-2 text-sm border border-[#E5E0D8] focus:outline-none focus:border-[#7C2332]"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[#181615] mb-1.5">
              Yêu cầu chi tiết / Kịch bản bình luận
            </label>
            <textarea
              rows={4}
              required
              value={brief}
              onChange={(e) => setBrief(e.target.value)}
              placeholder="Mô tả giọng điệu, từ khoá cần đẩy hoặc nội dung cần bảo vệ..."
              className="w-full px-3 py-2 text-sm border border-[#E5E0D8] focus:outline-none focus:border-[#7C2332]"
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 pt-2">
            {lastReceipt ? (
              <p className="text-xs font-mono text-[#181615]">
                Mã biên nhận gần nhất: <strong>{lastReceipt}</strong>
              </p>
            ) : (
              <span className="text-xs text-[#66605A]">
                Hệ thống tự động tạo mã biên nhận bảo mật.
              </span>
            )}
            <button
              type="submit"
              disabled={submitting}
              className="px-5 py-2.5 text-sm font-medium bg-[#7C2332] text-white hover:bg-[#631B27] disabled:opacity-60 cursor-pointer"
            >
              {submitting ? 'Đang gửi...' : 'Gửi đơn thuê mật'}
            </button>
          </div>
        </form>

        <aside className="lg:col-span-4 bg-white border border-[#E5E0D8] p-6 space-y-4">
          <h2 className="font-display text-lg font-semibold text-[#181615]">
            Tra cứu trạng thái đơn
          </h2>
          <p className="text-xs text-[#66605A] leading-relaxed">
            Nhập đúng mã biên nhận của riêng bạn để xem Quản trị đã duyệt hay từ chối. Không ai có thể xem danh sách đơn của người khác.
          </p>
          <form onSubmit={handleLookup} className="space-y-3">
            <input
              type="text"
              required
              value={lookupCode}
              onChange={(e) => setLookupCode(e.target.value)}
              placeholder="vd: TQ_xxxx..."
              className="w-full px-3 py-2 text-sm font-mono border border-[#E5E0D8] focus:outline-none focus:border-[#7C2332]"
            />
            <button
              type="submit"
              className="w-full inline-flex items-center justify-center gap-2 py-2 text-xs font-medium bg-[#181615] text-white cursor-pointer"
            >
              <Search className="w-3.5 h-3.5" />
              Kiểm tra kết quả
            </button>
          </form>
          {lookupMsg && <p className="text-xs text-[#7C2332]">{lookupMsg}</p>}
          {lookupResult && (
            <div className="p-4 bg-[#F9F7F4] border border-[#E5E0D8] space-y-1.5 text-xs">
              <p className="font-mono text-[#66605A]">{lookupResult.receiptCode}</p>
              <p className="font-medium text-[#181615]">{lookupResult.packageName}</p>
              <p
                className={
                  lookupResult.status === 'approved'
                    ? 'text-[#14532D] font-semibold'
                    : lookupResult.status === 'rejected'
                      ? 'text-[#7C2332] font-semibold'
                      : 'text-[#8A683B] font-semibold'
                }
              >
                {lookupResult.status === 'approved'
                  ? 'Đã duyệt'
                  : lookupResult.status === 'rejected'
                    ? 'Không được chấp nhận'
                    : 'Đang chờ duyệt'}
              </p>
              <p className="text-[#443F3A] leading-relaxed">{lookupResult.note}</p>
            </div>
          )}
        </aside>
      </div>

      {/* Private Admin-Only Orders List */}
      <section className="space-y-4 pt-4 border-t border-[#E5E0D8]">
        <div className="flex items-center gap-2">
          <Lock className="w-4 h-4 text-[#7C2332]" />
          <h2 className="font-display text-2xl font-semibold text-[#181615]">
            Danh sách người thuê (Chỉ Quản trị viên)
          </h2>
        </div>

        {!isAdmin ? (
          <div className="bg-white border border-[#E5E0D8] p-6 text-sm text-[#66605A]">
            Danh sách hồ sơ thuê thuỷ quân được khoá bảo mật ở tầng cơ sở dữ liệu. Chỉ duy nhất Gmail Quản trị viên mới có thể truy cập, duyệt trừ tiền/điểm hoặc từ chối đơn.
          </div>
        ) : loadingOrders ? (
          <div className="h-32 bg-white border border-[#E5E0D8] animate-pulse" />
        ) : orders.length === 0 ? (
          <EmptyState
            title="Chưa có đơn thuê thuỷ quân nào"
            description="Khi người chơi gửi yêu cầu thuê thuỷ quân, toàn bộ danh sách riêng tư sẽ hiển thị tại đây."
          />
        ) : (
          <div className="space-y-4">
            {orders.map((order) => (
              <div key={order.id} className="bg-white border border-[#E5E0D8] p-5 space-y-3">
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div>
                    <div className="flex flex-wrap items-center gap-2 text-xs text-[#66605A] mb-1">
                      <span className="font-mono text-[#181615]">{order.receiptCode}</span>
                      <span aria-hidden="true">·</span>
                      <span>Tài khoản: {order.playerUsernameKey}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono tabular-nums">
                        {formatDateTime(order.createdAt)}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span
                        className={
                          order.status === 'approved'
                            ? 'text-[#14532D] font-medium'
                            : order.status === 'rejected'
                              ? 'text-[#7C2332] font-medium'
                              : 'text-[#8A683B] font-medium'
                        }
                      >
                        {order.status === 'approved'
                          ? 'Đã duyệt & trừ quỹ'
                          : order.status === 'rejected'
                            ? 'Đã từ chối'
                            : 'Chờ duyệt'}
                      </span>
                    </div>
                    <h3 className="font-display text-lg font-semibold text-[#181615]">
                      {order.ocName} — {order.packageName}
                    </h3>
                    <p className="text-xs text-[#443F3A] mt-0.5">
                      {WATER_ARMY_SOURCES[order.targetSource]}: {order.targetRef} ·{' '}
                      {WATER_ARMY_DIRECTIONS[order.direction]}
                    </p>
                  </div>
                  <p className="font-mono tabular-nums text-sm font-semibold text-[#7C2332]">
                    {formatCurrency(order.price)}{' '}
                    {order.paymentMethod === 'balance' ? 'đ' : 'điểm'}
                  </p>
                </div>

                <p className="text-sm text-[#35312D] leading-relaxed whitespace-pre-line bg-[#F9F7F4] border border-[#E5E0D8] p-3">
                  {order.brief}
                </p>

                {order.status === 'pending' ? (
                  <div className="flex flex-col sm:flex-row gap-3 pt-1">
                    <input
                      type="text"
                      placeholder="Lý do nếu từ chối (sẽ gửi thông báo cho người chơi)"
                      value={rejectNotes[order.id] || ''}
                      onChange={(e) =>
                        setRejectNotes((prev) => ({ ...prev, [order.id]: e.target.value }))
                      }
                      className="flex-1 px-3 py-2 text-xs border border-[#E5E0D8] focus:outline-none focus:border-[#7C2332]"
                    />
                    <div className="flex gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => handleApproveOrder(order)}
                        className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium bg-[#14532D] text-white cursor-pointer whitespace-nowrap"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        Duyệt & Trừ tiền/điểm
                      </button>
                      <button
                        type="button"
                        onClick={() => handleRejectOrder(order)}
                        className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium border border-[#7C2332] text-[#7C2332] cursor-pointer whitespace-nowrap"
                      >
                        <XCircle className="w-3.5 h-3.5" />
                        Từ chối
                      </button>
                    </div>
                  </div>
                ) : (
                  order.adminNote && (
                    <p className="text-xs text-[#66605A]">Ghi chú xử lý: {order.adminNote}</p>
                  )
                )}
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
