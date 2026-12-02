'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { getApiErrorMessage } from '@/services/api-client';
import { X, ShieldAlert, AlertTriangle } from 'lucide-react';
import { useBodyScrollLock } from '@/hooks/useBodyScrollLock';
import { reputationService } from '@/features/reputation/services/reputation.service';
import type { ReportTargetType, ReputationReport } from '@/features/reputation/types/reputation.types';

interface ReportModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess?: (report: ReputationReport) => void;
}

const TARGET_TYPE_OPTIONS: { value: ReportTargetType; label: string; placeholder: string }[] = [
  { value: 'PLAYER', label: 'Người chơi cá nhân', placeholder: 'VD: TOXIC_GHOUL hoặc username người chơi' },
  { value: 'VOICE_ROOM', label: 'Phòng Voice / Nhóm chơi', placeholder: 'VD: Tên phòng Voice hoặc mã phòng' },
  { value: 'CLAN', label: 'Đội nhóm / Clan', placeholder: 'VD: Tên hoặc Tag Clan vi phạm' },
  { value: 'POST', label: 'Bài viết / Bình luận Bảng tin', placeholder: 'VD: Username tác giả hoặc mã bài viết' },
];

export const ReportModal: React.FC<ReportModalProps> = ({ isOpen, onClose, onSuccess }) => {
  const [targetType, setTargetType] = useState<ReportTargetType>('PLAYER');
  const [targetUser, setTargetUser] = useState('');
  const [type, setType] = useState('TOXICITY');
  const [reason, setReason] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useBodyScrollLock(isOpen);

  if (!isOpen) return null;

  const activeTargetOption =
    TARGET_TYPE_OPTIONS.find((opt) => opt.value === targetType) ?? TARGET_TYPE_OPTIONS[0];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSubmitting(true);
    try {
      const report = await reputationService.submitReport({
        user: targetUser.trim(),
        type,
        reason: reason.trim(),
        targetType,
      });
      setTargetUser('');
      setReason('');
      if (onSuccess) onSuccess(report);
      onClose();
    } catch (err: unknown) {
      setErrorMsg(getApiErrorMessage(err, 'Không thể gửi báo cáo vi phạm. Vui lòng thử lại.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/85 backdrop-blur-md animate-fadeIn">
      <div className="absolute inset-0" onClick={onClose}></div>

      <div className="relative z-10 w-full max-w-md bg-[#0B0F17] border-2 border-gt-red p-6 rounded-sm cyber-cut shadow-[0_0_50px_rgba(255,42,77,0.3)] max-h-[90vh] overflow-y-auto">
        <button
          onClick={onClose}
          aria-label="Đóng cửa sổ báo cáo"
          className="absolute top-4 right-4 text-gt-text-dim hover:text-gt-red p-1 transition-colors cursor-pointer"
        >
          <X size={20} />
        </button>

        <div className="text-center mb-6">
          <div className="inline-flex items-center justify-center w-12 h-12 rounded-sm bg-gt-red/20 border border-gt-red cyber-cut-sm mb-3">
            <ShieldAlert size={24} className="text-gt-red" />
          </div>
          <h2 className="font-orbitron text-xl font-black text-white uppercase tracking-wider">
            BÁO CÁO VI PHẠM
          </h2>
          <p className="font-mono text-xs text-gt-text-dim mt-1">
            Gửi khiếu nại người chơi, phòng Voice hoặc Clan vi phạm Điều khoản dịch vụ
          </p>
        </div>

        {errorMsg && (
          <div className="mb-4 p-2.5 bg-gt-red/10 border border-gt-red/40 text-gt-red rounded-sm text-xs font-mono">
            {errorMsg}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4 font-mono text-xs">
          <div>
            <label className="block text-gt-text-dim uppercase tracking-wider mb-1">
              Đối tượng báo cáo
            </label>
            <select
              value={targetType}
              onChange={(e) => setTargetType(e.target.value as ReportTargetType)}
              className="w-full bg-[#080B12] border border-gt-border hover:border-gt-red focus:border-gt-red focus:outline-none px-3 py-2 text-white rounded-sm"
            >
              {TARGET_TYPE_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-gt-text-dim uppercase tracking-wider mb-1">
              Tên người chơi / Nhóm / Clan bị báo cáo
            </label>
            <input
              type="text"
              required
              value={targetUser}
              onChange={(e) => setTargetUser(e.target.value)}
              placeholder={activeTargetOption.placeholder}
              className="w-full bg-[#080B12] border border-gt-border hover:border-gt-red focus:border-gt-red focus:outline-none px-3 py-2 text-white rounded-sm"
            />
          </div>

          <div>
            <label className="block text-gt-text-dim uppercase tracking-wider mb-1">
              Phân loại vi phạm
            </label>
            <select
              value={type}
              onChange={(e) => setType(e.target.value)}
              className="w-full bg-[#080B12] border border-gt-border hover:border-gt-red focus:border-gt-red focus:outline-none px-3 py-2 text-white rounded-sm"
            >
              <option value="TOXICITY">Lăng mạ / Ngôn từ thù ghét (Toxic)</option>
              <option value="TOS_VIOLATION">Vi phạm Điều khoản dịch vụ / Lừa đảo / Spam</option>
              <option value="AFK">AFK / Phá game / Cố tình feed</option>
              <option value="CHEATING">Gian lận / Hack / Bug Exploit</option>
              <option value="SMURFING">Smurf / Cày thuê sai rank</option>
            </select>
          </div>

          <div>
            <label className="block text-gt-text-dim uppercase tracking-wider mb-1">
              Bằng chứng &amp; Mô tả chi tiết
            </label>
            <textarea
              required
              rows={3}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="Ghi rõ thời gian trận đấu, tên phòng Voice, hành vi vi phạm hoặc trích dẫn nội dung..."
              className="w-full bg-[#080B12] border border-gt-border hover:border-gt-red focus:border-gt-red focus:outline-none p-3 text-white rounded-sm"
            />
          </div>

          <div className="flex items-center justify-between text-[11px] text-gt-text-dim">
            <span>Đội ngũ kiểm duyệt sẽ rà soát &amp; phản hồi.</span>
            <Link
              href="/terms#community"
              onClick={onClose}
              className="text-gt-cyan hover:underline whitespace-nowrap"
            >
              Xem Điều khoản →
            </Link>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-3 bg-gradient-to-r from-gt-red to-orange-600 text-white font-orbitron text-xs font-bold uppercase tracking-wider cyber-cut glow-red flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
          >
            <AlertTriangle size={14} />
            <span>{submitting ? 'ĐANG GỬI BÁO CÁO...' : 'GỬI BÁO CÁO VI PHẠM'}</span>
          </button>
        </form>
      </div>
    </div>
  );
};
