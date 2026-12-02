'use client';

import React, { useState } from 'react';
import { X, Trophy, Zap } from 'lucide-react';
import type { Tournament } from '@/features/tournaments/types/tournament.types';
import { formatCurrency } from '@/lib/utils';

import { tournamentService } from '@/features/tournaments/services/tournament.service';
import { getApiErrorMessage } from '@/services/api-client';

interface TournamentRegisterModalProps {
  tournament: Tournament | null;
  isOpen: boolean;
  onClose: () => void;
}

export const TournamentRegisterModal: React.FC<TournamentRegisterModalProps> = ({
  tournament,
  isOpen,
  onClose,
}) => {
  const [teamName, setTeamName] = useState('');
  const [captainDiscord, setCaptainDiscord] = useState('');
  const [isSuccess, setIsSuccess] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  if (!isOpen || !tournament) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSubmitting(true);
    try {
      await tournamentService.registerTeam(tournament.id, { teamName, captainDiscord });
      setIsSuccess(true);
      setTimeout(() => {
        setIsSuccess(false);
        onClose();
      }, 1500);
    } catch (err: unknown) {
      setErrorMsg(getApiErrorMessage(err, 'Đăng ký tham gia giải đấu thất bại'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/85 backdrop-blur-md animate-fadeIn">
      <div className="absolute inset-0" onClick={onClose}></div>

      <div className="relative z-10 w-full max-w-lg bg-[#111C2E] border-2 border-gt-cyan p-6 sm:p-8 rounded-sm cyber-cut shadow-[0_0_50px_rgba(34,211,238,0.4)]">
        <button
          onClick={onClose}
          className="absolute top-4 right-4 text-gt-text-dim hover:text-gt-cyan p-1 transition-colors cursor-pointer"
        >
          <X size={20} />
        </button>

        {/* Header */}
        <div className="text-center mb-6">
          <div className="inline-flex items-center justify-center w-12 h-12 rounded-sm bg-gradient-to-br from-gt-yellow/20 to-gt-cyan/20 border border-gt-yellow cyber-cut-sm mb-3 shadow-[0_0_15px_rgba(255,215,0,0.3)]">
            <Trophy size={24} className="text-gt-yellow" />
          </div>
          <h2 className="font-orbitron text-xl sm:text-2xl font-black text-white uppercase tracking-wider">
            ĐĂNG KÝ GIẢI {tournament.name}
          </h2>
          <p className="font-mono text-xs text-gt-cyan mt-1">
            GIẢI THƯỞNG: {formatCurrency(tournament.prizePool ?? tournament.prize)} • THỂ THỨC: {tournament.format}
          </p>
        </div>

        {isSuccess ? (
          <div className="py-8 text-center space-y-3 font-mono">
            <div className="w-12 h-12 mx-auto rounded-full bg-gt-green/20 border border-gt-green text-gt-green flex items-center justify-center animate-bounce">
              ✓
            </div>
            <h3 className="font-orbitron text-base font-bold uppercase text-gt-green">
              ĐĂNG KÝ ĐỘI THÀNH CÔNG!
            </h3>
            <p className="text-xs text-gt-text-dim">
              Đã xác nhận vị trí đội trong giải. Thông tin trận đấu sẽ được gửi tới đội trưởng.
            </p>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4 font-mono text-xs">
            {errorMsg && (
              <div className="p-2.5 bg-gt-red/10 border border-gt-red/40 text-gt-red rounded-sm text-[11px] animate-fadeIn">
                {errorMsg}
              </div>
            )}
            <div>
              <label className="block text-gt-text-dim uppercase tracking-wider mb-1">
                Tên đội / Squad
              </label>
              <input
                type="text"
                required
                value={teamName}
                onChange={(e) => setTeamName(e.target.value)}
                placeholder="VD: SAIGON PHANTOM"
                className="w-full bg-[#0B1220] border border-gt-border hover:border-gt-cyan focus:border-gt-cyan focus:outline-none px-3.5 py-2.5 text-white rounded-sm transition-colors"
              />
            </div>

            <div>
              <label className="block text-gt-text-dim uppercase tracking-wider mb-1">
                Liên hệ đội trưởng (Discord / Zalo)
              </label>
              <input
                type="text"
                required
                value={captainDiscord}
                onChange={(e) => setCaptainDiscord(e.target.value)}
                placeholder="VD: captain#1234 hoặc SĐT Zalo"
                className="w-full bg-[#0B1220] border border-gt-border hover:border-gt-cyan focus:border-gt-cyan focus:outline-none px-3.5 py-2.5 text-white rounded-sm transition-colors"
              />
            </div>

            <div className="p-3.5 bg-[#0B1220] border border-gt-border rounded-sm space-y-2">
              <span className="text-gt-text-dim text-[11px] block uppercase font-bold">
                Đội hình dự kiến ({tournament.game})
              </span>
              <div className="grid grid-cols-5 gap-1.5 text-center text-[10px]">
                <div className="p-1.5 bg-[#18263B] border border-gt-cyan/50 text-gt-cyan rounded-sm">P1 (Đội trưởng)</div>
                <div className="p-1.5 bg-[#18263B] border border-gt-border text-white rounded-sm">P2 (Linh hoạt)</div>
                <div className="p-1.5 bg-[#18263B] border border-gt-border text-white rounded-sm">P3 (Chủ lực)</div>
                <div className="p-1.5 bg-[#18263B] border border-gt-border text-white rounded-sm">P4 (Đột kích)</div>
                <div className="p-1.5 bg-[#18263B] border border-gt-border text-white rounded-sm">P5 (Hỗ trợ)</div>
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-3.5 bg-gt-cyan hover:bg-white text-black font-orbitron text-xs font-black uppercase tracking-widest transition-all duration-300 cyber-cut shimmer-effect flex items-center justify-center gap-2 cursor-pointer shadow-[0_0_20px_rgba(34,211,238,0.4)] active:scale-95"
            >
              <Zap size={15} />
              <span>{submitting ? 'ĐANG GỬI...' : 'XÁC NHẬN ĐĂNG KÝ ĐỘI'}</span>
            </button>
          </form>
        )}
      </div>
    </div>
  );
};
