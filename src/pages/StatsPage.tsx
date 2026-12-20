import React, { useEffect, useState } from 'react';
import {
  collection,
  deleteDoc,
  doc,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import { ArrowRight, Check, Copy, Dices, Trash2 } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import {
  generateRandomArtistStats,
  STAT_LABELS,
  STAT_REQUEST_TEMPLATE,
} from '../lib/constants';
import {
  db,
  formatDateTime,
  generateDocId,
  handleFirestoreError,
  OperationType,
} from '../lib/firebase';
import { EmptyState } from '../components/EmptyState';
import type { PageId, StatRequest } from '../types';

interface StatsPageProps {
  onNavigate: (page: PageId, ctx?: { statRequestId?: string }) => void;
}

export function StatsPage({ onNavigate }: StatsPageProps) {
  const { isAdmin, playerAccount, openAuthModal } = useAuth();
  const [requests, setRequests] = useState<StatRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<'all' | 'pending' | 'rolled'>('all');

  const [ocName, setOcName] = useState('');
  const [role, setRole] = useState('');
  const [agency, setAgency] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [copied, setCopied] = useState(false);
  const [feedback, setFeedback] = useState('');
  const [rollingId, setRollingId] = useState<string | null>(null);

  useEffect(() => {
    const q = query(
      collection(db, 'statRequests'),
      orderBy('createdAt', 'desc'),
      limit(80),
    );
    const unsub = onSnapshot(
      q,
      (snap) => {
        setRequests(
          snap.docs.map((d) => ({
            id: d.id,
            ...(d.data() as Omit<StatRequest, 'id'>),
          })),
        );
        setLoading(false);
      },
      (err) => {
        setLoading(false);
        handleFirestoreError(err, OperationType.LIST, 'statRequests');
      },
    );
    return unsub;
  }, []);

  const handleCopyTemplate = async () => {
    try {
      await navigator.clipboard.writeText(STAT_REQUEST_TEMPLATE);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      setFeedback('Không thể sao chép tự động, vui lòng bôi đen mẫu bên cạnh.');
    }
  };

  const handleSubmitRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback('');
    if (!playerAccount) {
      openAuthModal('player');
      return;
    }
    setSubmitting(true);
    const id = generateDocId('stat');
    try {
      await setDoc(doc(db, 'statRequests', id), {
        ocName: ocName.trim().slice(0, 120),
        role: role.trim().slice(0, 120),
        agency: agency.trim().slice(0, 150) || 'Tự do / Chưa trực thuộc',
        requesterKey: playerAccount.usernameKey,
        status: 'pending',
        dossierUsed: false,
        createdAt: serverTimestamp(),
      });
      setOcName('');
      setRole('');
      setAgency('');
      setFeedback('Đã gửi phiếu xin cấp chỉ số. Vui lòng chờ Quản trị viên quay ngẫu nhiên.');
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `statRequests/${id}`);
    } finally {
      setSubmitting(false);
    }
  };

  const handleRollStats = async (reqItem: StatRequest) => {
    if (!isAdmin) return;
    setRollingId(reqItem.id);
    setFeedback('');
    const result = generateRandomArtistStats();
    try {
      await new Promise((r) => setTimeout(r, 420));
      await updateDoc(doc(db, 'statRequests', reqItem.id), {
        status: 'rolled',
        stats: result.stats,
        totalScore: result.totalScore,
        tier: result.tier,
        rolledAt: serverTimestamp(),
      });
      setFeedback(`Đã quay chỉ số cho ${reqItem.ocName} — Xếp hạng ${result.tier} (${result.totalScore}/700).`);
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `statRequests/${reqItem.id}`);
    } finally {
      setRollingId(null);
    }
  };

  const handleReject = async (reqItem: StatRequest) => {
    if (!isAdmin) return;
    try {
      await updateDoc(doc(db, 'statRequests', reqItem.id), {
        status: 'rejected',
        adminNote: 'Phiếu không hợp lệ hoặc không thuộc diện nghệ sĩ.',
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `statRequests/${reqItem.id}`);
    }
  };

  const handleDelete = async (reqItem: StatRequest) => {
    if (!isAdmin) return;
    try {
      await deleteDoc(doc(db, 'statRequests', reqItem.id));
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `statRequests/${reqItem.id}`);
    }
  };

  const visible =
    filter === 'all' ? requests : requests.filter((r) => r.status === filter);

  return (
    <div className="space-y-8">
      <div className="border-b border-[#E5E0D8] pb-6">
        <p className="text-xs text-[#7C2332] font-medium mb-2">
          Chỉ dành riêng cho Nghệ sĩ · Bắt buộc trước khi báo danh
        </p>
        <h1 className="font-display text-3xl font-semibold text-[#181615]">
          Quay chỉ số nghệ sĩ
        </h1>
        <p className="text-sm text-[#66605A] mt-1.5 max-w-2xl leading-relaxed">
          Người chơi điền mẫu xin cấp chỉ số bên dưới. Duy nhất Quản trị viên hệ thống có quyền thực hiện lượt quay ngẫu nhiên 7 chỉ số nền tảng cho nghệ sĩ trước khi lập hồ sơ báo danh.
        </p>
      </div>

      {feedback && (
        <div className="px-4 py-3 bg-white border border-[#E5E0D8] text-sm text-[#181615]">
          {feedback}
        </div>
      )}

      {/* Template + Request Form */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        <div className="lg:col-span-5 bg-white border border-[#E5E0D8] p-6 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between gap-2 mb-4">
              <h2 className="font-display text-lg font-semibold text-[#181615]">
                Mẫu hồ sơ xin cấp chỉ số
              </h2>
              <button
                type="button"
                onClick={handleCopyTemplate}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium border border-[#E5E0D8] text-[#181615] hover:bg-[#F9F7F4] cursor-pointer whitespace-nowrap"
              >
                {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                {copied ? 'Đã sao chép' : 'Sao chép mẫu'}
              </button>
            </div>
            <pre className="p-4 bg-[#F9F7F4] border border-[#E5E0D8] text-sm font-sans text-[#181615] leading-7 whitespace-pre-wrap">
              {STAT_REQUEST_TEMPLATE}
            </pre>
          </div>
          <p className="text-xs text-[#66605A] leading-relaxed mt-4">
            Lưu ý: Chỉ số này <strong className="font-medium text-[#181615]">chỉ áp dụng cho vai trò nghệ sĩ</strong> (diễn viên, ca sĩ, idol, người mẫu...). Doanh nghiệp và nghề nghiệp khác không quay chỉ số.
          </p>
        </div>

        <form
          onSubmit={handleSubmitRequest}
          className="lg:col-span-7 bg-white border border-[#E5E0D8] p-6 space-y-4"
        >
          <h2 className="font-display text-lg font-semibold text-[#181615]">
            Gửi phiếu [XIN CẤP CHỈ SỐ]
          </h2>
          {!playerAccount && (
            <div className="p-3.5 bg-[#F9F7F4] border border-[#E5E0D8] flex flex-wrap items-center justify-between gap-3">
              <p className="text-xs text-[#66605A]">
                Vui lòng đăng nhập tài khoản người chơi để gắn phiếu chỉ số với hồ sơ báo danh của bạn.
              </p>
              <button
                type="button"
                onClick={() => openAuthModal('player')}
                className="px-3 py-1.5 text-xs font-medium bg-[#7C2332] text-white hover:bg-[#631B27] cursor-pointer whitespace-nowrap"
              >
                Đăng nhập / Đăng ký
              </button>
            </div>
          )}

          <div>
            <label className="block text-xs font-medium text-[#181615] mb-1.5">
              Tên OC
            </label>
            <input
              type="text"
              required
              maxLength={120}
              value={ocName}
              onChange={(e) => setOcName(e.target.value)}
              placeholder="Nhập tên nhân vật dự kiến"
              className="w-full px-3 py-2 text-sm border border-[#E5E0D8] bg-white focus:outline-none focus:border-[#7C2332]"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-[#181615] mb-1.5">
                Vai trò (Nghệ sĩ)
              </label>
              <input
                type="text"
                required
                maxLength={120}
                value={role}
                onChange={(e) => setRole(e.target.value)}
                placeholder="vd: Diễn viên / Ca sĩ solo / Idol"
                className="w-full px-3 py-2 text-sm border border-[#E5E0D8] bg-white focus:outline-none focus:border-[#7C2332]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#181615] mb-1.5">
                Công ty quản lý
              </label>
              <input
                type="text"
                maxLength={150}
                value={agency}
                onChange={(e) => setAgency(e.target.value)}
                placeholder="Để trống nếu là nghệ sĩ tự do"
                className="w-full px-3 py-2 text-sm border border-[#E5E0D8] bg-white focus:outline-none focus:border-[#7C2332]"
              />
            </div>
          </div>

          <div className="pt-2 flex items-center justify-between gap-4">
            <span className="text-xs text-[#66605A]">
              {isAdmin ? 'Bạn đang ở quyền Quản trị — có thể quay trực tiếp bên dưới.' : 'Lượt quay được thực hiện riêng bởi Quản trị viên.'}
            </span>
            <button
              type="submit"
              disabled={submitting}
              className="px-5 py-2.5 text-sm font-medium bg-[#7C2332] text-white hover:bg-[#631B27] disabled:opacity-60 transition-colors cursor-pointer whitespace-nowrap"
            >
              {submitting ? 'Đang gửi...' : 'Gửi phiếu xin cấp'}
            </button>
          </div>
        </form>
      </div>

      {/* Stat Roll Queue & Results */}
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <h2 className="font-display text-2xl font-semibold text-[#181615]">
            Danh sách phiếu & Kết quả chỉ số
          </h2>
          <div className="flex gap-1 p-1 bg-[#F1EDE7]">
            {(
              [
                ['all', 'Tất cả'],
                ['pending', 'Chờ quay'],
                ['rolled', 'Đã quay'],
              ] as const
            ).map(([k, label]) => (
              <button
                key={k}
                type="button"
                onClick={() => setFilter(k)}
                className={`px-3 py-1.5 text-xs font-medium cursor-pointer whitespace-nowrap ${
                  filter === k ? 'bg-white text-[#181615]' : 'text-[#66605A] hover:text-[#181615]'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        {loading ? (
          <div className="h-32 bg-white border border-[#E5E0D8] animate-pulse" />
        ) : visible.length === 0 ? (
          <EmptyState
            title="Chưa có phiếu chỉ số nào"
            description="Hiện chưa có yêu cầu xin cấp chỉ số nghệ sĩ nào được gửi lên."
          />
        ) : (
          <div className="space-y-4">
            {visible.map((item) => {
              const statusText =
                item.status === 'rolled'
                  ? item.dossierUsed
                    ? 'Đã dùng lập hồ sơ'
                    : 'Đã quay · Sẵn sàng báo danh'
                  : item.status === 'rejected'
                    ? 'Không được duyệt'
                    : 'Chờ Quản trị quay';

              return (
                <div key={item.id} className="bg-white border border-[#E5E0D8] p-6">
                  <div className="flex flex-wrap items-start justify-between gap-4">
                    <div>
                      <div className="flex flex-wrap items-center gap-2 text-xs text-[#66605A] mb-1.5">
                        <span className="font-mono">{item.id}</span>
                        <span aria-hidden="true">·</span>
                        <span
                          className={
                            item.status === 'rolled'
                              ? 'text-[#14532D] font-medium'
                              : item.status === 'rejected'
                                ? 'text-[#7C2332] font-medium'
                                : 'text-[#8A683B] font-medium'
                          }
                        >
                          {statusText}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono tabular-nums">
                          {formatDateTime(item.createdAt)}
                        </span>
                      </div>
                      <h3 className="font-display text-xl font-semibold text-[#181615]">
                        {item.ocName}
                      </h3>
                      <p className="text-sm text-[#66605A] mt-0.5">
                        Vai trò: {item.role} · Công ty: {item.agency}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      {isAdmin && item.status === 'pending' && (
                        <>
                          <button
                            type="button"
                            disabled={rollingId === item.id}
                            onClick={() => handleRollStats(item)}
                            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium bg-[#7C2332] text-white hover:bg-[#631B27] disabled:opacity-60 cursor-pointer whitespace-nowrap"
                          >
                            <Dices className="w-3.5 h-3.5" />
                            {rollingId === item.id ? 'Đang quay...' : 'Quay chỉ số ngẫu nhiên'}
                          </button>
                          <button
                            type="button"
                            onClick={() => handleReject(item)}
                            className="px-3 py-2 text-xs font-medium border border-[#E5E0D8] text-[#66605A] hover:text-[#7C2332] cursor-pointer whitespace-nowrap"
                          >
                            Từ chối
                          </button>
                        </>
                      )}
                      {isAdmin && item.status === 'rolled' && !item.dossierUsed && (
                        <button
                          type="button"
                          disabled={rollingId === item.id}
                          onClick={() => handleRollStats(item)}
                          className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium border border-[#E5E0D8] text-[#181615] hover:bg-[#F9F7F4] cursor-pointer whitespace-nowrap"
                        >
                          <Dices className="w-3.5 h-3.5" />
                          Quay lại
                        </button>
                      )}
                      {item.status === 'rolled' && !item.dossierUsed && (
                        <button
                          type="button"
                          onClick={() => onNavigate('dossiers', { statRequestId: item.id })}
                          className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium bg-[#181615] text-white hover:bg-[#2E2A27] cursor-pointer whitespace-nowrap"
                        >
                          Điền hồ sơ nghệ sĩ
                          <ArrowRight className="w-3.5 h-3.5" />
                        </button>
                      )}
                      {isAdmin && (
                        <button
                          type="button"
                          onClick={() => handleDelete(item)}
                          className="p-2 border border-[#E5E0D8] text-[#66605A] hover:text-[#7C2332] cursor-pointer"
                          aria-label="Xoá phiếu"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>

                  {item.status === 'rolled' && item.stats && (
                    <div className="mt-5 pt-5 border-t border-[#E5E0D8]">
                      <div className="flex flex-wrap items-baseline justify-between gap-4 mb-4">
                        <p className="text-xs text-[#66605A]">
                          Kết quả quay ngẫu nhiên (thang 40–100 mỗi mục)
                        </p>
                        <p className="font-mono tabular-nums text-sm text-[#181615]">
                          Tổng điểm: <strong>{item.totalScore}</strong>/700 · Hạng{' '}
                          <strong className="text-[#7C2332]">{item.tier}</strong>
                        </p>
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-x-6 gap-y-3">
                        {STAT_LABELS.map((stat) => {
                          const val = item.stats?.[stat.key] ?? 0;
                          return (
                            <div key={stat.key}>
                              <div className="flex items-center justify-between text-xs mb-1">
                                <span className="text-[#443F3A]">{stat.label}</span>
                                <span className="font-mono tabular-nums font-medium text-[#181615]">
                                  {val}
                                </span>
                              </div>
                              <div className="h-1.5 bg-[#F1EDE7] w-full">
                                <div
                                  className="h-full bg-[#7C2332]"
                                  style={{ width: `${Math.min(100, Math.max(0, val))}%` }}
                                />
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {item.adminNote && (
                    <p className="mt-3 text-xs text-[#7C2332]">{item.adminNote}</p>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
