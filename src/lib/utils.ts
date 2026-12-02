/**
 * Shared utility functions
 */

export function formatCurrency(amount: number | string | null | undefined): string {
  if (amount === null || amount === undefined) return 'Đang cập nhật';
  if (typeof amount === 'number') {
    return Number.isFinite(amount)
      ? `${Math.round(amount).toLocaleString('vi-VN')} đ`
      : 'Đang cập nhật';
  }
  const trimmed = amount.trim();
  if (!trimmed) return 'Đang cập nhật';
  if (/^\d+$/.test(trimmed)) {
    return `${Number(trimmed).toLocaleString('vi-VN')} đ`;
  }
  return trimmed;
}

export function formatNumber(value: number): string {
  return new Intl.NumberFormat('en-US').format(value);
}

export function truncate(str: string, length: number): string {
  if (str.length <= length) return str;
  return str.slice(0, length) + '...';
}
