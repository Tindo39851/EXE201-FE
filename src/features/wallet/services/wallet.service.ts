import { apiClient, getApiErrorMessage } from '@/services/api-client';
import type { AuthUser } from '@/types';
import type { WalletTransaction, PayOSCheckoutData, EWalletProvider, DepositPreset, PaymentStatusResponse } from '../types/wallet.types';

export const USD_TO_VND_RATE = 25400;

export const PRESET_AMOUNTS: DepositPreset[] = [
  { label: '10k', vnd: 10000 },
  { label: '50k', vnd: 50000 },
  { label: '100k', vnd: 100000 },
  { label: '200k', vnd: 200000 },
  { label: '500k', vnd: 500000 },
];

let currentBalance = 0;

export interface PaymentApiResponse {
  orderCode: number;
  amountUsd?: number;
  amountVnd: number;
  transferNote: string;
  accountNumber: string;
  accountName: string;
  bankName: string;
  checkoutUrl?: string;
  qrCode?: string;
  qrImageUrl?: string;
  status: string;
}

interface PaymentTransactionApiResponse {
  id?: string;
  orderCode: number;
  createdAt?: string;
  method?: string;
  amountVnd?: number;
  amountUsd?: number;
  status?: string;
  transferNote?: string;
  description?: string;
  purpose?: string;
}

const formatTransactionTimestamp = (iso?: string): { createdAt: string; date: string; time: string } => {
  const parsed = iso ? new Date(iso) : new Date();
  const validDate = Number.isNaN(parsed.getTime()) ? new Date() : parsed;
  const date = validDate.toLocaleDateString('vi-VN', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  });
  const time = validDate.toLocaleTimeString('vi-VN', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });
  return { createdAt: validDate.toISOString(), date, time };
};

const mapTransactionStatus = (raw?: string): WalletTransaction['status'] => {
  const upper = (raw || '').toUpperCase();
  if (upper === 'SUCCESS') return 'Success';
  if (upper === 'PENDING') return 'Pending';
  if (upper === 'CANCELLED' || upper === 'EXPIRED') return 'Cancelled';
  return 'Failed';
};

