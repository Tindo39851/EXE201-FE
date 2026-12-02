'use client';

import React, { useState, useEffect, Suspense, useCallback } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useSearchParams, useRouter } from 'next/navigation';
import Navbar from '@/components/layout/Navbar';
import {
  ArrowLeft,
  ArrowRight,
  QrCode,
  Copy,
  Check,
  Clock,
  Sparkles,
  ExternalLink,
  RefreshCw,
  Coins,
  CheckCircle2,
  Home,
  PlusCircle,
  XCircle,
  Lock,
  LogIn,
  UserPlus,
} from 'lucide-react';
import { AuthModal } from '@/components/ui/AuthModal';
import { useAuth } from '@/contexts/AuthContext';
import { walletService } from '@/features/wallet/services/wallet.service';
import { getApiErrorMessage } from '@/services/api-client';

interface PresetItem {
  label: string;
  value: number;
  sub: string;
}

interface ToastState {
  type: 'success' | 'error' | 'info';
  message: string;
}

const PRESET_AMOUNTS: PresetItem[] = [
  { label: '10k', value: 10000, sub: '10.000 đ' },
  { label: '50k', value: 50000, sub: '50.000 đ' },
  { label: '100k', value: 100000, sub: '100.000 đ' },
  { label: '200k', value: 200000, sub: '200.000 đ' },
  { label: '500k', value: 500000, sub: '500.000 đ' },
];

function WalletContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const { user, loading: authLoading } = useAuth();

  const statusParam = searchParams.get('status');
  const orderCodeParam = searchParams.get('orderCode');

  const [authOpen, setAuthOpen] = useState(false);
  const [authMode, setAuthMode] = useState<'login' | 'register'>('login');
  const [balance, setBalance] = useState<number>(0);
  const [selectedAmount, setSelectedAmount] = useState<number>(50000);
  const [customAmount, setCustomAmount] = useState<string>('');

  const [timeLeft, setTimeLeft] = useState<number>(899);
  const [copiedField, setCopiedField] = useState<string | null>(null);
  const [isCreatingOrder, setIsCreatingOrder] = useState<boolean>(false);
  const [isPolling, setIsPolling] = useState<boolean>(false);
  const [cancellingOrderCode, setCancellingOrderCode] = useState<number | null>(null);
  const [toast, setToast] = useState<ToastState | null>(null);
  const [manualRef, setManualRef] = useState<string>('');

  const [transferNote, setTransferNote] = useState<string>('');
  const [orderCode, setOrderCode] = useState<number | null>(null);
  const [accountNumber, setAccountNumber] = useState<string>('0838939851');
  const [accountName, setAccountName] = useState<string>('DO TRONG TIN');
  const [bankName, setBankName] = useState<string>('MBBank');
  const [checkoutUrl, setCheckoutUrl] = useState<string | undefined>(undefined);
  const [qrUrl, setQrUrl] = useState<string>('');
  const [qrFallbackUsed, setQrFallbackUsed] = useState<boolean>(false);

  const [showSuccessScreen, setShowSuccessScreen] = useState<boolean>(false);
  const [successOrderDetails, setSuccessOrderDetails] = useState<{
    orderCode: number;
    amount: number;
    newBalance: number;
  } | null>(null);

  const showToast = useCallback((type: ToastState['type'], message: string) => {
    setToast({ type, message });
    window.setTimeout(() => {
      setToast(prev => (prev?.message === message ? null : prev));
    }, 4500);
  }, []);

  const refreshUserData = useCallback(async () => {
    if (!user) return;
    try {
      const currentBal = await walletService.getBalance();
      setBalance(currentBal);
      window.dispatchEvent(new CustomEvent('wallet:balance-updated', { detail: currentBal }));
    } catch (error) {
      showToast('error', getApiErrorMessage(error, 'Không thể tải số dư ví.'));
    }
  }, [showToast, user]);

  const generateOrder = useCallback(
    async (amountVnd: number) => {
      if (!user) {
        setAuthMode('login');
        setAuthOpen(true);
        return;
      }
      if (amountVnd < 10000) {
        showToast('error', 'Số tiền nạp tối thiểu là 10.000 VNĐ.');
        return;
      }
      setIsCreatingOrder(true);
      setQrFallbackUsed(false);
      try {
        const order = await walletService.createPayOSPaymentLink(amountVnd, 'PAYOS');
        setTransferNote(order.transferNote);
        setOrderCode(order.orderCode);
        setAccountNumber(order.accountNumber);
        setAccountName(order.accountName);
        setBankName(order.bankName);
        setQrUrl(order.qrUrl);
        setCheckoutUrl(order.checkoutUrl);
        setTimeLeft(899);
        void refreshUserData();
      } catch (error: unknown) {
        showToast(
          'error',
          getApiErrorMessage(error, 'Không thể tạo mã VietQR. Vui lòng thử lại hoặc hủy bớt lệnh đang chờ.')
        );
      } finally {
        setIsCreatingOrder(false);
      }
    },
    [refreshUserData, showToast, user]
  );

  useEffect(() => {
    if (authLoading) return;
    if (!user) {
      const resetTimer = window.setTimeout(() => {
        setBalance(0);
        setOrderCode(null);
        setQrUrl('');
        setQrFallbackUsed(false);
        setCheckoutUrl(undefined);
        setTransferNote('');
        setShowSuccessScreen(false);
        setSuccessOrderDetails(null);
      }, 0);
      return () => window.clearTimeout(resetTimer);
    }
    const timer = window.setTimeout(() => {
      void refreshUserData();
    }, 0);
    return () => window.clearTimeout(timer);
  }, [authLoading, user, refreshUserData]);

  useEffect(() => {
    if (authLoading || !user) return;
    if (statusParam === 'success' && orderCodeParam) {
      const code = parseInt(orderCodeParam, 10);
      if (!isNaN(code)) {
        const timer = window.setTimeout(async () => {
          try {
            const res = await walletService.checkPaymentStatus(code);
            const updatedBal = await walletService.getBalance();
            setBalance(updatedBal);
            window.dispatchEvent(new CustomEvent('wallet:balance-updated', { detail: updatedBal }));
            setSuccessOrderDetails({
              orderCode: code,
              amount: res.amountVnd || 0,
              newBalance: updatedBal,
            });
          } catch {
            try {
              const currentBalance = await walletService.getBalance();
              setSuccessOrderDetails({
                orderCode: code,
                amount: 0,
                newBalance: currentBalance,
              });
            } catch {
              setSuccessOrderDetails({
                orderCode: code,
                amount: 0,
                newBalance: 0,
              });
            }
          } finally {
            setShowSuccessScreen(true);
          }
        }, 0);
        return () => window.clearTimeout(timer);
      }
    }
  }, [authLoading, user, statusParam, orderCodeParam]);

  useEffect(() => {
    if (authLoading || !user || showSuccessScreen || !orderCode) return;

    const pollInterval = setInterval(async () => {
      try {
        const res = await walletService.checkPaymentStatus(orderCode);
        if (res.isPaid) {
          clearInterval(pollInterval);
          const updatedBal = await walletService.getBalance();
          setBalance(updatedBal);
          window.dispatchEvent(new CustomEvent('wallet:balance-updated', { detail: updatedBal }));
          setSuccessOrderDetails({
            orderCode,
            amount: res.amountVnd || selectedAmount,
            newBalance: updatedBal,
          });
          setShowSuccessScreen(true);
        }
      } catch {
        // quiet polling failure
      }
    }, 4000);

    return () => clearInterval(pollInterval);
  }, [authLoading, user, orderCode, showSuccessScreen, selectedAmount]);

  useEffect(() => {
    if (!orderCode) return;
    const timer = setInterval(() => {
      setTimeLeft(prev => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, [orderCode]);

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  const clearActiveOrder = () => {
    setOrderCode(null);
    setQrUrl('');
    setQrFallbackUsed(false);
    setCheckoutUrl(undefined);
    setTransferNote('');
  };

  const handleSelectPreset = (amount: number) => {
    setSelectedAmount(amount);
    setCustomAmount('');
    clearActiveOrder();
  };

  const parseCustomInput = (input: string): number => {
    const clean = input.trim().toLowerCase();
    if (clean.endsWith('k')) {
      const num = parseFloat(clean.slice(0, -1));
      return isNaN(num) ? 0 : Math.round(num * 1000);
    }
    const num = parseFloat(clean.replace(/[^0-9]/g, ''));
    return isNaN(num) ? 0 : num;
  };

  const handleCustomAmountChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    setCustomAmount(val);
    const parsed = parseCustomInput(val);
    if (parsed > 0) {
      setSelectedAmount(parsed);
      clearActiveOrder();
    }
  };

  const currentDepositAmount = selectedAmount > 0 ? selectedAmount : 0;
  const balanceAfter = balance + currentDepositAmount;

  const handleCopyField = async (fieldKey: string, value: string, label: string) => {
    if (!value) return;
    try {
      await navigator.clipboard.writeText(value);
      setCopiedField(fieldKey);
      window.setTimeout(() => {
        setCopiedField(prev => (prev === fieldKey ? null : prev));
      }, 2000);
    } catch {
      showToast('error', `Không thể sao chép ${label.toLowerCase()}.`);
    }
  };

  const handleCancelOrder = async (targetOrderCode: number) => {
    setCancellingOrderCode(targetOrderCode);
    try {
      await walletService.cancelOrder(targetOrderCode);
      if (orderCode === targetOrderCode) {
        clearActiveOrder();
      }
      await refreshUserData();
      showToast('info', `Đã hủy lệnh nạp tiền #${targetOrderCode}.`);
    } catch (error) {
      showToast('error', getApiErrorMessage(error, 'Không thể hủy lệnh nạp tiền.'));
    } finally {
      setCancellingOrderCode(null);
    }
  };

  const handleCheckStatus = async () => {
    if (!orderCode) return;
    setIsPolling(true);
    try {
      const res = await walletService.checkPaymentStatus(orderCode);
      const updatedBal = await walletService.getBalance();
      setBalance(updatedBal);
      window.dispatchEvent(new CustomEvent('wallet:balance-updated', { detail: updatedBal }));

      if (res.isPaid) {
        setSuccessOrderDetails({
          orderCode,
          amount: res.amountVnd || currentDepositAmount,
          newBalance: updatedBal,
        });
        setShowSuccessScreen(true);
      } else {
        showToast('info', `Đơn hàng #${orderCode} đang chờ thanh toán qua ngân hàng.`);
      }
    } catch {
      showToast('error', 'Đang kết nối cổng PayOS, vui lòng thử lại sau giây lát.');
    } finally {
      setIsPolling(false);
    }
  };

  const handleCheckByRef = async () => {
    if (!manualRef.trim()) return;
    setIsPolling(true);
    try {
      const res = await walletService.checkByRef(manualRef.trim());
      const updatedBal = await walletService.getBalance();
      setBalance(updatedBal);
      window.dispatchEvent(new CustomEvent('wallet:balance-updated', { detail: updatedBal }));

      if (res.isPaid) {
        setSuccessOrderDetails({
          orderCode: res.orderCode || orderCode || 0,
          amount: res.amountVnd || currentDepositAmount,
          newBalance: updatedBal,
        });
        setShowSuccessScreen(true);
      } else {
        showToast('info', res.message || `Mã ${manualRef} đang chờ xử lý.`);
      }
    } catch {
      showToast('error', 'Không thể kiểm tra mã giao dịch.');
    } finally {
      setIsPolling(false);
    }
  };

  const handleContinueDepositing = () => {
    setShowSuccessScreen(false);
    setSuccessOrderDetails(null);
    router.push('/wallet');
    void generateOrder(selectedAmount);
  };

  const directVietQrUrl = `https://img.vietqr.io/image/970422-${accountNumber}-compact2.png?amount=${currentDepositAmount}&addInfo=${encodeURIComponent(
    transferNote || `GT${orderCode ?? ''}`
  )}&accountName=${encodeURIComponent(accountName)}`;
  const effectiveQrUrl = qrFallbackUsed ? directVietQrUrl : qrUrl;

  const transferRows = [
    {
      key: 'bank',
      label: 'Ngân hàng thụ hưởng',
      displayValue: bankName,
      copyValue: bankName,
      highlight: false,
    },
    {
      key: 'accountNumber',
      label: 'Số tài khoản',
      displayValue: accountNumber,
      copyValue: accountNumber,
      highlight: false,
    },
    {
      key: 'accountName',
      label: 'Chủ tài khoản',
      displayValue: accountName,
      copyValue: accountName,
      highlight: false,
    },
    {
      key: 'amount',
      label: 'Số tiền chuyển khoản',
      displayValue: `${currentDepositAmount.toLocaleString('vi-VN')} VNĐ`,
      copyValue: String(currentDepositAmount),
      highlight: false,
    },
    {
      key: 'note',
      label: 'Nội dung chuyển khoản (bắt buộc)',
      displayValue: transferNote || 'Bấm "Tạo mã QR nạp tiền" để lấy mã',
      copyValue: transferNote,
      highlight: Boolean(transferNote),
    },
  ];

  if (authLoading) {
    return (
      <div className="min-h-screen bg-[#0B1220] text-gt-text font-sans flex flex-col">
        <Navbar />
        <div className="flex-1 flex flex-col items-center justify-center gap-3 text-gt-cyan pt-16">
          <RefreshCw className="w-7 h-7 animate-spin" />
          <span className="text-sm text-gray-400">Đang kiểm tra phiên đăng nhập...</span>
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="min-h-screen bg-[#0B1220] text-gt-text font-sans flex flex-col selection:bg-gt-cyan selection:text-black">
        <Navbar />
        <AuthModal
          key={authMode}
          isOpen={authOpen}
          onClose={() => setAuthOpen(false)}
          defaultMode={authMode}
        />

        <main className="flex-1 flex items-center justify-center px-4 pt-24 pb-16">
          <div className="w-full max-w-lg rounded-2xl border border-[#29384D] bg-[#111C2E] p-8 sm:p-10 text-center space-y-6">
            <div className="mx-auto w-16 h-16 rounded-2xl bg-amber-500/10 border border-amber-500/40 flex items-center justify-center text-amber-400">
              <Lock className="w-8 h-8" />
            </div>

            <div className="space-y-2">
              <div className="text-xs font-semibold uppercase tracking-widest text-gt-cyan">
                Bảo mật ví GameTrust
              </div>
              <h1 className="text-2xl font-bold text-white">
                Vui lòng đăng nhập để nạp tiền
              </h1>
              <p className="text-sm text-gray-400 leading-relaxed">
                Bạn cần có tài khoản GameTrust để tạo mã QR nạp tiền, đối soát giao dịch tự động và bảo vệ số dư ví của mình.
              </p>
            </div>

            <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => {
                  setAuthMode('login');
                  setAuthOpen(true);
                }}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-gt-cyan hover:bg-cyan-300 text-black font-bold text-sm transition-colors cursor-pointer"
              >
                <LogIn className="w-4 h-4" />
                <span>Đăng nhập</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setAuthMode('register');
                  setAuthOpen(true);
                }}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-[#18263B] hover:bg-gray-800 border border-gt-cyan/40 text-white font-semibold text-sm transition-colors cursor-pointer"
              >
                <UserPlus className="w-4 h-4 text-gt-cyan" />
                <span>Tạo tài khoản</span>
              </button>
            </div>

            <div className="pt-2">
              <Link
                href="/"
                className="inline-flex items-center gap-1.5 text-xs text-gray-400 hover:text-gt-cyan transition-colors"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Quay lại trang chủ</span>
              </Link>
            </div>
          </div>
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#0B1220] text-gt-text font-sans selection:bg-gt-cyan selection:text-black">
      <Navbar />

      {toast && (
        <div
          role="alert"
          className={`fixed top-20 left-3 right-3 sm:left-auto sm:right-6 z-50 sm:max-w-md px-4 sm:px-5 py-3.5 rounded-xl border shadow-2xl flex items-center gap-3 text-sm font-medium ${
            toast.type === 'error'
              ? 'bg-rose-950/95 border-rose-500/70 text-rose-200'
              : toast.type === 'success'
              ? 'bg-emerald-950/95 border-emerald-500/70 text-emerald-200'
              : 'bg-[#111C2E]/95 border-gt-cyan/70 text-cyan-100'
          }`}
        >
          {toast.type === 'error' ? (
            <XCircle className="w-5 h-5 text-rose-400 shrink-0" />
          ) : (
            <Sparkles className="w-5 h-5 text-gt-cyan shrink-0" />
          )}
          <span>{toast.message}</span>
        </div>
      )}

      <main className="pt-24 pb-20 px-4 md:px-8 max-w-7xl mx-auto space-y-8">
        {showSuccessScreen ? (
          <div className="max-w-2xl mx-auto my-8">
            <div className="bg-[#111C2E] border border-emerald-500/40 rounded-2xl p-8 sm:p-10 text-center relative overflow-hidden">
              <div className="mx-auto w-20 h-20 mb-6 rounded-full bg-emerald-500/10 border-2 border-emerald-400 flex items-center justify-center">
                <CheckCircle2 className="w-11 h-11 text-emerald-400" />
              </div>

              <div className="text-xs font-semibold text-emerald-400 uppercase tracking-widest mb-2">
                Giao dịch hoàn tất
              </div>

              <h1 className="text-2xl sm:text-3xl font-bold text-white mb-3">
                Bạn đã thanh toán thành công!
              </h1>

              <p className="text-sm text-gray-300 max-w-md mx-auto mb-8 leading-relaxed">
                Hệ thống đã xác nhận thanh toán qua cổng <strong className="text-white">PayOS VietQR</strong> và cộng số dư vào ví GameTrust của bạn.
              </p>

              <div className="bg-[#18263B] border border-gray-800 rounded-2xl p-6 text-left space-y-3.5 mb-8 text-sm">
                {successOrderDetails?.orderCode ? (
                  <div className="flex justify-between items-center">
                    <span className="text-gray-400">Mã giao dịch</span>
                    <span className="font-semibold text-white tabular-nums">
                      #{successOrderDetails.orderCode}
                    </span>
                  </div>
                ) : null}
                {successOrderDetails?.amount ? (
                  <div className="flex justify-between items-center">
                    <span className="text-gray-400">Số tiền nạp</span>
                    <span className="font-bold text-emerald-400 text-lg tabular-nums">
                      +{successOrderDetails.amount.toLocaleString('vi-VN')} đ
                    </span>
                  </div>
                ) : null}
                <div className="h-px bg-gray-800" />
                <div className="flex justify-between items-center text-base">
                  <span className="text-gray-200 font-semibold">Số dư hiện tại trong ví</span>
                  <span className="font-bold text-2xl text-yellow-400 tabular-nums">
                    {balance.toLocaleString('vi-VN')} đ
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <button
                  type="button"
                  onClick={handleContinueDepositing}
                  className="py-3.5 px-6 rounded-xl bg-gt-cyan hover:bg-cyan-300 text-black font-bold text-sm flex items-center justify-center gap-2 transition-colors cursor-pointer"
                >
                  <PlusCircle className="w-5 h-5" />
                  <span>Tiếp tục nạp tiền</span>
                </button>

                <Link
                  href="/"
                  onClick={() => setShowSuccessScreen(false)}
                  className="py-3.5 px-6 rounded-xl bg-gray-900 border border-gray-700 hover:border-gray-500 text-white font-semibold text-sm flex items-center justify-center gap-2 transition-colors hover:bg-gray-800"
                >
                  <Home className="w-5 h-5 text-gray-400" />
                  <span>Về trang chủ</span>
                </Link>
              </div>
            </div>
          </div>
        ) : (
          <>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <Link
                href="/profile"
                className="inline-flex items-center gap-2 text-xs font-medium text-gray-400 hover:text-gt-cyan transition-colors group"
              >
                <ArrowLeft size={14} className="group-hover:-translate-x-1 transition-transform text-gt-cyan" />
                <span>Quay lại hồ sơ</span>
              </Link>

              <Link
                href="/settings?tab=transactions"
                className="inline-flex items-center gap-1.5 text-xs font-medium text-gt-cyan hover:text-white transition-colors group"
              >
                <span>Lịch sử giao dịch</span>
                <ArrowRight size={14} className="group-hover:translate-x-0.5 transition-transform" />
              </Link>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 sm:gap-8 items-start">
                {/* Left Column: Deposit Amount & Breakdown */}
                <div className="lg:col-span-6 space-y-6">
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <label className="text-xs font-semibold text-gray-300 uppercase tracking-wider flex items-center gap-2">
                        <Coins size={15} className="text-gt-cyan" />
                        <span>Chọn mệnh giá nạp nhanh</span>
                      </label>
                      <span className="text-xs text-gray-500">Đơn vị: VNĐ</span>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-3">
                      {PRESET_AMOUNTS.map((preset) => {
                        const isSelected = selectedAmount === preset.value && !customAmount;
                        return (
                          <button
                            key={preset.label}
                            type="button"
                            onClick={() => handleSelectPreset(preset.value)}
                            className={`py-3.5 px-3 rounded-xl border transition-colors cursor-pointer text-center flex flex-col items-center justify-center ${
                              isSelected
                                ? 'bg-[#111C2E] border-gt-cyan text-gt-cyan'
                                : 'bg-[#111C2E]/60 border-[#29384D] text-white hover:border-[#384C68] hover:bg-[#111C2E]'
                            }`}
                          >
                            <span className="font-bold text-xl tabular-nums">{preset.label}</span>
                            <span className="text-[11px] text-gray-400 mt-0.5 tabular-nums">
                              {preset.sub}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="space-y-2">
                    <label
                      htmlFor="custom-amount-input"
                      className="text-xs font-semibold text-gray-300 flex flex-wrap items-center justify-between gap-2"
                    >
                      <span>Hoặc nhập số tiền khác (VNĐ)</span>
                      <span className="text-gray-500 font-normal">
                        VD: 50k, 150k, 250000
                      </span>
                    </label>
                    <div className="relative">
                      <input
                        id="custom-amount-input"
                        type="text"
                        placeholder="VD: 50k, 150000..."
                        value={customAmount}
                        onChange={handleCustomAmountChange}
                        className="w-full bg-[#111C2E] border border-gray-800 focus:border-gt-cyan rounded-xl py-3 pl-4 pr-28 sm:pr-36 text-white text-base font-semibold tabular-nums outline-none transition-colors"
                      />
                      <div className="absolute right-4 top-1/2 -translate-y-1/2 text-xs text-gt-cyan font-semibold tabular-nums">
                        {customAmount
                          ? `= ${parseCustomInput(customAmount).toLocaleString('vi-VN')} đ`
                          : 'VNĐ'}
                      </div>
                    </div>
                    <div className="text-xs text-gray-500 flex justify-between">
                      <span>Tối thiểu: 10.000 đ</span>
                      <span>Tối đa: 50.000.000 đ</span>
                    </div>
                  </div>

                  <div className="bg-[#111C2E] border border-gray-800 rounded-2xl p-5 space-y-3.5 text-sm">
                    <div className="flex justify-between items-center text-gray-300">
                      <span>Số tiền nạp</span>
                      <span className="font-semibold text-white tabular-nums">
                        {currentDepositAmount.toLocaleString('vi-VN')} đ
                      </span>
                    </div>

                    <div className="flex justify-between items-center text-gray-300">
                      <span>Phí giao dịch</span>
                      <span className="text-emerald-400 font-semibold">0 đ (Miễn phí)</span>
                    </div>

                    <div className="h-px bg-gray-800" />

                    <div className="flex justify-between items-center text-base">
                      <span className="text-gray-200 font-medium">Số dư dự kiến sau nạp</span>
                      <span className="font-bold text-xl text-yellow-400 tabular-nums">
                        {balanceAfter.toLocaleString('vi-VN')} đ
                      </span>
                    </div>
                  </div>
                </div>

                {/* Right Column: Clean Banking QR & 5 Separate Copy Rows */}
                <div className="lg:col-span-6 bg-[#111C2E] border border-gray-800 rounded-2xl p-6 sm:p-7 space-y-5 shadow-xl">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <h2 className="text-base font-bold text-white">Quét mã để nạp tiền</h2>
                      <p className="text-xs text-gray-400 mt-0.5">
                        Thanh toán ngân hàng an toàn qua PayOS VietQR
                      </p>
                    </div>

                    <div className="px-3 py-2 bg-gt-cyan text-black rounded-xl text-xs font-bold">
                      PayOS
                    </div>
                  </div>

                  {/* Clean QR Frame — No middle crossing beam */}
                  <div className="flex flex-col items-center">
                    <div className="p-3 bg-white rounded-2xl shadow-lg border border-gray-200">
                      {isCreatingOrder ? (
                        <div className="w-56 h-56 sm:w-60 sm:h-60 flex flex-col items-center justify-center bg-slate-950 rounded-xl text-gt-cyan gap-3">
                          <RefreshCw className="w-8 h-8 animate-spin" />
                          <span className="text-xs text-gray-300 font-medium">
                            Đang tạo mã VietQR...
                          </span>
                        </div>
                      ) : effectiveQrUrl ? (
                        <Image
                          src={effectiveQrUrl}
                          alt="Mã QR chuyển khoản VietQR"
                          width={240}
                          height={240}
                          unoptimized
                          className="w-56 h-56 sm:w-60 sm:h-60 object-contain rounded-xl bg-white"
                          onError={() => {
                            if (!qrFallbackUsed) {
                              setQrFallbackUsed(true);
                            }
                          }}
                        />
                      ) : (
                        <div className="w-56 h-56 sm:w-60 sm:h-60 flex flex-col items-center justify-center bg-[#0B1220] rounded-xl text-center p-5 gap-3.5">
                          <QrCode className="w-10 h-10 text-gt-cyan" />
                          <div className="text-xs text-gray-300">
                            Số tiền nạp:{' '}
                            <strong className="text-white tabular-nums">
                              {currentDepositAmount.toLocaleString('vi-VN')} VNĐ
                            </strong>
                          </div>
                          <button
                            type="button"
                            disabled={currentDepositAmount < 10000}
                            onClick={() => void generateOrder(currentDepositAmount)}
                            className="px-4 py-2.5 rounded-xl bg-gt-cyan text-black font-bold text-xs hover:bg-cyan-300 transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                          >
                            Tạo mã QR nạp tiền
                          </button>
                        </div>
                      )}
                    </div>

                    {orderCode && (
                      <div className="mt-3 flex items-center gap-4 text-xs text-gray-400">
                        <span className="inline-flex items-center gap-1.5">
                          <Clock className="w-3.5 h-3.5 text-gt-cyan" />
                          Hết hạn sau{' '}
                          <strong className="text-white tabular-nums">
                            {formatTime(timeLeft)}
                          </strong>
                        </span>
                        <button
                          type="button"
                          disabled={cancellingOrderCode === orderCode}
                          onClick={() => void handleCancelOrder(orderCode)}
                          className="text-rose-400 hover:text-rose-300 underline underline-offset-2 cursor-pointer disabled:opacity-50"
                        >
                          {cancellingOrderCode === orderCode ? 'Đang hủy...' : 'Hủy lệnh hiện tại'}
                        </button>
                      </div>
                    )}
                  </div>

                  {/* 5 Individual Bank Transfer Rows with Dedicated Copy Buttons */}
                  <div className="rounded-2xl border border-gray-800 bg-[#0B1220] divide-y divide-gray-800/80">
                    {transferRows.map((row) => (
                      <div
                        key={row.key}
                        className="flex items-center justify-between gap-3 px-4 py-3 text-sm"
                      >
                        <div className="min-w-0">
                          <div className="text-[11px] text-gray-400">{row.label}</div>
                          <div
                            className={`mt-0.5 font-semibold truncate tabular-nums ${
                              row.highlight ? 'text-gt-cyan text-base' : 'text-white'
                            }`}
                          >
                            {row.displayValue}
                          </div>
                        </div>
                        <button
                          type="button"
                          disabled={!row.copyValue}
                          onClick={() => void handleCopyField(row.key, row.copyValue, row.label)}
                          className={`shrink-0 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-medium transition-colors cursor-pointer disabled:opacity-35 disabled:cursor-not-allowed ${
                            copiedField === row.key
                              ? 'border-emerald-500/50 bg-emerald-500/15 text-emerald-300'
                              : 'border-gray-700 bg-[#18263B] text-gray-200 hover:border-gt-cyan/60 hover:text-gt-cyan'
                          }`}
                        >
                          {copiedField === row.key ? (
                            <>
                              <Check className="w-3.5 h-3.5" />
                              <span>Đã chép</span>
                            </>
                          ) : (
                            <>
                              <Copy className="w-3.5 h-3.5" />
                              <span>Sao chép</span>
                            </>
                          )}
                        </button>
                      </div>
                    ))}
                  </div>

                  {/* Hosted Checkout + Status Check Actions */}
                  <div className="space-y-2.5">
                    {checkoutUrl && (
                      <a
                        href={checkoutUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="w-full py-3 px-4 rounded-xl border border-emerald-500/50 bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-300 font-semibold text-xs flex items-center justify-center gap-2 transition-colors"
                      >
                        <ExternalLink className="w-4 h-4" />
                        <span>Mở cổng thanh toán PayOS trực tiếp</span>
                      </a>
                    )}

                    <button
                      type="button"
                      disabled={isPolling || !orderCode}
                      onClick={() => void handleCheckStatus()}
                      className="w-full py-3 px-4 rounded-xl border border-gray-700 hover:border-gt-cyan bg-[#18263B] text-white font-semibold text-xs flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:opacity-45"
                    >
                      <RefreshCw className={`w-4 h-4 text-gt-cyan ${isPolling ? 'animate-spin' : ''}`} />
                      <span>{isPolling ? 'Đang đối soát PayOS...' : 'Kiểm tra trạng thái thanh toán'}</span>
                    </button>

                    <div className="flex gap-2">
                      <input
                        type="text"
                        placeholder="Nhập mã giao dịch (VD: GT891725)..."
                        value={manualRef}
                        onChange={(e) => setManualRef(e.target.value)}
                        className="flex-1 bg-[#18263B] border border-gray-800 focus:border-gt-cyan rounded-xl px-3.5 py-2.5 text-white text-xs uppercase outline-none"
                      />
                      <button
                        type="button"
                        disabled={isPolling || !manualRef.trim()}
                        onClick={() => void handleCheckByRef()}
                        className="px-4 py-2.5 bg-gt-cyan/15 hover:bg-gt-cyan border border-gt-cyan/40 text-gt-cyan hover:text-black font-semibold text-xs rounded-xl transition-colors cursor-pointer disabled:opacity-40"
                      >
                        Đối soát
                      </button>
                    </div>

                  </div>
                </div>
            </div>
          </>
        )}
      </main>
    </div>
  );
}

export default function WalletPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#0B1220] flex items-center justify-center text-gt-cyan">
          <RefreshCw className="w-8 h-8 animate-spin" />
        </div>
      }
    >
      <WalletContent />
    </Suspense>
  );
}
