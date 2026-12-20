import type {
  AnnouncementCategory,
  ArtistStats,
  ConfessionTone,
  DossierType,
  MissionCategory,
  ProductCategory,
  SocialPostType,
  SocialRole,
  WaterArmyDirection,
  WaterArmyTargetSource,
} from '../types';

export const ASSETS = {
  heroArchive: '/src/assets/images/hero_showbiz_archive_1797756713495.jpg',
  statOracle: '/src/assets/images/archive_stat_oracle_1797756714825.jpg',
  pressRoom: '/src/assets/images/archive_press_room_1797756716064.jpg',
  dossierHall: '/src/assets/images/archive_dossier_hall_1797756714614.jpg',
} as const;

export const STAT_LABELS: { key: keyof ArtistStats; label: string; desc: string }[] = [
  { key: 'nhanSac', label: 'Nhan sắc & Thần thái', desc: 'Độ hút ống kính, gương mặt thương hiệu và tạo hình' },
  { key: 'dienXuat', label: 'Diễn xuất', desc: 'Khả năng nhập vai, đài từ và chiều sâu cảm xúc' },
  { key: 'caHat', label: 'Thanh nhạc', desc: 'Chất giọng, kỹ thuật live và màu sắc âm nhạc' },
  { key: 'vuDao', label: 'Vũ đạo & Sân khấu', desc: 'Kỹ thuật biểu diễn, làm chủ ánh đèn và phong thái' },
  { key: 'tiengTam', label: 'Duyên khán giả', desc: 'Hào quang tự nhiên và mức độ ghi nhớ của công chúng' },
  { key: 'giaoTiep', label: 'Ứng xử & EQ', desc: 'Khả năng đối đáp phỏng vấn và xử lý khủng hoảng' },
  { key: 'mayMan', label: 'Vận khí tài nguyên', desc: 'Độ thuận lợi tiếp cận kịch bản, bìa tạp chí, hợp đồng' },
];

export function computeTier(total: number): string {
  const avg = total / STAT_LABELS.length;
  if (avg >= 86) return 'S';
  if (avg >= 74) return 'A';
  if (avg >= 62) return 'B';
  if (avg >= 50) return 'C';
  return 'D';
}

export function generateRandomArtistStats(): {
  stats: ArtistStats;
  totalScore: number;
  tier: string;
} {
  const roll = () => Math.floor(Math.random() * 61) + 40; // 40..100
  const stats: ArtistStats = {
    nhanSac: roll(),
    dienXuat: roll(),
    caHat: roll(),
    vuDao: roll(),
    tiengTam: roll(),
    giaoTiep: roll(),
    mayMan: roll(),
  };
  const totalScore = Object.values(stats).reduce((sum, v) => sum + v, 0);
  return { stats, totalScore, tier: computeTier(totalScore) };
}

export const ANNOUNCEMENT_CATEGORIES: Record<AnnouncementCategory, string> = {
  general: 'Thông báo chung',
  rules: 'Nội quy & Điều khoản',
  event: 'Sự kiện giới giải trí',
  finance: 'Tài chính · Thuế & Lương',
  update: 'Cập nhật hệ thống',
};

export const MISSION_CATEGORIES: Record<MissionCategory, string> = {
  personal: 'Nhiệm vụ Cá nhân',
  enterprise: 'Nhiệm vụ Doanh nghiệp',
  artist: 'Nhiệm vụ Nghệ sĩ',
  event: 'Nhiệm vụ Sự kiện',
  other: 'Nhiệm vụ Đặc biệt',
};

export const DOSSIER_LABELS: Record<DossierType, string> = {
  artist: 'I. Nghệ sĩ',
  enterprise: 'II. Doanh nghiệp',
  other: 'III. Nghề nghiệp khác',
};

