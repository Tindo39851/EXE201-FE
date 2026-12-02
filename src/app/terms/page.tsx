'use client';

import React from 'react';
import Link from 'next/link';
import Navbar from '@/components/layout/Navbar';
import Footer from '@/components/layout/Footer';
import {
  ArrowLeft,
  Bot,
  CreditCard,
  FileText,
  Gavel,
  Headphones,
  Lock,
  Scale,
  ShieldCheck,
} from 'lucide-react';

const SECTIONS = [
  { id: 'tos', label: 'Điều khoản sử dụng' },
  { id: 'community', label: 'Quy tắc cộng đồng & Uy tín' },
  { id: 'voice', label: 'Phòng Voice & Nội dung' },
  { id: 'ai-coach', label: 'Điều khoản sử dụng AI Coach' },
  { id: 'payment', label: 'Ví & Gói Premium' },
  { id: 'privacy', label: 'Chính sách bảo mật' },
  { id: 'liability', label: 'Trách nhiệm & Khiếu nại' },
];

export default function TermsPage() {
  return (
    <div className="min-h-screen bg-gt-bg text-gt-text flex flex-col font-rajdhani selection:bg-gt-cyan selection:text-black">
      <Navbar />

      <main className="pt-24 pb-20 px-4 md:px-8 max-w-6xl mx-auto w-full flex-1 space-y-8">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <div className="section-label text-gt-cyan mb-1">Chính sách &amp; Pháp lý</div>
            <h1 className="font-orbitron text-3xl md:text-4xl font-black uppercase text-white tracking-wider flex items-center gap-3">
              ĐIỀU KHOẢN &amp; CHÍNH SÁCH DỊCH VỤ
              <FileText size={28} className="text-gt-cyan" />
            </h1>
            <p className="text-xs font-mono text-gt-text-dim mt-2">
              Cập nhật hiệu lực: 2026 • Áp dụng cho toàn bộ người dùng nền tảng GameTrust Vietnam
            </p>
          </div>
          <div>
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 font-mono text-xs text-gt-cyan hover:text-white transition-colors group tracking-wider uppercase"
            >
              <ArrowLeft size={14} className="group-hover:-translate-x-1 transition-transform" />
              <span>Quay lại trang chủ</span>
            </Link>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-[260px_1fr] gap-6 items-start">
          {/* Quick TOC */}
          <aside className="bg-[#111C2E] border border-gt-border rounded-xl p-4 space-y-2 lg:sticky lg:top-24">
            <div className="font-mono text-[10px] uppercase tracking-wider text-gt-text-dim px-2 pb-1">
              Mục lục chính sách
            </div>
            {SECTIONS.map((sec, idx) => (
              <a
                key={sec.id}
                href={`#${sec.id}`}
                className="flex items-center gap-2 px-2.5 py-2 rounded-lg text-xs font-mono text-gray-300 hover:bg-gt-cyan/10 hover:text-gt-cyan transition"
              >
                <span className="text-gt-cyan font-bold">0{idx + 1}.</span>
                <span>{sec.label}</span>
              </a>
            ))}
            <div className="pt-3 mt-2 border-t border-gt-border/70 px-2 space-y-2 font-mono text-[11px]">
              <Link href="/settings?tab=feedback" className="block text-gt-cyan hover:underline">
                Gửi góp ý / khiếu nại →
              </Link>
              <Link href="/reputation" className="block text-emerald-400 hover:underline">
                Xem Hệ thống Uy tín →
              </Link>
            </div>
          </aside>

          {/* Policy Content */}
          <div className="space-y-6">
            <section id="tos" className="bg-[#111C2E] border border-gt-border rounded-xl p-6 space-y-3 scroll-mt-24">
              <h2 className="font-orbitron text-lg font-bold text-white uppercase flex items-center gap-2">
                <Scale size={18} className="text-gt-cyan" />
                1. Điều khoản sử dụng dịch vụ
              </h2>
              <p className="text-sm text-gray-300 leading-relaxed">
                Khi tạo tài khoản và sử dụng nền tảng GameTrust (tìm đồng đội, phòng Voice, giải đấu cộng đồng, AI Coach, bảng tin và ví dịch vụ), bạn đồng ý tuân thủ đầy đủ các điều khoản dưới đây.
              </p>
              <ul className="list-disc pl-5 space-y-1.5 text-sm text-gray-300">
                <li>Người dùng tự chịu trách nhiệm bảo mật thông tin đăng nhập, mật khẩu và OTP qua email cá nhân.</li>
                <li>Mỗi tài khoản phải cung cấp thông tin trung thực, không mạo danh quản trị viên hoặc tuyển thủ/tổ chức khác.</li>
                <li>GameTrust có quyền tạm ngưng hoặc chấm dứt quyền truy cập nếu phát hiện hành vi gian lận kỹ thuật, tấn công hệ thống hoặc vi phạm pháp luật hiện hành.</li>
              </ul>
            </section>

            <section id="community" className="bg-[#111C2E] border border-gt-border rounded-xl p-6 space-y-3 scroll-mt-24">
              <h2 className="font-orbitron text-lg font-bold text-white uppercase flex items-center gap-2">
                <ShieldCheck size={18} className="text-emerald-400" />
                2. Quy tắc ứng xử &amp; Hệ thống điểm uy tín
              </h2>
              <p className="text-sm text-gray-300 leading-relaxed">
                Hệ thống điểm uy tín (thang điểm 0 – 100) phản ánh mức độ hợp tác và thái độ văn minh của người chơi khi giao lưu trên nền tảng.
              </p>
              <ul className="list-disc pl-5 space-y-1.5 text-sm text-gray-300">
                <li><strong>Nghiêm cấm:</strong> Chửi bới xúc phạm danh dự, kích động thù ghét, quấy rối người khác, cố tình phá trận (AFK/feeding), sử dụng phần mềm thứ ba gian lận hoặc cày thuê gây mất cân bằng.</li>
                <li><strong>Cấm spam:</strong> Cấm gửi liên tục lời mời đội, quảng cáo trái phép hoặc đăng nội dung độc hại/nhạy cảm trên Bảng tin và Chat phòng.</li>
                <li><strong>Xử lý vi phạm:</strong> Báo cáo vi phạm được đội ngũ kiểm duyệt xem xét đối chiếu bằng chứng; tùy mức độ có thể trừ điểm uy tín (-20 điểm/lần xác nhận) hoặc khóa tài khoản vĩnh viễn.</li>
              </ul>
            </section>

            <section id="voice" className="bg-[#111C2E] border border-gt-border rounded-xl p-6 space-y-3 scroll-mt-24">
              <h2 className="font-orbitron text-lg font-bold text-white uppercase flex items-center gap-2">
                <Headphones size={18} className="text-pink-400" />
                3. Phòng Voice, Chat &amp; Nội dung người dùng
              </h2>
              <ul className="list-disc pl-5 space-y-1.5 text-sm text-gray-300">
                <li>Chủ phòng có quyền đặt mật khẩu riêng, chỉnh sửa tên phòng, quản lý thành viên (mute/kick) và chịu trách nhiệm giữ gìn văn hóa trong phòng mình tạo.</li>
                <li>Tin nhắn, hình ảnh và mô tả hồ sơ có thể được hệ thống kiểm duyệt tự động đối soát từ khóa vi phạm và chuyển hàng chờ cho Quản trị viên xử lý.</li>
                <li>Không phát tán liên kết lừa đảo, tệp độc hại hoặc hình ảnh vi phạm bản quyền/thuần phong mỹ tục.</li>
              </ul>
            </section>

            <section id="ai-coach" className="bg-[#111C2E] border border-gt-border rounded-xl p-6 space-y-3 scroll-mt-24">
              <h2 className="font-orbitron text-lg font-bold text-white uppercase flex items-center gap-2">
                <Bot size={18} className="text-gt-cyan" />
                4. Điều khoản sử dụng AI Coach &amp; Dữ liệu AI
              </h2>
              <p className="text-sm text-gray-300 leading-relaxed">
                AI Coach là trợ lý huấn luyện chuyên biệt cho game thủ trên GameTrust. Khi sử dụng tính năng này, bạn đồng ý với các nguyên tắc sau:
              </p>
              <ul className="list-disc pl-5 space-y-1.5 text-sm text-gray-300">
                <li><strong>Phạm vi hỗ trợ:</strong> AI Coach chỉ giải đáp chiến thuật, lộ trình leo rank, chọn tướng/vai trò, phân tích ảnh gameplay (bảng điểm, đội hình, minimap) và gợi ý phòng Voice/giải đấu GameTrust. Mọi yêu cầu về cheat/hack, key bản quyền hoặc nội dung ngoài phạm vi đều bị từ chối.</li>
                <li><strong>Hạn mức công bằng:</strong> Tài khoản Premium được sử dụng tối đa 100 lượt hỏi/ngày (tối đa 6 lượt/phút), tự động làm mới vào 00:00 UTC hằng ngày.</li>
                <li><strong>Quyền kiểm soát dữ liệu &amp; Tuỳ chỉnh:</strong> Bạn có toàn quyền bật hoặc tắt quyền AI đọc hồ sơ tìm đội, phòng Voice, giải đấu hoặc tìm kiếm meta web trong bảng Tùy chỉnh AI Coach. Trường <em>Custom System Prompt</em> chỉ dùng để điều chỉnh phong cách trả lời, không thể vượt qua rào chắn an toàn hệ thống.</li>
                <li><strong>Dữ liệu hình ảnh:</strong> Ảnh bạn đính kèm chỉ dùng để phân tích ngay trong phiên trò chuyện và không lưu thô trên bộ nhớ trình duyệt. Tuyệt đối không tải lên ảnh chứa mật khẩu, thông tin ngân hàng hoặc giấy tờ tùy thân.</li>
                <li><strong>Miễn trừ trách nhiệm:</strong> Phân tích từ AI chỉ mang tính tham khảo huấn luyện, không thay thế quyết định kiểm duyệt hoặc xử phạt chính thức của quản trị viên.</li>
              </ul>
            </section>

            <section id="payment" className="bg-[#111C2E] border border-gt-border rounded-xl p-6 space-y-3 scroll-mt-24">
              <h2 className="font-orbitron text-lg font-bold text-white uppercase flex items-center gap-2">
                <CreditCard size={18} className="text-amber-400" />
                5. Ví GameTrust, Gói Premium &amp; Thanh toán PayOS
              </h2>
              <ul className="list-disc pl-5 space-y-1.5 text-sm text-gray-300">
                <li>Giao dịch nạp tiền vào Ví GameTrust được xử lý trực tiếp qua cổng thanh toán QR PayOS và chỉ cộng số dư sau khi webhook/xác nhận thanh toán hợp lệ.</li>
                <li>Gói hội viên Premium (49.000đ/tháng) kích hoạt tức thì khi thanh toán đủ số dư, mang lại quyền sử dụng AI Gợi ý phòng thông minh và hạn mức AI Coach lên tới 100 lượt hỏi/ngày (tối đa 6 lượt/phút, tự làm mới mỗi ngày theo giờ UTC) trong phạm vi tư vấn game &amp; nền tảng GameTrust.</li>
                <li>Số dư ví dùng cho dịch vụ nội bộ trên GameTrust, không hỗ trợ chuyển khoản ngang hàng giữa các tài khoản nhằm phòng chống rửa tiền/lừa đảo.</li>
              </ul>
            </section>

            <section id="privacy" className="bg-[#111C2E] border border-gt-border rounded-xl p-6 space-y-3 scroll-mt-24">
              <h2 className="font-orbitron text-lg font-bold text-white uppercase flex items-center gap-2">
                <Lock size={18} className="text-gt-cyan" />
                6. Chính sách bảo mật &amp; Quyền riêng tư
              </h2>
              <ul className="list-disc pl-5 space-y-1.5 text-sm text-gray-300">
                <li>Mật khẩu người dùng được mã hóa một chiều chuẩn bảo mật cao; GameTrust không bao giờ lưu hoặc hỏi mật khẩu thô của bạn.</li>
                <li>Thông tin công khai chỉ bao gồm tên hiển thị, ảnh đại diện, điểm uy tín và hồ sơ tìm đội bạn tự nguyện công bố. Email cá nhân được giữ kín cho mục đích xác thực và khôi phục OTP.</li>
                <li>Bạn có thể thay đổi ảnh đại diện, tắt trạng thái tìm đội (`Đang ẩn`) hoặc đổi mật khẩu bất cứ lúc nào trong trang Cài đặt.</li>
              </ul>
            </section>

            <section id="liability" className="bg-[#111C2E] border border-gt-border rounded-xl p-6 space-y-3 scroll-mt-24">
              <h2 className="font-orbitron text-lg font-bold text-white uppercase flex items-center gap-2">
                <Gavel size={18} className="text-amber-400" />
                7. Giới hạn trách nhiệm &amp; Tiếp nhận khiếu nại
              </h2>
              <p className="text-sm text-gray-300 leading-relaxed">
                GameTrust cung cấp hạ tầng kết nối game thủ, phòng Voice và giải đấu cộng đồng. Nền tảng không chịu trách nhiệm đối với các giao dịch riêng tư bên ngoài hệ thống giữa người chơi với nhau.
              </p>
              <p className="text-sm text-gray-300 leading-relaxed">
                Nếu bạn gặp sự cố kỹ thuật, phát hiện hành vi vi phạm hoặc cần khiếu nại quyết định xử phạt, vui lòng gửi báo cáo qua{' '}
                <Link href="/reputation" className="text-gt-cyan hover:underline font-semibold">
                  Hệ thống Uy tín
                </Link>{' '}
                hoặc mục{' '}
                <Link href="/settings?tab=feedback" className="text-gt-cyan hover:underline font-semibold">
                  Góp ý &amp; Báo lỗi
                </Link>{' '}
                để đội ngũ quản trị phản hồi nhanh nhất.
              </p>
            </section>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}
