import React from 'react';
import { ArrowRight } from 'lucide-react';
import { ASSETS } from '../lib/constants';
import { SafeImage } from '../components/SafeImage';
import type { PageId } from '../types';

interface HomePageProps {
  onNavigate: (page: PageId) => void;
}

const ARCHIVE_INDEX: { id: PageId; num: string; title: string; subtitle: string; note: string }[] = [
  {
    id: 'stats',
    num: '01',
    title: 'Chỉ số nghệ sĩ',
    subtitle: 'Quay chỉ số ngẫu nhiên',
    note: 'Bước bắt buộc trước khi lập hồ sơ báo danh nghệ sĩ. Quản trị trực tiếp quay thưởng.',
  },
  {
    id: 'dossiers',
    num: '02',
    title: 'Hồ sơ báo danh',
    subtitle: 'Nghệ sĩ · Doanh nghiệp · Nghề nghiệp khác',
    note: 'Chỉ công khai thông tin OC đã duyệt, bảo mật hoàn toàn thông tin cá nhân thật.',
  },
  {
    id: 'announcements',
    num: '03',
    title: 'Thông báo',
    subtitle: 'Quy chế & Điều hành chính thức',
    note: 'Phát hành độc quyền bởi Quản trị viên hệ thống.',
  },
  {
    id: 'missions',
    num: '04',
    title: 'Nhiệm vụ',
    subtitle: 'Cá nhân · Doanh nghiệp · Nghệ sĩ · Sự kiện',
    note: 'OC đã duyệt có thể bình luận nhận nhiệm vụ trực tiếp dưới mỗi bài đăng.',
  },
  {
    id: 'social',
    num: '05',
    title: 'Mạng xã hội OC',
    subtitle: 'Kênh truyền thông nhập vai',
    note: 'Tách biệt hoàn toàn đời thực. Hỗ trợ mẫu bài đăng chuẩn và liên kết thuê thuỷ quân.',
  },
  {
    id: 'confessions',
    num: '06',
    title: 'Confession ẩn danh',
    subtitle: 'Tâng bốc · Hạ bệ · Tin đồn',
    note: 'Gửi bài ẩn danh không lưu danh tính người đăng. Hỗ trợ yêu cầu đẩy sóng thuỷ quân.',
  },
  {
    id: 'products',
    num: '07',
    title: 'Sản phẩm giải trí',
    subtitle: 'Âm nhạc · Phim · Trailer · Show · Tạp chí · Tuần san',
    note: 'Lưu trữ và cập nhật tác phẩm kèm mẫu đăng tải đầy đủ cho từng hạng mục.',
  },
  {
    id: 'water-army',
    num: '08',
    title: 'Thuê thuỷ quân',
    subtitle: 'Bảng giá & Hồ sơ dịch vụ riêng tư',
    note: 'Danh sách đơn thuê chỉ Quản trị viên nắm giữ. Duyệt trừ tiền/điểm hoặc gửi thông báo từ chối.',
  },
];

