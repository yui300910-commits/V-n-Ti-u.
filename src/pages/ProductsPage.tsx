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
import { Check, CheckCircle2, Copy, Plus, Trash2, XCircle } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { PRODUCT_CATEGORIES, PRODUCT_TEMPLATES } from '../lib/constants';
import {
  db,
  generateDocId,
  handleFirestoreError,
  OperationType,
  sanitizeUrl,
} from '../lib/firebase';
import { EmptyState } from '../components/EmptyState';
import { SafeImage } from '../components/SafeImage';
import type { Product, ProductCategory } from '../types';

export function ProductsPage() {
  const { isAdmin } = useAuth();
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [catFilter, setCatFilter] = useState<'all' | ProductCategory>('all');
  const [showForm, setShowForm] = useState(false);

  const [category, setCategory] = useState<ProductCategory>('music');
  const [title, setTitle] = useState('');
  const [creatorOc, setCreatorOc] = useState('');
  const [agency, setAgency] = useState('');
  const [releaseDate, setReleaseDate] = useState('');
  const [details, setDetails] = useState('');
  const [coverUrl, setCoverUrl] = useState('');
  const [linkUrl, setLinkUrl] = useState('');
  const [saving, setSaving] = useState(false);
  const [copied, setCopied] = useState(false);
  const [feedback, setFeedback] = useState('');

  useEffect(() => {
    const q = query(collection(db, 'products'), orderBy('createdAt', 'desc'), limit(100));
    const unsub = onSnapshot(
      q,
      (snap) => {
        setProducts(snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Product, 'id'>) })));
        setLoading(false);
      },
      (err) => {
        setLoading(false);
        handleFirestoreError(err, OperationType.LIST, 'products');
      },
    );
    return unsub;
  }, []);

  const copyTemplate = async () => {
    try {
      await navigator.clipboard.writeText(PRODUCT_TEMPLATES[category]);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // ignore
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setFeedback('');
    const id = generateDocId('prd');
    try {
      await setDoc(doc(db, 'products', id), {
        category,
        title: title.trim().slice(0, 200),
        creatorOc: creatorOc.trim().slice(0, 150),
        agency: agency.trim().slice(0, 150),
        releaseDate: releaseDate.trim().slice(0, 60),
        details: details.trim().slice(0, 6000),
        coverUrl: sanitizeUrl(coverUrl),
        linkUrl: sanitizeUrl(linkUrl),
        status: isAdmin ? 'published' : 'pending',
        createdAt: serverTimestamp(),
      });
      setTitle('');
      setCreatorOc('');
      setAgency('');
      setReleaseDate('');
      setDetails('');
      setCoverUrl('');
      setLinkUrl('');
      setShowForm(false);
      setFeedback(
        isAdmin
          ? 'Đã đăng tải sản phẩm chính thức.'
          : 'Đã gửi hồ sơ sản phẩm, chờ Quản trị viên xác nhận phát hành.',
      );
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `products/${id}`);
    } finally {
      setSaving(false);
    }
  };

  const handleStatus = async (item: Product, status: 'published' | 'rejected') => {
    if (!isAdmin) return;
    try {
      await updateDoc(doc(db, 'products', item.id), { status });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `products/${item.id}`);
    }
  };

  const handleDelete = async (item: Product) => {
    if (!isAdmin) return;
    try {
      await deleteDoc(doc(db, 'products', item.id));
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `products/${item.id}`);
    }
  };

  const visible = products.filter((p) => {
    if (!isAdmin && p.status !== 'published') return false;
    return catFilter === 'all' ? true : p.category === catFilter;
  });

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#E5E0D8] pb-6">
        <div>
          <h1 className="font-display text-3xl font-semibold text-[#181615]">
            Sản phẩm giải trí
          </h1>
          <p className="text-sm text-[#66605A] mt-1.5">
            Lưu trữ âm nhạc, phim, trailer âm nhạc/phim, show giải trí, sự kiện, tạp chí, thương hiệu và tuần san.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowForm((v) => !v)}
          className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium bg-[#7C2332] text-white hover:bg-[#631B27] cursor-pointer whitespace-nowrap"
        >
          <Plus className="w-4 h-4" />
          {showForm ? 'Đóng khung gửi' : 'Cập nhật sản phẩm'}
        </button>
      </div>

      {feedback && (
        <div className="px-4 py-3 bg-white border border-[#E5E0D8] text-sm text-[#181615]">
          {feedback}
        </div>
      )}

      {/* Template Viewer */}
      <div className="bg-white border border-[#E5E0D8] p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-display text-base font-semibold text-[#181615]">
            Mẫu bài đăng theo hạng mục
          </h2>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={copyTemplate}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs border border-[#E5E0D8] hover:bg-[#F9F7F4] cursor-pointer"
            >
              {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
              {copied ? 'Đã sao chép' : 'Sao chép mẫu'}
            </button>
            <button
              type="button"
              onClick={() => {
                setDetails(PRODUCT_TEMPLATES[category]);
                setShowForm(true);
              }}
              className="px-3 py-1.5 text-xs font-medium bg-[#181615] text-white cursor-pointer"
            >
              Điền theo mẫu này
            </button>
          </div>
        </div>
        <div className="flex flex-wrap gap-1 p-1 bg-[#F1EDE7]">
          {(Object.entries(PRODUCT_CATEGORIES) as [ProductCategory, string][]).map(([k, label]) => (
            <button
              key={k}
              type="button"
              onClick={() => setCategory(k)}
              className={`px-3 py-1.5 text-xs font-medium cursor-pointer whitespace-nowrap ${
                category === k ? 'bg-white text-[#181615]' : 'text-[#66605A] hover:text-[#181615]'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
        <pre className="p-3.5 bg-[#F9F7F4] border border-[#E5E0D8] text-xs font-sans text-[#35312D] leading-6 whitespace-pre-wrap">
          {PRODUCT_TEMPLATES[category]}
        </pre>
      </div>

      {showForm && (
        <form onSubmit={handleSubmit} className="bg-white border border-[#E5E0D8] p-6 space-y-4">
          <h2 className="font-display text-xl font-semibold text-[#181615]">
            Cập nhật sản phẩm mới
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value as ProductCategory)}
              className="px-3 py-2 text-sm border border-[#E5E0D8] bg-white focus:outline-none focus:border-[#7C2332]"
            >
              {Object.entries(PRODUCT_CATEGORIES).map(([k, v]) => (
                <option key={k} value={k}>
                  {v}
                </option>
              ))}
            </select>
            <input
              type="text"
              required
              placeholder="Tên sản phẩm / Chiến dịch"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="px-3 py-2 text-sm border border-[#E5E0D8] focus:outline-none focus:border-[#7C2332]"
            />
            <input
              type="text"
              required
              placeholder="Nghệ sĩ / OC thực hiện"
              value={creatorOc}
              onChange={(e) => setCreatorOc(e.target.value)}
              className="px-3 py-2 text-sm border border-[#E5E0D8] focus:outline-none focus:border-[#7C2332]"
            />
            <input
              type="text"
              required
              placeholder="Ngày phát hành (vd: 20/12/2026)"
              value={releaseDate}
              onChange={(e) => setReleaseDate(e.target.value)}
              className="px-3 py-2 text-sm border border-[#E5E0D8] focus:outline-none focus:border-[#7C2332]"
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <input
              type="text"
              placeholder="Công ty / Đơn vị phát hành"
              value={agency}
              onChange={(e) => setAgency(e.target.value)}
              className="px-3 py-2 text-sm border border-[#E5E0D8] focus:outline-none focus:border-[#7C2332]"
            />
            <input
              type="text"
              placeholder="Ảnh bìa / Poster (URL)"
              value={coverUrl}
              onChange={(e) => setCoverUrl(e.target.value)}
              className="px-3 py-2 text-sm border border-[#E5E0D8] focus:outline-none focus:border-[#7C2332]"
            />
            <input
              type="text"
              placeholder="Liên kết tham khảo (URL)"
              value={linkUrl}
              onChange={(e) => setLinkUrl(e.target.value)}
              className="px-3 py-2 text-sm border border-[#E5E0D8] focus:outline-none focus:border-[#7C2332]"
            />
          </div>
          <textarea
            rows={6}
            required
            placeholder="Nội dung chi tiết theo mẫu..."
            value={details}
            onChange={(e) => setDetails(e.target.value)}
            className="w-full px-3 py-2 text-sm border border-[#E5E0D8] focus:outline-none focus:border-[#7C2332]"
          />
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
              {saving ? 'Đang gửi...' : isAdmin ? 'Đăng tải ngay' : 'Gửi chờ duyệt'}
            </button>
          </div>
        </form>
      )}

      {/* Filter Bar */}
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
        {(Object.entries(PRODUCT_CATEGORIES) as [ProductCategory, string][]).map(([k, label]) => (
          <button
            key={k}
            type="button"
            onClick={() => setCatFilter(k)}
            className={`px-3 py-1.5 text-xs font-medium cursor-pointer whitespace-nowrap ${
              catFilter === k ? 'bg-white text-[#181615]' : 'text-[#66605A] hover:text-[#181615]'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="h-36 bg-white border border-[#E5E0D8] animate-pulse" />
      ) : visible.length === 0 ? (
        <EmptyState
          title="Chưa có sản phẩm nào"
          description="Kho âm nhạc, phim ảnh, trailer, show giải trí, tạp chí, thương hiệu và tuần san hiện đang trống."
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {visible.map((item) => (
            <article key={item.id} className="bg-white border border-[#E5E0D8] flex flex-col overflow-hidden">
              {item.coverUrl && (
                <div className="aspect-[16/9] border-b border-[#E5E0D8] overflow-hidden">
                  <SafeImage
                    src={item.coverUrl}
                    alt={item.title}
                    className="w-full h-full object-cover"
                  />
                </div>
              )}
              <div className="p-6 flex-1 flex flex-col">
                <div className="flex flex-wrap items-center gap-2 text-xs text-[#66605A] mb-2">
                  <span>{PRODUCT_CATEGORIES[item.category]}</span>
                  <span aria-hidden="true">·</span>
                  <span>{item.releaseDate}</span>
                  {isAdmin && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span
                        className={
                          item.status === 'published'
                            ? 'text-[#14532D] font-medium'
                            : item.status === 'rejected'
                              ? 'text-[#7C2332] font-medium'
                              : 'text-[#8A683B] font-medium'
                        }
                      >
                        {item.status === 'published'
                          ? 'Đã phát hành'
                          : item.status === 'rejected'
                            ? 'Từ chối'
                            : 'Chờ duyệt'}
                      </span>
                    </>
                  )}
                </div>
                <h3 className="font-display text-xl font-semibold text-[#181615] mb-1">
                  {item.title}
                </h3>
                <p className="text-xs text-[#66605A] mb-3">
                  {item.creatorOc}
                  {item.agency ? ` · ${item.agency}` : ''}
                </p>
                <p className="text-sm text-[#35312D] leading-relaxed whitespace-pre-line flex-1">
                  {item.details}
                </p>
                {item.linkUrl && (
                  <a
                    href={item.linkUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-block mt-3 text-xs font-medium text-[#7C2332] hover:underline"
                  >
                    Mở liên kết tham khảo
                  </a>
                )}
                {isAdmin && (
                  <div className="mt-4 pt-3 border-t border-[#E5E0D8] flex flex-wrap gap-2">
                    {item.status !== 'published' && (
                      <button
                        type="button"
                        onClick={() => handleStatus(item, 'published')}
                        className="inline-flex items-center gap-1 px-2.5 py-1 text-xs bg-[#14532D] text-white cursor-pointer"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        Phát hành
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
                      className="p-1.5 border border-[#E5E0D8] text-[#66605A] hover:text-[#7C2332] cursor-pointer"
                      aria-label="Xoá sản phẩm"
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
