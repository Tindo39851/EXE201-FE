'use client';

import React from 'react';
import Link from 'next/link';
import Navbar from '@/components/layout/Navbar';
import { ArrowLeft, Trophy, Clock, Radio } from 'lucide-react';
import { useTournaments, TournamentDetailCard, LiveBracket } from '@/features/tournaments';
import { formatCurrency } from '@/lib/utils';

export default function TournamentPage() {
  const {
    tournaments,
    selectedTournament,
    bracket,
    activeTab,
    setActiveTab,
    selectTournamentById,
  } = useTournaments('ALL');

  return (
    <div className="min-h-screen bg-gt-bg text-gt-text font-rajdhani selection:bg-gt-cyan selection:text-black">
      <Navbar />
      <main className="pt-24 px-6 md:px-12 max-w-7xl mx-auto pb-20">
        {/* Breadcrumb & Title */}
        <div className="mb-8 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <div className="text-gt-magenta section-label mb-1">
              Đấu trường Esports cộng đồng
            </div>

            <h1 className="font-orbitron text-3xl sm:text-4xl text-white font-black tracking-wider flex items-center gap-3">
              GIẢI ĐẤU ESPORTS
              <Trophy size={28} className="text-gt-yellow" />
            </h1>
          </div>

          <div>
            <Link
              href="/"
              className="font-mono text-xs text-gt-cyan hover:text-white inline-flex items-center gap-1.5 group tracking-wider uppercase"
            >
              <ArrowLeft size={14} className="group-hover:-translate-x-1 transition-transform" />
              <span>Quay lại trang chủ</span>
            </Link>
          </div>
        </div>

        {/* Filter Tabs */}
        <div className="flex border-b border-gt-border/80 mb-8 gap-1">
          {(['ALL', 'LIVE', 'OPEN', 'UPCOMING'] as const).map((tab) => {
            const tabLabel =
              tab === 'ALL'
                ? 'Tất cả'
                : tab === 'LIVE'
                ? 'Đang diễn ra'
                : tab === 'OPEN'
                ? 'Đang mở'
                : 'Sắp tới';
            return (
              <button
                key={tab}
                onClick={() => setActiveTab(tab)}
                className={`py-2.5 px-6 font-mono text-xs tracking-widest uppercase transition-all duration-300 cyber-cut-sm cursor-pointer select-none ${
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

        {/* Two Panel Layout */}
        <div className="flex flex-col lg:flex-row gap-8">
          {/* Left Panel: Tournament List */}
          <div className="w-full lg:w-[36%] flex flex-col gap-3">
            <div className="font-mono text-[11px] text-gt-text-dim uppercase tracking-wider flex justify-between">
              <span>{tournaments.length} giải đấu</span>
              <span className="text-gt-cyan">Chọn để xem nhánh đấu</span>
            </div>
            <div className="flex flex-col gap-3">
              {tournaments.length === 0 ? (
                <div className="p-8 bg-[#111C2E] border border-dashed border-gt-border rounded-sm text-center font-mono text-xs text-gt-text-dim">
                  Hiện chưa có giải đấu nào đang mở.
                </div>
              ) : (
                tournaments.map((tournament) => {
                  const isSelected = selectedTournament?.id === tournament.id;
                  return (
                    <div
                      key={tournament.id}
                      onClick={() => selectTournamentById(tournament.id)}
                      className={`p-4 cursor-pointer transition-all duration-300 rounded-sm cyber-cut-sm border ${
                        isSelected
                          ? 'bg-[#111C2E] border-l-4 border-l-gt-cyan border-y-gt-cyan/40 border-r-gt-cyan/40 shadow-[0_0_20px_rgba(34,211,238,0.15)]'
                          : 'bg-[#111C2E] border-gt-border hover:border-gt-border-bright hover:bg-[#111824]'
                      }`}
                    >
                      <div className="flex justify-between items-start mb-2">
                        {tournament.status === 'LIVE' && (
                          <span className="bg-gt-red text-white text-[9px] font-bold px-2 py-0.5 rounded-sm flex items-center gap-1 font-mono animate-pulse">
                            <Radio size={10} /> ĐANG DIỄN RA
                          </span>
                        )}
                        {tournament.status === 'OPEN' && (
                          <span className="bg-gt-cyan/15 text-gt-cyan border border-gt-cyan/50 text-[9px] font-bold px-2 py-0.5 rounded-sm font-mono">
                            ĐANG MỞ
                          </span>
                        )}
                        {tournament.status === 'UPCOMING' && (
                          <span className="bg-[#1A2636] text-gt-text-dim text-[9px] font-bold px-2 py-0.5 rounded-sm font-mono">
                            SẮP TỚI
                          </span>
                        )}
                        <span className="font-mono text-[10px] text-gt-text-dim uppercase">{tournament.format}</span>
                      </div>
                      <h3 className="font-orbitron font-bold text-white text-sm uppercase truncate mb-1">
                        {tournament.name}
                      </h3>

                      <div className="text-gt-text-dim text-xs font-mono mb-3">
                        {tournament.game}
                      </div>
                      <div className="flex justify-between items-center text-xs font-mono pt-2 border-t border-gt-border/40">
                        <span className="text-gt-yellow font-orbitron font-bold">{formatCurrency(tournament.prizePool ?? tournament.prize)}</span>
                        <span className="text-gt-magenta font-mono text-[11px] flex items-center gap-1">
                          <Clock size={11} /> {tournament.countdown}
                        </span>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>

          {/* Right Panel: Selected Tournament Detail & Bracket */}
          <div className="w-full lg:w-[64%] flex flex-col gap-8">
            {selectedTournament ? (
              <TournamentDetailCard
                tournament={selectedTournament}
              />
            ) : (
              <div className="p-10 bg-[#111C2E] border border-dashed border-gt-border rounded-sm text-center font-mono text-xs text-gt-text-dim">
                Chưa có giải đấu nào được chọn.
              </div>
            )}

            <LiveBracket matches={bracket} />
          </div>
        </div>
      </main>
    </div>
  );
}
