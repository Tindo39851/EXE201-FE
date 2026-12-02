'use client';

import React, { useState, useEffect } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { getApiErrorMessage } from '@/services/api-client';
import { X, Lock, Mail, User, ArrowRight, ArrowLeft, KeyRound, RotateCw, Eye, EyeOff } from 'lucide-react';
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
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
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
    setShowPassword(false);
    setShowConfirmPassword(false);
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

  const getPasswordPolicyError = (value: string, label = 'Mật khẩu') => {
    if (value.length < 6) return `${label} phải chứa ít nhất 6 ký tự.`;
    if (!/\p{Lu}/u.test(value)) return `${label} phải có ít nhất 1 chữ in hoa.`;
    if (!/[^\p{L}\p{N}\s]/u.test(value)) return `${label} phải có ít nhất 1 ký tự đặc biệt.`;
    return null;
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
      const passwordPolicyError = getPasswordPolicyError(password);
      if (passwordPolicyError) {
        setErrorMsg(passwordPolicyError);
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
      const passwordPolicyError = getPasswordPolicyError(password, 'Mật khẩu mới');
      if (passwordPolicyError) {
        setErrorMsg(passwordPolicyError);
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
      ? 'w-full'
      : 'fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm'}>
      {/* Click outside backdrop */}
      {variant === 'modal' && <div className="absolute inset-0" onClick={onClose}></div>}

      {/* Modal Box */}
      <div className={`relative z-10 w-full max-w-md bg-[#111C2E] p-6 sm:p-8 rounded-2xl ${variant === 'embedded'
        ? 'mx-auto border border-[#29384D]'
        : 'border border-[#29384D] shadow-2xl'}`}>

        {/* Close Button */}
        {variant === 'modal' && (
          <button
            onClick={onClose}
            aria-label="Đóng"
            className="absolute top-4 right-4 text-gt-text-dim hover:text-white p-1.5 rounded-lg hover:bg-white/[0.06] transition-colors cursor-pointer"
          >
            <X size={18} />
          </button>
        )}

        {/* Header */}
        <div className="text-center mb-6">
          <Image
            src="/logo-mark.png"
            alt="GameTrust Logo"
            width={616}
            height={368}
            className="h-9 w-auto mx-auto mb-3 object-contain"
          />
          <h2 className="font-heading text-xl font-semibold text-white">
            {mode === 'login'
              ? 'Đăng nhập'
              : mode === 'forgot'
              ? (step === 'otp' ? 'Đặt lại mật khẩu' : 'Khôi phục mật khẩu')
              : step === 'otp'
              ? 'Xác thực bảo mật'
              : 'Tạo tài khoản'}
          </h2>
          <p className="text-xs text-gt-text-dim mt-1">
            {mode === 'login'
              ? 'Nhập thông tin tài khoản GameTrust của bạn'
              : mode === 'forgot'
              ? (step === 'otp' ? 'Nhập mã OTP 6 số và mật khẩu mới' : 'Xác thực email tài khoản để đặt lại mật khẩu')
              : step === 'otp'
              ? 'Nhập mã OTP 6 số đã gửi về email của bạn'
              : 'Tham gia cộng đồng kết nối game thủ uy tín GameTrust'}
          </p>
        </div>

        {/* Tab switch (only in login/register form step) */}
        {step === 'form' && mode !== 'forgot' && (
          <div className="grid grid-cols-2 gap-1 border border-[#29384D] mb-6 rounded-xl p-1 bg-[#0B1220]">
            <button
              type="button"
              onClick={() => handleSwitchMode('login')}
              className={`py-2 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                mode === 'login'
                  ? 'bg-gt-cyan text-black font-semibold'
                  : 'text-gt-text-dim hover:text-white'
              }`}
            >
              Đăng nhập
            </button>
            <button
              type="button"
              onClick={() => handleSwitchMode('register')}
              className={`py-2 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                mode === 'register'
                  ? 'bg-gt-primary text-white font-semibold'
                  : 'text-gt-text-dim hover:text-white'
              }`}
            >
              Tạo tài khoản
            </button>
          </div>
        )}

        {isSuccess ? (
          <div className="py-10 text-center space-y-3">
            <div className="w-12 h-12 mx-auto rounded-full bg-gt-green/15 border border-gt-green/40 text-gt-green flex items-center justify-center text-xl">
              ✓
            </div>
            <h3 className="font-heading text-lg font-semibold text-gt-green">
              {mode === 'login' ? 'Đăng nhập thành công' : 'Tạo tài khoản thành công'}
            </h3>
            <p className="text-xs text-gt-text-dim">Đang đồng bộ hồ sơ người chơi...</p>
          </div>
        ) : step === 'otp' ? (
          /* STEP 2: OTP VERIFICATION */
          <form onSubmit={handleVerifyOtp} className="space-y-4 text-xs">
            {errorMsg && (
              <div className="p-2.5 bg-gt-red/10 border border-gt-red/40 text-gt-red rounded-lg text-xs">
                {errorMsg}
              </div>
            )}
            {successNotice && (
              <div className="p-2.5 bg-gt-cyan/10 border border-gt-cyan/40 text-gt-cyan rounded-lg text-xs">
                {successNotice}
              </div>
            )}

            <div className="bg-[#0B1220] border border-[#29384D] p-3 rounded-xl space-y-1">
              <div className="flex items-center gap-2 text-gt-text-dim">
                <Mail size={14} className="text-gt-cyan" />
                <span>Mã xác thực đã được gửi tới:</span>
              </div>
              <div className="font-semibold text-white break-all text-sm">
                {email}
              </div>
            </div>

            <div>
              <label className="text-gt-text-dim mb-2 flex justify-between items-center font-medium">
                <span>Nhập mã OTP 6 số</span>
                <span className={`font-mono text-xs tabular-nums ${countdown < 60 ? 'text-gt-red' : 'text-gt-cyan'}`}>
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
                  className="w-full bg-[#0B1220] border border-[#29384D] hover:border-gt-cyan/60 focus:border-gt-cyan focus:outline-none pl-10 pr-3 py-3 text-center text-xl font-mono tracking-[0.45em] text-white rounded-lg transition-colors tabular-nums"
                />
              </div>
              <p className="text-[11px] text-gt-text-dim mt-1.5 text-center">
                Kiểm tra hộp thư đến hoặc thư mục Spam để lấy mã xác thực.
              </p>
            </div>

            {mode === 'forgot' && (
              <>
                <div>
                  <label className="block text-gt-text-dim font-medium mb-1">
                    Mật khẩu mới
                  </label>
                  <div className="relative">
                    <Lock size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-gt-text-dim" />
                    <input
                      type={showPassword ? 'text' : 'password'}
                      required
                      minLength={6}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Nhập mật khẩu mới (tối thiểu 6 ký tự)"
                      className="w-full bg-[#0B1220] border border-[#29384D] focus:border-gt-cyan focus:outline-none pl-9 pr-11 py-2.5 text-white rounded-lg transition-colors"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((visible) => !visible)}
                      aria-label={showPassword ? 'Ẩn mật khẩu mới' : 'Hiện mật khẩu mới'}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-gt-text-dim hover:text-gt-cyan transition-colors cursor-pointer"
                    >
                      {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
                    </button>
                  </div>
                </div>

                <div>
                  <label className="block text-gt-text-dim font-medium mb-1">
                    Xác nhận mật khẩu mới
                  </label>
                  <div className="relative">
                    <Lock size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-gt-text-dim" />
                    <input
                      type={showConfirmPassword ? 'text' : 'password'}
                      required
                      minLength={6}
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder="Nhập lại mật khẩu mới"
                      className="w-full bg-[#0B1220] border border-[#29384D] focus:border-gt-cyan focus:outline-none pl-9 pr-11 py-2.5 text-white rounded-lg transition-colors"
                    />
                    <button
                      type="button"
                      onClick={() => setShowConfirmPassword((visible) => !visible)}
                      aria-label={showConfirmPassword ? 'Ẩn xác nhận mật khẩu' : 'Hiện xác nhận mật khẩu'}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-gt-text-dim hover:text-gt-cyan transition-colors cursor-pointer"
                    >
                      {showConfirmPassword ? <EyeOff size={17} /> : <Eye size={17} />}
                    </button>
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
                <span className="tabular-nums">{countdown > 240 ? `Gửi lại (${countdown - 240}s)` : 'Gửi lại mã OTP'}</span>
              </button>
            </div>

            <button
              type="submit"
              disabled={submitting || otp.length !== 6 || countdown === 0}
              className="w-full py-3 mt-2 font-sans text-xs font-semibold transition-colors duration-150 rounded-lg flex items-center justify-center gap-2 cursor-pointer active:scale-[0.98] disabled:opacity-50 disabled:cursor-not-allowed bg-gt-primary hover:bg-blue-500 text-white"
            >
              <span>
                {mode === 'forgot'
                  ? (submitting ? 'Đang đặt lại...' : 'Đặt lại mật khẩu')
                  : (submitting ? 'Đang xác thực...' : 'Xác thực & hoàn tất đăng ký')}
              </span>
              <ArrowRight size={14} />
            </button>
          </form>
        ) : (
          /* STEP 1: FORM (LOGIN, REGISTER, OR FORGOT PASSWORD STEP 1) */
          <form onSubmit={handleSubmitForm} className="space-y-4 text-xs">
            {errorMsg && (
              <div className="p-2.5 bg-gt-red/10 border border-gt-red/40 text-gt-red rounded-lg text-xs">
                {errorMsg}
              </div>
            )}
            {successNotice && (
              <div className="p-2.5 bg-gt-cyan/10 border border-gt-cyan/40 text-gt-cyan rounded-lg text-xs">
                {successNotice}
              </div>
            )}
            {mode === 'register' && (
              <div>
                <label className="block text-gt-text-dim font-medium mb-1">
                  Tên hiển thị / Username
                </label>
                <div className="relative">
                  <User size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-gt-text-dim" />
                  <input
                    type="text"
                    required
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    placeholder="VD: PhantomReaper"
                    className="w-full bg-[#0B1220] border border-[#29384D] focus:border-gt-cyan focus:outline-none pl-9 pr-3 py-2.5 text-white rounded-lg transition-colors"
                  />
                </div>
              </div>
            )}

            <div>
              <label className="block text-gt-text-dim font-medium mb-1">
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
                  className="w-full bg-[#0B1220] border border-[#29384D] focus:border-gt-cyan focus:outline-none pl-9 pr-3 py-2.5 text-white rounded-lg transition-colors"
                />
              </div>
            </div>

            {mode !== 'forgot' && (
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="block text-gt-text-dim font-medium">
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
                    type={showPassword ? 'text' : 'password'}
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••••••"
                    className="w-full bg-[#0B1220] border border-[#29384D] focus:border-gt-cyan focus:outline-none pl-9 pr-11 py-2.5 text-white rounded-lg transition-colors"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((visible) => !visible)}
                    aria-label={showPassword ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-gt-text-dim hover:text-gt-cyan transition-colors cursor-pointer"
                  >
                    {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
                  </button>
                </div>
              </div>
            )}

            {mode === 'register' && (
              <div>
                <label className="block text-gt-text-dim font-medium mb-1">
                  Xác nhận mật khẩu
                </label>
                <div className="relative">
                  <Lock size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-gt-text-dim" />
                  <input
                    type={showConfirmPassword ? 'text' : 'password'}
                    required
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Nhập lại mật khẩu"
                    className="w-full bg-[#0B1220] border border-[#29384D] focus:border-gt-cyan focus:outline-none pl-9 pr-11 py-2.5 text-white rounded-lg transition-colors"
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirmPassword((visible) => !visible)}
                    aria-label={showConfirmPassword ? 'Ẩn xác nhận mật khẩu' : 'Hiện xác nhận mật khẩu'}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-gt-text-dim hover:text-gt-cyan transition-colors cursor-pointer"
                  >
                    {showConfirmPassword ? <EyeOff size={17} /> : <Eye size={17} />}
                  </button>
                </div>
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-3 mt-2 font-sans text-xs font-semibold transition-colors duration-150 rounded-lg flex items-center justify-center gap-2 cursor-pointer active:scale-[0.98] disabled:opacity-60 bg-gt-primary hover:bg-blue-500 text-white"
            >
              <span>
                {mode === 'login'
                  ? (submitting ? 'Đang đăng nhập...' : 'Đăng nhập')
                  : mode === 'forgot'
                  ? (submitting ? 'Đang gửi mã OTP...' : 'Gửi mã đặt lại mật khẩu')
                  : (submitting ? 'Đang gửi mã OTP...' : 'Tiếp tục xác thực')}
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

