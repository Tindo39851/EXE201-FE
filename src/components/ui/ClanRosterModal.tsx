'use client';

import React, { useState } from 'react';
import { X, Users } from 'lucide-react';
import type { Clan } from '@/features/clans/types/clan.types';
import { useBodyScrollLock } from '@/hooks/useBodyScrollLock';
import { clanService } from '@/features/clans/services/clan.service';

interface ClanRosterModalProps {
  clan: Clan | null;
  isOpen: boolean;
  onClose: () => void;
}

export const ClanRosterModal: React.FC<ClanRosterModalProps> = ({ clan, isOpen, onClose }) => {
  const [isJoining, setIsJoining] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  useBodyScrollLock(Boolean(isOpen && clan));

  if (!isOpen || !clan) return null;

  const handleJoin = async () => {
    setIsJoining(true);
    setMessage(null);
    try {
      const response = await clanService.requestJoinClan(clan.id);
      setMessage(response.message);
    } catch (error) {
      setMessage(error && typeof error === 'object' && 'message' in error ? String(error.message) : 'Gửi đơn gia nhập thất bại');
    } finally {
      setIsJoining(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/85 backdrop-blur-md animate-fadeIn">
      <div className="absolute inset-0" onClick={onClose}></div>

      <div className="relative z-10 w-full max-w-2xl bg-[#111C2E] border-2 border-gt-cyan p-6 sm:p-8 rounded-sm cyber-cut shadow-[0_0_50px_rgba(34,211,238,0.35)]">
        <button
          onClick={onClose}
          className="absolute top-4 right-4 text-gt-text-dim hover:text-gt-cyan p-1 transition-colors cursor-pointer"
        >
          <X size={20} />
        </button>

        {/* Header */}
        <div className="flex items-center gap-3 border-b border-gt-border pb-4 mb-6">
          <div className="w-12 h-12 bg-[#0B1220] border-2 border-gt-cyan rounded-sm flex items-center justify-center font-orbitron font-black text-gt-cyan text-sm cyber-cut-sm">
            {clan.tag}
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="font-orbitron text-xl font-bold text-white uppercase">{clan.name}</h2>
              <span className="font-mono text-xs px-2 py-0.5 border border-gt-cyan text-gt-cyan rounded-sm">
                {clan.tier}
              </span>
            </div>
            <p className="font-mono text-xs text-gt-text-dim mt-0.5">
              Khu vực {clan.region} • {clan.members} thành viên • {clan.wins} trận thắng
            </p>
          </div>
        </div>

        {/* Clan Summary & Roster Empty State */}
        <div className="space-y-4 font-mono text-xs">
          {clan.desc && (
            <p className="p-3 bg-[#0B1220] border border-gt-border rounded-sm text-gray-300 leading-relaxed">
              {clan.desc}
            </p>
          )}
          <div className="p-6 bg-[#0B1220] border border-dashed border-gt-border rounded-sm text-center text-gt-text-dim">
            <Users size={22} className="mx-auto mb-2 text-gt-cyan/70" />
            <p className="text-white font-semibold mb-1">Danh sách thành viên công khai chưa có dữ liệu</p>
            <p className="text-[11px]">Thành viên chính thức sẽ hiển thị sau khi ban quản trị Clan duyệt hồ sơ gia nhập.</p>
          </div>
        </div>

        <div className="mt-6 pt-4 border-t border-gt-border flex flex-wrap justify-between items-center gap-3">
          <span className="font-mono text-xs text-gt-text-dim">
            Yêu cầu tối thiểu: <strong className="text-gt-yellow">{clan.req}</strong>
          </span>
          {message && <span className="font-mono text-xs text-gt-cyan">{message}</span>}
          <button
            onClick={() => void handleJoin()}
            disabled={isJoining}
            className="px-6 py-2.5 bg-gt-cyan hover:bg-white text-black font-orbitron text-xs font-bold uppercase tracking-wider cyber-cut-sm cursor-pointer shadow-[0_0_15px_rgba(34,211,238,0.4)]"
          >
            {isJoining ? 'Đang gửi...' : 'Xin gia nhập Clan'}
          </button>
        </div>
      </div>
    </div>
  );
};
