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
  updateDoc,
  writeBatch,
} from 'firebase/firestore';
import { CheckCircle2, Plus, Trash2, XCircle } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { DOSSIER_LABELS, DOSSIER_NOTES } from '../lib/constants';
import {
  db,
  formatDateTime,
  generateDocId,
  handleFirestoreError,
  OperationType,
  sanitizeUrl,
} from '../lib/firebase';
import { EmptyState } from '../components/EmptyState';
import { SafeImage } from '../components/SafeImage';
import type { Dossier, DossierType, PageId, StatRequest } from '../types';

interface DossiersPageProps {
  initialStatRequestId?: string;
  onNavigate: (page: PageId) => void;
}

export function DossiersPage({ initialStatRequestId, onNavigate }: DossiersPageProps) {
  const { isAdmin, playerAccount, openAuthModal } = useAuth();
  const [activeTab, setActiveTab] = useState<'list' | 'submit'>('list');
  const [typeFilter, setTypeFilter] = useState<'all' | DossierType>('all');
  const [dossiers, setDossiers] = useState<Dossier[]>([]);
  const [availableStats, setAvailableStats] = useState<StatRequest[]>([]);
  const [loading, setLoading] = useState(true);

  const [formType, setFormType] = useState<DossierType>('artist');
  const [statRequestId, setStatRequestId] = useState(initialStatRequestId || '');
  const [avatarUrl, setAvatarUrl] = useState('');
  const [fields, setFields] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (initialStatRequestId) {
      setActiveTab('submit');
      setFormType('artist');
      setStatRequestId(initialStatRequestId);
    }
  }, [initialStatRequestId]);

  useEffect(() => {
    const q = query(collection(db, 'dossiers'), orderBy('createdAt', 'desc'), limit(100));
    const unsub = onSnapshot(
      q,
      (snap) => {
        setDossiers(
          snap.docs.map((d) => ({
            id: d.id,
            ...(d.data() as Omit<Dossier, 'id'>),
          })),
        );
        setLoading(false);
      },
      (err) => {
        setLoading(false);
        handleFirestoreError(err, OperationType.LIST, 'dossiers');
      },
    );
    return unsub;
  }, []);

  useEffect(() => {
    const q = query(collection(db, 'statRequests'), orderBy('createdAt', 'desc'), limit(80));
    const unsub = onSnapshot(
      q,
      (snap) => {
        const list = snap.docs
          .map((d) => ({ id: d.id, ...(d.data() as Omit<StatRequest, 'id'>) }))
          .filter((r) => r.status === 'rolled' && !r.dossierUsed);
        setAvailableStats(list);
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'statRequests'),
    );
    return unsub;
  }, []);

  const setField = (key: string, val: string) => {
    setFields((prev) => ({ ...prev, [key]: val }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setFeedback('');
    if (!playerAccount) {
      openAuthModal('player');
      return;
    }

    if (formType === 'artist' && !statRequestId) {
      setError('Bắt buộc phải quay chỉ số nghệ sĩ trước khi nộp hồ sơ báo danh nghệ sĩ.');
      return;
    }

    const displayName =
      formType === 'artist'
        ? (fields.stageName || fields.realName || '').trim()
        : formType === 'enterprise'
          ? (fields.companyName || '').trim()
          : (fields.fullName || '').trim();

    if (!displayName) {
      setError('Vui lòng nhập đầy đủ tên nghệ danh / doanh nghiệp / họ tên.');
      return;
    }

    setSaving(true);
    const id = generateDocId('dos');
    const safeFields: Record<string, string> = {};
    Object.entries(fields).forEach(([k, v]) => {
      safeFields[k] = v.trim().slice(0, 2000);
    });

    try {
      const batch = writeBatch(db);
      const payload: Record<string, unknown> = {
        type: formType,
        status: 'pending',
        ownerKey: playerAccount.usernameKey,
        displayName: displayName.slice(0, 150),
        fields: safeFields,
        avatarUrl: sanitizeUrl(avatarUrl),
        createdAt: serverTimestamp(),
      };
      if (formType === 'artist') {
        payload.statRequestId = statRequestId;
        batch.update(doc(db, 'statRequests', statRequestId), { dossierUsed: true });
      }
      batch.set(doc(db, 'dossiers', id), payload);
      await batch.commit();

      setFields({});
      setAvatarUrl('');
      setStatRequestId('');
      setActiveTab('list');
      setFeedback('Đã gửi hồ sơ báo danh. Không tự ý hoạt động khi chưa được Quản trị xác nhận.');
    } catch (err) {
      setError('Không thể gửi hồ sơ. Vui lòng kiểm tra mã chỉ số đã quay hoặc thử lại.');
      handleFirestoreError(err, OperationType.WRITE, `dossiers/${id}`);
    } finally {
      setSaving(false);
    }
  };

  const handleStatus = async (item: Dossier, status: 'approved' | 'rejected') => {
    if (!isAdmin) return;
    try {
      await updateDoc(doc(db, 'dossiers', item.id), {
        status,
        adminNote:
          status === 'approved'
            ? 'Hồ sơ đã được xác nhận báo danh.'
            : 'Hồ sơ chưa đạt yêu cầu, vui lòng kiểm tra lại quy định.',
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `dossiers/${item.id}`);
    }
  };

  const handleDelete = async (item: Dossier) => {
    if (!isAdmin) return;
    try {
      await deleteDoc(doc(db, 'dossiers', item.id));
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `dossiers/${item.id}`);
    }
  };

  const filteredDossiers = dossiers.filter((d) => {
    if (!isAdmin && d.status !== 'approved' && d.ownerKey !== playerAccount?.usernameKey) {
      return false;
    }
    return typeFilter === 'all' ? true : d.type === typeFilter;
  });

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#E5E0D8] pb-6">
        <div>
          <h1 className="font-display text-3xl font-semibold text-[#181615]">
            Hồ sơ báo danh
          </h1>
          <p className="text-sm text-[#66605A] mt-1.5">
            Kho hồ sơ hoàn toàn trống sẵn. Chỉ hiển thị dữ liệu OC công khai, bảo mật 100% thông tin thật.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setActiveTab((t) => (t === 'list' ? 'submit' : 'list'))}
          className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium bg-[#7C2332] text-white hover:bg-[#631B27] transition-colors cursor-pointer whitespace-nowrap"
        >
          <Plus className="w-4 h-4" />
          {activeTab === 'list' ? 'Nộp hồ sơ báo danh' : 'Quay lại kho hồ sơ'}
        </button>
      </div>

      {feedback && (
        <div className="px-4 py-3 bg-white border border-[#E5E0D8] text-sm text-[#181615]">
          {feedback}
        </div>
      )}

      {activeTab === 'submit' ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <form
            onSubmit={handleSubmit}
            className="lg:col-span-8 bg-white border border-[#E5E0D8] p-6 space-y-5"
          >
            <div className="flex flex-wrap gap-1 p-1 bg-[#F1EDE7]">
              {(['artist', 'enterprise', 'other'] as DossierType[]).map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => {
                    setFormType(t);
                    setError('');
                  }}
                  className={`flex-1 px-3 py-2 text-xs font-medium cursor-pointer whitespace-nowrap ${
                    formType === t
                      ? 'bg-white text-[#181615]'
                      : 'text-[#66605A] hover:text-[#181615]'
                  }`}
                >
                  {DOSSIER_LABELS[t]}
                </button>
              ))}
            </div>

            {!playerAccount && (
              <div className="p-3.5 bg-[#F9F7F4] border border-[#E5E0D8] flex flex-wrap items-center justify-between gap-3">
                <p className="text-xs text-[#66605A]">
                  Cần đăng nhập tài khoản người chơi trước khi gửi hồ sơ báo danh.
                </p>
                <button
                  type="button"
                  onClick={() => openAuthModal('player')}
                  className="px-3 py-1.5 text-xs font-medium bg-[#7C2332] text-white cursor-pointer"
                >
                  Đăng nhập / Đăng ký
                </button>
              </div>
            )}

            {error && (
              <div className="px-4 py-3 bg-[#7C2332]/8 border border-[#7C2332]/25 text-sm text-[#7C2332]">
                {error}
              </div>
            )}

            {formType === 'artist' && (
              <div className="space-y-4">
                <div className="p-4 bg-[#F9F7F4] border border-[#E5E0D8]">
                  <label className="block text-xs font-medium text-[#181615] mb-1.5">
                    Phiếu chỉ số đã quay (Bắt buộc trước khi báo danh Nghệ sĩ)
                  </label>
                  {availableStats.length === 0 ? (
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <p className="text-xs text-[#7C2332]">
                        Hiện chưa có phiếu chỉ số đã quay nào sẵn sàng.
                      </p>
                      <button
                        type="button"
                        onClick={() => onNavigate('stats')}
                        className="text-xs font-medium text-[#7C2332] underline cursor-pointer"
                      >
                        Đến trang Chỉ số nghệ sĩ
                      </button>
                    </div>
                  ) : (
                    <select
                      required
                      value={statRequestId}
                      onChange={(e) => setStatRequestId(e.target.value)}
                      className="w-full px-3 py-2 text-sm border border-[#E5E0D8] bg-white focus:outline-none focus:border-[#7C2332]"
                    >
                      <option value="">-- Chọn phiếu chỉ số đã quay --</option>
                      {availableStats.map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.ocName} — {s.role} (Hạng {s.tier}, {s.totalScore}/700)
                        </option>
                      ))}
                    </select>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <Field
                    label="Họ tên thật (nếu có)"
                    value={fields.realName || ''}
                    onChange={(v) => setField('realName', v)}
                  />
                  <Field
                    label="Nghệ danh chính thức"
                    required
                    value={fields.stageName || ''}
                    onChange={(v) => setField('stageName', v)}
                  />
                  <Field
                    label="Giới tính, tuổi tác"
                    required
                    value={fields.genderAge || ''}
                    onChange={(v) => setField('genderAge', v)}
                    placeholder="vd: Nữ, 22 tuổi"
                  />
                  <Field
                    label="Ngày xuất đạo"
                    required
                    value={fields.debutDate || ''}
                    onChange={(v) => setField('debutDate', v)}
                    placeholder="vd: 12/08/2026"
                  />
                  <Field
                    label="Công ty chủ quản (nếu có)"
                    value={fields.agency || ''}
                    onChange={(v) => setField('agency', v)}
                  />
                  <Field
                    label="Thành tích (nếu có)"
                    value={fields.achievements || ''}
                    onChange={(v) => setField('achievements', v)}
                  />
                </div>
                <TextArea
                  label="Tóm tắt kịch bản nhân vật"
                  required
                  value={fields.backstory || ''}
                  onChange={(v) => setField('backstory', v)}
                />
                <Field
                  label="Hình ảnh đại diện (URL — chỉ nhận nghệ sĩ Trung Quốc và Hàn Quốc)"
                  value={avatarUrl}
                  onChange={setAvatarUrl}
                  placeholder="https://..."
                />
              </div>
            )}

            {formType === 'enterprise' && (
              <div className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <Field
                    label="Tên doanh nghiệp"
                    required
                    value={fields.companyName || ''}
                    onChange={(v) => setField('companyName', v)}
                  />
                  <Field
                    label="Mô hình hoạt động (giải trí / truyền thông / studio / hãng phim / YXH, v.v.)"
                    required
                    value={fields.businessModel || ''}
                    onChange={(v) => setField('businessModel', v)}
                  />
                  <Field
                    label="Chủ quản"
                    required
                    value={fields.ownerOc || ''}
                    onChange={(v) => setField('ownerOc', v)}
                  />
                  <Field
                    label="Địa chỉ quận hoạt động"
                    required
                    value={fields.district || ''}
                    onChange={(v) => setField('district', v)}
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#181615] mb-1.5">
                    Quy mô khởi điểm (nhỏ / trung / lớn)
                  </label>
                  <select
                    value={fields.scale || 'Nhỏ'}
                    onChange={(e) => setField('scale', e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-[#E5E0D8] bg-white focus:outline-none focus:border-[#7C2332]"
                  >
                    <option value="Nhỏ">Nhỏ</option>
                    <option value="Trung">Trung</option>
                    <option value="Lớn">Lớn</option>
                  </select>
                </div>
                <TextArea
                  label="Tầm nhìn, sứ mệnh (ngắn gọn)"
                  required
                  value={fields.vision || ''}
                  onChange={(v) => setField('vision', v)}
                />
                <Field
                  label="Biểu trưng / Ảnh đại diện doanh nghiệp (URL, nếu có)"
                  value={avatarUrl}
                  onChange={setAvatarUrl}
                  placeholder="https://..."
                />
              </div>
            )}

            {formType === 'other' && (
              <div className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <Field
                    label="Họ tên"
                    required
                    value={fields.fullName || ''}
                    onChange={(v) => setField('fullName', v)}
                  />
                  <Field
                    label="Tuổi tác"
                    required
                    value={fields.age || ''}
                    onChange={(v) => setField('age', v)}
                  />
                  <Field
                    label="Giới tính"
                    required
                    value={fields.gender || ''}
                    onChange={(v) => setField('gender', v)}
                  />
                  <Field
                    label="Nghề nghiệp"
                    required
                    value={fields.profession || ''}
                    onChange={(v) => setField('profession', v)}
                  />
                </div>
                <Field
                  label="Công ty chủ quản (nếu có)"
                  value={fields.agency || ''}
                  onChange={(v) => setField('agency', v)}
                />
                <TextArea
                  label="Tóm tắt kịch bản nhân vật"
                  required
                  value={fields.backstory || ''}
                  onChange={(v) => setField('backstory', v)}
                />
                <Field
                  label="Hình ảnh đại diện (URL)"
                  value={avatarUrl}
                  onChange={setAvatarUrl}
                  placeholder="https://..."
                />
              </div>
            )}

            <div className="flex justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setActiveTab('list')}
                className="px-4 py-2 text-sm border border-[#E5E0D8] text-[#181615] hover:bg-[#F9F7F4] cursor-pointer"
              >
                Hủy
              </button>
              <button
                type="submit"
                disabled={saving}
                className="px-5 py-2 text-sm font-medium bg-[#7C2332] text-white hover:bg-[#631B27] disabled:opacity-60 cursor-pointer"
              >
                {saving ? 'Đang gửi...' : 'Nộp hồ sơ báo danh'}
              </button>
            </div>
          </form>

          <aside className="lg:col-span-4 bg-white border border-[#E5E0D8] p-6">
            <h2 className="font-display text-lg font-semibold text-[#181615] mb-3">
              LƯU Ý — {DOSSIER_LABELS[formType]}
            </h2>
            <ul className="space-y-3 text-sm text-[#443F3A] leading-relaxed list-disc pl-4">
              {DOSSIER_NOTES[formType].map((note, idx) => (
                <li key={idx}>{note}</li>
              ))}
            </ul>
          </aside>
        </div>
      ) : (
        <div className="space-y-5">
          <div className="flex flex-wrap gap-1 p-1 bg-[#F1EDE7] w-fit">
            <button
              type="button"
              onClick={() => setTypeFilter('all')}
              className={`px-3 py-1.5 text-xs font-medium cursor-pointer whitespace-nowrap ${
                typeFilter === 'all' ? 'bg-white text-[#181615]' : 'text-[#66605A] hover:text-[#181615]'
              }`}
            >
              Tất cả
            </button>
            {(['artist', 'enterprise', 'other'] as DossierType[]).map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setTypeFilter(t)}
                className={`px-3 py-1.5 text-xs font-medium cursor-pointer whitespace-nowrap ${
                  typeFilter === t ? 'bg-white text-[#181615]' : 'text-[#66605A] hover:text-[#181615]'
                }`}
              >
                {DOSSIER_LABELS[t]}
              </button>
            ))}
          </div>

          {loading ? (
            <div className="h-36 bg-white border border-[#E5E0D8] animate-pulse" />
          ) : filteredDossiers.length === 0 ? (
            <EmptyState
              title="Kho lưu trữ hiện đang trống"
              description="Chưa có hồ sơ nghệ sĩ, doanh nghiệp hay nghề nghiệp khác nào được duyệt. Hãy quay chỉ số trước nếu muốn báo danh nghệ sĩ."
              action={
                <button
                  type="button"
                  onClick={() => setActiveTab('submit')}
                  className="px-4 py-2 text-sm font-medium bg-[#7C2332] text-white hover:bg-[#631B27] cursor-pointer"
                >
                  Tạo hồ sơ đầu tiên
                </button>
              }
            />
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {filteredDossiers.map((item) => (
                <article
                  key={item.id}
                  className="bg-white border border-[#E5E0D8] p-5 flex gap-4"
                >
                  <SafeImage
                    src={item.avatarUrl}
                    alt={item.displayName}
                    className="w-20 h-24 object-cover shrink-0 border border-[#E5E0D8]"
                    fallbackLabel={item.displayName}
                  />
                  <div className="flex-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-[#66605A] mb-1">
                      <span>{DOSSIER_LABELS[item.type]}</span>
                      <span aria-hidden="true">·</span>
                      <span
                        className={
                          item.status === 'approved'
                            ? 'text-[#14532D] font-medium'
                            : item.status === 'rejected'
                              ? 'text-[#7C2332] font-medium'
                              : 'text-[#8A683B] font-medium'
                        }
                      >
                        {item.status === 'approved'
                          ? 'Đã duyệt'
                          : item.status === 'rejected'
                            ? 'Từ chối'
                            : 'Chờ duyệt'}
                      </span>
                    </div>
                    <h3 className="font-display text-xl font-semibold text-[#181615] truncate">
                      {item.displayName}
                    </h3>
                    <div className="mt-2 space-y-1 text-xs text-[#443F3A] leading-relaxed">
                      {Object.entries(item.fields)
                        .filter(([, v]) => Boolean(v))
                        .slice(0, 5)
                        .map(([k, v]) => (
                          <p key={k} className="line-clamp-2">
                            <span className="text-[#66605A]">{labelForField(k)}:</span> {v}
                          </p>
                        ))}
                    </div>
                    <p className="mt-2 text-[11px] font-mono text-[#66605A]">
                      {formatDateTime(item.createdAt)}
                      {item.statRequestId ? ` · Mã chỉ số: ${item.statRequestId}` : ''}
                    </p>
                    {isAdmin && (
                      <div className="mt-3 pt-3 border-t border-[#E5E0D8] flex flex-wrap gap-2">
                        {item.status !== 'approved' && (
                          <button
                            type="button"
                            onClick={() => handleStatus(item, 'approved')}
                            className="inline-flex items-center gap-1 px-2.5 py-1 text-xs bg-[#14532D] text-white cursor-pointer"
                          >
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            Duyệt
                          </button>
                        )}
                        {item.status !== 'rejected' && (
                          <button
                            type="button"
                            onClick={() => handleStatus(item, 'rejected')}
                            className="inline-flex items-center gap-1 px-2.5 py-1 text-xs border border-[#E5E0D8] text-[#7C2332] cursor-pointer"
                          >
                            <XCircle className="w-3.5 h-3.5" />
                            Từ chối
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => handleDelete(item)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 text-xs border border-[#E5E0D8] text-[#66605A] hover:text-[#7C2332] cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          Xoá
                        </button>
                      </div>
                    )}
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function Field({
  label,
  value,
  onChange,
  required,
  placeholder,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  required?: boolean;
  placeholder?: string;
}) {
  return (
    <div>
      <label className="block text-xs font-medium text-[#181615] mb-1.5">{label}</label>
      <input
        type="text"
        required={required}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="w-full px-3 py-2 text-sm border border-[#E5E0D8] bg-white focus:outline-none focus:border-[#7C2332]"
      />
    </div>
  );
}

function TextArea({
  label,
  value,
  onChange,
  required,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  required?: boolean;
}) {
  return (
    <div>
      <label className="block text-xs font-medium text-[#181615] mb-1.5">{label}</label>
      <textarea
        rows={4}
        required={required}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="w-full px-3 py-2 text-sm border border-[#E5E0D8] bg-white focus:outline-none focus:border-[#7C2332]"
      />
    </div>
  );
}

function labelForField(key: string): string {
  const map: Record<string, string> = {
    realName: 'Họ tên thật',
    stageName: 'Nghệ danh',
    genderAge: 'Giới tính / Tuổi',
    debutDate: 'Xuất đạo',
    agency: 'Công ty chủ quản',
    achievements: 'Thành tích',
    backstory: 'Kịch bản',
    companyName: 'Doanh nghiệp',
    businessModel: 'Mô hình',
    ownerOc: 'Chủ quản',
    district: 'Quận hoạt động',
    scale: 'Quy mô',
    vision: 'Tầm nhìn',
    fullName: 'Họ tên',
    age: 'Tuổi',
    gender: 'Giới tính',
    profession: 'Nghề nghiệp',
  };
  return map[key] || key;
}
