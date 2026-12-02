'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import Navbar from '@/components/layout/Navbar';
import {
  ArrowLeft,
  ShieldCheck,
  Award,
  ShieldAlert,
  Plus,
  HelpCircle,
  ChevronDown,
  UserCheck,
  Bot,
  Trophy,
} from 'lucide-react';
import { useReputation } from '@/features/reputation';
import { reputationService } from '@/features/reputation/services/reputation.service';
import type { MyReputationSummary } from '@/features/reputation/types/reputation.types';
import { ReviewModal } from '@/components/ui/ReviewModal';
import { ReportModal } from '@/components/ui/ReportModal';
import { useAppState } from '@/contexts/AppStateContext';
import { useAuth } from '@/contexts/AuthContext';

const REPUTATION_QA_ITEMS = [
  {
    q: 'Điểm uy tín GameTrust được tính như thế nào?',
    a: 'Mỗi tài khoản khởi đầu với 100 điểm Uy tín. Điểm tăng nhờ các đánh giá tích cực sau trận đấu (5 sao) và quá trình chơi sạch không bị báo cáo. Khi bị đội ngũ kiểm duyệt xác nhận vi phạm (Toxic, AFK, phá game), điểm sẽ bị trừ theo mức độ (-20 điểm hoặc khóa tài khoản nếu vi phạm nghiêm trọng).',
  },
  {
    q: 'Các bậc Uy tín mang lại lợi ích gì?',
    a: 'Tài khoản từ 95 điểm trở lên đạt bậc Xuất sắc và từ 85 điểm đạt Đáng tin cậy, giúp hồ sơ Tìm Đồng Đội và phòng Voice của bạn được cộng đồng ưu tiên ghép đội nhanh hơn, đồng thời mở khóa huy hiệu minh bạch trên trang cá nhân.',
  },
  {
    q: 'Hệ thống lọc ngôn từ tự động & đội ngũ kiểm duyệt hoạt động ra sao?',
    a: 'Bộ lọc tự động (Auto-Moderation) kiểm tra tin nhắn phòng Voice, bài viết bảng tin, bình luận và hồ sơ Squad theo thời gian thực. Nội dung chứa từ ngữ xúc phạm hoặc lừa đảo sẽ bị chặn ngay lập tức và tự động tạo phiếu cảnh báo gửi về hàng đợi Admin kiểm duyệt.',
  },
  {
    q: 'Tôi có thể báo cáo Đội nhóm, Phòng Voice hoặc Clan vi phạm Điều khoản dịch vụ ở đâu?',
    a: 'Bạn nhấn nút "Báo cáo" ngay tại trang Hệ thống Uy tín, chọn đúng Đối tượng báo cáo (Người chơi, Phòng Voice, Clan/Đội nhóm hoặc Bài viết) và đính kèm mô tả chi tiết. Mọi báo cáo sẽ được gửi trực tiếp tới đội ngũ Admin.',
  },
  {
    q: 'Nếu bị báo cáo nhầm hoặc muốn góp ý chính sách xử phạt thì làm thế nào?',
    a: 'Mỗi báo cáo đều được Admin kiểm tra bằng chứng (và có thể rà soát bằng AI Sentinel hỗ trợ). Nếu bị báo cáo sai sự thật, Admin sẽ đánh dấu "Bỏ qua" và điểm Uy tín của bạn không bị ảnh hưởng. Bạn cũng có thể gửi khiếu nại qua mục Cài đặt -> Góp ý & Báo lỗi.',
  },
];

const TARGET_TYPE_LABELS: Record<string, string> = {
  PLAYER: 'Người chơi',
  VOICE_ROOM: 'Phòng Voice',
  CLAN: 'Clan / Đội nhóm',
  POST: 'Bài viết',
  CHAT_MESSAGE: 'Chat Voice',
};

