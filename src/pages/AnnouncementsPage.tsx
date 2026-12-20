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
import { Pin, Plus, Trash2 } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { ANNOUNCEMENT_CATEGORIES } from '../lib/constants';
import {
  db,
  formatDateTime,
  generateDocId,
  handleFirestoreError,
  OperationType,
} from '../lib/firebase';
import { EmptyState } from '../components/EmptyState';
import type { Announcement, AnnouncementCategory } from '../types';

export function AnnouncementsPage() {
  const { isAdmin } = useAuth();
  const [items, setItems] = useState<Announcement[]>([]);
  const [loading, setLoading] = useState(true);
  const [filterCat, setFilterCat] = useState<'all' | AnnouncementCategory>('all');
  const [showForm, setShowForm] = useState(false);

  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<AnnouncementCategory>('general');
  const [body, setBody] = useState('');
  const [pinned, setPinned] = useState(false);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState('');

  useEffect(() => {
    const q = query(
      collection(db, 'announcements'),
      orderBy('createdAt', 'desc'),
      limit(60),
    );
    const unsub = onSnapshot(
      q,
      (snap) => {
        const list = snap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<Announcement, 'id'>),
        }));
        list.sort((a, b) => Number(b.pinned) - Number(a.pinned));
        setItems(list);
        setLoading(false);
      },
      (err) => {
        setLoading(false);
        handleFirestoreError(err, OperationType.LIST, 'announcements');
      },
    );
    return unsub;
  }, []);

  const handlePublish = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isAdmin) return;
    setSaving(true);
    setFeedback('');
    const id = generateDocId('ann');
    try {
      await setDoc(doc(db, 'announcements', id), {
        title: title.trim().slice(0, 200),
        category,
        body: body.trim().slice(0, 10000),
        pinned,
        createdAt: serverTimestamp(),
      });
      setTitle('');
      setBody('');
      setPinned(false);
      setShowForm(false);
      setFeedback('Đã đăng thông báo chính thức.');
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `announcements/${id}`);
    } finally {
      setSaving(false);
    }
  };

  const togglePin = async (item: Announcement) => {
    if (!isAdmin) return;
    try {
      await updateDoc(doc(db, 'announcements', item.id), {
        pinned: !item.pinned,
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `announcements/${item.id}`);
    }
  };

  const removeItem = async (item: Announcement) => {
    if (!isAdmin) return;
    try {
      await deleteDoc(doc(db, 'announcements', item.id));
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `announcements/${item.id}`);
    }
  };

  const visible =
    filterCat === 'all' ? items : items.filter((item) => item.category === filterCat);

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#E5E0D8] pb-6">
        <div>
          <h1 className="font-display text-3xl font-semibold text-[#181615]">
            Thông báo chính thức
          </h1>
          <p className="text-sm text-[#66605A] mt-1.5">
            Chỉ duy nhất Quản trị viên có quyền phát hành, ghim hoặc gỡ thông báo trên hệ thống.
          </p>
        </div>
        {isAdmin && (
          <button
            type="button"
            onClick={() => setShowForm((v) => !v)}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium bg-[#7C2332] text-white hover:bg-[#631B27] transition-colors cursor-pointer whitespace-nowrap"
          >
            <Plus className="w-4 h-4" />
            {showForm ? 'Đóng khung soạn' : 'Đăng thông báo'}
          </button>
        )}
      </div>

      {feedback && (
        <div className="px-4 py-3 bg-white border border-[#E5E0D8] text-sm text-[#181615]">
          {feedback}
        </div>
      )}

      {isAdmin && showForm && (
        <form
          onSubmit={handlePublish}
          className="bg-white border border-[#E5E0D8] p-6 space-y-4"
        >
          <h2 className="font-display text-xl font-semibold text-[#181615]">
            Soạn thông báo mới
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="md:col-span-2">
              <label className="block text-xs font-medium text-[#181615] mb-1.5">
                Tiêu đề
              </label>
              <input
                type="text"
                required
                maxLength={200}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Nhập tiêu đề thông báo"
                className="w-full px-3 py-2 text-sm border border-[#E5E0D8] bg-white focus:outline-none focus:border-[#7C2332]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#181615] mb-1.5">
                Phân mục
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as AnnouncementCategory)}
                className="w-full px-3 py-2 text-sm border border-[#E5E0D8] bg-white focus:outline-none focus:border-[#7C2332]"
              >
                {Object.entries(ANNOUNCEMENT_CATEGORIES).map(([k, v]) => (
                  <option key={k} value={k}>
                    {v}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#181615] mb-1.5">
              Nội dung thông báo
            </label>
            <textarea
              required
              rows={6}
              maxLength={10000}
              value={body}
              onChange={(e) => setBody(e.target.value)}
              placeholder="Soạn thảo nội dung chi tiết..."
              className="w-full px-3 py-2 text-sm border border-[#E5E0D8] bg-white focus:outline-none focus:border-[#7C2332] leading-relaxed"
            />
          </div>

          <label className="inline-flex items-center gap-2 text-sm text-[#443F3A] cursor-pointer">
            <input
              type="checkbox"
              checked={pinned}
              onChange={(e) => setPinned(e.target.checked)}
              className="accent-[#7C2332]"
            />
            Ghim thông báo lên đầu trang
          </label>

          <div className="flex justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="px-4 py-2 text-sm border border-[#E5E0D8] text-[#181615] hover:bg-[#F9F7F4] cursor-pointer"
            >
              Hủy
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2 text-sm font-medium bg-[#7C2332] text-white hover:bg-[#631B27] disabled:opacity-60 cursor-pointer"
            >
              {saving ? 'Đang đăng...' : 'Phát hành'}
            </button>
          </div>
        </form>
      )}

      <div className="flex flex-wrap gap-1 p-1 bg-[#F1EDE7] w-fit max-w-full">
        <button
          type="button"
          onClick={() => setFilterCat('all')}
          className={`px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
            filterCat === 'all' ? 'bg-white text-[#181615]' : 'text-[#66605A] hover:text-[#181615]'
          }`}
        >
          Tất cả
        </button>
        {(Object.entries(ANNOUNCEMENT_CATEGORIES) as [AnnouncementCategory, string][]).map(
          ([k, label]) => (
            <button
              key={k}
              type="button"
              onClick={() => setFilterCat(k)}
              className={`px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                filterCat === k ? 'bg-white text-[#181615]' : 'text-[#66605A] hover:text-[#181615]'
              }`}
            >
              {label}
            </button>
          ),
        )}
      </div>

      {loading ? (
        <div className="h-36 bg-white border border-[#E5E0D8] animate-pulse" />
      ) : visible.length === 0 ? (
        <EmptyState
          title="Chưa có thông báo nào"
          description="Mục thông báo hiện đang trống. Khi Quản trị viên phát hành quy chế, sự kiện hoặc tin cập nhật, nội dung sẽ hiển thị tại đây."
        />
      ) : (
        <div className="space-y-4">
          {visible.map((item) => (
            <article key={item.id} className="bg-white border border-[#E5E0D8] p-6">
              <div className="flex flex-wrap items-start justify-between gap-4 mb-3">
                <div>
                  <div className="flex flex-wrap items-center gap-2 text-xs text-[#66605A] mb-2">
                    {item.pinned && (
                      <>
                        <span className="text-[#7C2332] font-medium">Đã ghim</span>
                        <span aria-hidden="true">·</span>
                      </>
                    )}
                    <span>{ANNOUNCEMENT_CATEGORIES[item.category]}</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono tabular-nums">
                      {formatDateTime(item.createdAt)}
                    </span>
                  </div>
                  <h2 className="font-display text-xl font-semibold text-[#181615]">
                    {item.title}
                  </h2>
                </div>
                {isAdmin && (
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => togglePin(item)}
                      className="p-2 border border-[#E5E0D8] text-[#66605A] hover:text-[#181615] cursor-pointer"
                      aria-label="Ghim thông báo"
                    >
                      <Pin className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => removeItem(item)}
                      className="p-2 border border-[#E5E0D8] text-[#66605A] hover:text-[#7C2332] cursor-pointer"
                      aria-label="Xoá thông báo"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                )}
              </div>
              <p className="text-[15px] text-[#35312D] leading-relaxed whitespace-pre-line">
                {item.body}
              </p>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
