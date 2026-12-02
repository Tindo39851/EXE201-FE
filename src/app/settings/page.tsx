'use client';

import React, { Suspense, useEffect, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import Navbar from '@/components/layout/Navbar';
import Footer from '@/components/layout/Footer';
import { useAuth } from '@/contexts/AuthContext';
import { usePreferences, type FontScale, type ThemeMode } from '@/contexts/PreferencesContext';
import { useVoiceSession } from '@/contexts/VoiceSessionContext';
import { apiClient, getApiErrorMessage } from '@/services/api-client';
import { feedbackService, type FeedbackCategory } from '@/services/feedback.service';
import {
  ArrowLeft,
  Bug,
  CheckCircle2,
  FileText,
  KeyRound,
  Lock,
  Mail,
  MessageSquarePlus,
  Moon,
  Palette,
  RotateCcw,
  Send,
  Settings,
  ShieldCheck,
  Smartphone,
  Sun,
  Users,
} from 'lucide-react';

type SettingsTab = 'appearance' | 'security' | 'feedback';

function SettingsContent() {
  const searchParams = useSearchParams();
  const initialTabParam = searchParams.get('tab');
  const resolvedInitialTab: SettingsTab =
    initialTabParam === 'security' || initialTabParam === 'feedback'
      ? initialTabParam
      : 'appearance';

  const { user, sendForgotPasswordOtp } = useAuth();
  const { preferences, setTheme, setFontSize, setReducedMotion, resetPreferences } =
    usePreferences();
  const { sfxEnabled, setSfxEnabled } = useVoiceSession();

  const [activeTab, setActiveTab] = useState<SettingsTab>(resolvedInitialTab);

  useEffect(() => {
    if (initialTabParam === 'security' || initialTabParam === 'feedback' || initialTabParam === 'appearance') {
      const t = window.setTimeout(() => setActiveTab(initialTabParam), 0);
      return () => window.clearTimeout(t);
    }
  }, [initialTabParam]);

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

  return (
    <main className="pt-24 pb-20 px-4 md:px-8 max-w-6xl mx-auto w-full flex-1 space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <div className="section-label text-gt-cyan mb-1">Trung tâm quản lý</div>
          <h1 className="font-orbitron text-3xl md:text-4xl font-black uppercase text-white tracking-wider flex items-center gap-3">
            CÀI ĐẶT HỆ THỐNG
            <Settings size={28} className="text-gt-cyan" />
          </h1>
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

      {/* Tabs */}
      <div className="flex border-b border-gt-border/80 overflow-x-auto gap-1">
        {([
          { id: 'appearance', label: 'Giao diện & Hiển thị', icon: <Palette size={15} /> },
          { id: 'security', label: 'Tài khoản & Bảo mật', icon: <ShieldCheck size={15} /> },
          { id: 'feedback', label: 'Góp ý & Báo lỗi', icon: <MessageSquarePlus size={15} /> },
        ] as const).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveTab(tab.id)}
            className={`px-5 py-3 font-mono text-xs uppercase tracking-wider transition-all cyber-cut-sm cursor-pointer whitespace-nowrap flex items-center gap-2 ${
              activeTab === tab.id
                ? 'bg-gt-cyan text-black font-bold shadow-[0_0_15px_rgba(34,211,238,0.4)]'
                : 'text-gt-text-dim hover:text-white hover:bg-gt-bg-card-hover'
            }`}
          >
            {tab.icon}
            {tab.label}
          </button>
        ))}
      </div>

      {/* Tab 1: Appearance */}
      {activeTab === 'appearance' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 bg-[#111C2E] border border-gt-border rounded-xl p-6 space-y-6">
            <div className="flex items-center justify-between gap-2 pb-3 border-b border-gt-border/60">
              <div>
                <h2 className="font-orbitron text-lg font-bold text-white uppercase">Chế độ hiển thị</h2>
                <p className="text-xs text-gt-text-dim mt-0.5">
                  Tùy chỉnh giao diện Tối/Sáng, cỡ chữ và chuyển động theo thói quen của bạn.
                </p>
              </div>
              <button
                type="button"
                onClick={resetPreferences}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-gt-border text-xs font-mono text-gt-text-dim hover:text-white hover:border-gt-cyan cursor-pointer"
              >
                <RotateCcw size={13} />
                Mặc định
              </button>
            </div>

            {/* Dark / Light cards */}
            <div className="space-y-2.5">
              <div className="font-mono text-xs uppercase tracking-wider text-gt-text-dim">
                Chủ đề màu sắc
              </div>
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
                      className={`p-4 rounded-xl border text-left transition-all cursor-pointer flex items-start gap-3 ${
                        selected
                          ? 'border-gt-cyan bg-gt-cyan/10 ring-1 ring-gt-cyan'
                          : 'border-gt-border bg-[#0B1220] hover:border-gt-cyan/50'
                      }`}
                    >
                      <div className={`w-10 h-10 rounded-lg border flex items-center justify-center shrink-0 ${opt.previewBg}`}>
                        {opt.icon}
                      </div>
                      <div>
                        <div className="font-bold text-sm text-white">{opt.title}</div>
                        <div className="text-xs text-gt-text-dim mt-0.5">{opt.desc}</div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Font size */}
            <div className="space-y-2.5">
              <div className="font-mono text-xs uppercase tracking-wider text-gt-text-dim">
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
                    className={`py-2.5 px-3 rounded-lg border font-mono text-xs transition cursor-pointer ${
                      preferences.fontSize === opt.id
                        ? 'bg-gt-cyan text-black border-gt-cyan font-bold'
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
                <div className="font-bold text-sm text-white">Giảm hiệu ứng chuyển động</div>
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
                <div className="font-bold text-sm text-white">Âm thanh vào / rời phòng Voice (SFX)</div>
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

          {/* Quick Links Card */}
          <div className="bg-[#111C2E] border border-gt-border rounded-xl p-6 space-y-3 h-fit">
            <div className="section-label text-gt-cyan text-[10px]">Điều hướng nhanh</div>
            <h3 className="font-orbitron text-base font-bold text-white uppercase">Khu vực liên quan</h3>
            <div className="space-y-2 pt-2 font-mono text-xs">
              <Link
                href="/profile"
                className="flex items-center justify-between p-3 rounded-lg bg-[#0B1220] border border-gt-border hover:border-gt-cyan text-gray-200 hover:text-gt-cyan transition"
              >
                <span>Hồ sơ cá nhân &amp; Avatar</span>
                <span>→</span>
              </Link>
              <Link
                href="/invites"
                className="flex items-center justify-between p-3 rounded-lg bg-[#0B1220] border border-gt-border hover:border-gt-cyan text-gray-200 hover:text-gt-cyan transition"
              >
                <span className="flex items-center gap-2"><Users size={14} /> Quản lý lời mời đội</span>
                <span>→</span>
              </Link>
              <Link
                href="/terms"
                className="flex items-center justify-between p-3 rounded-lg bg-[#0B1220] border border-gt-border hover:border-gt-cyan text-gray-200 hover:text-gt-cyan transition"
              >
                <span className="flex items-center gap-2"><FileText size={14} /> Chính sách &amp; Điều khoản</span>
                <span>→</span>
              </Link>
            </div>
          </div>
        </div>
      )}

      {/* Tab 2: Security */}
      {activeTab === 'security' && (
        !user ? (
          <div className="bg-[#111C2E] border border-gt-border rounded-xl p-8 text-center space-y-3">
            <Lock size={30} className="mx-auto text-gt-cyan" />
            <h2 className="font-orbitron text-lg font-bold text-white uppercase">Vui lòng đăng nhập</h2>
            <p className="text-xs text-gt-text-dim max-w-md mx-auto">
              Đăng nhập tài khoản GameTrust để đổi mật khẩu hoặc sử dụng các tùy chọn khôi phục &amp; bảo mật.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Change Password */}
            <form onSubmit={handleChangePassword} className="bg-[#111C2E] border border-gt-border rounded-xl p-6 space-y-4">
              <div className="pb-3 border-b border-gt-border/60">
                <h2 className="font-orbitron text-lg font-bold text-white uppercase flex items-center gap-2">
                  <KeyRound size={18} className="text-gt-cyan" />
                  Đổi mật khẩu
                </h2>
                <p className="text-xs text-gt-text-dim mt-0.5">
                  Sau khi đổi, tất cả refresh token của các phiên đăng nhập khác sẽ tự động bị thu hồi.
                </p>
              </div>

              {pwError && (
                <div role="alert" className="p-3 rounded-lg border border-rose-500/40 bg-rose-500/10 text-rose-300 font-mono text-xs">
                  {pwError}
                </div>
              )}
              {pwSuccess && (
                <div role="status" className="p-3 rounded-lg border border-emerald-500/40 bg-emerald-500/10 text-emerald-300 font-mono text-xs flex items-center gap-2">
                  <CheckCircle2 size={15} />
                  {pwSuccess}
                </div>
              )}

              <div className="space-y-3 font-mono text-xs">
                <div>
                  <label className="block text-gt-text-dim uppercase mb-1">Mật khẩu hiện tại</label>
                  <input
                    type="password"
                    required
                    value={currentPassword}
                    onChange={(e) => setCurrentPassword(e.target.value)}
                    className="w-full bg-[#0B1220] border border-gt-border focus:border-gt-cyan focus:outline-none rounded-lg px-3 py-2.5 text-white"
                  />
                </div>
                <div>
                  <label className="block text-gt-text-dim uppercase mb-1">Mật khẩu mới (tối thiểu 6 ký tự)</label>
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
                  <label className="block text-gt-text-dim uppercase mb-1">Xác nhận mật khẩu mới</label>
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
                className="w-full py-2.5 rounded-lg bg-gt-cyan text-black font-orbitron font-bold text-xs uppercase hover:brightness-110 transition cursor-pointer disabled:opacity-50"
              >
                {pwLoading ? 'Đang cập nhật...' : 'Cập nhật mật khẩu'}
              </button>
            </form>

            {/* Account Recovery & 2FA Roadmap */}
            <div className="space-y-6">
              <div className="bg-[#111C2E] border border-gt-border rounded-xl p-6 space-y-4">
                <div className="pb-3 border-b border-gt-border/60">
                  <h2 className="font-orbitron text-lg font-bold text-white uppercase flex items-center gap-2">
                    <Mail size={18} className="text-emerald-400" />
                    Khôi phục qua Email OTP
                  </h2>
                  <p className="text-xs text-gt-text-dim mt-0.5">
                    Email xác thực gắn với tài khoản của bạn: <strong className="text-white">{user.email}</strong>
                  </p>
                </div>

                {otpError && (
                  <div role="alert" className="p-3 rounded-lg border border-rose-500/40 bg-rose-500/10 text-rose-300 font-mono text-xs">
                    {otpError}
                  </div>
                )}
                {otpSuccess && (
                  <div role="status" className="p-3 rounded-lg border border-emerald-500/40 bg-emerald-500/10 text-emerald-300 font-mono text-xs">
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
                  className="px-4 py-2 rounded-lg border border-emerald-400/60 bg-emerald-500/10 text-emerald-300 hover:bg-emerald-500/20 font-mono text-xs font-bold uppercase cursor-pointer disabled:opacity-50"
                >
                  {otpSending ? 'Đang gửi OTP...' : 'Kiểm tra / Gửi mã OTP khôi phục'}
                </button>
              </div>

              <div className="bg-[#111C2E] border border-dashed border-[#29384D] rounded-xl p-6 space-y-2">
                <div className="flex items-center justify-between">
                  <h3 className="font-orbitron text-sm font-bold text-white uppercase flex items-center gap-2">
                    <Smartphone size={16} className="text-amber-400" />
                    Xác thực 2 lớp (2FA · TOTP)
                  </h3>
                  <span className="px-2.5 py-0.5 rounded-full bg-amber-400/10 border border-amber-400/40 text-amber-300 font-mono text-[10px] uppercase font-bold">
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

      {/* Tab 3: Feedback & Bug Report */}
      {activeTab === 'feedback' && (
        !user ? (
          <div className="bg-[#111C2E] border border-gt-border rounded-xl p-8 text-center space-y-3">
            <Bug size={30} className="mx-auto text-gt-cyan" />
            <h2 className="font-orbitron text-lg font-bold text-white uppercase">Đăng nhập để gửi góp ý</h2>
            <p className="text-xs text-gt-text-dim max-w-md mx-auto">
              Vui lòng đăng nhập để đội ngũ kỹ thuật có thể ghi nhận tài khoản gửi và phản hồi tiến độ xử lý lỗi cho bạn.
            </p>
          </div>
        ) : (
          <form onSubmit={handleFeedbackSubmit} className="bg-[#111C2E] border border-gt-border rounded-xl p-6 space-y-5 max-w-3xl">
            <div className="pb-3 border-b border-gt-border/60">
              <h2 className="font-orbitron text-lg font-bold text-white uppercase flex items-center gap-2">
                <MessageSquarePlus size={18} className="text-gt-cyan" />
                Góp ý sản phẩm &amp; Báo lỗi
              </h2>
              <p className="text-xs text-gt-text-dim mt-0.5">
                Mọi phản hồi sẽ được gửi trực tiếp tới bảng điều khiển quản trị của đội ngũ GameTrust.
              </p>
            </div>

            {fbError && (
              <div role="alert" className="p-3 rounded-lg border border-rose-500/40 bg-rose-500/10 text-rose-300 font-mono text-xs">
                {fbError}
              </div>
            )}
            {fbSuccessId && (
              <div role="status" className="p-3 rounded-lg border border-emerald-500/40 bg-emerald-500/10 text-emerald-300 font-mono text-xs flex items-center gap-2">
                <CheckCircle2 size={15} />
                <span>Đã gửi góp ý thành công (Mã phiếu: <strong>{fbSuccessId}</strong>). Cảm ơn bạn đã đóng góp!</span>
              </div>
            )}

            <div className="space-y-2">
              <label className="block font-mono text-xs uppercase text-gt-text-dim">Phân loại</label>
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
                    className={`px-3.5 py-1.5 rounded-lg border font-mono text-xs transition cursor-pointer ${
                      fbCategory === cat.id
                        ? 'bg-gt-cyan text-black border-gt-cyan font-bold'
                        : 'bg-[#0B1220] border-gt-border text-gt-text-dim hover:text-white'
                    }`}
                  >
                    {cat.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 font-mono text-xs">
              <div>
                <label className="block text-gt-text-dim uppercase mb-1">Tiêu đề *</label>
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
                <label className="block text-gt-text-dim uppercase mb-1">Trang xảy ra vấn đề (tùy chọn)</label>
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

            <div className="font-mono text-xs">
              <div className="flex justify-between mb-1">
                <label className="text-gt-text-dim uppercase">Mô tả chi tiết *</label>
                <span className="text-gt-text-dim">{fbDescription.length}/2000</span>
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
              className="inline-flex items-center gap-2 px-6 py-2.5 rounded-lg bg-gt-cyan text-black font-orbitron font-bold text-xs uppercase hover:brightness-110 transition cursor-pointer disabled:opacity-50"
            >
              <Send size={14} />
              {fbSubmitting ? 'Đang gửi...' : 'Gửi góp ý'}
            </button>
          </form>
        )
      )}
    </main>
  );
}

export default function SettingsPage() {
  return (
    <div className="min-h-screen bg-gt-bg text-gt-text flex flex-col font-rajdhani selection:bg-gt-cyan selection:text-black">
      <Navbar />
      <Suspense
        fallback={
          <div className="flex-1 pt-28 text-center font-mono text-xs text-gt-cyan">
            Đang tải cài đặt hệ thống...
          </div>
        }
      >
        <SettingsContent />
      </Suspense>
      <Footer />
    </div>
  );
}
