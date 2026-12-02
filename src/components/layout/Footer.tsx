import React from 'react';
import Image from 'next/image';
import Link from 'next/link';

export default function Footer() {
  return (
    <footer className="border-t border-[#29384D] px-4 md:px-8 lg:px-16 py-12 bg-[#111C2E]">
      <div className="max-w-7xl mx-auto">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
          
          {/* Brand */}
          <div className="col-span-1">
            <div className="flex items-center gap-2.5 mb-4">
              <Image
                src="/logo-mark.png"
                alt="GameTrust Logo"
                width={616}
                height={368}
                className="h-8 w-auto object-contain drop-shadow-[0_0_10px_rgba(0,239,254,0.4)]"
              />
              <span className="font-heading text-lg font-bold text-white tracking-wider">GAMETRUST</span>
            </div>
            <p className="text-gt-text-dim text-xs leading-relaxed">
              Nền tảng kết nối game thủ uy tín, phòng Voice &amp; giải đấu cộng đồng.
            </p>
          </div>

          {/* Links */}
          <div>
            <h4 className="font-bold text-xs text-gt-cyan mb-4 uppercase tracking-wider">Tính năng</h4>
            <ul className="space-y-2 text-xs text-gt-text-dim">
              <li><Link href="/squad-finder" className="hover:text-gt-cyan transition-colors">Tìm đồng đội</Link></li>
              <li><Link href="/voice-lounges" className="hover:text-gt-cyan transition-colors">Phòng Voice</Link></li>
              <li><Link href="/tournament" className="hover:text-gt-cyan transition-colors">Giải đấu</Link></li>
              <li><Link href="/clan" className="hover:text-gt-cyan transition-colors">Clan</Link></li>
              <li><Link href="/reputation" className="hover:text-gt-cyan transition-colors">Uy tín</Link></li>
            </ul>
          </div>

          <div>
            <h4 className="font-bold text-xs text-gt-cyan mb-4 uppercase tracking-wider">Tựa game hỗ trợ</h4>
            <ul className="space-y-2 text-xs text-gt-text-dim">
              <li className="hover:text-gt-cyan cursor-pointer transition-colors">Liên Quân Mobile</li>
              <li className="hover:text-gt-cyan cursor-pointer transition-colors">Free Fire</li>
              <li className="hover:text-gt-cyan cursor-pointer transition-colors">Valorant</li>
              <li className="hover:text-gt-cyan cursor-pointer transition-colors">Liên Minh Huyền Thoại</li>
            </ul>
          </div>

          <div>
            <h4 className="font-bold text-xs text-gt-cyan mb-4 uppercase tracking-wider">Hỗ trợ</h4>
            <ul className="space-y-2 text-xs text-gt-text-dim">
              <li><Link href="/social-feed" className="hover:text-gt-cyan transition-colors">Bảng tin cộng đồng</Link></li>
              <li><Link href="/ai-chat" className="hover:text-gt-cyan transition-colors">Trợ lý AI Coach</Link></li>
              <li><Link href="/wallet" className="hover:text-gt-cyan transition-colors">Ví &amp; Thanh toán</Link></li>
              <li><Link href="/profile" className="hover:text-gt-cyan transition-colors">Hồ sơ cá nhân</Link></li>
              <li><Link href="/invites" className="hover:text-gt-cyan transition-colors">Quản lý lời mời</Link></li>
              <li><Link href="/settings" className="hover:text-gt-cyan transition-colors">Cài đặt hệ thống</Link></li>
            </ul>
          </div>
        </div>

        {/* Bottom bar */}
        <div className="mt-12 pt-6 border-t border-gt-border flex flex-col md:flex-row justify-between items-center gap-4">
          <p className="text-xs text-gt-text-dim">
            © 2026 GameTrust Vietnam. Nền tảng kết nối game thủ uy tín.
          </p>
          <div className="flex flex-wrap justify-center gap-6 text-xs text-gt-text-dim">
            <Link href="/terms#privacy" className="hover:text-gt-cyan transition-colors">Chính sách bảo mật</Link>
            <Link href="/terms#tos" className="hover:text-gt-cyan transition-colors">Điều khoản sử dụng</Link>
            <Link href="/terms#community" className="hover:text-gt-cyan transition-colors">An toàn cộng đồng</Link>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-2 h-2 rounded-full bg-gt-green animate-pulse"></div>
            <span className="text-xs text-gt-green">Hệ thống hoạt động ổn định</span>
          </div>
        </div>
      </div>
    </footer>
  );
}
