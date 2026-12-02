'use client';

import React, { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import {
  Sparkles,
  Bot,
  Lock,
  Crown,
  ShieldCheck,
  Radio,
  ArrowRight,
  CheckCircle2,
  RefreshCw,
  Search,
  X,
} from 'lucide-react';
import { apiClient } from '@/services/api-client';
import { useAuth } from '@/contexts/AuthContext';
import { useAppState } from '@/contexts/AppStateContext';
import { PremiumModal } from '@/components/ui/PremiumModal';

interface AiRecommendation {
  id: string;
  realRoomId?: string;
  roomName: string;
  game: string;
  rankTarget: string;
  playMode?: string;
  onlineCount?: number;
  capacity?: number;
  ownerUsername?: string;
  ownerRepScore?: number | null;
  isDefaultRoom?: boolean;
  hasVerifiedHistory?: boolean;
  dataSource?: string;
  slotsAvailable: string;
  voiceStatus: string;
  aiReason: string;
  description?: string;
  personalityTags?: string[];
  preferenceMatchScore?: number;
  matchedTraits?: string[];
}

const QUICK_TRAIT_CHIPS = [
  'Leo Rank',
  'Casual',
  'Vui vẻ',
  'Chill',
  'Tryhard',
  'Có mic',
  'Không toxic',
  'Kim Cương',
  'Tinh Anh',
];

interface AiResponseData {
  isPremium: boolean;
  unlocked: boolean;
  game: string;
  message?: string;
  features?: string[];
  aiEngine?: string;
  analyzedRoomsCount?: number;
  emptyMessage?: string;
  requestedPreference?: string;
  fallbackToOtherGames?: boolean;
  fallbackNotice?: string;
  recommendations?: AiRecommendation[];
}

interface AiSquadRecommendationsProps {
  activeGame: string;
}

export const AiSquadRecommendations: React.FC<AiSquadRecommendationsProps> = ({
  activeGame,
}) => {
  const { user } = useAuth();
  const [data, setData] = useState<AiResponseData | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [premiumModalOpen, setPremiumModalOpen] = useState<boolean>(false);
  const {
    aiRoomPreference: preference,
    setAiRoomPreference: setPreference,
    aiRoomAppliedPreference: appliedPreference,
    setAiRoomAppliedPreference: setAppliedPreference,
  } = useAppState();

  const fetchRecommendations = useCallback(async () => {
    setLoading(true);
    try {
      const res = await apiClient.get<AiResponseData>('/squads/ai-recommendations', {
        params: {
          game: activeGame,
          ...(appliedPreference ? { preference: appliedPreference } : {}),
        },
      });
      setData(res.data);
    } catch {
      // In case of error or unauthenticated, mock locked state
      setData({
        isPremium: false,
        unlocked: false,
        game: activeGame,
        message: 'Tính năng AI Room Recommendation chỉ dành riêng cho tài khoản GameTrust Premium.',
        features: [
          'Đề xuất phòng Voice thực tế theo mô tả, bậc rank, chế độ chơi và chỗ trống',
          'Hiển thị đúng số người đang hoạt động và điểm uy tín thật từ hồ sơ chủ phòng',
          'Bộ lọc đồng đội theo phong cách chơi, rank, khu vực, vai trò và ngôn ngữ',
          'Ưu tiên kết nối phòng voice LiveKit trực tiếp theo tình trạng chỗ trống',
        ],
      });
    } finally {
      setLoading(false);
    }
  }, [activeGame, appliedPreference]);

  useEffect(() => {
    const timeout = window.setTimeout(() => void fetchRecommendations(), 0);
    return () => window.clearTimeout(timeout);
  }, [fetchRecommendations, user]);

  const isUnlocked = Boolean(data?.unlocked || user?.isPremium);

  const handlePreferenceSearch = (event: React.FormEvent) => {
    event.preventDefault();
    const nextPreference = preference.trim();
    if (!nextPreference || !isUnlocked) return;
    if (nextPreference === appliedPreference) {
      void fetchRecommendations();
      return;
    }
    setAppliedPreference(nextPreference);
  };

  const clearPreference = () => {
    setPreference('');
    setAppliedPreference('');
  };

  return (
    <>
      <PremiumModal
        isOpen={premiumModalOpen}
        onClose={() => setPremiumModalOpen(false)}
        onSuccess={() => fetchRecommendations()}
      />

      <div className="w-full relative bg-gradient-to-b from-[#0B0F19] to-[#0B1220] border border-gt-border/80 rounded-sm p-5 sm:p-6 mb-8 overflow-hidden cyber-cut">
        {/* Top Gold/Cyan Accent Line */}
        <div className={`absolute top-0 left-0 right-0 h-[2px] bg-gradient-to-r ${
          isUnlocked
            ? 'from-yellow-400 via-amber-300 to-yellow-500 shadow-[0_0_12px_#FACC15]'
            : 'from-gt-cyan/60 via-yellow-400 to-gt-magenta/60'
        }`}></div>

        {/* Section Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-gt-border/60">
          <div className="flex flex-col gap-1">
            <div className="flex items-center gap-2">
              <span className="font-mono text-[10px] tracking-[0.2em] uppercase text-yellow-400 font-bold flex items-center gap-1">
                <Bot size={13} /> GỢI Ý PHÒNG BẰNG AI
              </span>
              <span className="px-2 py-0.5 rounded-full bg-yellow-400/10 border border-yellow-400/30 text-yellow-400 font-mono text-[10px] font-bold">
                {isUnlocked ? 'ĐÃ MỞ KHÓA PREMIUM' : 'CHỈ DÀNH CHO PREMIUM'}
              </span>
            </div>
            <h3 className="font-orbitron text-xl sm:text-2xl font-black text-white uppercase tracking-wider flex items-center gap-2">
              <span>GỢI Ý PHÒNG VOICE THÔNG MINH</span>
              <Sparkles size={18} className="text-yellow-400 animate-pulse" />
            </h3>
          </div>

          <div className="flex items-center gap-3">
            {isUnlocked ? (
              <span className="font-mono text-xs text-yellow-400 flex items-center gap-1.5 px-3 py-1 bg-yellow-400/10 border border-yellow-400/40 rounded-sm">
                <Crown size={14} /> HỘI VIÊN PREMIUM ĐANG HOẠT ĐỘNG
              </span>
            ) : (
              <button
                type="button"
                onClick={() => setPremiumModalOpen(true)}
                className="px-4 py-2 bg-gradient-to-r from-yellow-500 to-amber-400 hover:from-yellow-400 hover:to-amber-300 text-black font-orbitron font-extrabold text-xs uppercase tracking-wider rounded-sm cyber-cut-sm transition-all duration-300 shadow-[0_0_15px_rgba(250,204,21,0.4)] flex items-center gap-1.5 cursor-pointer active:scale-95"
              >
                <Crown size={14} />
                <span>NÂNG CẤP PREMIUM (49K/THÁNG)</span>
              </button>
            )}
          </div>
        </div>

        <form
          onSubmit={handlePreferenceSearch}
          className={`mt-5 rounded-sm border p-4 ${
            isUnlocked
              ? 'border-yellow-400/40 bg-yellow-400/5'
              : 'border-gt-border bg-black/20 opacity-60'
          }`}
        >
          <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
            <label htmlFor="ai-room-preference" className="flex items-center gap-2 font-orbitron text-xs font-bold text-white uppercase tracking-wider">
              <Search size={14} className="text-yellow-400" />
              Mô tả phòng bạn muốn tìm
            </label>
            <span className="font-mono text-[10px] text-gt-text-dim">{preference.length}/300</span>
          </div>
          <div className="flex flex-col gap-3 md:flex-row">
            <textarea
              id="ai-room-preference"
              value={preference}
              onChange={(event) => setPreference(event.target.value.slice(0, 300))}
              placeholder="Ví dụ: Phòng vui vẻ, có mic, nói nhiều, không toxic, đánh rank nghiêm túc..."
              rows={2}
              maxLength={300}
              disabled={!isUnlocked || loading}
              className="min-h-[64px] flex-1 resize-none rounded-sm border border-gt-border bg-[#0B1220] px-3 py-2.5 text-sm text-white outline-none transition focus:border-yellow-400 placeholder:text-gt-text-dim disabled:cursor-not-allowed"
            />
            <div className="flex gap-2 md:flex-col">
              <button
                type="submit"
                disabled={!isUnlocked || loading || !preference.trim()}
                className="inline-flex flex-1 items-center justify-center gap-2 rounded-sm bg-gradient-to-r from-yellow-500 to-amber-400 px-5 py-2 font-orbitron text-xs font-black text-black transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-40 cursor-pointer"
              >
                {loading ? <RefreshCw size={14} className="animate-spin" /> : <Search size={14} />}
                AI TÌM PHÒNG
              </button>
              {appliedPreference && (
                <button
                  type="button"
                  onClick={clearPreference}
                  className="inline-flex items-center justify-center gap-1 rounded-sm border border-gt-border px-3 py-2 font-mono text-[10px] text-gt-text-dim transition hover:border-gt-red/60 hover:text-gt-red cursor-pointer"
                >
                  <X size={12} /> XÓA BỘ LỌC
                </button>
              )}
            </div>
          </div>
          <div className="mt-2.5 space-y-2">
            <div className="text-[11px] font-mono text-gt-text-dim">
              Gợi ý tham số AI nhận diện: <span className="text-gray-300">Bậc rank · Chế độ chơi · Tính cách phòng · Số chỗ trống</span>
            </div>
            <div className="flex flex-wrap items-center gap-1.5">
              {QUICK_TRAIT_CHIPS.map((chip) => (
                <button
                  key={chip}
                  type="button"
                  disabled={!isUnlocked || loading}
                  onClick={() => {
                    const clean = preference.trim();
                    if (clean.toLowerCase().includes(chip.toLowerCase())) return;
                    const next = clean ? `${clean}, ${chip}` : chip;
                    setPreference(next.slice(0, 300));
                  }}
                  className="px-2.5 py-1 rounded-full border border-yellow-400/30 bg-yellow-400/10 hover:bg-yellow-400/20 text-[10px] font-mono text-yellow-200 transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                >
                  + {chip}
                </button>
              ))}
            </div>
          </div>
          {appliedPreference && (
            <p className="mt-2 font-mono text-[10px] text-yellow-300">
              AI đang ưu tiên: “{data?.requestedPreference || appliedPreference}”
            </p>
          )}
        </form>

        {/* Content Body */}
        {loading ? (
          <div className="py-12 text-center font-mono text-xs text-yellow-400 flex items-center justify-center gap-2">
            <RefreshCw size={14} className="animate-spin" />
            <span>AI ĐANG QUÉT VÀ ĐÁNH GIÁ CHẤT LƯỢNG CÁC PHÒNG CHƠI...</span>
          </div>
        ) : isUnlocked && data?.recommendations && data.recommendations.length > 0 ? (
          /* PREMIUM UNLOCKED: REAL AI RECOMMENDATIONS */
          <div className="mt-6 flex flex-col gap-4">
            <div className="flex items-center justify-between text-xs font-mono text-gt-text-dim flex-wrap gap-2">
              <span>ĐÃ PHÂN TÍCH {data.analyzedRoomsCount ?? 0} PHÒNG HOẠT ĐỘNG • DỮ LIỆU TRỰC TIẾP TỪ PHÒNG VOICE</span>
              <span className="text-yellow-400 flex items-center gap-1">
                <CheckCircle2 size={13} /> {data.aiEngine || 'GameTrust Room Matcher'}
              </span>
            </div>

            {data.fallbackToOtherGames && data.fallbackNotice && (
              <div className="px-3 py-2 rounded-sm border border-amber-400/40 bg-amber-400/10 font-mono text-[11px] text-amber-200">
                {data.fallbackNotice}
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {data.recommendations.map((rec) => (
                <div
                  key={rec.id}
                  className="relative bg-[#111C2E] border-2 border-yellow-400/60 hover:border-yellow-400 rounded-sm p-4 flex flex-col justify-between gap-3 transition-all duration-300 hover:-translate-y-1 shadow-[0_0_15px_rgba(250,204,21,0.15)] hover:shadow-[0_0_25px_rgba(250,204,21,0.35)] group"
                >
                  <div className="flex flex-col gap-2">
                    {/* Verified Room Source Badges */}
                    <div className="flex items-center justify-between gap-1">
                      <span className="px-2 py-0.5 rounded-full bg-yellow-400/15 border border-yellow-400/50 text-yellow-300 font-mono text-[10px] font-bold flex items-center gap-1">
                        <Sparkles size={10} />{' '}
                        {rec.isDefaultRoom
                          ? 'Phòng mặc định'
                          : rec.ownerRepScore != null
                          ? `Uy tín: ${rec.ownerRepScore}`
                          : 'Phòng mới'}
                      </span>
                      <span className="font-mono text-[10px] text-gt-cyan flex items-center gap-1 bg-gt-cyan/10 px-2 py-0.5 rounded-full border border-gt-cyan/30">
                        <ShieldCheck size={11} /> Dữ liệu thật
                      </span>
                    </div>

                    {appliedPreference && (
                      <div className="flex flex-wrap items-center gap-1.5 font-mono text-[10px]">
                        <span className="rounded-full border border-gt-cyan/40 bg-gt-cyan/10 px-2 py-0.5 text-gt-cyan">
                          {rec.preferenceMatchScore && rec.preferenceMatchScore > 0
                            ? `KHỚP MÔ TẢ ${rec.preferenceMatchScore}%`
                            : 'Gợi ý theo phòng đang mở'}
                        </span>
                        {rec.matchedTraits?.slice(0, 3).map((trait) => (
                          <span key={trait} className="rounded-full border border-yellow-400/30 bg-yellow-400/10 px-2 py-0.5 text-yellow-200">
                            {trait}
                          </span>
                        ))}
                      </div>
                    )}

                    {/* Room Name & Game */}
                    <div className="flex flex-col">
                      <h4 className="font-orbitron text-sm font-bold text-white group-hover:text-yellow-400 transition-colors">
                        {rec.roomName}
                      </h4>
                      <span className="font-mono text-[11px] text-gt-text-dim">
                        Bậc rank: <span className="text-white font-semibold">{rec.rankTarget}</span>
                        {rec.playMode ? ` · ${rec.playMode}` : ''}
                      </span>
                    </div>

                    {!appliedPreference && rec.personalityTags && rec.personalityTags.length > 0 && (
                      <div className="flex flex-wrap items-center gap-1 font-mono text-[10px]">
                        {rec.personalityTags.slice(0, 3).map((tag) => (
                          <span
                            key={tag}
                            className="rounded-full border border-yellow-400/25 bg-yellow-400/10 px-2 py-0.5 text-yellow-200/90"
                          >
                            {tag}
                          </span>
                        ))}
                      </div>
                    )}

                    {/* AI Reasoning Box */}
                    <div className="p-2.5 bg-[#090D15] border border-yellow-400/20 rounded-sm text-xs font-rajdhani text-yellow-200/90 flex items-start gap-2">
                      <Bot size={14} className="text-yellow-400 shrink-0 mt-0.5" />
                      <span className="leading-tight">{rec.aiReason}</span>
                    </div>

                    {/* Stats Row */}
                    <div className="grid grid-cols-2 gap-2 font-mono text-[10px] text-gt-text-dim pt-1 border-t border-gt-border/40">
                      <div>Thành viên: <span className="text-white font-bold">{rec.slotsAvailable}</span></div>
                      <div>Chế độ: <span className="text-gt-cyan font-bold truncate">{rec.playMode || 'Giao lưu'}</span></div>
                      <div>Chủ phòng: <span className="text-white font-bold truncate">{rec.ownerUsername || 'Hệ thống'}</span></div>
                      <div>Lịch sử: <span className="text-yellow-400 font-bold">{rec.hasVerifiedHistory ? 'Đã đánh giá' : 'Chưa có'}</span></div>
                    </div>
                  </div>

                  {/* Join Action */}
                  <Link
                    href={`/voice-lounges?joinRoom=${rec.realRoomId || rec.id || 'room-val-1'}`}
                    className="w-full py-2 bg-gradient-to-r from-yellow-500 to-amber-400 hover:from-yellow-400 hover:to-amber-300 text-black font-orbitron font-extrabold text-xs uppercase tracking-wider rounded-sm cyber-cut-sm transition-all duration-200 flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <Radio size={13} />
                    <span>VÀO PHÒNG VOICE NGAY</span>
                  </Link>
                </div>
              ))}
            </div>
          </div>
        ) : isUnlocked ? (
          /* PREMIUM UNLOCKED BUT NO ROOMS YET */
          <div className="mt-6 p-8 border border-dashed border-yellow-400/40 rounded-sm bg-[#111C2E] text-center flex flex-col items-center justify-center gap-3">
            <Bot size={36} className="text-yellow-400 animate-pulse" />
            <h4 className="font-orbitron text-sm font-bold text-white uppercase">
              {data?.emptyMessage || `CHƯA CÓ PHÒNG VOICE NÀO CHO GAME ${activeGame}`}
            </h4>
            <p className="text-xs text-white/50 max-w-md">
              AI đã quét {data?.analyzedRoomsCount || 0} phòng. Hãy tạo phòng Voice đầu tiên để hệ thống đánh giá và đề xuất cho cộng đồng!
            </p>
            <Link
              href="/voice-lounges"
              className="mt-2 px-5 py-2.5 bg-gradient-to-r from-yellow-500 to-amber-400 text-black font-orbitron font-bold text-xs uppercase tracking-wider rounded-sm cyber-cut-sm shadow-[0_0_15px_rgba(250,204,21,0.3)] hover:scale-105 transition-all"
            >
              TẠO PHÒNG VOICE NGAY
            </Link>
          </div>
        ) : (
          /* FREE USER LOCKED VIEW */
          <div className="mt-6 relative">
            {/* Blurred Mock Cards in background */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 filter blur-[3px] opacity-35 select-none pointer-events-none">
              {[1, 2, 3].map((idx) => (
                <div key={idx} className="bg-[#111C2E] border border-gt-border p-4 rounded-sm flex flex-col gap-3">
                  <div className="h-4 bg-yellow-400/20 rounded w-1/2"></div>
                  <div className="h-6 bg-white/20 rounded w-3/4"></div>
                  <div className="h-12 bg-gt-bg-card rounded"></div>
                  <div className="h-8 bg-yellow-400/40 rounded"></div>
                </div>
              ))}
            </div>

            {/* Floating Unlock Overlay */}
            <div className="absolute inset-0 flex flex-col items-center justify-center text-center p-6 bg-black/60 backdrop-blur-sm rounded-sm">
              <div className="p-3 bg-yellow-400/10 border border-yellow-400/40 rounded-full mb-3 shadow-[0_0_20px_rgba(250,204,21,0.3)]">
                <Lock size={26} className="text-yellow-400" />
              </div>

              <h4 className="font-orbitron text-lg sm:text-xl font-black text-white uppercase tracking-wider text-glow-yellow mb-1">
                TÍNH NĂNG AI ĐỘC QUYỀN DÀNH CHO HỘI VIÊN PREMIUM
              </h4>

              <p className="font-rajdhani text-xs sm:text-sm text-gt-text-dim max-w-lg mb-4">
                Tính năng AI đề xuất phòng chơi theo mô tả mong muốn, bậc rank, chế độ chơi và số người đang hoạt động thực tế.
              </p>

              <button
                type="button"
                onClick={() => setPremiumModalOpen(true)}
                className="px-6 py-3 bg-gradient-to-r from-yellow-500 to-amber-400 hover:from-yellow-400 hover:to-amber-300 text-black font-orbitron font-black text-xs sm:text-sm uppercase tracking-wider rounded-sm cyber-cut transition-all duration-300 shadow-[0_0_25px_rgba(250,204,21,0.5)] hover:shadow-[0_0_35px_rgba(250,204,21,0.8)] flex items-center gap-2 cursor-pointer active:scale-95"
              >
                <Crown size={16} />
                <span>NÂNG CẤP PREMIUM (49.000 đ/tháng) ĐỂ MỞ KHÓA</span>
                <ArrowRight size={14} />
              </button>
            </div>
          </div>
        )}
      </div>
    </>
  );
};
