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
import { MessageSquare, Plus, Trash2 } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { DOSSIER_LABELS, MISSION_CATEGORIES } from '../lib/constants';
import {
  db,
  formatDateTime,
  generateDocId,
  handleFirestoreError,
  OperationType,
} from '../lib/firebase';
import { EmptyState } from '../components/EmptyState';
import type { Dossier, Mission, MissionCategory, MissionComment } from '../types';

export function MissionsPage() {
  const { isAdmin } = useAuth();
  const [missions, setMissions] = useState<Mission[]>([]);
  const [approvedDossiers, setApprovedDossiers] = useState<Dossier[]>([]);
  const [commentsByMission, setCommentsByMission] = useState<Record<string, MissionComment[]>>({});
  const [loading, setLoading] = useState(true);
  const [catFilter, setCatFilter] = useState<'all' | MissionCategory>('all');
  const [showForm, setShowForm] = useState(false);

  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<MissionCategory>('artist');
  const [reward, setReward] = useState('');
  const [deadline, setDeadline] = useState('');
  const [description, setDescription] = useState('');
  const [saving, setSaving] = useState(false);

  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [selectedDossierId, setSelectedDossierId] = useState('');
  const [commentNote, setCommentNote] = useState('');
  const [commentError, setCommentError] = useState('');

  useEffect(() => {
    const q = query(collection(db, 'missions'), orderBy('createdAt', 'desc'), limit(60));
    const unsub = onSnapshot(
      q,
      (snap) => {
        setMissions(snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Mission, 'id'>) })));
        setLoading(false);
      },
      (err) => {
        setLoading(false);
        handleFirestoreError(err, OperationType.LIST, 'missions');
      },
    );
    return unsub;
  }, []);

  useEffect(() => {
    const q = query(collection(db, 'dossiers'), orderBy('createdAt', 'desc'), limit(100));
    const unsub = onSnapshot(
      q,
      (snap) => {
        const approved = snap.docs
          .map((d) => ({ id: d.id, ...(d.data() as Omit<Dossier, 'id'>) }))
          .filter((d) => d.status === 'approved');
        setApprovedDossiers(approved);
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'dossiers'),
    );
    return unsub;
  }, []);

  useEffect(() => {
    if (!expandedId) return;
    const path = `missions/${expandedId}/comments`;
    const q = query(collection(db, path), orderBy('createdAt', 'asc'), limit(100));
    const unsub = onSnapshot(
      q,
      (snap) => {
        setCommentsByMission((prev) => ({
          ...prev,
          [expandedId]: snap.docs.map((d) => ({
            id: d.id,
            ...(d.data() as Omit<MissionComment, 'id'>),
          })),
        }));
      },
      (err) => handleFirestoreError(err, OperationType.LIST, path),
    );
    return unsub;
  }, [expandedId]);

  const handleCreateMission = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isAdmin) return;
    setSaving(true);
    const id = generateDocId('mis');
    try {
      await setDoc(doc(db, 'missions', id), {
        title: title.trim().slice(0, 200),
        category,
        reward: reward.trim().slice(0, 200),
        deadline: deadline.trim().slice(0, 100),
        description: description.trim().slice(0, 6000),
        status: 'open',
        createdAt: serverTimestamp(),
      });
      setTitle('');
      setReward('');
      setDeadline('');
      setDescription('');
      setShowForm(false);
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `missions/${id}`);
    } finally {
      setSaving(false);
    }
  };

  const handleClaim = async (e: React.FormEvent, missionId: string) => {
    e.preventDefault();
    setCommentError('');
    const chosen = approvedDossiers.find((d) => d.id === selectedDossierId);
    if (!chosen) {
      setCommentError('Chỉ OC đã được duyệt hồ sơ báo danh mới có thể bình luận nhận nhiệm vụ.');
      return;
    }
    const id = generateDocId('cmt');
    try {
      await setDoc(doc(db, 'missions', missionId, 'comments', id), {
        missionId,
        dossierId: chosen.id,
        ocName: chosen.displayName,
        ocType: chosen.type,
        note: commentNote.trim().slice(0, 1000) || 'Đăng ký nhận nhiệm vụ này.',
        createdAt: serverTimestamp(),
      });
      setCommentNote('');
    } catch (err) {
      setCommentError('Không thể gửi bình luận nhận nhiệm vụ.');
      handleFirestoreError(err, OperationType.CREATE, `missions/${missionId}/comments/${id}`);
    }
  };

  const toggleStatus = async (m: Mission) => {
    if (!isAdmin) return;
    try {
      await updateDoc(doc(db, 'missions', m.id), {
        status: m.status === 'open' ? 'closed' : 'open',
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `missions/${m.id}`);
    }
  };

  const deleteMission = async (m: Mission) => {
    if (!isAdmin) return;
    try {
      await deleteDoc(doc(db, 'missions', m.id));
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `missions/${m.id}`);
    }
  };

  const visible =
    catFilter === 'all' ? missions : missions.filter((m) => m.category === catFilter);

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#E5E0D8] pb-6">
        <div>
          <h1 className="font-display text-3xl font-semibold text-[#181615]">
            Bảng nhiệm vụ
          </h1>
          <p className="text-sm text-[#66605A] mt-1.5">
            Chỉ Quản trị viên có quyền đăng nhiệm vụ. Mọi OC đã được duyệt hồ sơ đều có thể bình luận nhận nhiệm vụ.
          </p>
        </div>
        {isAdmin && (
          <button
            type="button"
            onClick={() => setShowForm((v) => !v)}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium bg-[#7C2332] text-white hover:bg-[#631B27] cursor-pointer whitespace-nowrap"
          >
            <Plus className="w-4 h-4" />
            {showForm ? 'Đóng khung tạo' : 'Đăng nhiệm vụ'}
          </button>
        )}
      </div>

      {isAdmin && showForm && (
        <form
          onSubmit={handleCreateMission}
          className="bg-white border border-[#E5E0D8] p-6 space-y-4"
        >
          <h2 className="font-display text-xl font-semibold text-[#181615]">
            Đăng nhiệm vụ mới
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-[#181615] mb-1.5">
                Tiêu đề nhiệm vụ
              </label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-[#E5E0D8] focus:outline-none focus:border-[#7C2332]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#181615] mb-1.5">
                Phân loại
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as MissionCategory)}
                className="w-full px-3 py-2 text-sm border border-[#E5E0D8] bg-white focus:outline-none focus:border-[#7C2332]"
              >
                {Object.entries(MISSION_CATEGORIES).map(([k, v]) => (
                  <option key={k} value={k}>
                    {v}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-[#181615] mb-1.5">
                Phần thưởng / Quyền lợi
              </label>
              <input
                type="text"
                required
                value={reward}
                onChange={(e) => setReward(e.target.value)}
                placeholder="vd: 10.000.000 đ + 20 điểm"
                className="w-full px-3 py-2 text-sm border border-[#E5E0D8] focus:outline-none focus:border-[#7C2332]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#181615] mb-1.5">
                Thời hạn (nếu có)
              </label>
              <input
                type="text"
                value={deadline}
                onChange={(e) => setDeadline(e.target.value)}
                placeholder="vd: 30/12/2026"
                className="w-full px-3 py-2 text-sm border border-[#E5E0D8] focus:outline-none focus:border-[#7C2332]"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-medium text-[#181615] mb-1.5">
              Mô tả yêu cầu
            </label>
            <textarea
              rows={5}
              required
              value={description}
              onChange={(e) => setDescription(e.target.value)}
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
              {saving ? 'Đang đăng...' : 'Đăng nhiệm vụ'}
            </button>
          </div>
        </form>
      )}

      <div className="flex flex-wrap gap-1 p-1 bg-[#F1EDE7] w-fit max-w-full">
        <button
          type="button"
          onClick={() => setCatFilter('all')}
          className={`px-3 py-1.5 text-xs font-medium cursor-pointer whitespace-nowrap ${
            catFilter === 'all' ? 'bg-white text-[#181615]' : 'text-[#66605A] hover:text-[#181615]'
          }`}
        >
          Tất cả
        </button>
        {(Object.entries(MISSION_CATEGORIES) as [MissionCategory, string][]).map(([k, v]) => (
          <button
            key={k}
            type="button"
            onClick={() => setCatFilter(k)}
            className={`px-3 py-1.5 text-xs font-medium cursor-pointer whitespace-nowrap ${
              catFilter === k ? 'bg-white text-[#181615]' : 'text-[#66605A] hover:text-[#181615]'
            }`}
          >
            {v}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="h-36 bg-white border border-[#E5E0D8] animate-pulse" />
      ) : visible.length === 0 ? (
        <EmptyState
          title="Chưa có nhiệm vụ nào"
          description="Khi Quản trị viên đăng nhiệm vụ cá nhân, doanh nghiệp, nghệ sĩ hoặc sự kiện, danh sách sẽ xuất hiện tại đây."
        />
      ) : (
        <div className="space-y-4">
          {visible.map((m) => {
            const expanded = expandedId === m.id;
            const comments = commentsByMission[m.id] || [];
            return (
              <article key={m.id} className="bg-white border border-[#E5E0D8] p-6">
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div>
                    <div className="flex flex-wrap items-center gap-2 text-xs text-[#66605A] mb-1.5">
                      <span>{MISSION_CATEGORIES[m.category]}</span>
                      <span aria-hidden="true">·</span>
                      <span
                        className={
                          m.status === 'open'
                            ? 'text-[#14532D] font-medium'
                            : 'text-[#66605A] font-medium'
                        }
                      >
                        {m.status === 'open' ? 'Đang mở' : 'Đã đóng'}
                      </span>
                      {m.deadline && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span>Hạn: {m.deadline}</span>
                        </>
                      )}
                    </div>
                    <h2 className="font-display text-xl font-semibold text-[#181615]">
                      {m.title}
                    </h2>
                    <p className="text-xs font-medium text-[#8A683B] mt-1">
                      Phần thưởng: {m.reward}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setExpandedId(expanded ? null : m.id)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium border border-[#E5E0D8] text-[#181615] hover:bg-[#F9F7F4] cursor-pointer whitespace-nowrap"
                    >
                      <MessageSquare className="w-3.5 h-3.5" />
                      {expanded ? 'Ẩn bình luận' : 'Nhận nhiệm vụ / Bình luận'}
                    </button>
                    {isAdmin && (
                      <>
                        <button
                          type="button"
                          onClick={() => toggleStatus(m)}
                          className="px-3 py-1.5 text-xs border border-[#E5E0D8] text-[#443F3A] cursor-pointer whitespace-nowrap"
                        >
                          {m.status === 'open' ? 'Đóng' : 'Mở lại'}
                        </button>
                        <button
                          type="button"
                          onClick={() => deleteMission(m)}
                          className="p-1.5 border border-[#E5E0D8] text-[#66605A] hover:text-[#7C2332] cursor-pointer"
                          aria-label="Xoá nhiệm vụ"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </>
                    )}
                  </div>
                </div>

                <p className="mt-4 text-sm text-[#35312D] leading-relaxed whitespace-pre-line">
                  {m.description}
                </p>

                {expanded && (
                  <div className="mt-5 pt-5 border-t border-[#E5E0D8] space-y-4">
                    <h3 className="text-xs font-medium text-[#66605A]">
                      Danh sách OC đăng ký nhận nhiệm vụ ({comments.length})
                    </h3>
                    {comments.length === 0 ? (
                      <p className="text-xs text-[#66605A]">Chưa có OC nào bình luận nhận nhiệm vụ này.</p>
                    ) : (
                      <div className="space-y-2.5">
                        {comments.map((c) => (
                          <div key={c.id} className="p-3 bg-[#F9F7F4] border border-[#E5E0D8]">
                            <p className="text-xs font-medium text-[#181615]">
                              {c.ocName}{' '}
                              <span className="font-normal text-[#66605A]">
                                · {DOSSIER_LABELS[c.ocType]} · {formatDateTime(c.createdAt)}
                              </span>
                            </p>
                            <p className="text-sm text-[#35312D] mt-1">{c.note}</p>
                          </div>
                        ))}
                      </div>
                    )}

                    {m.status === 'open' && (
                      <form onSubmit={(e) => handleClaim(e, m.id)} className="space-y-3 pt-2">
                        {commentError && (
                          <p className="text-xs text-[#7C2332]">{commentError}</p>
                        )}
                        {approvedDossiers.length === 0 ? (
                          <p className="text-xs text-[#66605A]">
                            Hiện chưa có hồ sơ OC nào được duyệt để nhận nhiệm vụ.
                          </p>
                        ) : (
                          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                            <select
                              required
                              value={selectedDossierId}
                              onChange={(e) => setSelectedDossierId(e.target.value)}
                              className="px-3 py-2 text-sm border border-[#E5E0D8] bg-white focus:outline-none focus:border-[#7C2332]"
                            >
                              <option value="">-- Chọn OC đã duyệt --</option>
                              {approvedDossiers.map((d) => (
                                <option key={d.id} value={d.id}>
                                  {d.displayName} ({DOSSIER_LABELS[d.type]})
                                </option>
                              ))}
                            </select>
                            <input
                              type="text"
                              value={commentNote}
                              onChange={(e) => setCommentNote(e.target.value)}
                              placeholder="Lời nhắn đăng ký nhận nhiệm vụ..."
                              className="md:col-span-2 px-3 py-2 text-sm border border-[#E5E0D8] bg-white focus:outline-none focus:border-[#7C2332]"
                            />
                          </div>
                        )}
                        {approvedDossiers.length > 0 && (
                          <button
                            type="submit"
                            className="px-4 py-2 text-xs font-medium bg-[#7C2332] text-white hover:bg-[#631B27] cursor-pointer"
                          >
                            Gửi bình luận nhận nhiệm vụ
                          </button>
                        )}
                      </form>
                    )}
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