export function HomePage({ onNavigate }: HomePageProps) {
  return (
    <div className="space-y-12">
      {/* Editorial Hero */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch bg-white border border-[#E5E0D8]">
        <div className="lg:col-span-6 p-8 lg:p-12 flex flex-col justify-between">
          <div>
            <p className="text-xs text-[#66605A] mb-4">
              Cổng lưu trữ chính thức · Phiên bản trống hoàn toàn
            </p>
            <h1 className="font-display text-3xl sm:text-4xl lg:text-[42px] leading-[1.15] font-semibold text-[#181615] mb-5">
              Vân Tiêu — Hồ Sơ Giới Giải Trí
            </h1>
            <p className="text-[15px] text-[#66605A] leading-relaxed max-w-xl mb-8">
              Không gian lưu trữ và vận hành thế giới showbiz với quyền riêng tư tuyệt đối. Không sẵn dữ liệu mẫu, không doanh nghiệp hay nghệ sĩ giả định — mọi dấu ấn bắt đầu từ hồ sơ đầu tiên do bạn khởi tạo.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-4">
            <button
              type="button"
              onClick={() => onNavigate('stats')}
              className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium bg-[#7C2332] text-white hover:bg-[#631B27] transition-colors cursor-pointer whitespace-nowrap"
            >
              Xin cấp chỉ số nghệ sĩ
              <ArrowRight className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => onNavigate('dossiers')}
              className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium border border-[#E5E0D8] text-[#181615] hover:bg-[#F9F7F4] transition-colors cursor-pointer whitespace-nowrap"
            >
              Xem mẫu báo danh
            </button>
          </div>
        </div>
        <div className="lg:col-span-6 min-h-[260px] lg:min-h-[380px] relative overflow-hidden">
          <SafeImage
            src={ASSETS.heroArchive}
            alt="Sảnh lưu trữ giới giải trí Vân Tiêu"
            className="w-full h-full object-cover lg:absolute lg:inset-0"
            fallbackLabel="Sảnh Lưu Trữ Vân Tiêu"
          />
        </div>
      </section>

      {/* Operating Sequence Strip */}
      <section className="grid grid-cols-1 md:grid-cols-3 border-t border-b border-[#E5E0D8] divide-y md:divide-y-0 md:divide-x divide-[#E5E0D8] bg-white">
        <div className="p-6">
          <p className="font-mono text-xs text-[#8A683B] mb-2">Bước 01</p>
          <h2 className="font-display text-lg font-semibold text-[#181615] mb-1.5">
            Đăng ký tài khoản chơi
          </h2>
          <p className="text-sm text-[#66605A] leading-relaxed">
            Chỉ cần tên đăng nhập và mật khẩu, không thu thập Gmail hay mạng xã hội thật.
          </p>
        </div>
        <div className="p-6">
          <p className="font-mono text-xs text-[#8A683B] mb-2">Bước 02</p>
          <h2 className="font-display text-lg font-semibold text-[#181615] mb-1.5">
            Quay chỉ số trước báo danh
          </h2>
          <p className="text-sm text-[#66605A] leading-relaxed">
            Điền mẫu xin cấp chỉ số để Quản trị quay ngẫu nhiên trước khi lập hồ sơ nghệ sĩ.
          </p>
        </div>
        <div className="p-6">
          <p className="font-mono text-xs text-[#8A683B] mb-2">Bước 03</p>
          <h2 className="font-display text-lg font-semibold text-[#181615] mb-1.5">
            Chờ xác nhận hoạt động
          </h2>
          <p className="text-sm text-[#66605A] leading-relaxed">
            Chỉ hoạt động chính thức sau khi hồ sơ được Quản trị duyệt và lưu vào kho lưu trữ.
          </p>
        </div>
      </section>

      {/* Archive Directory */}
      <section>
        <div className="flex flex-wrap items-end justify-between gap-4 mb-6">
          <div>
            <h2 className="font-display text-2xl font-semibold text-[#181615]">
              Danh mục lưu trữ
            </h2>
            <p className="text-sm text-[#66605A] mt-1">
              Mỗi phân khu được thiết kế trống sẵn để tiếp nhận dữ liệu thực tế từ hệ thống.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
          {ARCHIVE_INDEX.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => onNavigate(item.id)}
              className="group text-left bg-white border border-[#E5E0D8] p-6 hover:border-[#7C2332]/50 transition-colors flex flex-col justify-between cursor-pointer"
            >
              <div>
                <p className="font-mono text-xs text-[#8A683B] mb-3">{item.num}</p>
                <h3 className="font-display text-lg font-semibold text-[#181615] group-hover:text-[#7C2332] transition-colors mb-1">
                  {item.title}
                </h3>
                <p className="text-xs text-[#66605A] mb-3">{item.subtitle}</p>
                <p className="text-sm text-[#443F3A] leading-relaxed">{item.note}</p>
              </div>
              <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#7C2332] mt-5">
                Mở mục
                <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5" />
              </span>
            </button>
          ))}
        </div>
      </section>

      {/* Editorial Visual Triptych */}
      <section className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-white border border-[#E5E0D8] overflow-hidden">
          <div className="aspect-[4/3] overflow-hidden">
            <SafeImage
              src={ASSETS.statOracle}
              alt="Biểu tượng quay chỉ số nghệ sĩ"
              className="w-full h-full object-cover"
            />
          </div>
          <div className="p-5">
            <h3 className="font-display text-base font-semibold text-[#181615] mb-1">
              Phòng Chỉ Số Độc Quyền
            </h3>
            <p className="text-xs text-[#66605A] leading-relaxed">
              Duy nhất tài khoản Quản trị được phép thực hiện lượt quay ngẫu nhiên chỉ số nghệ sĩ.
            </p>
          </div>
        </div>
        <div className="bg-white border border-[#E5E0D8] overflow-hidden">
          <div className="aspect-[4/3] overflow-hidden">
            <SafeImage
              src={ASSETS.dossierHall}
              alt="Sảnh hồ sơ lưu trữ"
              className="w-full h-full object-cover"
            />
          </div>
          <div className="p-5">
            <h3 className="font-display text-base font-semibold text-[#181615] mb-1">
              Quyền Riêng Tư Tuyệt Đối
            </h3>
            <p className="text-xs text-[#66605A] leading-relaxed">
              Đơn thuê thuỷ quân, sổ thuế và lương bổng bị khoá kín ở tầng cơ sở dữ liệu.
            </p>
          </div>
        </div>
        <div className="bg-white border border-[#E5E0D8] overflow-hidden">
          <div className="aspect-[4/3] overflow-hidden">
            <SafeImage
              src={ASSETS.pressRoom}
              alt="Phòng báo chí và sản phẩm giải trí"
              className="w-full h-full object-cover"
            />
          </div>
          <div className="p-5">
            <h3 className="font-display text-base font-semibold text-[#181615] mb-1">
              Lưu Trữ Tác Phẩm
            </h3>
            <p className="text-xs text-[#66605A] leading-relaxed">
              Tổng hợp âm nhạc, phim, trailer, show giải trí, sự kiện, tạp chí, thương hiệu và tuần san.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