export const walletService = {
  async getBalance(): Promise<number> {
    const res = await apiClient.get<{ balance: number }>('/payment/balance');
    const payload = res.data as { balance: number };
    if (payload && typeof payload.balance === 'number') {
      currentBalance = payload.balance;
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new CustomEvent('wallet:balance-updated', { detail: currentBalance }));
      }
    }
    return currentBalance;
  },

  async getTransactions(): Promise<WalletTransaction[]> {
    const res = await apiClient.get<PaymentTransactionApiResponse[]>('/payment/transactions');
    const list = res.data;
    if (Array.isArray(list)) {
      const mapped: WalletTransaction[] = list.map((item) => {
        const ts = formatTransactionTimestamp(item.createdAt);
        const upperMethod = (item.method || 'QR').toUpperCase();
        const isPremiumPurchase = item.purpose?.toUpperCase() === 'PREMIUM_SUBSCRIPTION';
        const rawNote = item.transferNote || item.description;
        const noteText = isPremiumPurchase
          ? `Mua trực tiếp GameTrust Premium 30 ngày${rawNote ? ` • ${rawNote}` : ''}`
          : rawNote;
        const lowerNote = (noteText || '').toLowerCase();
        const rawAmount = item.amountVnd ?? (item.amountUsd ? Math.round(item.amountUsd * USD_TO_VND_RATE) : 50000);
        const isDebit =
          isPremiumPurchase ||
          upperMethod === 'WALLET' ||
          (typeof item.amountVnd === 'number' && item.amountVnd < 0) ||
          lowerNote.includes('đăng ký') ||
          lowerNote.includes('premium') ||
          lowerNote.includes('mua gói');

        return {
          id: item.id || `tx-${item.orderCode}`,
          orderCode: item.orderCode,
          transactionId: `TXN-${item.orderCode}`,
          createdAt: ts.createdAt,
          date: ts.date,
          time: ts.time,
          method: item.method || 'QR',
          direction: isDebit ? 'DEBIT' : 'CREDIT',
          amount: Math.abs(rawAmount),
          status: mapTransactionStatus(item.status),
          provider:
            isPremiumPurchase
              ? 'PayOS Premium'
              : upperMethod === 'WALLET'
              ? 'Ví GameTrust'
              : upperMethod === 'CARD'
              ? 'Thẻ ngân hàng'
              : 'PayOS VietQR',
          note: noteText,
        };
      });
      return mapped;
    }
    throw new Error('Dữ liệu lịch sử giao dịch không hợp lệ.');
  },

  async checkPaymentStatus(orderCode: number): Promise<PaymentStatusResponse> {
    try {
      const res = await apiClient.get<PaymentStatusResponse & { paid?: boolean }>(`/payment/check-status/${orderCode}`);
      const raw = res.data as PaymentStatusResponse & { paid?: boolean };
      const data: PaymentStatusResponse = {
        ...raw,
        isPaid: Boolean(raw?.isPaid || raw?.paid || raw?.status?.toUpperCase() === 'SUCCESS'),
      };
      if (data && typeof data.balance === 'number') {
        currentBalance = data.balance;
        if (typeof window !== 'undefined') {
          window.dispatchEvent(new CustomEvent('wallet:balance-updated', { detail: currentBalance }));
        }
      }
      return data;
    } catch (error: unknown) {
      throw new Error(getApiErrorMessage(error, 'Không thể kết nối đến máy chủ'));
    }
  },

  async checkByRef(ref: string): Promise<PaymentStatusResponse> {
    try {
      const res = await apiClient.get<PaymentStatusResponse & { paid?: boolean }>(`/payment/check-by-ref?ref=${encodeURIComponent(ref)}`);
      const raw = res.data as PaymentStatusResponse & { paid?: boolean };
      const data: PaymentStatusResponse = {
        ...raw,
        isPaid: Boolean(raw?.isPaid || raw?.paid || raw?.status?.toUpperCase() === 'SUCCESS'),
      };
      if (data && typeof data.balance === 'number') {
        currentBalance = data.balance;
        if (typeof window !== 'undefined') {
          window.dispatchEvent(new CustomEvent('wallet:balance-updated', { detail: currentBalance }));
        }
      }
      return data;
    } catch (error: unknown) {
      throw new Error(getApiErrorMessage(error, 'Không tìm thấy giao dịch'));
    }
  },

  async createPayOSPaymentLink(amountVnd: number, provider: EWalletProvider = 'PAYOS'): Promise<PayOSCheckoutData> {
    void provider;
    try {
      const res = await apiClient.post<PaymentApiResponse>('/payment/create-payment-link', {
        amountVnd,
        description: `Nạp ${amountVnd.toLocaleString('vi-VN')} đ`,
      });

      const data = res.data as PaymentApiResponse;
      if (data && data.orderCode) {
        const effectiveNote = data.transferNote || `GT${data.orderCode}`;
        const accNum = data.accountNumber || '0838939851';
        const accName = data.accountName || 'DO TRONG TIN';
        const qrUrl =
          data.qrImageUrl ||
          `https://img.vietqr.io/image/970422-${accNum}-compact2.png?amount=${data.amountVnd}&addInfo=${encodeURIComponent(effectiveNote)}&accountName=${encodeURIComponent(accName)}`;

        return {
          orderCode: data.orderCode,
          amountVnd: data.amountVnd,
          amountUsd: data.amountUsd,
          transferNote: effectiveNote,
          accountNumber: accNum,
          accountName: accName,
          bankName: data.bankName || 'MBBank',
          qrUrl,
          checkoutUrl: data.checkoutUrl,
        };
      }
      throw new Error('Dữ liệu cổng thanh toán không hợp lệ.');
    } catch (error: unknown) {
      throw new Error(getApiErrorMessage(error, 'Không thể tạo mã VietQR. Vui lòng thử lại.'));
    }
  },

  async createPremiumPaymentLink(): Promise<PayOSCheckoutData> {
    try {
      const res = await apiClient.post<PaymentApiResponse>('/payment/premium/checkout');
      const data = res.data as PaymentApiResponse;
      if (!data?.orderCode) {
        throw new Error('Dữ liệu cổng thanh toán Premium không hợp lệ.');
      }

      const transferNote = data.transferNote || `GT${data.orderCode}`;
      const accountNumber = data.accountNumber || '0838939851';
      const accountName = data.accountName || 'DO TRONG TIN';
      return {
        orderCode: data.orderCode,
        amountVnd: data.amountVnd,
        amountUsd: data.amountUsd,
        transferNote,
        accountNumber,
        accountName,
        bankName: data.bankName || 'MBBank',
        qrUrl: data.qrImageUrl || `https://img.vietqr.io/image/970422-${accountNumber}-compact2.png?amount=${data.amountVnd}&addInfo=${encodeURIComponent(transferNote)}&accountName=${encodeURIComponent(accountName)}`,
        checkoutUrl: data.checkoutUrl,
      };
    } catch (error: unknown) {
      throw new Error(getApiErrorMessage(error, 'Không thể tạo mã thanh toán Premium. Vui lòng thử lại.'));
    }
  },

  async subscribePremiumWithWallet(): Promise<AuthUser> {
    try {
      const res = await apiClient.post<AuthUser>('/payment/subscribe-premium');
      const updatedUser = res.data;
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new CustomEvent('user:premium-updated', { detail: updatedUser }));
        window.dispatchEvent(new CustomEvent('wallet:balance-updated', { detail: updatedUser?.walletBalance }));
      }
      return updatedUser;
    } catch (error: unknown) {
      throw new Error(getApiErrorMessage(error, 'Không thể thanh toán Premium bằng ví. Vui lòng thử lại.'));
    }
  },

  async cancelOrder(orderCode: number): Promise<void> {
    try {
      await apiClient.post(`/payment/cancel/${orderCode}`);
    } catch (error: unknown) {
      throw new Error(getApiErrorMessage(error, 'Không thể hủy lệnh nạp tiền.'));
    }
  },

  async confirmDeposit(orderCode: number): Promise<WalletTransaction> {
    if (!orderCode) {
      throw new Error('Không có mã giao dịch để xác nhận.');
    }
    const simulation = await apiClient.post<{ success: boolean }>(`/payment/simulate-success/${orderCode}`);
    if (!simulation.data?.success) {
      throw new Error('Giao dịch không còn ở trạng thái chờ xử lý.');
    }
    const transactions = await this.getTransactions();
    const confirmed = transactions.find(item => item.transactionId === `TXN-${orderCode}` && item.status === 'Success');
    if (!confirmed) throw new Error('Backend chưa xác nhận giao dịch thành công.');
    await this.getBalance();
    return confirmed;
  },
};
