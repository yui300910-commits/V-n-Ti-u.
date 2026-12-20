import React, { useEffect, useState } from 'react';
import {
  collection,
  deleteDoc,
  doc,
  increment,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import { Check, Copy, Heart, Plus, Trash2, Waves } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { SOCIAL_POST_TYPES, SOCIAL_ROLES, SOCIAL_TEMPLATES } from '../lib/constants';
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
import type { PageId, SocialPost, SocialPostType, SocialRole } from '../types';

interface SocialPageProps {
  onNavigate: (
    page: PageId,
    ctx?: { targetSource?: 'social' | 'confession' | 'product'; targetRef?: string },
  ) => void;
}

export function SocialPage({ onNavigate }: SocialPageProps) {
  const { isAdmin } = useAuth();
  const [posts, setPosts] = useState<SocialPost[]>([]);
  const [loading, setLoading] = useState(true);
  const [showComposer, setShowComposer] = useState(false);

  const [ocName, setOcName] = useState('');
  const [ocHandle, setOcHandle] = useState('');
  const [ocRole, setOcRole] = useState<SocialRole>('artist');
  const [postType, setPostType] = useState<SocialPostType>('status');
  const [hashtags, setHashtags] = useState('');
  const [content, setContent] = useState('');
  const [mediaUrl, setMediaUrl] = useState('');
  const [saving, setSaving] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    const q = query(collection(db, 'socialPosts'), orderBy('createdAt', 'desc'), limit(80));
    const unsub = onSnapshot(
      q,
      (snap) => {
        setPosts(snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<SocialPost, 'id'>) })));
        setLoading(false);
      },
      (err) => {
        setLoading(false);
        handleFirestoreError(err, OperationType.LIST, 'socialPosts');
      },
    );
    return unsub;
  }, []);

  const applyTemplate = () => {
    setContent(SOCIAL_TEMPLATES[postType]);
  };

  const copyTemplate = async () => {
    try {
      await navigator.clipboard.writeText(SOCIAL_TEMPLATES[postType]);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // ignore clipboard restrictions
    }
  };

  const handlePublish = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    const id = generateDocId('soc');
    try {
      await setDoc(doc(db, 'socialPosts', id), {
        ocName: ocName.trim().slice(0, 150),
        ocHandle: ocHandle.trim().replace(/^@/, '').slice(0, 80),
        ocRole,
        postType,
        hashtags: hashtags.trim().slice(0, 300),
        content: content.trim().slice(0, 5000),
        mediaUrl: sanitizeUrl(mediaUrl),
        likes: 0,
        waterArmyBoost: false,
        createdAt: serverTimestamp(),
      });
      setOcName('');
      setOcHandle('');
      setHashtags('');
      setContent('');
      setMediaUrl('');
      setShowComposer(false);
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `socialPosts/${id}`);
    } finally {
      setSaving(false);
    }
  };

  const handleLike = async (post: SocialPost) => {
    try {
      await updateDoc(doc(db, 'socialPosts', post.id), { likes: increment(1) });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `socialPosts/${post.id}`);
    }
  };

  const handleToggleBoost = async (post: SocialPost) => {
    if (!isAdmin) return;
    try {
      await updateDoc(doc(db, 'socialPosts', post.id), {
        waterArmyBoost: !post.waterArmyBoost,
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `socialPosts/${post.id}`);
    }
  };

  const handleDelete = async (post: SocialPost) => {
    if (!isAdmin) return;
    try {
      await deleteDoc(doc(db, 'socialPosts', post.id));
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `socialPosts/${post.id}`);
    }
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#E5E0D8] pb-6">
        <div>
          <h1 className="font-display text-3xl font-semibold text-[#181615]">
            Mạng xã hội OC
          </h1>
          <p className="text-sm text-[#66605A] mt-1.5">
            Ẩn hoàn toàn thông tin thật của người chơi — chỉ hiển thị danh tính OC. Hỗ trợ mẫu bài đăng chuẩn và thuê thuỷ quân.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowComposer((v) => !v)}
          className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium bg-[#7C2332] text-white hover:bg-[#631B27] cursor-pointer whitespace-nowrap"
        >
          <Plus className="w-4 h-4" />
          {showComposer ? 'Đóng khung đăng' : 'Đăng bài OC'}
        </button>
      </div>

      {/* Post Templates Bar */}
      <div className="bg-white border border-[#E5E0D8] p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-display text-base font-semibold text-[#181615]">
            Mẫu bài đăng mạng xã hội
          </h2>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={copyTemplate}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs border border-[#E5E0D8] hover:bg-[#F9F7F4] cursor-pointer"
            >
              {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
              {copied ? 'Đã sao chép' : 'Sao chép'}
            </button>
            <button
              type="button"
              onClick={() => {
                applyTemplate();
                setShowComposer(true);
              }}
              className="px-3 py-1.5 text-xs font-medium bg-[#181615] text-white cursor-pointer"
            >
              Dùng mẫu này
            </button>
          </div>
        </div>
        <div className="flex flex-wrap gap-1 p-1 bg-[#F1EDE7] w-fit max-w-full">
          {(Object.entries(SOCIAL_POST_TYPES) as [SocialPostType, string][]).map(([k, label]) => (
            <button
              key={k}
              type="button"
              onClick={() => setPostType(k)}
              className={`px-3 py-1.5 text-xs font-medium cursor-pointer whitespace-nowrap ${
                postType === k ? 'bg-white text-[#181615]' : 'text-[#66605A] hover:text-[#181615]'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
        <pre className="p-3.5 bg-[#F9F7F4] border border-[#E5E0D8] text-xs font-sans text-[#35312D] leading-relaxed whitespace-pre-wrap">
          {SOCIAL_TEMPLATES[postType]}
        </pre>
      </div>

      {showComposer && (
        <form onSubmit={handlePublish} className="bg-white border border-[#E5E0D8] p-6 space-y-4">
          <h2 className="font-display text-xl font-semibold text-[#181615]">
            Đăng bài mới (Chỉ danh tính OC)
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <input
              type="text"
              required
              placeholder="Tên OC / Doanh nghiệp"
              value={ocName}
              onChange={(e) => setOcName(e.target.value)}
              className="px-3 py-2 text-sm border border-[#E5E0D8] focus:outline-none focus:border-[#7C2332]"
            />
            <input
              type="text"
              required
              placeholder="@handle_oc"
              value={ocHandle}
              onChange={(e) => setOcHandle(e.target.value)}
              className="px-3 py-2 text-sm border border-[#E5E0D8] focus:outline-none focus:border-[#7C2332]"
            />
            <select
              value={ocRole}
              onChange={(e) => setOcRole(e.target.value as SocialRole)}
              className="px-3 py-2 text-sm border border-[#E5E0D8] bg-white focus:outline-none focus:border-[#7C2332]"
            >
              {Object.entries(SOCIAL_ROLES).map(([k, v]) => (
                <option key={k} value={k}>
                  {v}
                </option>
              ))}
            </select>
            <select
              value={postType}
              onChange={(e) => setPostType(e.target.value as SocialPostType)}
              className="px-3 py-2 text-sm border border-[#E5E0D8] bg-white focus:outline-none focus:border-[#7C2332]"
            >
              {Object.entries(SOCIAL_POST_TYPES).map(([k, v]) => (
                <option key={k} value={k}>
                  {v}
                </option>
              ))}
            </select>
          </div>
          <textarea
            rows={5}
            required
            placeholder="Nội dung bài đăng trong thế giới showbiz..."
            value={content}
            onChange={(e) => setContent(e.target.value)}
            className="w-full px-3 py-2 text-sm border border-[#E5E0D8] focus:outline-none focus:border-[#7C2332]"
          />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <input
              type="text"
              placeholder="Hashtags (vd: #Showbiz #VanTieu)"
              value={hashtags}
              onChange={(e) => setHashtags(e.target.value)}
              className="px-3 py-2 text-sm border border-[#E5E0D8] focus:outline-none focus:border-[#7C2332]"
            />
            <input
              type="text"
              placeholder="Đường dẫn ảnh đính kèm (URL, tuỳ chọn)"
              value={mediaUrl}
              onChange={(e) => setMediaUrl(e.target.value)}
              className="px-3 py-2 text-sm border border-[#E5E0D8] focus:outline-none focus:border-[#7C2332]"
            />
          </div>
          <div className="flex justify-end gap-3">
            <button
              type="button"
              onClick={() => setShowComposer(false)}
              className="px-4 py-2 text-sm border border-[#E5E0D8] cursor-pointer"
            >
              Hủy
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2 text-sm font-medium bg-[#7C2332] text-white hover:bg-[#631B27] cursor-pointer"
            >
              {saving ? 'Đang đăng...' : 'Đăng bài'}
            </button>
          </div>
        </form>
      )}

      {loading ? (
        <div className="h-36 bg-white border border-[#E5E0D8] animate-pulse" />
      ) : posts.length === 0 ? (
        <EmptyState
          title="Bảng tin mạng xã hội đang trống"
          description="Chưa có bài đăng nào từ nghệ sĩ, doanh nghiệp hay cá nhân OC."
        />
      ) : (
        <div className="space-y-4">
          {posts.map((post) => (
            <article key={post.id} className="bg-white border border-[#E5E0D8] p-6">
              <div className="flex flex-wrap items-start justify-between gap-3 mb-3">
                <div>
                  <p className="text-sm font-semibold text-[#181615]">
                    {post.ocName}{' '}
                    <span className="font-mono font-normal text-xs text-[#66605A]">
                      @{post.ocHandle}
                    </span>
                  </p>
                  <p className="text-xs text-[#66605A] mt-0.5">
                    {SOCIAL_ROLES[post.ocRole]} · {SOCIAL_POST_TYPES[post.postType]} ·{' '}
                    <span className="font-mono tabular-nums">{formatDateTime(post.createdAt)}</span>
                    {post.waterArmyBoost && (
                      <span className="text-[#8A683B] font-medium"> · Đang được đẩy sóng</span>
                    )}
                  </p>
                </div>
                <span className="text-[11px] font-mono text-[#66605A]">Mã: {post.id}</span>
              </div>

              <p className="text-[15px] text-[#282522] leading-relaxed whitespace-pre-line">
                {post.content}
              </p>

              {post.hashtags && (
                <p className="mt-2 text-xs text-[#7C2332]">{post.hashtags}</p>
              )}

              {post.mediaUrl && (
                <div className="mt-4 max-w-xl border border-[#E5E0D8] overflow-hidden">
                  <SafeImage
                    src={post.mediaUrl}
                    alt={post.ocName}
                    className="w-full max-h-96 object-cover"
                  />
                </div>
              )}

              <div className="mt-4 pt-3 border-t border-[#E5E0D8] flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-4">
                  <button
                    type="button"
                    onClick={() => handleLike(post)}
                    className="inline-flex items-center gap-1.5 text-xs text-[#443F3A] hover:text-[#7C2332] cursor-pointer"
                  >
                    <Heart className="w-3.5 h-3.5" />
                    <span className="font-mono tabular-nums">{post.likes}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      onNavigate('water-army', {
                        targetSource: 'social',
                        targetRef: `MXH ${post.id} — @${post.ocHandle}`,
                      })
                    }
                    className="inline-flex items-center gap-1.5 text-xs text-[#7C2332] hover:underline cursor-pointer"
                  >
                    <Waves className="w-3.5 h-3.5" />
                    Thuê thuỷ quân cho bài này
                  </button>
                </div>

                {isAdmin && (
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => handleToggleBoost(post)}
                      className="px-2.5 py-1 text-xs border border-[#E5E0D8] cursor-pointer"
                    >
                      {post.waterArmyBoost ? 'Gỡ nhãn đẩy sóng' : 'Gắn nhãn đẩy sóng'}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(post)}
                      className="p-1.5 border border-[#E5E0D8] text-[#66605A] hover:text-[#7C2332] cursor-pointer"
                      aria-label="Xoá bài"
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
