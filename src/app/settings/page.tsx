'use client';

import React, { Suspense, useEffect, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useAuth } from '@/contexts/AuthContext';
import { usePreferences, type FontScale, type ThemeMode } from '@/contexts/PreferencesContext';
import { useVoiceSession } from '@/contexts/VoiceSessionContext';
import { UserAvatar } from '@/components/ui/UserAvatar';
import { apiClient, getApiErrorMessage } from '@/services/api-client';
import { feedbackService, type FeedbackCategory } from '@/services/feedback.service';
import { walletService } from '@/features/wallet/services/wallet.service';
import { TransactionHistoryPanel } from '@/features/wallet/components/TransactionHistoryPanel';
import {
  ArrowLeft,
  Bug,
  CheckCircle2,
  Crown,
  FileText,
  KeyRound,
  Lock,
  LogIn,
  LogOut,
  Mail,
  Menu,
  MessageSquarePlus,
  Moon,
  Palette,
  ReceiptText,
  RotateCcw,
  Send,
  ShieldCheck,
  Smartphone,
  Sun,
  UserCircle,
  Users,
  Wallet,
  X,
} from 'lucide-react';

type SettingsTab = 'appearance' | 'security' | 'transactions' | 'feedback';

const SECTION_META: Record<SettingsTab, { title: string; subtitle: string }> = {
  appearance: {
    title: 'Giao diện & Hiển thị',
    subtitle: 'Tùy chỉnh chủ đề Sáng/Tối, kích thước chữ, hiệu ứng và âm thanh phòng Voice.',
  },
  security: {
    title: 'Tài khoản & Bảo mật',
    subtitle: 'Đổi mật khẩu, khôi phục qua Email OTP và thiết lập bảo vệ tài khoản.',
  },
  transactions: {
    title: 'Lịch sử giao dịch',
    subtitle: 'Theo dõi các lệnh nạp ví qua PayOS VietQR và giao dịch nâng cấp Premium.',
  },
  feedback: {
    title: 'Góp ý & Báo lỗi',
    subtitle: 'Gửi phản hồi sản phẩm hoặc báo cáo sự cố trực tiếp tới đội ngũ kỹ thuật.',
  },
};

function SettingsContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const initialTabParam = searchParams.get('tab');
  const resolvedInitialTab: SettingsTab =
    initialTabParam === 'security' ||
    initialTabParam === 'transactions' ||
    initialTabParam === 'feedback'
      ? initialTabParam
      : 'appearance';

  const { user, logout, sendForgotPasswordOtp } = useAuth();
  const { preferences, setTheme, setFontSize, setReducedMotion, resetPreferences } =
    usePreferences();
  const { sfxEnabled, setSfxEnabled } = useVoiceSession();

  const [activeTab, setActiveTab] = useState<SettingsTab>(resolvedInitialTab);
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [walletBalance, setWalletBalance] = useState<number | null>(null);

  useEffect(() => {
    if (
      initialTabParam === 'security' ||
      initialTabParam === 'transactions' ||
      initialTabParam === 'feedback' ||
      initialTabParam === 'appearance'
    ) {
      const t = window.setTimeout(() => setActiveTab(initialTabParam), 0);
      return () => window.clearTimeout(t);
    }
  }, [initialTabParam]);

  useEffect(() => {
    if (!mobileSidebarOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMobileSidebarOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [mobileSidebarOpen]);

  useEffect(() => {
    if (!user) return;
    let active = true;
    const timer = window.setTimeout(() => {
      void walletService
        .getBalance()
        .then((bal) => {
          if (active) setWalletBalance(bal);
        })
        .catch(() => {});
    }, 0);

    const handleBalanceUpdate = (event: Event) => {
      const balance = (event as CustomEvent<unknown>).detail;
      if (typeof balance === 'number') {
        setWalletBalance(balance);
      } else {
        void walletService
          .getBalance()
          .then((bal) => {
            if (active) setWalletBalance(bal);
          })
          .catch(() => {});
      }
    };
    window.addEventListener('wallet:balance-updated', handleBalanceUpdate);
    return () => {
      active = false;
      window.clearTimeout(timer);
      window.removeEventListener('wallet:balance-updated', handleBalanceUpdate);
    };
  }, [user]);

  // Change password states
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [pwLoading, setPwLoading] = useState(false);
  const [pwError, setPwError] = useState<string | null>(null);
  const [pwSuccess, setPwSuccess] = useState<string | null>(null);

  // OTP recovery state
  const [otpSending, setOtpSending] = useState(false);
  const [otpSuccess, setOtpSuccess] = useState<string | null>(null);
  const [otpError, setOtpError] = useState<string | null>(null);

  // Feedback form state
  const [fbCategory, setFbCategory] = useState<FeedbackCategory>('BUG');
  const [fbTitle, setFbTitle] = useState('');
  const [fbPageUrl, setFbPageUrl] = useState('');
  const [fbDescription, setFbDescription] = useState('');
  const [fbSubmitting, setFbSubmitting] = useState(false);
  const [fbError, setFbError] = useState<string | null>(null);
  const [fbSuccessId, setFbSuccessId] = useState<string | null>(null);

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPwError(null);
    setPwSuccess(null);
    if (newPassword.length < 6) {
      setPwError('Mật khẩu mới phải có ít nhất 6 ký tự.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setPwError('Mật khẩu xác nhận không khớp.');
      return;
    }
    setPwLoading(true);
    try {
      await apiClient.post('/auth/change-password', { currentPassword, newPassword });
      setPwSuccess('Đổi mật khẩu thành công. Các phiên đăng nhập khác đã được thu hồi.');
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
    } catch (err) {
      setPwError(getApiErrorMessage(err, 'Không thể đổi mật khẩu.'));
    } finally {
      setPwLoading(false);
    }
  };

  const handleSendRecoveryOtp = async () => {
    if (!user?.email) return;
    setOtpError(null);
    setOtpSuccess(null);
    setOtpSending(true);
    try {
      await sendForgotPasswordOtp(user.email);
      setOtpSuccess(`Đã gửi mã OTP khôi phục tài khoản tới ${user.email}.`);
    } catch (err) {
      setOtpError(getApiErrorMessage(err, 'Không thể gửi mã OTP khôi phục.'));
    } finally {
      setOtpSending(false);
    }
  };

  const handleFeedbackSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFbError(null);
    setFbSuccessId(null);
    if (fbTitle.trim().length < 3) {
      setFbError('Tiêu đề cần ít nhất 3 ký tự.');
      return;
    }
    if (fbDescription.trim().length < 10) {
      setFbError('Vui lòng mô tả chi tiết ít nhất 10 ký tự.');
      return;
    }
    setFbSubmitting(true);
    try {
      const created = await feedbackService.submitFeedback({
        category: fbCategory,
        title: fbTitle.trim(),
        description: fbDescription.trim(),
        ...(fbPageUrl.trim() ? { pageUrl: fbPageUrl.trim() } : {}),
      });
      setFbSuccessId(created.id);
      setFbTitle('');
      setFbPageUrl('');
      setFbDescription('');
    } catch (err) {
      setFbError(getApiErrorMessage(err, 'Không thể gửi góp ý. Vui lòng thử lại.'));
    } finally {
      setFbSubmitting(false);
    }
  };

  const handleSelectTab = (tab: SettingsTab) => {
    setActiveTab(tab);
    setMobileSidebarOpen(false);
  };

  const handleLogoutFromSettings = () => {
    setMobileSidebarOpen(false);
    logout();
    router.push('/');
  };

  const effectiveWalletBalance = user ? (walletBalance ?? user.walletBalance ?? null) : null;
  const activeMeta = SECTION_META[activeTab];

  const navItems: Array<{ id: SettingsTab; label: string; icon: React.ReactNode }> = [
    { id: 'appearance', label: 'Giao diện & Hiển thị', icon: <Palette size={15} /> },
    { id: 'security', label: 'Tài khoản & Bảo mật', icon: <ShieldCheck size={15} /> },
    { id: 'transactions', label: 'Lịch sử giao dịch', icon: <ReceiptText size={15} /> },
    { id: 'feedback', label: 'Góp ý & Báo lỗi', icon: <MessageSquarePlus size={15} /> },
  ];

  const sidebarContent = (
    <div className="flex flex-col h-full p-4 space-y-5 overflow-y-auto">
      {/* Brand Header */}
      <div className="flex items-center justify-between gap-2 pb-3 border-b border-gt-border/70">
        <Link href="/" className="flex items-center gap-2.5 min-w-0 group">
          <Image
            src="/logo-mark.png"
            alt="GameTrust Logo"
            width={616}
            height={368}
            className="h-7 w-auto object-contain shrink-0"
          />
          <div className="min-w-0">
            <div className="font-heading font-semibold text-sm text-white group-hover:text-gt-cyan transition-colors truncate">
              GameTrust
            </div>
            <div className="font-mono text-[10px] text-gt-text-dim">Cài đặt hệ thống</div>
          </div>
        </Link>

        <button
          type="button"
          aria-label="Đóng thanh cài đặt"
          onClick={() => setMobileSidebarOpen(false)}
          className="lg:hidden p-1.5 rounded-lg text-gt-text-dim hover:text-white hover:bg-white/[0.06] cursor-pointer"
        >
          <X size={18} />
        </button>
      </div>

      {/* Account Card (moved from Navbar into Sidebar) */}
      {user ? (
        <div className="p-3 rounded-xl bg-[#0B1220] border border-[#29384D] space-y-3">
          <div className="flex items-center gap-3 min-w-0">
            <UserAvatar
              username={user.username}
              avatarUrl={user.avatarUrl}
              avatarDecoration={user.avatarDecoration}
              isPremium={Boolean(user.isPremium)}
              size="md"
              shape="rounded"
            />
            <div className="min-w-0 flex-1">
              <div className="font-heading font-semibold text-sm text-white truncate flex items-center gap-1">
                <span className="truncate">{user.username}</span>
                {user.isPremium && <Crown size={12} className="text-amber-400 shrink-0" />}
              </div>
              <div className="font-mono text-[11px] text-gt-text-dim tabular-nums">
                {user.role === 'ADMIN' ? 'Quản trị' : 'Thành viên'} • Uy tín {user.reputationScore ?? 99}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-1.5">
            <Link
              href="/profile"
              onClick={() => setMobileSidebarOpen(false)}
              className="flex items-center justify-center gap-1.5 py-1.5 px-2 rounded-lg bg-[#111C2E] border border-[#29384D] hover:border-gt-cyan/60 text-xs font-medium text-gt-text transition-colors"
            >
              <UserCircle size={13} className="text-gt-cyan shrink-0" />
              <span>Hồ sơ</span>
            </Link>

            <Link
              href="/wallet"
              onClick={() => setMobileSidebarOpen(false)}
              className="flex items-center justify-center gap-1.5 py-1.5 px-2 rounded-lg bg-[#111C2E] border border-[#29384D] hover:border-amber-400/60 text-xs font-mono font-semibold text-amber-400 tabular-nums transition-colors truncate"
              title="Mở trang nạp tiền vào ví"
            >
              <Wallet size={13} className="shrink-0" />
              <span className="truncate">
                {effectiveWalletBalance !== null
                  ? `${effectiveWalletBalance >= 1000 ? Math.round(effectiveWalletBalance / 1000) : effectiveWalletBalance}K đ`
                  : '...'}
              </span>
            </Link>
          </div>
        </div>
      ) : (
        <div className="p-3 rounded-xl bg-[#0B1220] border border-[#29384D] space-y-2.5">
          <div className="text-xs text-gt-text-dim">
            Đăng nhập để quản lý bảo mật và lịch sử giao dịch của bạn.
          </div>
          <Link
            href="/login"
            onClick={() => setMobileSidebarOpen(false)}
            className="w-full inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg bg-gt-primary hover:bg-blue-500 text-white text-xs font-semibold transition-colors"
          >
            <LogIn size={13} />
            <span>Đăng nhập / Tạo tài khoản</span>
          </Link>
        </div>
      )}

      {/* Group 1: Settings Sections */}
      <div className="space-y-1">
        <div className="px-2.5 py-1 text-[11px] font-medium text-gt-text-dim">Cài đặt</div>
        {navItems.map((item) => {
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => handleSelectTab(item.id)}
              className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-xs font-medium text-left transition-colors cursor-pointer ${
                isActive
                  ? 'bg-gt-cyan text-black font-semibold'
                  : 'text-gt-text-dim hover:text-white hover:bg-white/[0.04]'
              }`}
            >
              <span className="shrink-0">{item.icon}</span>
              <span className="truncate">{item.label}</span>
            </button>
          );
        })}
      </div>

      {/* Group 2: Related Areas */}
      <div className="space-y-1 pt-3 border-t border-gt-border/70">
        <div className="px-2.5 py-1 text-[11px] font-medium text-gt-text-dim">
          Khu vực liên quan
        </div>
        <Link
          href="/profile"
          onClick={() => setMobileSidebarOpen(false)}
          className="flex items-center justify-between px-3 py-2 rounded-lg text-xs text-gt-text-dim hover:text-gt-cyan hover:bg-white/[0.04] transition-colors"
        >
          <span className="flex items-center gap-2.5">
            <UserCircle size={14} />
            <span>Hồ sơ cá nhân &amp; Avatar</span>
          </span>
          <span>→</span>
        </Link>
        <Link
          href="/invites"
          onClick={() => setMobileSidebarOpen(false)}
          className="flex items-center justify-between px-3 py-2 rounded-lg text-xs text-gt-text-dim hover:text-gt-cyan hover:bg-white/[0.04] transition-colors"
        >
          <span className="flex items-center gap-2.5">
            <Users size={14} />
            <span>Quản lý lời mời đội</span>
          </span>
          <span>→</span>
        </Link>
        <Link
          href="/terms"
          onClick={() => setMobileSidebarOpen(false)}
          className="flex items-center justify-between px-3 py-2 rounded-lg text-xs text-gt-text-dim hover:text-gt-cyan hover:bg-white/[0.04] transition-colors"
        >
          <span className="flex items-center gap-2.5">
            <FileText size={14} />
            <span>Chính sách &amp; Điều khoản</span>
          </span>
          <span>→</span>
        </Link>
      </div>

      {/* Sidebar Bottom Actions */}
      <div className="mt-auto pt-4 border-t border-gt-border/70 space-y-2">
        {user && (
          <button
            type="button"
            onClick={handleLogoutFromSettings}
            className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-lg border border-gt-red/40 bg-gt-red/10 hover:bg-gt-red/20 hover:border-gt-red text-gt-red font-medium text-xs transition-colors cursor-pointer"
          >
            <LogOut size={14} />
            <span>Đăng xuất</span>
          </button>
        )}

        <Link
          href="/"
          className="w-full flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg border border-[#29384D] hover:border-gt-cyan/50 text-xs text-gt-text-dim hover:text-white transition-colors"
        >
          <ArrowLeft size={13} />
          <span>Quay lại trang chủ</span>
        </Link>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-gt-bg text-gt-text flex flex-col lg:flex-row">
      {/* Mobile Header */}
      <div className="lg:hidden sticky top-0 z-30 h-14 px-4 bg-[#111C2E] border-b border-[#29384D] flex items-center justify-between gap-3">
        <button
          type="button"
          aria-label="Mở danh mục cài đặt"
          aria-expanded={mobileSidebarOpen}
          onClick={() => setMobileSidebarOpen(true)}
          className="inline-flex items-center gap-2 px-2.5 py-1.5 rounded-lg border border-[#29384D] text-xs font-medium text-gt-text hover:border-gt-cyan/60 cursor-pointer"
        >
          <Menu size={16} />
          <span>Danh mục</span>
        </button>

        <span className="font-heading font-semibold text-sm text-white truncate">
          {activeMeta.title}
        </span>

        <Link
          href="/"
          className="inline-flex items-center gap-1 text-xs font-medium text-gt-cyan shrink-0"
        >
          <ArrowLeft size={14} />
          <span>Thoát</span>
        </Link>
      </div>

      {/* Desktop Left Sidebar */}
      <aside className="hidden lg:block w-72 shrink-0 bg-[#111C2E] border-r border-[#29384D] sticky top-0 h-screen">
        {sidebarContent}
      </aside>

      {/* Mobile Drawer Sidebar */}
      {mobileSidebarOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            aria-hidden="true"
            onClick={() => setMobileSidebarOpen(false)}
            className="fixed inset-0 bg-black/60 backdrop-blur-sm"
          />
          <aside
            role="dialog"
            aria-modal="true"
            aria-label="Menu cài đặt"
            className="relative z-10 w-72 max-w-[85vw] h-full bg-[#111C2E] border-r border-[#29384D] shadow-2xl"
          >
            {sidebarContent}
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <main className="flex-1 min-w-0">
        <div className="max-w-4xl mx-auto px-4 sm:px-8 py-6 sm:py-10 space-y-6">
          {/* Desktop Section Header + Quick Back */}
          <div className="flex items-start justify-between gap-4 pb-4 border-b border-gt-border/70">
            <div>
              <h1 className="font-heading text-2xl sm:text-3xl font-semibold text-white">
                {activeMeta.title}
              </h1>
              <p className="text-xs sm:text-sm text-gt-text-dim mt-1">{activeMeta.subtitle}</p>
            </div>

            <Link
              href="/"
              className="hidden lg:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#29384D] hover:border-gt-cyan/50 text-xs font-medium text-gt-text-dim hover:text-white transition-colors shrink-0"
            >
              <ArrowLeft size={14} />
              <span>Quay lại</span>
            </Link>
          </div>

          {/* Tab 1: Appearance */}
          {activeTab === 'appearance' && (
            <div className="max-w-3xl bg-[#111C2E] border border-[#29384D] rounded-2xl p-5 sm:p-6 space-y-6">
              <div className="flex items-center justify-between gap-2 pb-3 border-b border-gt-border/60">
                <div>
                  <h2 className="font-heading text-base font-semibold text-white">
                    Chế độ hiển thị
                  </h2>
                  <p className="text-xs text-gt-text-dim mt-0.5">
                    Tùy chỉnh giao diện Tối/Sáng, cỡ chữ và chuyển động theo thói quen của bạn.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={resetPreferences}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-gt-border text-xs font-medium text-gt-text-dim hover:text-white hover:border-gt-cyan transition-colors cursor-pointer shrink-0"
                >
                  <RotateCcw size={13} />
                  Mặc định
                </button>
              </div>

              {/* Dark / Light cards */}
              <div className="space-y-2.5">
                <div className="text-xs font-medium text-gt-text-dim">Chủ đề màu sắc</div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {([
                    {
                      id: 'dark' as ThemeMode,
                      title: 'Chế độ Tối (Esports Dark)',
                      desc: 'Tương phản cao, bảo vệ mắt khi chơi đêm.',
                      icon: <Moon size={18} className="text-cyan-400" />,
                      previewBg: 'bg-[#0B1220] border-cyan-500/40',
                    },
                    {
                      id: 'light' as ThemeMode,
                      title: 'Chế độ Sáng (Clean Daylight)',
                      desc: 'Nền sáng dịu, rõ nét khi dùng ban ngày.',
                      icon: <Sun size={18} className="text-amber-500" />,
                      previewBg: 'bg-slate-100 border-sky-500/50',
                    },
                  ]).map((opt) => {
                    const selected = preferences.theme === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setTheme(opt.id)}
                        className={`p-4 rounded-xl border text-left transition-colors cursor-pointer flex items-start gap-3 ${
                          selected
                            ? 'border-gt-cyan bg-gt-cyan/10 ring-1 ring-gt-cyan'
                            : 'border-gt-border bg-[#0B1220] hover:border-gt-cyan/50'
                        }`}
                      >
                        <div
                          data-keep-dark="true"
                          className={`w-10 h-10 rounded-lg border flex items-center justify-center shrink-0 ${opt.previewBg}`}
                        >
                          {opt.icon}
                        </div>
                        <div>
                          <div className="font-semibold text-sm text-white">{opt.title}</div>
                          <div className="text-xs text-gt-text-dim mt-0.5">{opt.desc}</div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Font size */}
              <div className="space-y-2.5">
                <div className="text-xs font-medium text-gt-text-dim">
                  Kích thước chữ hệ thống
                </div>
                <div className="grid grid-cols-3 gap-3">
                  {([
                    { id: 'sm' as FontScale, label: 'Nhỏ (14px)' },
                    { id: 'md' as FontScale, label: 'Vừa (16px)' },
                    { id: 'lg' as FontScale, label: 'Lớn (18px)' },
                  ]).map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setFontSize(opt.id)}
                      className={`py-2.5 px-3 rounded-lg border font-mono text-xs transition-colors cursor-pointer ${
                        preferences.fontSize === opt.id
                          ? 'bg-gt-cyan text-black border-gt-cyan font-semibold'
                          : 'bg-[#0B1220] border-gt-border text-gt-text-dim hover:text-white'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Reduced motion */}
              <label className="flex items-center justify-between gap-4 p-4 rounded-xl bg-[#0B1220] border border-gt-border cursor-pointer">
                <div>
                  <div className="font-semibold text-sm text-white">Giảm hiệu ứng chuyển động</div>
                  <div className="text-xs text-gt-text-dim mt-0.5">
                    Tắt bớt animation nhấp nháy để tăng tốc độ phản hồi và đỡ mỏi mắt.
                  </div>
                </div>
                <input
                  type="checkbox"
                  checked={preferences.reducedMotion}
                  onChange={(e) => setReducedMotion(e.target.checked)}
                  className="w-5 h-5 accent-gt-cyan shrink-0"
                />
              </label>

              {/* Voice SFX toggle */}
              <label className="flex items-center justify-between gap-4 p-4 rounded-xl bg-[#0B1220] border border-gt-border cursor-pointer">
                <div>
                  <div className="font-semibold text-sm text-white">
                    Âm thanh vào / rời phòng Voice (SFX)
                  </div>
                  <div className="text-xs text-gt-text-dim mt-0.5">
                    Phát âm báo nhẹ khi bạn hoặc đồng đội bước vào / rời khỏi phòng Voice.
                  </div>
                </div>
                <input
                  type="checkbox"
                  checked={sfxEnabled}
                  onChange={(e) => setSfxEnabled(e.target.checked)}
                  className="w-5 h-5 accent-gt-cyan shrink-0"
                />
              </label>
            </div>
          )}

          {/* Tab 2: Security */}
          {activeTab === 'security' && (
            !user ? (
              <div className="bg-[#111C2E] border border-[#29384D] rounded-2xl p-8 text-center space-y-3">
                <Lock size={28} className="mx-auto text-gt-cyan" />
                <h2 className="font-heading text-lg font-semibold text-white">Vui lòng đăng nhập</h2>
                <p className="text-xs text-gt-text-dim max-w-md mx-auto">
                  Đăng nhập tài khoản GameTrust để đổi mật khẩu hoặc sử dụng các tùy chọn khôi phục &amp; bảo mật.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
                {/* Change Password */}
                <form
                  onSubmit={handleChangePassword}
                  className="bg-[#111C2E] border border-[#29384D] rounded-2xl p-6 space-y-4"
                >
                  <div className="pb-3 border-b border-gt-border/60">
                    <h2 className="font-heading text-base font-semibold text-white flex items-center gap-2">
                      <KeyRound size={17} className="text-gt-cyan" />
                      Đổi mật khẩu
                    </h2>
                    <p className="text-xs text-gt-text-dim mt-0.5">
                      Sau khi đổi, tất cả refresh token của các phiên đăng nhập khác sẽ tự động bị thu hồi.
                    </p>
                  </div>

                  {pwError && (
                    <div
                      role="alert"
                      className="p-3 rounded-lg border border-rose-500/40 bg-rose-500/10 text-rose-400 text-xs"
                    >
                      {pwError}
                    </div>
                  )}
                  {pwSuccess && (
                    <div
                      role="status"
                      className="p-3 rounded-lg border border-emerald-500/40 bg-emerald-500/10 text-emerald-400 text-xs flex items-center gap-2"
                    >
                      <CheckCircle2 size={15} />
                      {pwSuccess}
                    </div>
                  )}

                  <div className="space-y-3 text-xs">
                    <div>
                      <label className="block text-gt-text-dim font-medium mb-1">
                        Mật khẩu hiện tại
                      </label>
                      <input
                        type="password"
                        required
                        value={currentPassword}
                        onChange={(e) => setCurrentPassword(e.target.value)}
                        className="w-full bg-[#0B1220] border border-gt-border focus:border-gt-cyan focus:outline-none rounded-lg px-3 py-2.5 text-white"
                      />
                    </div>
                    <div>
                      <label className="block text-gt-text-dim font-medium mb-1">
                        Mật khẩu mới (tối thiểu 6 ký tự)
                      </label>
                      <input
                        type="password"
                        required
                        minLength={6}
                        value={newPassword}
                        onChange={(e) => setNewPassword(e.target.value)}
                        className="w-full bg-[#0B1220] border border-gt-border focus:border-gt-cyan focus:outline-none rounded-lg px-3 py-2.5 text-white"
                      />
                    </div>
                    <div>
                      <label className="block text-gt-text-dim font-medium mb-1">
                        Xác nhận mật khẩu mới
                      </label>
                      <input
                        type="password"
                        required
                        minLength={6}
                        value={confirmPassword}
                        onChange={(e) => setConfirmPassword(e.target.value)}
                        className="w-full bg-[#0B1220] border border-gt-border focus:border-gt-cyan focus:outline-none rounded-lg px-3 py-2.5 text-white"
                      />
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={pwLoading}
                    className="w-full py-2.5 rounded-lg bg-gt-cyan text-black font-sans font-semibold text-xs hover:brightness-110 transition-colors cursor-pointer disabled:opacity-50"
                  >
                    {pwLoading ? 'Đang cập nhật...' : 'Cập nhật mật khẩu'}
                  </button>
                </form>

                {/* Account Recovery & 2FA Roadmap */}
                <div className="space-y-6">
                  <div className="bg-[#111C2E] border border-[#29384D] rounded-2xl p-6 space-y-4">
                    <div className="pb-3 border-b border-gt-border/60">
                      <h2 className="font-heading text-base font-semibold text-white flex items-center gap-2">
                        <Mail size={17} className="text-emerald-400" />
                        Khôi phục qua Email OTP
                      </h2>
                      <p className="text-xs text-gt-text-dim mt-0.5">
                        Email xác thực gắn với tài khoản của bạn:{' '}
                        <strong className="text-white">{user.email}</strong>
                      </p>
                    </div>

                    {otpError && (
                      <div
                        role="alert"
                        className="p-3 rounded-lg border border-rose-500/40 bg-rose-500/10 text-rose-400 text-xs"
                      >
                        {otpError}
                      </div>
                    )}
                    {otpSuccess && (
                      <div
                        role="status"
                        className="p-3 rounded-lg border border-emerald-500/40 bg-emerald-500/10 text-emerald-400 text-xs"
                      >
                        {otpSuccess}
                      </div>
                    )}

                    <p className="text-xs text-gt-text-dim leading-relaxed">
                      Khi quên mật khẩu, bạn có thể gửi mã xác thực 6 số về email đã đăng ký (hiệu lực ngắn hạn, tự động thu hồi mọi phiên đăng nhập sau khi đặt lại).
                    </p>

                    <button
                      type="button"
                      disabled={otpSending}
                      onClick={() => void handleSendRecoveryOtp()}
                      className="px-4 py-2 rounded-lg border border-emerald-400/50 bg-emerald-500/10 text-emerald-400 hover:bg-emerald-500/20 text-xs font-semibold transition-colors cursor-pointer disabled:opacity-50"
                    >
                      {otpSending ? 'Đang gửi OTP...' : 'Gửi mã OTP khôi phục'}
                    </button>
                  </div>

                  <div className="bg-[#111C2E] border border-dashed border-[#29384D] rounded-2xl p-6 space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="font-heading text-sm font-semibold text-white flex items-center gap-2">
                        <Smartphone size={16} className="text-amber-400" />
                        Xác thực 2 lớp (2FA · TOTP)
                      </h3>
                      <span className="px-2.5 py-0.5 rounded-md bg-amber-400/10 border border-amber-400/35 text-amber-400 font-mono text-[11px] font-medium">
                        Sắp ra mắt
                      </span>
                    </div>
                    <p className="text-xs text-gt-text-dim">
                      Tích hợp mã xác thực từ Google Authenticator / Authy để bảo vệ giao dịch ví và quản trị tài khoản.
                    </p>
                  </div>
                </div>
              </div>
            )
          )}

          {/* Tab 3: Transactions */}
          {activeTab === 'transactions' && <TransactionHistoryPanel />}

          {/* Tab 4: Feedback & Bug Report */}
          {activeTab === 'feedback' && (
            !user ? (
              <div className="bg-[#111C2E] border border-[#29384D] rounded-2xl p-8 text-center space-y-3">
                <Bug size={28} className="mx-auto text-gt-cyan" />
                <h2 className="font-heading text-lg font-semibold text-white">
                  Đăng nhập để gửi góp ý
                </h2>
                <p className="text-xs text-gt-text-dim max-w-md mx-auto">
                  Vui lòng đăng nhập để đội ngũ kỹ thuật có thể ghi nhận tài khoản gửi và phản hồi tiến độ xử lý lỗi cho bạn.
                </p>
              </div>
            ) : (
              <form
                onSubmit={handleFeedbackSubmit}
                className="bg-[#111C2E] border border-[#29384D] rounded-2xl p-6 space-y-5 max-w-3xl"
              >
                <div className="pb-3 border-b border-gt-border/60">
                  <h2 className="font-heading text-base font-semibold text-white flex items-center gap-2">
                    <MessageSquarePlus size={17} className="text-gt-cyan" />
                    Góp ý sản phẩm &amp; Báo lỗi
                  </h2>
                  <p className="text-xs text-gt-text-dim mt-0.5">
                    Mọi phản hồi sẽ được gửi trực tiếp tới bảng điều khiển quản trị của đội ngũ GameTrust.
                  </p>
                </div>

                {fbError && (
                  <div
                    role="alert"
                    className="p-3 rounded-lg border border-rose-500/40 bg-rose-500/10 text-rose-400 text-xs"
                  >
                    {fbError}
                  </div>
                )}
                {fbSuccessId && (
                  <div
                    role="status"
                    className="p-3 rounded-lg border border-emerald-500/40 bg-emerald-500/10 text-emerald-400 text-xs flex items-center gap-2"
                  >
                    <CheckCircle2 size={15} />
                    <span>
                      Đã gửi góp ý thành công (Mã phiếu: <strong>{fbSuccessId}</strong>). Cảm ơn bạn đã đóng góp.
                    </span>
                  </div>
                )}

                <div className="space-y-2">
                  <label className="block text-xs font-medium text-gt-text-dim">Phân loại</label>
                  <div className="flex flex-wrap gap-2">
                    {([
                      { id: 'BUG' as FeedbackCategory, label: 'Báo lỗi' },
                      { id: 'FEATURE' as FeedbackCategory, label: 'Đề xuất tính năng' },
                      { id: 'UX' as FeedbackCategory, label: 'Giao diện / UX' },
                      { id: 'OTHER' as FeedbackCategory, label: 'Khác' },
                    ]).map((cat) => (
                      <button
                        key={cat.id}
                        type="button"
                        onClick={() => setFbCategory(cat.id)}
                        className={`px-3.5 py-1.5 rounded-lg border text-xs font-medium transition-colors cursor-pointer ${
                          fbCategory === cat.id
                            ? 'bg-gt-cyan text-black border-gt-cyan font-semibold'
                            : 'bg-[#0B1220] border-gt-border text-gt-text-dim hover:text-white'
                        }`}
                      >
                        {cat.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                  <div>
                    <label className="block text-gt-text-dim font-medium mb-1">Tiêu đề *</label>
                    <input
                      type="text"
                      required
                      minLength={3}
                      maxLength={140}
                      value={fbTitle}
                      onChange={(e) => setFbTitle(e.target.value)}
                      placeholder="Ví dụ: Lỗi không bấm được nút..."
                      className="w-full bg-[#0B1220] border border-gt-border focus:border-gt-cyan focus:outline-none rounded-lg px-3 py-2.5 text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-gt-text-dim font-medium mb-1">
                      Trang xảy ra vấn đề (tùy chọn)
                    </label>
                    <input
                      type="text"
                      maxLength={200}
                      value={fbPageUrl}
                      onChange={(e) => setFbPageUrl(e.target.value)}
                      placeholder="/voice-lounges hoặc /squad-finder"
                      className="w-full bg-[#0B1220] border border-gt-border focus:border-gt-cyan focus:outline-none rounded-lg px-3 py-2.5 text-white"
                    />
                  </div>
                </div>

                <div className="text-xs">
                  <div className="flex justify-between mb-1">
                    <label className="text-gt-text-dim font-medium">Mô tả chi tiết *</label>
                    <span className="font-mono text-gt-text-dim tabular-nums">
                      {fbDescription.length}/2000
                    </span>
                  </div>
                  <textarea
                    required
                    minLength={10}
                    maxLength={2000}
                    rows={4}
                    value={fbDescription}
                    onChange={(e) => setFbDescription(e.target.value)}
                    placeholder="Mô tả các bước tái hiện lỗi hoặc ý tưởng cải tiến..."
                    className="w-full bg-[#0B1220] border border-gt-border focus:border-gt-cyan focus:outline-none rounded-lg p-3 text-white"
                  />
                </div>

                <button
                  type="submit"
                  disabled={fbSubmitting}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-gt-cyan text-black font-sans font-semibold text-xs hover:brightness-110 transition-colors cursor-pointer disabled:opacity-50"
                >
                  <Send size={14} />
                  {fbSubmitting ? 'Đang gửi...' : 'Gửi góp ý'}
                </button>
              </form>
            )
          )}
        </div>
      </main>
    </div>
  );
}

export default function SettingsPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-gt-bg flex items-center justify-center font-mono text-xs text-gt-cyan">
          Đang tải cài đặt hệ thống...
        </div>
      }
    >
      <SettingsContent />
    </Suspense>
  );
}