export const DOSSIER_NOTES: Record<DossierType, string[]> = {
  artist: [
    'Không tự ý hoạt động khi chưa được xác nhận báo danh.',
    'Chỉ nhận hình ảnh đại diện là nghệ sĩ Trung Quốc và Hàn Quốc.',
    'Báo danh tại phần trả lời bình luận của chủ quản công ty (nếu là nghệ sĩ trực thuộc công ty).',
    'Không thay đổi nội dung hồ sơ đã duyệt nếu chưa có sự đồng ý của Quản trị.',
    'Tuân thủ đúng các điều khoản và luật.',
  ],
  enterprise: [
    'Không tự ý hoạt động khi chưa được xác nhận báo danh.',
    'Không thay đổi nội dung hồ sơ đã duyệt nếu chưa có sự đồng ý của Quản trị.',
    'Tuân thủ đúng các điều khoản và luật.',
  ],
  other: [
    'Không tự ý hoạt động khi chưa được xác nhận báo danh.',
    'Không thay đổi nội dung hồ sơ đã duyệt nếu chưa có sự đồng ý của Quản trị.',
    'Tuân thủ đúng các điều khoản và luật.',
  ],
};

export const SOCIAL_ROLES: Record<SocialRole, string> = {
  artist: 'Nghệ sĩ',
  enterprise: 'Doanh nghiệp',
  other: 'Cá nhân / Khác',
  media: 'Truyền thông / YXH',
};

export const SOCIAL_POST_TYPES: Record<SocialPostType, string> = {
  status: 'Cập nhật thường ngày',
  photo: 'Ảnh / Hậu trường',
  statement: 'Thông cáo chính thức',
  promotion: 'Quảng bá sản phẩm',
  trending: 'Chủ đề thảo luận',
};

export const SOCIAL_TEMPLATES: Record<SocialPostType, string> = {
  status: `[TÀI KHOẢN OC] @ten_oc\n[CHẾ ĐỘ] Công khai\n\nNội dung chia sẻ ngắn gọn...\n\n#VanTieu #Showbiz`,
  photo: `[TÀI KHOẢN OC] @ten_oc\n[ĐỊA ĐIỂM] Phim trường / Sự kiện\n[TRANG PHỤC / CONCEPT] Mô tả ngắn\n\nLời nhắn kèm ảnh...\n\n#HauTruong #OOTD`,
  statement: `[THÔNG CÁO CHÍNH THỨC]\nĐơn vị phát hành: Tên công ty / Phòng làm việc\nLiên quan đến: Tên nghệ sĩ / Sự việc\n\n1. Xác nhận thông tin:\n2. Hướng xử lý / Lịch trình tiếp theo:\n\nTrân trọng.`,
  promotion: `[QUẢNG BÁ SẢN PHẨM]\nTên dự án:\nVai trò:\nThời gian phát hành:\n\nLời kêu gọi khán giả đón xem / nghe thử...`,
  trending: `[THẢO LUẬN CỘNG ĐỒNG]\nTừ khoá hotsearch: #...\n\nQuan điểm hoặc câu chuyện mở ra thảo luận...`,
};

export const CONFESSION_TONES: Record<ConfessionTone, string> = {
  praise: 'Tâng bốc / Khen ngợi',
  expose: 'Hạ bệ / Bóc phốt',
  rumor: 'Tin đồn / Rỉ tai',
  vent: 'Tâm sự / Góc khuất',
  support: 'Ủng hộ / Chữa lành',
};

export const PRODUCT_CATEGORIES: Record<ProductCategory, string> = {
  music: 'Âm nhạc',
  film: 'Phim ảnh',
  trailer_music: 'Trailer âm nhạc',
  trailer_film: 'Trailer phim',
  variety: 'Show giải trí',
  event: 'Sự kiện',
  magazine: 'Tạp chí',
  brand: 'Thương hiệu',
  weekly: 'Tuần san',
};

