'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { getApiErrorMessage } from '@/services/api-client';
import { X, Shield, Lock, Mail, User, Sparkles, ArrowRight, ArrowLeft, KeyRound, RotateCw } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { useBodyScrollLock } from '@/hooks/useBodyScrollLock';

interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  defaultMode?: 'login' | 'register';
  variant?: 'modal' | 'embedded';
  redirectTo?: string;
}

export const AuthModal: React.FC<AuthModalProps> = ({
  isOpen,
  onClose,
  defaultMode = 'login',
  variant = 'modal',
  redirectTo,
}) => {
  const router = useRouter();
  const [mode, setMode] = useState<'login' | 'register' | 'forgot'>(defaultMode);
  const [step, setStep] = useState<'form' | 'otp'>('form');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [username, setUsername] = useState('');
  const [otp, setOtp] = useState('');
  const [countdown, setCountdown] = useState(300); // 5 minutes = 300 seconds
  const [isSuccess, setIsSuccess] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [resending, setResending] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successNotice, setSuccessNotice] = useState<string | null>(null);

  const { login, sendRegistrationOtp, verifyRegistrationOtp, sendForgotPasswordOtp, resetPassword } = useAuth();

  // Reset state when switching modes or closing
  const handleSwitchMode = (newMode: 'login' | 'register' | 'forgot') => {
    setMode(newMode);
    setStep('form');
    setErrorMsg(null);
    setSuccessNotice(null);
    setOtp('');
    if (newMode === 'forgot') {
      setPassword('');
      setConfirmPassword('');
    }
  };

  // Countdown timer for OTP
  useEffect(() => {
    let timer: NodeJS.Timeout;
    if (step === 'otp' && countdown > 0) {
      timer = setInterval(() => {
        setCountdown((prev) => prev - 1);
      }, 1000);
    }
    return () => {
      if (timer) clearInterval(timer);
    };
  }, [step, countdown]);

  useBodyScrollLock(isOpen && variant === 'modal');

  if (!isOpen) return null;

  const formatTimer = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  // Submit handler for Login and Step 1 of Register
  const handleSubmitForm = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessNotice(null);

    if (mode === 'login') {
      setSubmitting(true);
      try {
        const loggedUser = await login(email, password);
        setIsSuccess(true);
        setTimeout(() => {
          setIsSuccess(false);
          onClose();
          if (redirectTo) {
            router.replace(redirectTo);
          } else if (loggedUser?.role === 'ADMIN') {
            router.push('/admin');
          }
          router.refresh();
        }, 800);
      } catch (err: unknown) {
        setErrorMsg(getApiErrorMessage(err, 'Đăng nhập thất bại. Vui lòng kiểm tra lại thông tin.'));
      } finally {
        setSubmitting(false);
      }
    } else if (mode === 'forgot') {
      // Forgot Password Step 1: Send Reset OTP
      const cleanEmail = email.trim();
      if (!cleanEmail) {
        setErrorMsg('Vui lòng nhập email đã đăng ký tài khoản.');
        return;
      }

      setSubmitting(true);
      try {
        await sendForgotPasswordOtp(cleanEmail);
        setStep('otp');
        setCountdown(300);
        setOtp('');
        setPassword('');
        setConfirmPassword('');
        setSuccessNotice(`Mã OTP đặt lại mật khẩu đã được gửi đến ${cleanEmail}.`);
      } catch (err: unknown) {
        setErrorMsg(getApiErrorMessage(err, 'Không thể gửi mã đặt lại mật khẩu. Vui lòng kiểm tra lại email.'));
      } finally {
        setSubmitting(false);
      }
    } else {
      // Register Step 1: Validate & Send OTP
      if (password !== confirmPassword) {
        setErrorMsg('Mật khẩu và xác nhận mật khẩu không khớp nhau!');
        return;
      }
      if (password.length < 6) {
        setErrorMsg('Mật khẩu phải chứa ít nhất 6 ký tự.');
        return;
      }

      setSubmitting(true);
      try {
        await sendRegistrationOtp(username.trim(), email.trim());
        setStep('otp');
        setCountdown(300); // 5 minutes
        setSuccessNotice(`Mã OTP 6 số đã được gửi đến ${email}.`);
      } catch (err: unknown) {
        setErrorMsg(getApiErrorMessage(err, 'Không thể gửi mã xác thực OTP. Vui lòng thử lại.'));
      } finally {
        setSubmitting(false);
      }
    }
  };

  // Submit handler for Step 2: Verify OTP
  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessNotice(null);

    const cleanOtp = otp.trim();
    if (cleanOtp.length !== 6) {
      setErrorMsg('Vui lòng nhập đủ 6 chữ số mã xác thực OTP.');
      return;
    }

    if (mode === 'forgot') {
      if (password.length < 6) {
        setErrorMsg('Mật khẩu mới phải chứa ít nhất 6 ký tự.');
        return;
      }
      if (password !== confirmPassword) {
        setErrorMsg('Mật khẩu mới và xác nhận mật khẩu không khớp nhau!');
        return;
      }

      setSubmitting(true);
      try {
        await resetPassword(email.trim(), cleanOtp, password);
        setMode('login');
        setStep('form');
        setOtp('');
        setPassword('');
        setConfirmPassword('');
        setSuccessNotice('Đổi mật khẩu thành công! Vui lòng đăng nhập bằng mật khẩu mới.');
      } catch (err: unknown) {
        setErrorMsg(getApiErrorMessage(err, 'Mã OTP không chính xác hoặc đã hết hạn.'));
      } finally {
        setSubmitting(false);
      }
      return;
    }

    setSubmitting(true);
    try {
      await verifyRegistrationOtp(username.trim(), email.trim(), password, cleanOtp);
      setIsSuccess(true);
      setTimeout(() => {
        setIsSuccess(false);
        onClose();
        if (redirectTo) {
          router.replace(redirectTo);
        }
        router.refresh();
      }, 1200);
    } catch (err: unknown) {
      setErrorMsg(getApiErrorMessage(err, 'Mã OTP không chính xác hoặc đã hết hạn.'));
    } finally {
      setSubmitting(false);
    }
  };

  // Resend OTP
  const handleResendOtp = async () => {
    if (resending || countdown > 240) return; // Cooldown 60s
    setErrorMsg(null);
    setResending(true);
    try {
      if (mode === 'forgot') {
        await sendForgotPasswordOtp(email.trim());
      } else {
        await sendRegistrationOtp(username.trim(), email.trim());
      }
      setCountdown(300);
      setSuccessNotice('Mã OTP mới đã được gửi lại thành công!');
    } catch (err: unknown) {
      setErrorMsg(getApiErrorMessage(err, 'Không thể gửi lại mã OTP. Vui lòng thử lại sau.'));
    } finally {
      setResending(false);
    }
  };

  return (
    <div className={variant === 'embedded'
      ? 'w-full animate-fadeIn'
      : 'fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-fadeIn'}>
      {/* Click outside backdrop */}
      {variant === 'modal' && <div className="absolute inset-0" onClick={onClose}></div>}

      {/* Cyberpunk Modal Box */}
      <div className={`relative z-10 w-full max-w-md bg-[#111C2E] p-6 sm:p-8 rounded-sm cyber-cut ${variant === 'embedded'
        ? 'mx-auto border border-gt-border-bright shadow-[0_24px_80px_rgba(0,0,0,0.45)]'
        : 'border-2 border-gt-cyan shadow-[0_0_50px_rgba(34,211,238,0.4)]'}`}>
        
        {/* Corner Decors */}
        <div className="absolute top-0 right-0 w-8 h-8 border-t-2 border-r-2 border-gt-magenta"></div>
        <div className="absolute bottom-0 left-0 w-8 h-8 border-b-2 border-l-2 border-gt-magenta"></div>

        {/* Close Button */}
        {variant === 'modal' && (
          <button
            onClick={onClose}
            aria-label="Đóng"
            className="absolute top-4 right-4 text-gt-text-dim hover:text-gt-cyan p-1 transition-colors cursor-pointer"
          >
            <X size={20} />
          </button>
        )}

        {/* Header */}
        <div className="text-center mb-6">
          <div className="inline-flex items-center justify-center w-12 h-12 rounded-sm bg-gradient-to-br from-gt-cyan/20 to-gt-magenta/20 border border-gt-cyan cyber-cut-sm mb-3 shadow-[0_0_15px_rgba(34,211,238,0.3)]">
            <Shield size={24} className="text-gt-cyan animate-pulse" />
          </div>
          <h2 className="font-orbitron text-2xl font-black text-white uppercase tracking-wider text-glow-cyan">
            {mode === 'login'
              ? 'ĐĂNG NHẬP'
              : mode === 'forgot'
              ? (step === 'otp' ? 'ĐẶT LẠI MẬT KHẨU' : 'KHÔI PHỤC MẬT KHẨU')
              : step === 'otp'
              ? 'XÁC THỰC BẢO MẬT'
              : 'TẠO TÀI KHOẢN'}
          </h2>
          <p className="font-mono text-xs text-gt-text-dim mt-1">
            {mode === 'login'
              ? 'Nhập thông tin tài khoản GameTrust của bạn'
              : mode === 'forgot'
              ? (step === 'otp' ? 'Nhập mã OTP 6 số và mật khẩu mới' : 'Xác thực email tài khoản để đặt lại mật khẩu')
              : step === 'otp'
              ? 'Nhập mã OTP 6 số đã gửi về email của bạn'
              : 'Tham gia cộng đồng hơn 62.000 game thủ GameTrust'}
          </p>
        </div>

        {/* Tab switch (only in login/register form step) */}
        {step === 'form' && mode !== 'forgot' && (
          <div className="flex border border-gt-border mb-6 rounded-sm overflow-hidden p-1 bg-[#0B1220]">
            <button
              type="button"
              onClick={() => handleSwitchMode('login')}
              className={`flex-1 py-2 font-mono text-xs uppercase tracking-wider transition-all cyber-cut-sm cursor-pointer ${
                mode === 'login'
                  ? 'bg-gt-cyan text-black font-bold shadow-[0_0_10px_rgba(34,211,238,0.4)]'
                  : 'text-gt-text-dim hover:text-white'
              }`}
            >
              Đăng nhập
            </button>
            <button
              type="button"
              onClick={() => handleSwitchMode('register')}
              className={`flex-1 py-2 font-mono text-xs uppercase tracking-wider transition-all cyber-cut-sm cursor-pointer ${
                mode === 'register'
                  ? 'bg-gt-magenta text-white font-bold shadow-[0_0_10px_rgba(255,0,127,0.4)]'
                  : 'text-gt-text-dim hover:text-white'
              }`}
            >
              Tạo tài khoản
            </button>
          </div>
        )}

        {isSuccess ? (
          <div className="py-10 text-center space-y-3 font-mono">
            <div className="w-12 h-12 mx-auto rounded-full bg-gt-green/20 border border-gt-green text-gt-green flex items-center justify-center animate-bounce text-xl">
              ✓
            </div>
            <h3 className="font-orbitron text-lg font-bold text-white uppercase text-gt-green">
              {mode === 'login' ? 'ĐĂNG NHẬP THÀNH CÔNG' : 'TẠO TÀI KHOẢN THÀNH CÔNG'}
            </h3>
            <p className="text-xs text-gt-text-dim">Đang đồng bộ hồ sơ người chơi...</p>
          </div>
        ) : step === 'otp' ? (
          /* STEP 2: OTP VERIFICATION */
          <form onSubmit={handleVerifyOtp} className="space-y-4 font-mono text-xs">
            {errorMsg && (
              <div className="p-2.5 bg-gt-red/10 border border-gt-red/40 text-gt-red rounded-sm text-[11px] animate-fadeIn">
                {errorMsg}
              </div>
            )}
            {successNotice && (
              <div className="p-2.5 bg-gt-cyan/10 border border-gt-cyan/40 text-gt-cyan rounded-sm text-[11px] animate-fadeIn">
                {successNotice}
              </div>
            )}

            <div className="bg-[#0B1220] border border-gt-border/80 p-3 rounded-sm space-y-1">
              <div className="flex items-center gap-2 text-gt-text-dim">
                <Mail size={14} className="text-gt-cyan" />
                <span>Mã xác thực đã được gửi tới:</span>
              </div>
              <div className="font-bold text-white tracking-wider break-all text-sm">
                {email}
              </div>
            </div>

            <div>
              <label className="block text-gt-text-dim uppercase tracking-wider mb-2 flex justify-between items-center">
                <span>Nhập mã OTP 6 số</span>
                <span className={`font-orbitron text-xs ${countdown < 60 ? 'text-gt-red animate-pulse' : 'text-gt-cyan'}`}>
                  {formatTimer(countdown)}
                </span>
              </label>
              <div className="relative">
                <KeyRound size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gt-cyan" />
                <input
                  type="text"
                  maxLength={6}
                  required
                  autoFocus
                  value={otp}
                  onChange={(e) => setOtp(e.target.value.replace(/\D/g, ''))}
                  placeholder="000000"
                  className="w-full bg-[#0B1220] border-2 border-gt-cyan/60 hover:border-gt-cyan focus:border-gt-cyan focus:outline-none pl-10 pr-3 py-3 text-center text-xl font-orbitron tracking-[0.5em] text-white rounded-sm transition-colors shadow-[0_0_15px_rgba(34,211,238,0.15)]"
                />
              </div>
              <p className="text-[10px] text-gt-text-dim mt-1.5 text-center">
                Kiểm tra hộp thư đến hoặc thư mục Spam để lấy mã xác thực.
              </p>
            </div>

            {mode === 'forgot' && (
              <>
                <div>
                  <label className="block text-gt-text-dim uppercase tracking-wider mb-1">
                    Mật khẩu mới
                  </label>
                  <div className="relative">
                    <Lock size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-gt-text-dim" />
                    <input
                      type="password"
                      required
                      minLength={6}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Nhập mật khẩu mới (tối thiểu 6 ký tự)"
                      className="w-full bg-[#0B1220] border border-gt-border hover:border-gt-cyan focus:border-gt-cyan focus:outline-none pl-9 pr-3 py-2.5 text-white rounded-sm transition-colors"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-gt-text-dim uppercase tracking-wider mb-1">
                    Xác nhận mật khẩu mới
                  </label>
                  <div className="relative">
                    <Lock size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-gt-text-dim" />
                    <input
                      type="password"
                      required
                      minLength={6}
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder="Nhập lại mật khẩu mới"
                      className="w-full bg-[#0B1220] border border-gt-border hover:border-gt-cyan focus:border-gt-cyan focus:outline-none pl-9 pr-3 py-2.5 text-white rounded-sm transition-colors"
                    />
                  </div>
                </div>
              </>
            )}

            <div className="flex items-center justify-between pt-1">
              <button
                type="button"
                onClick={() => {
                  setStep('form');
                  setErrorMsg(null);
                  setSuccessNotice(null);
                }}
                className="inline-flex items-center gap-1.5 text-gt-text-dim hover:text-white transition-colors cursor-pointer text-xs"
              >
                <ArrowLeft size={14} />
                <span>Sửa thông tin</span>
              </button>

              <button
                type="button"
                onClick={handleResendOtp}
                disabled={resending || countdown > 240}
                className={`inline-flex items-center gap-1.5 transition-colors cursor-pointer text-xs ${
                  resending || countdown > 240
                    ? 'text-gt-text-dim/50 cursor-not-allowed'
                    : 'text-gt-cyan hover:underline'
                }`}
              >
                <RotateCw size={13} className={resending ? 'animate-spin' : ''} />
                <span>{countdown > 240 ? `Gửi lại (${countdown - 240}s)` : 'Gửi lại mã OTP'}</span>
              </button>
            </div>

            <button
              type="submit"
              disabled={submitting || otp.length !== 6 || countdown === 0}
              className="w-full py-3.5 mt-2 font-orbitron text-xs font-black uppercase tracking-widest transition-all duration-300 cyber-cut shimmer-effect flex items-center justify-center gap-2 cursor-pointer active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed bg-gradient-to-r from-gt-magenta to-pink-600 text-white glow-magenta"
            >
              <Sparkles size={14} />
              <span>
                {mode === 'forgot'
                  ? (submitting ? 'ĐANG ĐẶT LẠI...' : 'ĐẶT LẠI MẬT KHẨU')
                  : (submitting ? 'ĐANG XÁC THỰC...' : 'XÁC THỰC & HOÀN TẤT ĐĂNG KÝ')}
              </span>
              <ArrowRight size={14} />
            </button>
          </form>
        ) : (
          /* STEP 1: FORM (LOGIN, REGISTER, OR FORGOT PASSWORD STEP 1) */
          <form onSubmit={handleSubmitForm} className="space-y-4 font-mono text-xs">
            {errorMsg && (
              <div className="p-2.5 bg-gt-red/10 border border-gt-red/40 text-gt-red rounded-sm text-[11px] animate-fadeIn">
                {errorMsg}
              </div>
            )}
            {successNotice && (
              <div className="p-2.5 bg-gt-cyan/10 border border-gt-cyan/40 text-gt-cyan rounded-sm text-[11px] animate-fadeIn">
                {successNotice}
              </div>
            )}
            {mode === 'register' && (
              <div>
                <label className="block text-gt-text-dim uppercase tracking-wider mb-1">
                  Tên hiển thị / Username
                </label>
                <div className="relative">
                  <User size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-gt-text-dim" />
                  <input
                    type="text"
                    required
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    placeholder="VD: PHANTOM_REAPER"
                    className="w-full bg-[#0B1220] border border-gt-border hover:border-gt-cyan focus:border-gt-cyan focus:outline-none pl-9 pr-3 py-2.5 text-white rounded-sm transition-colors"
                  />
                </div>
              </div>
            )}

            <div>
              <label className="block text-gt-text-dim uppercase tracking-wider mb-1">
                {mode === 'login' ? 'Email hoặc Tên đăng nhập' : 'Địa chỉ Email'}
              </label>
              <div className="relative">
                <Mail size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-gt-text-dim" />
                <input
                  type={mode === 'login' ? 'text' : 'email'}
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder={mode === 'login' ? 'Nhập tên đăng nhập hoặc email' : 'tenban@email.com'}
                  className="w-full bg-[#0B1220] border border-gt-border hover:border-gt-cyan focus:border-gt-cyan focus:outline-none pl-9 pr-3 py-2.5 text-white rounded-sm transition-colors"
                />
              </div>
            </div>

            {mode !== 'forgot' && (
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="block text-gt-text-dim uppercase tracking-wider">
                    Mật khẩu
                  </label>
                  {mode === 'login' && (
                    <button
                      type="button"
                      onClick={() => handleSwitchMode('forgot')}
                      className="text-[11px] text-gt-cyan hover:underline cursor-pointer"
                    >
                      Quên mật khẩu?
                    </button>
                  )}
                </div>
                <div className="relative">
                  <Lock size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-gt-text-dim" />
                  <input
                    type="password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••••••"
                    className="w-full bg-[#0B1220] border border-gt-border hover:border-gt-cyan focus:border-gt-cyan focus:outline-none pl-9 pr-3 py-2.5 text-white rounded-sm transition-colors"
                  />
                </div>
              </div>
            )}

            {mode === 'register' && (
              <div>
                <label className="block text-gt-text-dim uppercase tracking-wider mb-1">
                  Xác nhận mật khẩu
                </label>
                <div className="relative">
                  <Lock size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-gt-text-dim" />
                  <input
                    type="password"
                    required
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Nhập lại mật khẩu"
                    className="w-full bg-[#0B1220] border border-gt-border hover:border-gt-cyan focus:border-gt-cyan focus:outline-none pl-9 pr-3 py-2.5 text-white rounded-sm transition-colors"
                  />
                </div>
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className={`w-full py-3.5 mt-2 font-heading text-xs font-bold uppercase tracking-widest transition-all duration-300 rounded-lg shimmer-effect flex items-center justify-center gap-2 cursor-pointer active:scale-95 disabled:opacity-60 ${
                mode === 'login'
                  ? 'bg-gt-primary text-white hover:bg-blue-500 glow-primary'
                  : 'bg-gradient-to-r from-gt-primary to-cyan-500 text-white glow-primary'
              }`}
            >
              <Sparkles size={14} />
              <span>
                {mode === 'login'
                  ? (submitting ? 'ĐANG ĐĂNG NHẬP...' : 'ĐĂNG NHẬP')
                  : mode === 'forgot'
                  ? (submitting ? 'ĐANG GỬI MÃ OTP...' : 'GỬI MÃ ĐẶT LẠI MẬT KHẨU')
                  : (submitting ? 'ĐANG GỬI MÃ OTP...' : 'TIẾP TỤC XÁC THỰC')}
              </span>
              <ArrowRight size={14} />
            </button>

            {mode === 'register' && (
              <p className="text-center text-[11px] font-mono text-gt-text-dim leading-relaxed pt-1">
                Bằng việc tạo tài khoản, bạn đồng ý với{' '}
                <Link
                  href="/terms"
                  onClick={onClose}
                  className="text-gt-cyan hover:underline font-semibold"
                >
                  Điều khoản sử dụng &amp; Chính sách cộng đồng
                </Link>{' '}
                của GameTrust.
              </p>
            )}

            {mode === 'forgot' && (
              <div className="text-center pt-1">
                <button
                  type="button"
                  onClick={() => handleSwitchMode('login')}
                  className="inline-flex items-center gap-1.5 text-gt-text-dim hover:text-gt-cyan transition-colors cursor-pointer text-xs"
                >
                  <ArrowLeft size={14} />
                  <span>Quay lại đăng nhập</span>
                </button>
              </div>
            )}
          </form>
        )}

      </div>
    </div>
  );
};

