'use client';

import Image from 'next/image';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  AlertCircle, ArrowRight, Bot, Check, Copy, Crown, ExternalLink,
  Loader2, RefreshCw, ShieldCheck, Sparkles, X, Zap,
} from 'lucide-react';
import { getApiErrorMessage } from '@/services/api-client';
import { useAuth } from '@/contexts/AuthContext';
import { useBodyScrollLock } from '@/hooks/useBodyScrollLock';
import { walletService } from '@/features/wallet/services/wallet.service';
import type { PayOSCheckoutData } from '@/features/wallet/types/wallet.types';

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
  const [checking, setChecking] = useState(false);
  const [copiedField, setCopiedField] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isSuccess, setIsSuccess] = useState(false);
  const checkingRef = useRef(false);

  useEffect(() => {
    if (!isOpen) return;
    const timer = window.setTimeout(() => {
      setCheckout(null);
      setSubmitting(false);
      setChecking(false);
      setCopiedField(null);
      setErrorMsg(null);
      setIsSuccess(false);
      checkingRef.current = false;
    }, 0);
    return () => window.clearTimeout(timer);
  }, [isOpen]);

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
    <div className="fixed inset-0 z-[110] flex items-center justify-center p-3 sm:p-4 bg-black/85 backdrop-blur-md animate-fadeIn">
      <div className="absolute inset-0" onClick={onClose} />
      <div className="relative z-10 w-full max-w-3xl max-h-[92vh] overflow-y-auto bg-[#111C2E] border-2 border-yellow-400 p-5 sm:p-7 rounded-sm cyber-cut shadow-[0_0_50px_rgba(250,204,21,0.35)]">
        <div className="absolute top-0 left-0 right-0 h-[3px] bg-gradient-to-r from-yellow-500 via-amber-300 to-yellow-500 shadow-[0_0_12px_#FACC15]" />
        <button type="button" onClick={onClose} aria-label="Đóng" className="absolute top-4 right-4 z-20 text-gt-text-dim hover:text-yellow-400 p-1 cursor-pointer"><X size={20} /></button>

        <div className="flex flex-col items-center text-center gap-2 pt-2 mb-5">
          <div className="relative p-3 rounded-full bg-yellow-400/10 border border-yellow-400/40 shadow-[0_0_20px_rgba(250,204,21,0.3)]">
            <Crown size={32} className="text-yellow-400" />
            <Sparkles size={16} className="absolute -top-1 -right-1 text-amber-300" />
          </div>
          <span className="font-mono text-[10px] sm:text-xs uppercase tracking-[0.25em] text-yellow-400 font-bold">GAMETRUST PREMIUM</span>
          <h2 className="font-heading text-2xl sm:text-3xl font-black text-white uppercase tracking-wider">Nâng cấp gói Premium</h2>
          <p className="text-sm text-gt-text-dim max-w-xl">Quét mã hoặc chuyển khoản đúng thông tin bên dưới. Hệ thống sẽ tự động kích hoạt Premium ngay sau khi ngân hàng xác nhận.</p>
        </div>

        {isSuccess ? (
          <div className="p-8 bg-yellow-400/10 border border-yellow-400/80 rounded-xl text-center flex flex-col items-center gap-3 animate-fadeIn">
            <Crown size={46} className="text-yellow-400 animate-bounce" />
            <h3 className="font-heading text-xl font-bold text-yellow-400 uppercase">Premium đã được kích hoạt!</h3>
            <p className="text-sm text-white">Tài khoản đã nhận thêm 30 ngày Premium và mở khóa toàn bộ tính năng AI.</p>
          </div>
        ) : (
          <div className={`grid gap-5 ${checkout ? 'lg:grid-cols-[0.9fr_1.1fr]' : ''}`}>
            <div className="space-y-4">
              <div className="border border-yellow-400/30 bg-yellow-400/5 rounded-xl p-4 flex items-end justify-between gap-3">
                <div><div className="font-mono text-[10px] text-yellow-400 uppercase tracking-widest">Gói Premium 30 ngày</div><div className="font-heading text-2xl font-black text-white mt-1">49.000 đ</div></div>
                <div className="text-right text-xs text-gt-text-dim">Thanh toán một lần<br />Không tự động gia hạn</div>
              </div>

              <div className="border border-gt-border/80 bg-[#0B1220] rounded-xl p-4 space-y-4">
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

              {!checkout && (
                <button
                  type="button"
                  onClick={() => void createCheckout()}
                  disabled={submitting || isAlreadyPremium}
                  className={`w-full py-3.5 font-heading font-extrabold text-sm uppercase tracking-wider rounded-lg transition-all flex items-center justify-center gap-2 ${
                    isAlreadyPremium
                      ? 'bg-gray-800 border border-emerald-500/40 text-emerald-400 cursor-not-allowed opacity-75'
                      : 'bg-gradient-to-r from-yellow-500 to-amber-400 hover:from-yellow-400 hover:to-amber-300 text-black shadow-[0_0_25px_rgba(250,204,21,0.35)] cursor-pointer disabled:opacity-50'
                  }`}
                >
                  {isAlreadyPremium ? (
                    <><Check size={17} /> Đã kích hoạt Premium</>
                  ) : submitting ? (
                    <><Loader2 size={17} className="animate-spin" /> Đang tạo mã PayOS...</>
                  ) : (
                    <><Crown size={17} /> Thanh toán Premium ngay <ArrowRight size={16} /></>
                  )}
                </button>
              )}
            </div>

            {checkout && (
              <div className="border border-yellow-400/25 bg-[#0B1220] rounded-xl p-4 sm:p-5 space-y-4">
                <div className="flex flex-col sm:flex-row gap-4 items-center sm:items-start">
                  <div className="p-2 bg-white rounded-xl shrink-0"><Image src={checkout.qrUrl} alt="Mã QR thanh toán Premium qua PayOS" width={190} height={190} unoptimized className="w-44 h-44 object-contain bg-white rounded-lg" /></div>
                  <div className="w-full divide-y divide-gt-border/70 border border-gt-border rounded-lg overflow-hidden">
                    {transferRows.map((row) => (
                      <div key={row.key} className="px-3 py-2 flex items-center justify-between gap-2">
                        <div className="min-w-0"><div className="text-[9px] uppercase tracking-wider text-gt-text-dim">{row.label}</div><div className={`text-xs font-bold truncate ${row.key === 'note' ? 'text-yellow-400' : 'text-white'}`}>{row.value}</div></div>
                        <button type="button" aria-label={`Sao chép ${row.label}`} onClick={() => void copyValue(row.key, row.copy || row.value)} className="shrink-0 p-1.5 text-gt-text-dim hover:text-yellow-400 cursor-pointer">{copiedField === row.key ? <Check size={15} className="text-emerald-400" /> : <Copy size={15} />}</button>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="text-[11px] text-yellow-200/90 bg-yellow-400/10 border border-yellow-400/20 rounded-lg p-3">Giữ nguyên số tiền và nội dung <strong>{checkout.transferNote}</strong>. Hệ thống đang tự kiểm tra giao dịch mỗi 4 giây.</div>
                <div className="grid sm:grid-cols-2 gap-2">
                  {checkout.checkoutUrl && <a href={checkout.checkoutUrl} target="_blank" rel="noopener noreferrer" className="py-3 px-3 rounded-lg bg-yellow-500 text-black font-bold text-xs flex items-center justify-center gap-2 hover:bg-yellow-400"><ExternalLink size={15} /> Mở cổng PayOS</a>}
                  <button type="button" onClick={() => void checkPayment(true)} disabled={checking} className="py-3 px-3 rounded-lg border border-yellow-400/50 text-yellow-400 font-bold text-xs flex items-center justify-center gap-2 hover:bg-yellow-400/10 cursor-pointer disabled:opacity-50"><RefreshCw size={15} className={checking ? 'animate-spin' : ''} /> {checking ? 'Đang kiểm tra...' : 'Tôi đã chuyển khoản'}</button>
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
    <div className="p-1.5 rounded bg-yellow-400/15 text-yellow-400 shrink-0"><Icon size={16} /></div>
    <div><div className="text-xs font-bold text-white uppercase">{title}</div><div className="text-xs text-gt-text-dim mt-0.5">{description}</div></div>
  </div>
);
