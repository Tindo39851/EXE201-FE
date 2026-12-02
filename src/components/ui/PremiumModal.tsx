'use client';

import Image from 'next/image';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  AlertCircle, ArrowRight, Bot, Check, Copy, Crown, ExternalLink,
  Loader2, QrCode, RefreshCw, ShieldCheck, Wallet, X, Zap,
} from 'lucide-react';
import { getApiErrorMessage } from '@/services/api-client';
import { useAuth } from '@/contexts/AuthContext';
import { useBodyScrollLock } from '@/hooks/useBodyScrollLock';
import { walletService } from '@/features/wallet/services/wallet.service';
import type { PayOSCheckoutData } from '@/features/wallet/types/wallet.types';

const PREMIUM_PRICE_VND = 49000;

interface PremiumModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess?: () => void;
}

export const PremiumModal: React.FC<PremiumModalProps> = ({ isOpen, onClose, onSuccess }) => {
  const { user } = useAuth();
  const isAlreadyPremium = Boolean(user?.isPremium);
  const [checkout, setCheckout] = useState<PayOSCheckoutData | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [payingWithWallet, setPayingWithWallet] = useState(false);
  const [walletBalance, setWalletBalance] = useState<number | null>(null);
  const [checking, setChecking] = useState(false);
  const [copiedField, setCopiedField] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isSuccess, setIsSuccess] = useState(false);
  const checkingRef = useRef(false);

  useEffect(() => {
    if (!isOpen) return;
    let active = true;
    const timer = window.setTimeout(() => {
      if (!active) return;
      setCheckout(null);
      setSubmitting(false);
      setPayingWithWallet(false);
      setChecking(false);
      setCopiedField(null);
      setErrorMsg(null);
      setIsSuccess(false);
      checkingRef.current = false;
      if (user && !isAlreadyPremium) {
        void walletService.getBalance()
          .then((bal) => {
            if (active) setWalletBalance(bal);
          })
          .catch(() => {});
      }
    }, 0);
    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [isOpen, isAlreadyPremium, user]);

  useEffect(() => {
    if (!isSuccess) return;
    const timer = window.setTimeout(() => {
      onSuccess?.();
      onClose();
    }, 1800);
    return () => window.clearTimeout(timer);
  }, [isSuccess, onClose, onSuccess]);

  useBodyScrollLock(isOpen);

  const checkPayment = useCallback(async (showLoading = true) => {
    if (!checkout || checkingRef.current || isSuccess) return;
    checkingRef.current = true;
    if (showLoading) setChecking(true);
    try {
      const status = await walletService.checkPaymentStatus(checkout.orderCode);
      if (status.isPaid || status.status.toUpperCase() === 'SUCCESS') {
        setIsSuccess(true);
        setErrorMsg(null);
        window.dispatchEvent(new CustomEvent('user:premium-updated'));
      } else if (['CANCELLED', 'FAILED'].includes(status.status.toUpperCase())) {
        setErrorMsg(status.message || 'Giao dịch không thành công. Vui lòng tạo lại mã thanh toán.');
      }
    } catch (error: unknown) {
      if (showLoading) setErrorMsg(getApiErrorMessage(error, 'Chưa thể kiểm tra giao dịch. Vui lòng thử lại.'));
    } finally {
      checkingRef.current = false;
      if (showLoading) setChecking(false);
    }
  }, [checkout, isSuccess]);

  useEffect(() => {
    if (!isOpen || !checkout || isSuccess) return;
    const timer = window.setInterval(() => void checkPayment(false), 4000);
    return () => window.clearInterval(timer);
  }, [checkPayment, checkout, isOpen, isSuccess]);

  if (!isOpen) return null;

  const createCheckout = async () => {
    if (isAlreadyPremium) return;
    setErrorMsg(null);
    setSubmitting(true);
    try {
      setCheckout(await walletService.createPremiumPaymentLink());
    } catch (error: unknown) {
      setErrorMsg(getApiErrorMessage(error, 'Không thể tạo mã thanh toán Premium. Vui lòng thử lại.'));
    } finally {
      setSubmitting(false);
    }
  };

  const payWithWallet = async () => {
    if (isAlreadyPremium) return;
    setErrorMsg(null);
    setPayingWithWallet(true);
    try {
      const updatedUser = await walletService.subscribePremiumWithWallet();
      if (typeof updatedUser.walletBalance === 'number') {
        setWalletBalance(updatedUser.walletBalance);
      }
      setIsSuccess(true);
    } catch (error: unknown) {
      setErrorMsg(getApiErrorMessage(error, 'Không thể thanh toán Premium bằng ví. Vui lòng thử lại.'));
    } finally {
      setPayingWithWallet(false);
    }
  };

  const effectiveBalance = walletBalance ?? user?.walletBalance ?? null;
  const canPayWithWallet = effectiveBalance !== null && effectiveBalance >= PREMIUM_PRICE_VND;
  const walletShortfall = effectiveBalance !== null ? Math.max(0, PREMIUM_PRICE_VND - effectiveBalance) : PREMIUM_PRICE_VND;

  const copyValue = async (field: string, value: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedField(field);
      window.setTimeout(() => setCopiedField(null), 1400);
    } catch {
      setErrorMsg('Trình duyệt không cho phép sao chép. Vui lòng sao chép thủ công.');
    }
  };

  const transferRows = checkout ? [
    { key: 'bank', label: 'Ngân hàng', value: checkout.bankName },
    { key: 'account', label: 'Số tài khoản', value: checkout.accountNumber },
    { key: 'name', label: 'Chủ tài khoản', value: checkout.accountName },
    { key: 'amount', label: 'Số tiền', value: `${checkout.amountVnd.toLocaleString('vi-VN')} VNĐ`, copy: String(checkout.amountVnd) },
    { key: 'note', label: 'Nội dung chuyển khoản', value: checkout.transferNote },
  ] : [];

  return (
    <div className="fixed inset-0 z-[110] flex items-center justify-center p-3 sm:p-4 bg-black/80 backdrop-blur-sm">
      <div className="absolute inset-0" onClick={onClose} />
      <div className="relative z-10 w-full max-w-3xl max-h-[92vh] overflow-y-auto bg-[#111C2E] border border-[#29384D] p-5 sm:p-7 rounded-2xl shadow-2xl">
        <button type="button" onClick={onClose} aria-label="Đóng" className="absolute top-4 right-4 z-20 text-gt-text-dim hover:text-white p-1.5 rounded-lg hover:bg-white/[0.06] transition-colors cursor-pointer"><X size={18} /></button>

        <div className="flex flex-col items-center text-center gap-2 pt-1 mb-5">
          <div className="p-3 rounded-full bg-amber-400/10 border border-amber-400/35">
            <Crown size={28} className="text-amber-400" />
          </div>
          <span className="font-mono text-xs text-amber-400 font-medium">GameTrust Premium</span>
          <h2 className="font-heading text-xl sm:text-2xl font-semibold text-white">Nâng cấp gói Premium</h2>
          <p className="text-sm text-gt-text-dim max-w-xl">Thanh toán nhanh bằng số dư Ví GameTrust hoặc quét mã QR PayOS để kích hoạt Premium ngay.</p>
        </div>

        {isSuccess ? (
          <div className="p-8 bg-amber-400/10 border border-amber-400/50 rounded-xl text-center flex flex-col items-center gap-3">
            <Crown size={40} className="text-amber-400" />
            <h3 className="font-heading text-xl font-semibold text-amber-300">Premium đã được kích hoạt</h3>
            <p className="text-sm text-gray-200">Tài khoản đã nhận thêm 30 ngày Premium và mở khóa toàn bộ tính năng AI.</p>
          </div>
        ) : (
          <div className={`grid gap-5 ${checkout ? 'lg:grid-cols-[0.9fr_1.1fr]' : ''}`}>
            <div className="space-y-4">
              <div className="border border-amber-400/30 bg-amber-400/5 rounded-xl p-4 flex items-end justify-between gap-3">
                <div><div className="font-mono text-xs text-amber-400">Gói Premium 30 ngày</div><div className="font-heading text-2xl font-semibold text-white mt-1 tabular-nums">49.000 đ</div></div>
                <div className="text-right text-xs text-gt-text-dim">Thanh toán một lần<br />Không tự động gia hạn</div>
              </div>

              <div className="border border-[#29384D] bg-[#0B1220] rounded-xl p-4 space-y-4">
                <Benefit icon={Bot} title="Gợi ý phòng bằng AI" description="Phân tích rank, chế độ và tính cách phòng phù hợp." />
                <Benefit icon={Zap} title="AI Coach 100 lượt/ngày" description="Hỗ trợ chiến thuật đa tựa game và ưu tiên tìm đội." />
                <Benefit icon={ShieldCheck} title="Huy hiệu Gold VIP" description="Hiển thị nổi bật tại phòng Voice và hồ sơ." />
              </div>

              {isAlreadyPremium && !checkout && (
                <div className="p-3.5 rounded-xl border border-emerald-400/40 bg-emerald-500/10 text-emerald-300 text-xs flex items-center gap-2">
                  <Check size={16} className="shrink-0" />
                  <span>
                    Tài khoản của bạn đang là hội viên <strong>Premium</strong>
                    {user?.premiumExpiresAt
                      ? ` (hiệu lực đến ${new Date(user.premiumExpiresAt).toLocaleDateString('vi-VN')})`
                      : ''}
                    . Không cần mua lại gói này.
                  </span>
                </div>
              )}

              {!checkout && isAlreadyPremium && (
                <button
                  type="button"
                  disabled
                  className="w-full py-3 font-sans font-semibold text-sm rounded-lg transition-colors flex items-center justify-center gap-2 bg-gray-800 border border-emerald-500/40 text-emerald-400 cursor-not-allowed opacity-75"
                >
                  <Check size={17} /> Đã kích hoạt Premium
                </button>
              )}

              {!checkout && !isAlreadyPremium && (
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between px-3.5 py-2.5 rounded-lg bg-[#0B1220] border border-[#29384D] text-xs font-mono">
                    <span className="text-gt-text-dim flex items-center gap-1.5">
                      <Wallet size={14} className="text-amber-400" />
                      Số dư Ví hiện tại
                    </span>
                    <span className={`font-semibold tabular-nums ${canPayWithWallet ? 'text-emerald-400' : 'text-amber-400'}`}>
                      {effectiveBalance !== null ? `${effectiveBalance.toLocaleString('vi-VN')} đ` : 'Đang kiểm tra...'}
                    </span>
                  </div>

                  {canPayWithWallet ? (
                    <>
                      <button
                        type="button"
                        onClick={() => void payWithWallet()}
                        disabled={payingWithWallet || submitting}
                        className="w-full py-3 font-sans font-semibold text-sm rounded-lg transition-colors flex items-center justify-center gap-2 bg-amber-400 hover:bg-amber-300 text-black cursor-pointer disabled:opacity-50"
                      >
                        {payingWithWallet ? (
                          <><Loader2 size={17} className="animate-spin" /> Đang trừ ví &amp; kích hoạt...</>
                        ) : (
                          <><Wallet size={17} /> Thanh toán bằng số dư Ví (49.000 đ) <ArrowRight size={16} /></>
                        )}
                      </button>

                      <button
                        type="button"
                        onClick={() => void createCheckout()}
                        disabled={submitting || payingWithWallet}
                        className="w-full py-2.5 font-sans font-semibold text-xs rounded-lg transition-colors flex items-center justify-center gap-2 border border-amber-400/50 bg-amber-400/10 hover:bg-amber-400/20 text-amber-300 cursor-pointer disabled:opacity-50"
                      >
                        {submitting ? (
                          <><Loader2 size={16} className="animate-spin" /> Đang tạo mã PayOS...</>
                        ) : (
                          <><QrCode size={16} /> Hoặc thanh toán trực tiếp qua QR PayOS</>
                        )}
                      </button>
                    </>
                  ) : (
                    <>
                      <button
                        type="button"
                        onClick={() => void createCheckout()}
                        disabled={submitting || payingWithWallet}
                        className="w-full py-3 font-sans font-semibold text-sm rounded-lg transition-colors flex items-center justify-center gap-2 bg-amber-400 hover:bg-amber-300 text-black cursor-pointer disabled:opacity-50"
                      >
                        {submitting ? (
                          <><Loader2 size={17} className="animate-spin" /> Đang tạo mã PayOS...</>
                        ) : (
                          <><QrCode size={17} /> Thanh toán trực tiếp qua QR PayOS <ArrowRight size={16} /></>
                        )}
                      </button>

                      <button
                        type="button"
                        disabled
                        className="w-full py-2.5 font-mono text-xs rounded-lg flex items-center justify-center gap-2 bg-[#0B1220] border border-[#29384D] text-gt-text-dim cursor-not-allowed opacity-70 tabular-nums"
                      >
                        <Wallet size={14} />
                        {effectiveBalance !== null
                          ? `Ví chưa đủ 49.000 đ (còn thiếu ${walletShortfall.toLocaleString('vi-VN')} đ)`
                          : 'Chưa có đủ số dư Ví để trừ trực tiếp'}
                      </button>
                    </>
                  )}
                </div>
              )}
            </div>

            {checkout && (
              <div className="border border-amber-400/25 bg-[#0B1220] rounded-xl p-4 sm:p-5 space-y-4">
                <div className="flex flex-col sm:flex-row gap-4 items-center sm:items-start">
                  <div className="p-2 bg-white rounded-xl shrink-0"><Image src={checkout.qrUrl} alt="Mã QR thanh toán Premium qua PayOS" width={190} height={190} unoptimized className="w-44 h-44 object-contain bg-white rounded-lg" /></div>
                  <div className="w-full divide-y divide-[#29384D]/70 border border-[#29384D] rounded-lg overflow-hidden">
                    {transferRows.map((row) => (
                      <div key={row.key} className="px-3 py-2 flex items-center justify-between gap-2">
                        <div className="min-w-0"><div className="text-[11px] text-gt-text-dim">{row.label}</div><div className={`text-xs font-semibold truncate tabular-nums ${row.key === 'note' ? 'text-amber-400' : 'text-white'}`}>{row.value}</div></div>
                        <button type="button" aria-label={`Sao chép ${row.label}`} onClick={() => void copyValue(row.key, row.copy || row.value)} className="shrink-0 p-1.5 text-gt-text-dim hover:text-amber-400 cursor-pointer">{copiedField === row.key ? <Check size={15} className="text-emerald-400" /> : <Copy size={15} />}</button>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="text-xs text-amber-200/90 bg-amber-400/10 border border-amber-400/20 rounded-lg p-3">Giữ nguyên số tiền và nội dung <strong>{checkout.transferNote}</strong>. Hệ thống đang tự kiểm tra giao dịch mỗi 4 giây.</div>
                <div className="grid sm:grid-cols-2 gap-2">
                  {checkout.checkoutUrl && <a href={checkout.checkoutUrl} target="_blank" rel="noopener noreferrer" className="py-2.5 px-3 rounded-lg bg-amber-400 text-black font-semibold text-xs flex items-center justify-center gap-2 hover:bg-amber-300 transition-colors"><ExternalLink size={15} /> Mở cổng PayOS</a>}
                  <button type="button" onClick={() => void checkPayment(true)} disabled={checking} className="py-2.5 px-3 rounded-lg border border-amber-400/50 text-amber-400 font-semibold text-xs flex items-center justify-center gap-2 hover:bg-amber-400/10 transition-colors cursor-pointer disabled:opacity-50"><RefreshCw size={15} className={checking ? 'animate-spin' : ''} /> {checking ? 'Đang kiểm tra...' : 'Tôi đã chuyển khoản'}</button>
                </div>
              </div>
            )}
          </div>
        )}

        {errorMsg && <div className="mt-4 p-3 bg-red-500/10 border border-red-500/40 rounded-lg text-red-400 text-xs flex items-center gap-2"><AlertCircle size={15} className="shrink-0" /><span>{errorMsg}</span></div>}
      </div>
    </div>
  );
};

const Benefit = ({ icon: Icon, title, description }: { icon: typeof Bot; title: string; description: string }) => (
  <div className="flex items-start gap-3">
    <div className="p-1.5 rounded-lg bg-amber-400/15 text-amber-400 shrink-0"><Icon size={16} strokeWidth={1.6} /></div>
    <div><div className="text-xs font-semibold text-white">{title}</div><div className="text-xs text-gt-text-dim mt-0.5">{description}</div></div>
  </div>
);
