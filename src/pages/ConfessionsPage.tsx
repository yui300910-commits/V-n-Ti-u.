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
  where,
} from 'firebase/firestore';
import { Eye, EyeOff, Plus, Trash2, Waves } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { CONFESSION_TONES } from '../lib/constants';
import {
  db,
  formatDateTime,
  generateDocId,
  handleFirestoreError,
  OperationType,
} from '../lib/firebase';
import { EmptyState } from '../components/EmptyState';
import type { Confession, ConfessionTone, PageId } from '../types';

interface ConfessionsPageProps {
  onNavigate: (
    page: PageId,
    ctx?: { targetSource?: 'social' | 'confession' | 'product'; targetRef?: string },
  ) => void;
}

export function ConfessionsPage({ onNavigate }: ConfessionsPageProps) {
  const { isAdmin } = useAuth();
  const [items, setItems] = useState<Confession[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);

  const [tone, setTone] = useState<ConfessionTone>('rumor');
  const [targetName, setTargetName] = useState('');
  const [content, setContent] = useState('');
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState('');

  useEffect(() => {
    const q = isAdmin
      ? query(collection(db, 'confessions'), orderBy('createdAt', 'desc'), limit(100))
      : query(
          collection(db, 'confessions'),
          where('status', '==', 'visible'),
          limit(100),
        );
    const unsub = onSnapshot(
      q,
      (snap) => {
        const list = snap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<Confession, 'id'>),
        }));
        list.sort((a, b) => {
          const ta = a.createdAt?.toMillis?.() ?? 0;
          const tb = b.createdAt?.toMillis?.() ?? 0;
          return tb - ta;
        });
        setItems(list);
        setLoading(false);
      },
      (err) => {
        setLoading(false);
        handleFirestoreError(err, OperationType.LIST, 'confessions');
      },
    );
    return unsub;
  }, [isAdmin]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setFeedback('');
    const id = generateDocId('cfs');
    const code = `CFS-${Math.floor(1000 + Math.random() * 9000)}`;
    try {
      await setDoc(doc(db, 'confessions', id), {
        code,
        tone,
        targetName: targetName.trim().slice(0, 150),
        content: content.trim().slice(0, 4000),
        status: 'visible',
        waterArmyBoost: false,
        createdAt: serverTimestamp(),
      });
      setTargetName('');
      setContent('');
      setShowForm(false);
      setFeedback(`Đã gửi confession ẩn danh thành công (${code}). Danh tính của bạn không được lưu trữ.`);
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `confessions/${id}`);
    } finally {
      setSaving(false);
    }
  };

  const toggleVisibility = async (item: Confession) => {
    if (!isAdmin) return;
    try {
      await updateDoc(doc(db, 'confessions', item.id), {
        status: item.status === 'visible' ? 'hidden' : 'visible',
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `confessions/${item.id}`);
    }
  };

  const toggleBoost = async (item: Confession) => {
    if (!isAdmin) return;
    try {
      await updateDoc(doc(db, 'confessions', item.id), {
        waterArmyBoost: !item.waterArmyBoost,
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `confessions/${item.id}`);
    }
  };

  const removeItem = async (item: Confession) => {
    if (!isAdmin) return;
    try {
      await deleteDoc(doc(db, 'confessions', item.id));
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `confessions/${item.id}`);
    }
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#E5E0D8] pb-6">
        <div>
          <h1 className="font-display text-3xl font-semibold text-[#181615]">
            Confession ẩn danh
          </h1>
          <p className="text-sm text-[#66605A] mt-1.5">
            Ai cũng có thể đăng ẩn danh — hạ bệ, tâng bốc, tin đồn hay tâm sự. Không lưu trữ danh tính người gửi.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowForm((v) => !v)}
          className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium bg-[#7C2332] text-white hover:bg-[#631B27] cursor-pointer whitespace-nowrap"
        >
          <Plus className="w-4 h-4" />
          {showForm ? 'Đóng khung gửi' : 'Gửi confession'}
        </button>
      </div>

      {feedback && (
        <div className="px-4 py-3 bg-white border border-[#E5E0D8] text-sm text-[#181615]">
          {feedback}
        </div>
      )}

      {showForm && (
        <form onSubmit={handleSubmit} className="bg-white border border-[#E5E0D8] p-6 space-y-4">
          <h2 className="font-display text-xl font-semibold text-[#181615]">
            Gửi bài ẩn danh
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-[#181615] mb-1.5">
                Sắc thái bài viết
              </label>
              <select
                value={tone}
                onChange={(e) => setTone(e.target.value as ConfessionTone)}
                className="w-full px-3 py-2 text-sm border border-[#E5E0D8] bg-white focus:outline-none focus:border-[#7C2332]"
              >
                {Object.entries(CONFESSION_TONES).map(([k, v]) => (
                  <option key={k} value={k}>
                    {v}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-[#181615] mb-1.5">
                Nhắc đến (tuỳ chọn)
              </label>
              <input
                type="text"
                value={targetName}
                onChange={(e) => setTargetName(e.target.value)}
                placeholder="Nghệ sĩ / Công ty / Sự kiện"
                className="w-full px-3 py-2 text-sm border border-[#E5E0D8] focus:outline-none focus:border-[#7C2332]"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-medium text-[#181615] mb-1.5">
              Nội dung confession
            </label>
            <textarea
              rows={5}
              required
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder="Nội dung hoàn toàn ẩn danh..."
              className="w-full px-3 py-2 text-sm border border-[#E5E0D8] focus:outline-none focus:border-[#7C2332]"
            />
          </div>
          <div className="flex justify-end gap-3">
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="px-4 py-2 text-sm border border-[#E5E0D8] cursor-pointer"
            >
              Hủy
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2 text-sm font-medium bg-[#7C2332] text-white hover:bg-[#631B27] cursor-pointer"
            >
              {saving ? 'Đang gửi...' : 'Đăng ẩn danh'}
            </button>
          </div>
        </form>
      )}

      {loading ? (
        <div className="h-36 bg-white border border-[#E5E0D8] animate-pulse" />
      ) : items.length === 0 ? (
        <EmptyState
          title="Chưa có confession nào"
          description="Không gian ẩn danh hiện đang trống. Mọi lời khen, bóc phốt hay tin đồn showbiz sẽ xuất hiện tại đây."
        />
      ) : (
        <div className="space-y-4">
          {items.map((item) => (
            <article key={item.id} className="bg-white border border-[#E5E0D8] p-6">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#66605A] mb-3">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono font-medium text-[#181615]">{item.code}</span>
                  <span aria-hidden="true">·</span>
                  <span>{CONFESSION_TONES[item.tone]}</span>
                  {item.targetName && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span>Đối tượng: {item.targetName}</span>
                    </>
                  )}
                  {item.waterArmyBoost && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span className="text-[#8A683B] font-medium">Đang được đẩy sóng</span>
                    </>
                  )}
                  {item.status === 'hidden' && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span className="text-[#7C2332] font-medium">Đã ẩn</span>
                    </>
                  )}
                </div>
                <span className="font-mono tabular-nums">{formatDateTime(item.createdAt)}</span>
              </div>

              <p className="text-[15px] text-[#282522] leading-relaxed whitespace-pre-line">
                {item.content}
              </p>

              <div className="mt-4 pt-3 border-t border-[#E5E0D8] flex flex-wrap items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={() =>
                    onNavigate('water-army', {
                      targetSource: 'confession',
                      targetRef: `${item.code}${item.targetName ? ` — ${item.targetName}` : ''}`,
                    })
                  }
                  className="inline-flex items-center gap-1.5 text-xs text-[#7C2332] hover:underline cursor-pointer"
                >
                  <Waves className="w-3.5 h-3.5" />
                  Thuê thuỷ quân cho confession này
                </button>
                {isAdmin && (
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => toggleBoost(item)}
                      className="px-2.5 py-1 text-xs border border-[#E5E0D8] cursor-pointer"
                    >
                      {item.waterArmyBoost ? 'Gỡ đẩy sóng' : 'Đẩy sóng'}
                    </button>
                    <button
                      type="button"
                      onClick={() => toggleVisibility(item)}
                      className="p-1.5 border border-[#E5E0D8] text-[#66605A] cursor-pointer"
                      aria-label="Ẩn/hiện bài"
                    >
                      {item.status === 'visible' ? (
                        <EyeOff className="w-3.5 h-3.5" />
                      ) : (
                        <Eye className="w-3.5 h-3.5" />
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => removeItem(item)}
                      className="p-1.5 border border-[#E5E0D8] text-[#66605A] hover:text-[#7C2332] cursor-pointer"
                      aria-label="Xoá confession"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                )}
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