export default function ReputationPage() {
  const { user, loading: authLoading } = useAuth();
  const { reputationTab: activeTab, setReputationTab: setActiveTab } = useAppState();
  const [reviewModalOpen, setReviewModalOpen] = useState(false);
  const [reportModalOpen, setReportModalOpen] = useState(false);
  const [myRep, setMyRep] = useState<MyReputationSummary | null>(null);
  const [openQaIndex, setOpenQaIndex] = useState<number | null>(0);
  const { metrics, reports, reviews, topPlayers, refetch } = useReputation();

  const loadMyReputation = useCallback(() => {
    if (!user) {
      setMyRep(null);
      return;
    }
    void reputationService.getMyReputation().then(setMyRep);
  }, [user]);

  useEffect(() => {
    if (authLoading) return;
    const timer = window.setTimeout(() => {
      loadMyReputation();
    }, 0);
    return () => window.clearTimeout(timer);
  }, [authLoading, loadMyReputation]);

  const handleRefreshAll = () => {
    void refetch();
    loadMyReputation();
  };

  return (
    <div className="min-h-screen bg-gt-bg text-gt-text font-rajdhani selection:bg-gt-cyan selection:text-black">
      <Navbar />

      <main className="pt-24 pb-20 px-4 md:px-8 max-w-7xl mx-auto">

        {/* Header */}
        <div className="mb-8 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <div className="section-label text-gt-orange mb-1 font-mono text-xs uppercase tracking-widest">
              Đánh giá &amp; Minh bạch cộng đồng
            </div>

            <h1 className="font-orbitron text-3xl md:text-5xl font-black uppercase text-white tracking-widest flex items-center gap-3">
              HỆ THỐNG UY TÍN
              <ShieldCheck size={32} className="text-gt-cyan" />
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-4">
            <Link
              href="/terms#community"
              className="font-mono text-xs text-gt-text-dim hover:text-gt-cyan transition-colors uppercase tracking-wider"
            >
              Quy tắc cộng đồng →
            </Link>
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 font-mono text-xs text-gt-cyan hover:text-white transition-colors group tracking-wider uppercase"
            >
              <ArrowLeft size={14} className="group-hover:-translate-x-1 transition-transform" />
              <span>Quay lại trang chủ</span>
            </Link>
          </div>
        </div>

        {/* Interactive Tabs */}
        <div className="flex border-b border-gt-border/80 mb-8 overflow-x-auto gap-1">
          {(['Overview', 'Reports', 'Reviews', 'Leaderboard'] as const).map((tab) => {
            const tabLabel =
              tab === 'Overview'
                ? 'Tổng quan'
                : tab === 'Reports'
                ? 'Báo cáo vi phạm'
                : tab === 'Reviews'
                ? 'Đánh giá đồng đội'
                : 'Bảng xếp hạng';
            return (
              <button
                key={tab}
                onClick={() => setActiveTab(tab)}
                className={`px-6 py-3 font-mono text-xs uppercase tracking-wider transition-all cyber-cut-sm cursor-pointer whitespace-nowrap ${
                  activeTab === tab
                    ? 'bg-gt-cyan text-black font-bold shadow-[0_0_15px_rgba(34,211,238,0.4)]'
                    : 'text-gt-text-dim hover:text-white hover:bg-gt-bg-card-hover'
                }`}
              >
                {tabLabel}
              </button>
            );
          })}
        </div>

        {/* Stats Bar */}
        <div className="bg-[#111C2E] border border-gt-border p-6 mb-8 rounded-sm shadow-[0_0_20px_rgba(0,0,0,0.4)]">
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-6 divide-y lg:divide-y-0 lg:divide-x divide-gt-border/60">
            <div className="pt-2 lg:pt-0">
              <div className="font-orbitron text-2xl md:text-3xl font-black text-gt-cyan mb-1">
                {metrics ? `${metrics.avgRepScore}` : '0'}
              </div>
              <div className="font-mono text-xs text-gt-text-dim uppercase tracking-wider">Điểm uy tín TB</div>
            </div>
            <div className="pt-2 lg:pt-0 lg:pl-6">
              <div className="font-orbitron text-2xl md:text-3xl font-black text-gt-green mb-1">
                {(metrics?.squadsFormed ?? 0).toLocaleString()}
              </div>
              <div className="font-mono text-xs text-gt-text-dim uppercase tracking-wider">Đội đã ghép</div>
            </div>
            <div className="pt-2 lg:pt-0 lg:pl-6">
              <div className="font-orbitron text-2xl md:text-3xl font-black text-gt-magenta mb-1">
                {(metrics?.activeNow ?? 0).toLocaleString()}
              </div>
              <div className="font-mono text-xs text-gt-text-dim uppercase tracking-wider">Đang hoạt động</div>
            </div>
            <div className="pt-2 lg:pt-0 lg:pl-6">
              <div className="font-orbitron text-2xl md:text-3xl font-black text-gt-yellow mb-1">
                {(metrics?.totalSessions ?? 0).toLocaleString()}
              </div>
              <div className="font-mono text-xs text-gt-text-dim uppercase tracking-wider">Phiên chơi</div>
            </div>
            <div className="pt-2 lg:pt-0 lg:pl-6">
              <div className="font-orbitron text-2xl md:text-3xl font-black text-gt-green mb-1">
                {metrics ? `${metrics.toxicityRate}%` : '0%'}
              </div>
              <div className="font-mono text-xs text-gt-text-dim uppercase tracking-wider">Tỉ lệ vi phạm</div>
            </div>
            <div className="pt-2 lg:pt-0 lg:pl-6">
              <div className="font-orbitron text-2xl md:text-3xl font-black text-transparent bg-clip-text bg-gradient-to-r from-gt-cyan via-gt-magenta to-gt-yellow mb-1">
                {metrics ? `${metrics.successRate}%` : '0%'}
              </div>
              <div className="font-mono text-xs text-gt-text-dim uppercase tracking-wider">Hoàn thành tốt</div>
            </div>
          </div>
        </div>

        {/* User-Based Personal Reputation Panel */}
        <div className="bg-[#111C2E] border border-gt-border border-l-4 border-l-gt-yellow p-6 mb-8 rounded-sm">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <div className="font-mono text-[10px] uppercase tracking-wider text-gt-yellow mb-1 flex items-center gap-1.5">
                <UserCheck size={13} />
                <span>Hồ sơ uy tín cá nhân</span>
              </div>
              <h2 className="font-orbitron text-lg font-bold text-white uppercase">
                {user ? `CHỈ SỐ CỦA BẠN — ${user.username}` : 'THEO DÕI ĐIỂM UY TÍN CÁ NHÂN'}
              </h2>
              {!user && (
                <p className="text-sm text-gt-text-dim mt-1">
                  Hãy đăng nhập để xem điểm uy tín cá nhân, số lượt được đánh giá từ đồng đội và lịch sử báo cáo của riêng bạn.
                </p>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={() => setReportModalOpen(true)}
                className="px-3.5 py-2 bg-gt-red/15 hover:bg-gt-red text-gt-red hover:text-white border border-gt-red/60 font-mono text-xs uppercase tracking-wider rounded-sm transition-colors flex items-center gap-1.5 cursor-pointer"
              >
                <ShieldAlert size={14} /> Gửi báo cáo vi phạm
              </button>
              <button
                type="button"
                onClick={() => setReviewModalOpen(true)}
                className="px-3.5 py-2 bg-gt-magenta/15 hover:bg-gt-magenta text-gt-magenta hover:text-white border border-gt-magenta/60 font-mono text-xs uppercase tracking-wider rounded-sm transition-colors flex items-center gap-1.5 cursor-pointer"
              >
                <Award size={14} /> Đánh giá đồng đội
              </button>
            </div>
          </div>

          {user && myRep && (
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-4 mt-5 pt-5 border-t border-gt-border/60">
              <div className="bg-[#0B1220] border border-gt-border/70 p-3 rounded-sm">
                <div className="font-mono text-[10px] text-gt-text-dim uppercase">Điểm uy tín</div>
                <div className="font-orbitron text-2xl font-black text-gt-cyan mt-0.5">
                  {myRep.reputationScore}
                  <span className="text-xs text-gt-text-dim font-normal">/100</span>
                </div>
              </div>
              <div className="bg-[#0B1220] border border-gt-border/70 p-3 rounded-sm">
                <div className="font-mono text-[10px] text-gt-text-dim uppercase">Xếp loại</div>
                <div className="font-orbitron text-base font-bold text-gt-green mt-1.5">{myRep.tier}</div>
              </div>
              <div className="bg-[#0B1220] border border-gt-border/70 p-3 rounded-sm">
                <div className="font-mono text-[10px] text-gt-text-dim uppercase">Đánh giá nhận được</div>
                <div className="font-orbitron text-lg font-bold text-gt-yellow mt-1">
                  {myRep.reviewsReceivedCount}{' '}
                  <span className="text-xs text-gt-text-dim font-mono">
                    ({myRep.averageRating > 0 ? `${myRep.averageRating}★` : 'Chưa có'})
                  </span>
                </div>
              </div>
              <div className="bg-[#0B1220] border border-gt-border/70 p-3 rounded-sm">
                <div className="font-mono text-[10px] text-gt-text-dim uppercase">Báo cáo đã gửi</div>
                <div className="font-orbitron text-lg font-bold text-white mt-1">
                  {myRep.reportsSubmittedCount}
                </div>
              </div>
              <div className="bg-[#0B1220] border border-gt-border/70 p-3 rounded-sm">
                <div className="font-mono text-[10px] text-gt-text-dim uppercase">Phiếu vi phạm chờ xử lý</div>
                <div
                  className={`font-orbitron text-lg font-bold mt-1 ${
                    myRep.pendingViolationsCount > 0 ? 'text-gt-red' : 'text-gt-green'
                  }`}
                >
                  {myRep.pendingViolationsCount === 0 ? 'Sạch (0)' : myRep.pendingViolationsCount}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Tab Views */}
        {(activeTab === 'Overview' || activeTab === 'Leaderboard') && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mb-8">
            {/* Health Metrics */}
            <div className="bg-[#111C2E] border border-gt-border border-l-4 border-l-gt-cyan p-6 rounded-sm">
              <div className="mb-6 flex items-center justify-between">
                <div>
                  <div className="section-label text-gt-cyan mb-1 font-mono text-[10px] uppercase tracking-wide">
                    Chỉ số uy tín
                  </div>
                  <h2 className="font-orbitron text-base font-bold text-white uppercase">
                    CHỈ SỐ ĐỘ TIN CẬY
                  </h2>
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                <RingProgress
                  percentage={metrics?.ringScores?.repRatio ?? Math.round((metrics?.avgRepScore ?? 0) * 10)}
                  color="#22D3EE"
                  label="UY TÍN TRUNG BÌNH"
                />
                <RingProgress
                  percentage={Math.round(metrics?.successRate ?? 0)}
                  color="#EC4899"
                  label="HOÀN THÀNH TRẬN"
                />
                <RingProgress
                  percentage={metrics?.ringScores?.cleanRate ?? 0}
                  color="#22C55E"
                  label="KHÔNG VI PHẠM"
                />
                <RingProgress
                  percentage={metrics?.ringScores?.positiveReviewRate ?? 0}
                  color="#FFD700"
                  label="ĐÁNH GIÁ TÍCH CỰC"
                />
              </div>
            </div>

            {/* Score Distribution */}
            <div className="bg-[#111C2E] border border-gt-border border-l-4 border-l-gt-green p-6 rounded-sm">
              <div className="mb-6 flex items-center justify-between">
                <div>
                  <div className="section-label text-gt-green mb-1 font-mono text-[10px] uppercase tracking-wide">
                    Phản hồi đồng đội theo số sao
                  </div>
                  <h2 className="font-orbitron text-base font-bold text-white uppercase">
                    PHÂN BỐ ĐÁNH GIÁ ({metrics?.totalReviews ?? reviews.length})
                  </h2>
                </div>
              </div>

              <div className="space-y-4">
                {[
                  { star: '5', label: '5 ★', colorClass: 'bg-gt-cyan' },
                  { star: '4', label: '4 ★', colorClass: 'bg-gt-green' },
                  { star: '3', label: '3 ★', colorClass: 'bg-gt-yellow' },
                  { star: '2', label: '2 ★', colorClass: 'bg-gt-orange' },
                  { star: '1', label: '1 ★', colorClass: 'bg-gt-red' },
                ].map((tier) => {
                  const total = Math.max(1, metrics?.totalReviews ?? reviews.length);
                  const countVal = metrics?.starCounts?.[tier.star] ?? reviews.filter((r) => r.stars === Number(tier.star)).length;
                  const pct = (metrics?.totalReviews ?? reviews.length) === 0 ? 0 : Math.round((countVal / total) * 100);
                  return (
                    <BarRow
                      key={tier.star}
                      label={tier.label}
                      count={String(countVal)}
                      percentage={pct}
                      colorClass={tier.colorClass}
                    />
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {activeTab === 'Leaderboard' && (
          <div className="bg-[#111C2E] border border-gt-border border-l-4 border-l-gt-cyan p-6 rounded-sm mb-8">
            <div className="flex items-center gap-2 mb-5">
              <Trophy size={18} className="text-gt-yellow" />
              <h2 className="font-orbitron text-base font-bold text-white uppercase">
                BẢNG XẾP HẠNG NGƯỜI CHƠI UY TÍN
              </h2>
            </div>
            {topPlayers.length === 0 ? (
              <div className="py-8 text-center font-mono text-xs text-gt-text-dim border border-dashed border-gt-border rounded-sm">
                Chưa có người chơi nào trong bảng xếp hạng.
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {topPlayers.map((player) => (
                  <div
                    key={`${player.rank}-${player.name}`}
                    className="p-4 bg-[#0B1220] border border-gt-border rounded-sm flex items-center justify-between"
                  >
                    <div>
                      <div className="font-mono text-[10px] text-gt-text-dim uppercase">
                        Hạng #{player.rank} · {player.game}
                      </div>
                      <div className={`font-orbitron text-sm font-bold mt-0.5 ${player.color}`}>
                        {player.name}
                      </div>
                      <div className="font-mono text-[11px] text-gt-text-dim">{player.tier}</div>
                    </div>
                    <div className="font-orbitron text-xl font-black text-white">{player.rep}</div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {(activeTab === 'Overview' || activeTab === 'Reports' || activeTab === 'Reviews') && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mb-8">

            {/* Recent Reports */}
            <div className="bg-[#111C2E] border border-gt-border border-l-4 border-l-gt-red p-6 rounded-sm">
              <div className="flex justify-between items-start mb-6 pb-2 border-b border-gt-border/60">
                <div>
                  <div className="section-label text-gt-red mb-1 font-mono text-[10px] uppercase tracking-wide">
                    Giám sát cộng đồng
                  </div>
                  <h2 className="font-orbitron text-base font-bold text-white uppercase flex items-center gap-2">
                    BÁO CÁO GẦN ĐÂY
                    <ShieldAlert size={16} className="text-gt-red" />
                  </h2>
                </div>
                <div className="flex items-center gap-3">
                  <button
                    onClick={() => setReportModalOpen(true)}
                    className="px-2.5 py-1 bg-gt-red/15 hover:bg-gt-red text-gt-red hover:text-white border border-gt-red/60 text-[11px] font-mono uppercase tracking-wider rounded-sm cyber-cut-sm transition-all flex items-center gap-1 cursor-pointer"
                  >
                    <Plus size={12} /> Báo cáo
                  </button>
                  <div className="hidden sm:flex items-center gap-2">
                    <span className="w-2 h-2 rounded-full bg-gt-green animate-pulse"></span>
                    <span className="font-mono text-xs text-gt-green uppercase tracking-wide font-semibold">Đang theo dõi</span>
                  </div>
                </div>
              </div>

              {reports.length === 0 ? (
                <div className="py-8 text-center font-mono text-xs text-gt-text-dim border border-dashed border-gt-border rounded-sm">
                  Chưa có báo cáo vi phạm nào.
                </div>
              ) : (
                <div className="space-y-3">
                  {reports.map((report) => (
                    <ReportRow
                      key={report.id}
                      id={report.id}
                      type={report.type}
                      targetType={report.targetType}
                      source={report.source}
                      user={report.user}
                      status={report.status}
                      badgeColor={report.badgeColor}
                    />
                  ))}
                </div>
              )}
            </div>

            {/* Recent Reviews */}
            <div className="bg-[#111C2E] border border-gt-border border-l-4 border-l-gt-magenta p-6 rounded-sm">
              <div className="flex justify-between items-start mb-6 pb-2 border-b border-gt-border/60">
                <div>
                  <div className="section-label text-gt-magenta mb-1 font-mono text-[10px] uppercase tracking-wide">
                    Phản hồi từ người chơi
                  </div>
                  <h2 className="font-orbitron text-base font-bold text-white uppercase flex items-center gap-2">
                    ĐÁNH GIÁ GẦN ĐÂY
                    <Award size={16} className="text-gt-yellow" />
                  </h2>
                </div>
                <button
                  onClick={() => setReviewModalOpen(true)}
                  className="px-2.5 py-1 bg-gt-magenta/15 hover:bg-gt-magenta text-gt-magenta hover:text-white border border-gt-magenta/60 text-[11px] font-mono uppercase tracking-wider rounded-sm cyber-cut-sm transition-all flex items-center gap-1 cursor-pointer"
                >
                  <Plus size={12} /> Đánh giá
                </button>
              </div>

              {reviews.length === 0 ? (
                <div className="py-8 text-center font-mono text-xs text-gt-text-dim border border-dashed border-gt-border rounded-sm">
                  Chưa có đánh giá đồng đội nào. Hãy là người đầu tiên gửi đánh giá!
                </div>
              ) : (
                <div className="space-y-5">
                  {reviews.map((review) => (
                    <ReviewRow
                      key={review.id}
                      user={review.user}
                      stars={review.stars}
                      quote={review.quote}
                      author={review.author}
                      time={review.time}
                      badge={review.badge}
                      badgeColor={review.badgeColor}
                    />
                  ))}
                </div>
              )}
            </div>

          </div>
        )}

        {/* Q&A Section Explaining How Reputation & Moderation Work */}
        <section className="bg-[#111C2E] border border-gt-border p-6 rounded-sm mt-8">
          <div className="flex items-center justify-between gap-4 mb-5 pb-3 border-b border-gt-border/60">
            <div>
              <div className="font-mono text-[10px] uppercase tracking-wider text-gt-cyan mb-1">
                Giải đáp cơ chế minh bạch
              </div>
              <h2 className="font-orbitron text-base font-bold text-white uppercase flex items-center gap-2">
                <HelpCircle size={18} className="text-gt-cyan" />
                HỎI &amp; ĐÁP VỀ HỆ THỐNG UY TÍN
              </h2>
            </div>
            <Link
              href="/terms#community"
              className="font-mono text-xs text-gt-cyan hover:underline uppercase"
            >
              Điều khoản dịch vụ →
            </Link>
          </div>

          <div className="space-y-2.5">
            {REPUTATION_QA_ITEMS.map((item, idx) => {
              const expanded = openQaIndex === idx;
              return (
                <div key={item.q} className="border border-gt-border/70 bg-[#0B1220] rounded-sm">
                  <button
                    type="button"
                    onClick={() => setOpenQaIndex(expanded ? null : idx)}
                    className="w-full px-4 py-3 flex items-center justify-between text-left gap-3 cursor-pointer hover:bg-white/[0.02] transition-colors"
                  >
                    <span className="font-semibold text-sm text-white">{item.q}</span>
                    <ChevronDown
                      size={16}
                      className={`text-gt-cyan shrink-0 transition-transform ${expanded ? 'rotate-180' : ''}`}
                    />
                  </button>
                  {expanded && (
                    <div className="px-4 pb-3.5 text-sm text-gt-text-dim leading-relaxed border-t border-gt-border/40 pt-2.5">
                      {item.a}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </section>

        <ReviewModal
          isOpen={reviewModalOpen}
          onClose={() => setReviewModalOpen(false)}
          onSuccess={handleRefreshAll}
        />

        <ReportModal
          isOpen={reportModalOpen}
          onClose={() => setReportModalOpen(false)}
          onSuccess={handleRefreshAll}
        />

      </main>
    </div>
  );
}

function RingProgress({ percentage, color, label }: { percentage: number; color: string; label: string }) {
  const radius = 32;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (percentage / 100) * circumference;

  return (
    <div className="flex flex-col items-center justify-center group cursor-default">
      <div className="relative w-20 h-20 mb-2 group-hover:scale-105 transition-transform">
        <svg className="w-20 h-20 transform -rotate-90">
          <circle
            cx="40"
            cy="40"
            r={radius}
            stroke="#18263B"
            strokeWidth="5"
            fill="transparent"
          />
          <circle
            cx="40"
            cy="40"
            r={radius}
            stroke={color}
            strokeWidth="5"
            fill="transparent"
            strokeDasharray={circumference}
            strokeDashoffset={offset}
            strokeLinecap="round"
            style={{ filter: `drop-shadow(0 0 6px ${color})` }}
            className="transition-all duration-1000 ease-out"
          />
        </svg>
        <div className="absolute inset-0 flex items-center justify-center">
          <span
            className="font-orbitron font-extrabold text-sm"
            style={{ color }}
          >
            {percentage}%
          </span>
        </div>
      </div>
      <div className="font-mono text-[9px] text-gt-text-dim uppercase text-center leading-tight font-semibold">
        {label}
      </div>
    </div>
  );
}

function BarRow({ label, count, percentage, colorClass }: { label: string; count: string; percentage: number; colorClass: string }) {
  return (
    <div className="flex items-center gap-4">
      <div className="w-10 font-mono text-xs text-gt-text-dim text-right">
        {label}
      </div>
      <div className="flex-1 h-2 bg-[#111C2E] rounded-full overflow-hidden">
        <div
          className={`h-full rounded-full ${colorClass} transition-all duration-700`}
          style={{ width: `${percentage}%` }}
        />
      </div>
      <div className="w-10 font-mono text-xs text-white text-left font-bold">
        {count}
      </div>
    </div>
  );
}

function ReportRow({
  id,
  type,
  targetType,
  source,
  user,
  status,
  badgeColor,
}: {
  id: string;
  type: string;
  targetType?: string;
  source?: string;
  user: string;
  status: string;
  badgeColor: 'red' | 'yellow' | 'cyan';
}) {
  const badgeColors = {
    red: 'bg-gt-red/20 text-gt-red border-gt-red/50 shadow-[0_0_8px_rgba(255,42,77,0.3)]',
    yellow: 'bg-gt-yellow/20 text-gt-yellow border-gt-yellow/50 shadow-[0_0_8px_rgba(255,215,0,0.3)]',
    cyan: 'bg-gt-cyan/20 text-gt-cyan border-gt-cyan/50 shadow-[0_0_8px_rgba(34,211,238,0.3)]',
  };

  return (
    <div className="flex items-center justify-between gap-2 py-2.5 border-b border-gt-border/40 last:border-0 last:pb-0 font-mono text-xs">
      <div className="flex flex-wrap items-center gap-2 min-w-0">
        <span className="text-gt-text-dim text-[11px]">{id}</span>
        <span className="font-bold text-white uppercase">{type}</span>
        {targetType && TARGET_TYPE_LABELS[targetType] && (
          <span className="px-1.5 py-0.5 text-[9px] rounded-xs border border-gt-border text-gt-text-dim">
            {TARGET_TYPE_LABELS[targetType]}
          </span>
        )}
        {source === 'AUTO_MODERATION' && (
          <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 text-[9px] rounded-xs border border-gt-cyan/50 bg-gt-cyan/10 text-gt-cyan">
            <Bot size={10} /> Tự động
          </span>
        )}
        <span className="text-gt-text-dim text-[11px] hidden sm:inline-block truncate">đối tượng {user}</span>
      </div>
      <div className={`px-2 py-0.5 text-[9px] uppercase tracking-wider border rounded-sm font-bold shrink-0 ${badgeColors[badgeColor]}`}>
        {status}
      </div>
    </div>
  );
}

function ReviewRow({
  user,
  stars,
  quote,
  author,
  time,
  badge,
  badgeColor,
}: {
  user: string;
  stars: number;
  quote: string;
  author: string;
  time: string;
  badge: string;
  badgeColor: 'cyan' | 'magenta' | 'green';
}) {
  const borderColors = {
    cyan: 'border-gt-cyan/60 text-gt-cyan bg-gt-cyan/10',
    magenta: 'border-gt-magenta/60 text-gt-magenta bg-gt-magenta/10',
    green: 'border-gt-green/60 text-gt-green bg-gt-green/10',
  };

  return (
    <div className="pb-4 border-b border-gt-border/40 last:border-0 last:pb-0">
      <div className="flex justify-between items-start mb-1.5">
        <div className="flex items-center gap-3">
          <span className="font-orbitron font-bold text-xs text-white uppercase">{user}</span>
          <div className="flex text-gt-yellow text-xs">
            {Array.from({ length: 5 }).map((_, i) => (
              <span key={i} className={i < stars ? 'text-gt-yellow' : 'text-gt-border'}>★</span>
            ))}
          </div>
        </div>
        <div className={`px-2 py-0.5 text-[9px] font-mono uppercase tracking-wider border rounded-sm ${borderColors[badgeColor]}`}>
          {badge}
        </div>
      </div>
      <p className="font-rajdhani text-sm text-gt-text-dim italic mb-1.5 leading-relaxed">
        &quot;{quote}&quot;
      </p>
      <div className="font-mono text-[11px] text-gt-text-dim/80">
        bởi <span className="text-gt-text">{author}</span> • {time}
      </div>
    </div>
  );
}
