'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  PlusCircle,
  ReceiptText,
  RefreshCw,
  XCircle,
} from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { walletService } from '@/features/wallet/services/wallet.service';
import type { WalletTransaction } from '@/features/wallet/types/wallet.types';
import { getApiErrorMessage } from '@/services/api-client';

export const TransactionHistoryPanel: React.FC = () => {
  const { user, loading: authLoading } = useAuth();
  const [transactions, setTransactions] = useState<WalletTransaction[]>([]);
  const [loading, setLoading] = useState(false);
  const [cancellingOrderCode, setCancellingOrderCode] = useState<number | null>(null);
  const [notice, setNotice] = useState<{ type: 'error' | 'info'; message: string } | null>(null);

  const loadTransactions = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    try {
      const list = await walletService.getTransactions();
      setTransactions(list);
      setNotice((prev) => (prev?.type === 'error' ? null : prev));
    } catch (error) {
      setNotice({
        type: 'error',
        message: getApiErrorMessage(error, 'Không thể tải lịch sử giao dịch.'),
      });
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    if (authLoading || !user) return;
    const timer = window.setTimeout(() => {
      void loadTransactions();
    }, 0);
    return () => window.clearTimeout(timer);
  }, [authLoading, user, loadTransactions]);

  const handleCancelOrder = async (targetOrderCode: number) => {
    setCancellingOrderCode(targetOrderCode);
    try {
      await walletService.cancelOrder(targetOrderCode);
      await loadTransactions();
      setNotice({
        type: 'info',
        message: `Đã hủy lệnh nạp tiền #${targetOrderCode}.`,
      });
    } catch (error) {
      setNotice({
        type: 'error',
        message: getApiErrorMessage(error, 'Không thể hủy lệnh nạp tiền.'),
      });
    } finally {
      setCancellingOrderCode(null);
    }
  };

  if (authLoading) {
    return (
      <div className="bg-[#111C2E] border border-gt-border rounded-xl p-10 text-center font-mono text-xs text-gt-cyan flex flex-col items-center gap-3">
        <RefreshCw className="w-6 h-6 animate-spin" />
        <span>Đang kiểm tra phiên đăng nhập...</span>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="bg-[#111C2E] border border-gt-border rounded-xl p-8 text-center space-y-3">
        <ReceiptText className="w-8 h-8 text-gt-cyan mx-auto" />
        <h2 className="font-orbitron text-lg font-bold text-white uppercase">
          Lịch sử giao dịch
        </h2>
        <p className="text-xs text-gt-text-dim max-w-md mx-auto">
          Bạn cần đăng nhập để xem lịch sử nạp tiền qua PayOS và thanh toán gói Premium.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 pb-2 border-b border-gt-border/80">
        <div>
          <h2 className="font-orbitron text-base sm:text-lg font-bold text-white uppercase flex items-center gap-2">
            <ReceiptText size={18} className="text-gt-cyan" />
            Lịch sử giao dịch
          </h2>
          <p className="text-xs text-gt-text-dim mt-0.5">
            Theo dõi các lệnh nạp ví qua PayOS và giao dịch đăng ký Premium của bạn.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Link
            href="/wallet"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-gt-cyan/10 border border-gt-cyan/40 text-gt-cyan hover:bg-gt-cyan hover:text-black font-mono text-xs font-semibold transition-colors"
          >
            <PlusCircle className="w-3.5 h-3.5" />
            <span>Nạp tiền</span>
          </Link>
          <button
            type="button"
            disabled={loading}
            onClick={() => void loadTransactions()}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-gt-border text-xs font-mono text-gray-300 hover:text-gt-cyan hover:border-gt-cyan/50 transition-colors cursor-pointer disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>Cập nhật</span>
          </button>
        </div>
      </div>

      {notice && (
        <div
          role={notice.type === 'error' ? 'alert' : 'status'}
          className={`p-3 rounded-lg border font-mono text-xs flex items-center justify-between gap-3 ${
            notice.type === 'error'
              ? 'border-rose-500/40 bg-rose-500/10 text-rose-300'
              : 'border-gt-cyan/40 bg-gt-cyan/10 text-cyan-200'
          }`}
        >
          <span>{notice.message}</span>
          <button
            type="button"
            onClick={() => setNotice(null)}
            className="text-[11px] underline shrink-0 cursor-pointer"
          >
            Đóng
          </button>
        </div>
      )}

      <div className="bg-[#111C2E] border border-gray-800/80 rounded-2xl overflow-hidden shadow-xl">
        {loading && transactions.length === 0 ? (
          <div className="py-12 px-6 text-center space-y-2 text-gt-cyan">
            <RefreshCw className="w-7 h-7 animate-spin mx-auto" />
            <div className="text-xs font-mono text-gray-400">Đang tải lịch sử giao dịch...</div>
          </div>
        ) : transactions.length > 0 ? (
          <>
            {/* Desktop Table */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full min-w-[760px] text-left border-collapse">
                <thead>
                  <tr className="border-b border-gray-800/80 bg-[#0B1220] text-xs font-semibold text-gray-400">
                    <th className="py-3.5 px-5">Ngày giờ</th>
                    <th className="py-3.5 px-5">Mã giao dịch</th>
                    <th className="py-3.5 px-5">Hình thức</th>
                    <th className="py-3.5 px-5">Nội dung</th>
                    <th className="py-3.5 px-5 text-right">Số tiền</th>
                    <th className="py-3.5 px-5 text-right">Trạng thái</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-800/60 text-sm">
                  {transactions.map((tx) => {
                    const isDebit = tx.direction === 'DEBIT';
                    const upperMethod = (tx.method || 'QR').toUpperCase();

                    return (
                      <tr key={tx.id} className="hover:bg-white/[0.02] transition-colors">
                        <td className="py-3.5 px-5 whitespace-nowrap tabular-nums">
                          <div className="text-gray-200 font-medium">{tx.date}</div>
                          <div className="text-xs text-gray-500">{tx.time}</div>
                        </td>

                        <td className="py-3.5 px-5 text-white font-semibold tabular-nums whitespace-nowrap">
                          {tx.transactionId}
                        </td>

                        <td className="py-3.5 px-5 whitespace-nowrap">
                          <span
                            className={`px-2.5 py-1 rounded-lg text-xs font-medium border ${
                              upperMethod === 'WALLET'
                                ? 'bg-indigo-950/50 text-indigo-300 border-indigo-500/35'
                                : upperMethod === 'CARD'
                                ? 'bg-sky-950/50 text-sky-300 border-sky-500/35'
                                : 'bg-emerald-950/40 text-emerald-300 border-emerald-500/35'
                            }`}
                          >
                            {tx.provider || (upperMethod === 'QR' ? 'VietQR' : tx.method)}
                          </span>
                        </td>

                        <td
                          title={tx.note || ''}
                          className="py-3.5 px-5 text-gray-300 max-w-[260px] truncate"
                        >
                          {tx.note || '—'}
                        </td>

                        <td
                          className={`py-3.5 px-5 text-right font-bold tabular-nums whitespace-nowrap ${
                            isDebit ? 'text-rose-400' : 'text-emerald-400'
                          }`}
                        >
                          {isDebit ? '-' : '+'}
                          {tx.amount.toLocaleString('vi-VN')} đ
                        </td>

                        <td className="py-3.5 px-5 text-right whitespace-nowrap">
                          <div className="inline-flex items-center justify-end gap-2">
                            <span
                              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium border ${
                                tx.status === 'Success'
                                  ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300'
                                  : tx.status === 'Pending'
                                  ? 'bg-amber-500/15 border-amber-500/40 text-amber-300'
                                  : tx.status === 'Cancelled'
                                  ? 'bg-slate-500/15 border-slate-500/40 text-slate-300'
                                  : 'bg-rose-500/15 border-rose-500/40 text-rose-300'
                              }`}
                            >
                              {tx.status === 'Success' ? (
                                <CheckCircle2 className="w-3.5 h-3.5" />
                              ) : tx.status === 'Pending' ? (
                                <Clock className="w-3.5 h-3.5" />
                              ) : (
                                <XCircle className="w-3.5 h-3.5" />
                              )}
                              {tx.status === 'Success'
                                ? 'Thành công'
                                : tx.status === 'Pending'
                                ? 'Đang xử lý'
                                : tx.status === 'Cancelled'
                                ? 'Đã hủy'
                                : 'Thất bại'}
                            </span>

                            {tx.status === 'Pending' && tx.orderCode ? (
                              <button
                                type="button"
                                disabled={cancellingOrderCode === tx.orderCode}
                                onClick={() => void handleCancelOrder(tx.orderCode!)}
                                className="text-xs text-rose-400 hover:text-rose-300 underline cursor-pointer disabled:opacity-40"
                              >
                                {cancellingOrderCode === tx.orderCode ? 'Đang hủy...' : 'Hủy'}
                              </button>
                            ) : null}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Mobile Cards */}
            <div className="md:hidden divide-y divide-gray-800/70">
              {transactions.map((tx) => {
                const isDebit = tx.direction === 'DEBIT';
                const upperMethod = (tx.method || 'QR').toUpperCase();

                return (
                  <div key={tx.id} className="p-4 space-y-2.5 text-sm">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="font-semibold text-white tabular-nums truncate">
                          {tx.transactionId}
                        </div>
                        <div className="text-xs text-gray-400 tabular-nums">
                          {tx.date} • {tx.time}
                        </div>
                      </div>

                      <div
                        className={`font-bold tabular-nums shrink-0 ${
                          isDebit ? 'text-rose-400' : 'text-emerald-400'
                        }`}
                      >
                        {isDebit ? '-' : '+'}
                        {tx.amount.toLocaleString('vi-VN')} đ
                      </div>
                    </div>

                    {tx.note && (
                      <div className="text-xs text-gray-300 break-words">{tx.note}</div>
                    )}

                    <div className="flex items-center justify-between gap-2 pt-1">
                      <span
                        className={`px-2 py-0.5 rounded-md text-[11px] font-medium border ${
                          upperMethod === 'WALLET'
                            ? 'bg-indigo-950/50 text-indigo-300 border-indigo-500/35'
                            : upperMethod === 'CARD'
                            ? 'bg-sky-950/50 text-sky-300 border-sky-500/35'
                            : 'bg-emerald-950/40 text-emerald-300 border-emerald-500/35'
                        }`}
                      >
                        {tx.provider || (upperMethod === 'QR' ? 'VietQR' : tx.method)}
                      </span>

                      <div className="flex items-center gap-2">
                        <span
                          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-medium border ${
                            tx.status === 'Success'
                              ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300'
                              : tx.status === 'Pending'
                              ? 'bg-amber-500/15 border-amber-500/40 text-amber-300'
                              : tx.status === 'Cancelled'
                              ? 'bg-slate-500/15 border-slate-500/40 text-slate-300'
                              : 'bg-rose-500/15 border-rose-500/40 text-rose-300'
                          }`}
                        >
                          {tx.status === 'Success' ? (
                            <CheckCircle2 className="w-3 h-3" />
                          ) : tx.status === 'Pending' ? (
                            <Clock className="w-3 h-3" />
                          ) : (
                            <XCircle className="w-3 h-3" />
                          )}
                          {tx.status === 'Success'
                            ? 'Thành công'
                            : tx.status === 'Pending'
                            ? 'Đang xử lý'
                            : tx.status === 'Cancelled'
                            ? 'Đã hủy'
                            : 'Thất bại'}
                        </span>

                        {tx.status === 'Pending' && tx.orderCode ? (
                          <button
                            type="button"
                            disabled={cancellingOrderCode === tx.orderCode}
                            onClick={() => void handleCancelOrder(tx.orderCode!)}
                            className="text-xs text-rose-400 hover:text-rose-300 underline cursor-pointer disabled:opacity-40"
                          >
                            {cancellingOrderCode === tx.orderCode ? 'Đang hủy...' : 'Hủy'}
                          </button>
                        ) : null}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </>
        ) : (
          <div className="py-12 px-6 text-center space-y-2">
            <AlertCircle className="w-8 h-8 text-gray-600 mx-auto" />
            <div className="text-sm font-semibold text-gray-300">
              Chưa có lịch sử giao dịch
            </div>
            <div className="text-xs text-gray-500">
              Các giao dịch nạp tiền hoặc thanh toán gói Premium sẽ hiển thị tại đây.
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