export const PRODUCT_TEMPLATES: Record<ProductCategory, string> = {
  music: `• Tên bài hát / Album / EP:\n• Nghệ sĩ thể hiện:\n• Thể loại & Nhạc sĩ sáng tác:\n• Công ty phát hành:\n• Ngày giờ ra mắt:\n• Lời giới thiệu & Mục tiêu thành tích:`,
  film: `• Tên tác phẩm (Điện ảnh / Truyền hình / Web-drama):\n• Đạo diễn & Biên kịch:\n• Dàn diễn viên chính:\n• Đơn vị sản xuất:\n• Số tập / Thời lượng:\n• Ngày khởi chiếu:\n• Tóm tắt cốt truyện:`,
  trailer_music: `• Tên MV / Teaser / Trailer âm nhạc:\n• Nghệ sĩ:\n• Concept & Thời lượng teaser:\n• Mốc thời gian phát hành chính thức:\n• Điểm nhấn hình ảnh / giai điệu:`,
  trailer_film: `• Tên phim & Phiên bản trailer (First Look / Main Trailer):\n• Ekip sản xuất & Diễn viên xuất hiện:\n• Thời lượng & Ngày phát sóng:\n• Tóm tắt cảnh nổi bật:`,
  variety: `• Tên show giải trí / Tập phát sóng:\n• Kênh / Nền tảng phát sóng:\n• Khách mời / Thành viên cố định:\n• Nội dung điểm nhấn trong tập:\n• Lịch chiếu:`,
  event: `• Tên sự kiện (Thảm đỏ / Fanmeeting / Đêm trao giải / Tuần lễ thời trang):\n• Đơn vị tổ chức:\n• Địa điểm & Thời gian:\n• Danh sách khách mời / Nghệ sĩ tham dự:\n• Trang phục / Hoạt động tâm điểm:`,
  magazine: `• Tên tạp chí & Số phát hành (Tháng / Năm):\n• Nhân vật trang bìa:\n• Phân cấp bìa (Chính / Phụ / Đặc biệt):\n• Nhiếp ảnh gia & Nhà mốt tài trợ:\n• Chủ đề bộ ảnh & Phỏng vấn:`,
  brand: `• Tên thương hiệu:\n• Nghệ sĩ / OC hợp tác:\n• Danh phận (Đại sứ toàn cầu / Bạn thân / Người phát ngôn...):\n• Dòng sản phẩm chiến dịch:\n• Quyền lợi / Độ phủ truyền thông:`,
  weekly: `• Tên tuần san & Kỳ phát hành:\n• Nhân vật trang bìa / Chuyên mục chính:\n• Tóm tắt bài viết / Bảng xếp hạng nổi bật:\n• Tác giả / Tòa soạn phát hành:`,
};

export interface WaterArmyPackage {
  id: string;
  name: string;
  tier: string;
  priceBalance: number;
  pricePoints: number;
  scope: string;
  effect: string;
}

export const WATER_ARMY_PACKAGES: WaterArmyPackage[] = [
  {
    id: 'wa_whisper',
    name: 'Gói Sóng Nhỏ',
    tier: 'Cơ bản',
    priceBalance: 5000000,
    pricePoints: 50,
    scope: '50 bình luận rải đều trong 1 bài viết / confession',
    effect: 'Tăng nhẹ thảo luận tự nhiên, tạo độ ấm ban đầu.',
  },
  {
    id: 'wa_wave',
    name: 'Gói Đẩy Sóng',
    tier: 'Tiêu chuẩn',
    priceBalance: 15000000,
    pricePoints: 140,
    scope: '200 bình luận + định hướng luồng dư luận cùng chiều',
    effect: 'Đủ sức đẩy bài viết lên mục thảo luận nổi bật trong ngày.',
  },
  {
    id: 'wa_clean',
    name: 'Gói Thanh Tẩy',
    tier: 'Xử lý khủng hoảng',
    priceBalance: 25000000,
    pricePoints: 220,
    scope: 'Phủ bình luận trung lập / đính chính & dìm bài tiêu cực',
    effect: 'Hạ nhiệt tranh cãi nhanh chóng, chuyển hướng sự chú ý.',
  },
  {
    id: 'wa_storm',
    name: 'Gói Hotsearch Đỉnh',
    tier: 'Cao cấp',
    priceBalance: 50000000,
    pricePoints: 450,
    scope: 'Chiến dịch đồng bộ trên MXH, Confession & truyền thông',
    effect: 'Tạo làn sóng dư luận áp đảo trên toàn bảng tin showbiz.',
  },
];

export const WATER_ARMY_DIRECTIONS: Record<WaterArmyDirection, string> = {
  boost: 'Tâng bốc / Quảng bá tích cực',
  defame: 'Hạ bệ / Tạo tranh cãi',
  clean: 'Thanh tẩy / Bảo vệ hình ảnh',
  trend: 'Đẩy thảo luận / Hotsearch',
};

export const WATER_ARMY_SOURCES: Record<WaterArmyTargetSource, string> = {
  social: 'Mạng xã hội OC',
  confession: 'Confession ẩn danh',
  product: 'Sản phẩm giải trí',
  other: 'Chủ đề khác',
};

export const STAT_REQUEST_TEMPLATE = `[XIN CẤP CHỈ SỐ]

• Tên OC:
• Vai trò:
• Công ty quản lý:`;
