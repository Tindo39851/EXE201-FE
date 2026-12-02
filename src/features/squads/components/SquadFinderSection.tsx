'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { PlayerCard } from './PlayerCard';
import { AiSquadRecommendations } from './AiSquadRecommendations';
import { MySquadProfileModal } from './MySquadProfileModal';
import { useAuth } from '@/contexts/AuthContext';
import { useSquads } from '../hooks/useSquads';
import { squadService } from '../services/squad.service';
import type { SquadInvite } from '../types/squad.types';
import {
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Gamepad2,
  Loader2,
  UserCheck,
  Zap,
} from 'lucide-react';

const PAGE_SIZE = 6;

const GAMES = [
  'ALL',
  'Valorant',
  'League of Legends',
  'Liên Quân',
  'Free Fire',
];

export const SquadFinderSection: React.FC = () => {
  const router = useRouter();
  const pathname = usePathname();
  const { user } = useAuth();
  const isOnSquadFinderPage = pathname === '/squad-finder';
  const { players, activeGame, selectGame, invitePlayer, isLoading, refetch } = useSquads('ALL');
  const [profileModalOpen, setProfileModalOpen] = useState(false);
  const [matchmaking, setMatchmaking] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const [myInvites, setMyInvites] = useState<SquadInvite[]>([]);

  const loadSentInvites = useCallback(async () => {
    if (!user) {
      setMyInvites([]);
      return;
    }
    const list = await squadService.getMyInvites();
    setMyInvites(list);
  }, [user]);

  useEffect(() => {
    const timeout = window.setTimeout(() => {
      void loadSentInvites();
    }, 0);
    const handleInvitesUpdated = () => {
      void loadSentInvites();
    };
    window.addEventListener('invites:updated', handleInvitesUpdated);
    return () => {
      window.clearTimeout(timeout);
      window.removeEventListener('invites:updated', handleInvitesUpdated);
    };
  }, [loadSentInvites]);

  const pendingTargetKeys = useMemo(() => {
    const keys = new Set<string>();
    if (!user) return keys;
    const myUsername = user.username.toLowerCase();
    for (const inv of myInvites) {
      if (inv.status === 'PENDING' && inv.invitedBy?.toLowerCase() === myUsername) {
        if (inv.playerId) keys.add(inv.playerId.toLowerCase());
        if (inv.recipientUsername) keys.add(inv.recipientUsername.toLowerCase());
      }
    }
    return keys;
  }, [myInvites, user]);

  const handleInvitePlayer = async (playerId: string) => {
    const res = await invitePlayer(playerId);
    if (res?.success && user) {
      setMyInvites(prev => [
        ...prev,
        {
          id: `pending_${playerId}_${Date.now()}`,
          playerId,
          invitedBy: user.username,
          status: 'PENDING',
        },
      ]);
      void loadSentInvites();
    }
    return res;
  };

  const totalPages = Math.max(1, Math.ceil(players.length / PAGE_SIZE));
  const safePage = Math.min(currentPage, totalPages);
  const startIndex = (safePage - 1) * PAGE_SIZE;
  const paginatedPlayers = players.slice(startIndex, startIndex + PAGE_SIZE);

  const handleSelectGame = (game: string) => {
    selectGame(game);
    setCurrentPage(1);
  };

  const handleQuickMatch = async () => {
    setMatchmaking(true);
    try {
      const res = await squadService.findSquad({
        gameId: activeGame === 'ALL' ? 'valorant' : activeGame.toLowerCase(),
        primaryRole: 'Flex',
        rank: 'All',
        region: 'VN',
        neededRoles: ['Flex'],
        micRequired: true,
      });

      const targetRoomId = res.roomId || res.lobbyId;
      if (targetRoomId) {
        router.push(`/voice-lounges?joinRoom=${encodeURIComponent(targetRoomId)}`);
      } else {
        router.push('/voice-lounges');
      }
    } catch {
      router.push('/voice-lounges');
    } finally {
      setMatchmaking(false);
    }
  };

  return (
    <div className="w-full">
      <MySquadProfileModal
        isOpen={profileModalOpen}
        onClose={() => setProfileModalOpen(false)}
        onProfileSaved={() => refetch()}
      />

      <div className="max-w-7xl mx-auto flex flex-col gap-8">
        
        {/* AI Smart Squad Recommendation (Premium Feature) */}
        <AiSquadRecommendations activeGame={activeGame === 'ALL' ? 'Valorant' : activeGame} />

        {/* Header section */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-2 border-b border-gt-border/60">
          <div className="flex flex-col gap-1.5">
            <span className="section-label text-gt-cyan">
              Cộng đồng đang tìm đồng đội
            </span>
            <div className="flex items-center gap-3">
              <h2 className="font-orbitron text-2xl sm:text-3xl font-extrabold text-white uppercase tracking-wider text-glow-cyan">
                TÌM ĐỒNG ĐỘI
              </h2>
              <span className="px-2.5 py-0.5 rounded-full bg-gt-cyan/10 border border-gt-cyan/30 text-gt-cyan font-mono text-[11px] font-bold">
                {players.length} đang tìm đội
              </span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {user && (
              <Link
                href="/invites"
                className="px-3.5 py-2 bg-[#0B1220] hover:bg-gt-cyan/10 border border-gt-border hover:border-gt-cyan/50 text-gt-text hover:text-gt-cyan font-mono text-xs font-bold uppercase tracking-wider rounded-sm transition-all duration-200"
              >
                Lời mời đội
              </Link>
            )}
            <button
              onClick={() => setProfileModalOpen(true)}
              className="px-4 py-2 bg-gt-cyan/10 hover:bg-gt-cyan/20 border border-gt-cyan/40 text-gt-cyan font-mono text-xs font-bold uppercase tracking-wider rounded-sm cyber-cut-sm transition-all duration-200 flex items-center gap-1.5 cursor-pointer shadow-[0_0_12px_rgba(34,211,238,0.2)]"
            >
              <UserCheck size={14} />
              <span>HỒ SƠ CỦA TÔI</span>
            </button>

            <button
              onClick={handleQuickMatch}
              disabled={matchmaking}
              className="px-4 py-2 bg-gradient-to-r from-gt-cyan to-blue-600 hover:from-gt-cyan/90 hover:to-blue-500 text-black font-orbitron font-extrabold text-xs uppercase tracking-wider rounded-sm cyber-cut-sm transition-all duration-200 flex items-center gap-1.5 cursor-pointer shadow-[0_0_15px_rgba(34,211,238,0.4)] disabled:opacity-50"
            >
              {matchmaking ? (
                <>
                  <Loader2 size={14} className="animate-spin" />
                  <span>ĐANG GHÉP...</span>
                </>
              ) : (
                <>
                  <Zap size={14} />
                  <span>GHÉP ĐỘI NHANH</span>
                </>
              )}
            </button>
          </div>
        </div>
        
        {/* Game Filters */}
        <div className="flex overflow-x-auto pb-2 scrollbar-none gap-2 items-center">
          {GAMES.map((game) => {
            const isActive = activeGame === game;
            return (
              <button
                key={game}
                onClick={() => handleSelectGame(game)}
                className={`whitespace-nowrap font-mono text-xs uppercase tracking-wider px-4 py-2 transition-all duration-300 border cyber-cut-sm cursor-pointer select-none ${
                  isActive
                    ? 'bg-gt-cyan text-black border-gt-cyan font-bold shadow-[0_0_15px_rgba(34,211,238,0.4)] scale-105'
                    : 'bg-[#111C2E] text-gt-text-dim border-gt-border hover:border-gt-cyan/50 hover:text-gt-cyan'
                }`}
              >
                {game === 'ALL' ? 'Tất cả' : game}
              </button>
            );
          })}
        </div>
        
        {/* Player Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {isLoading ? (
            <div className="col-span-full py-12 text-center text-gt-cyan font-mono text-sm">
              Đang tải danh sách người chơi...
            </div>
          ) : paginatedPlayers.length > 0 ? (
            paginatedPlayers.map((player) => {
              const isAlreadyInvited =
                pendingTargetKeys.has(player.id.toLowerCase()) ||
                pendingTargetKeys.has(player.username.toLowerCase());
              return (
                <PlayerCard
                  key={`${player.id}:${isAlreadyInvited ? 'sent' : 'idle'}`}
                  player={player}
                  isAlreadyInvited={isAlreadyInvited}
                  onInvite={handleInvitePlayer}
                />
              );
            })
          ) : (
            <div className="col-span-full py-16 text-center border border-dashed border-gt-border rounded-sm bg-gt-bg-card">
              <Gamepad2 size={36} className="mx-auto text-gt-text-dim mb-3 animate-bounce" />
              <p className="font-mono text-sm text-gt-text-dim uppercase tracking-wider">
                Không có người chơi đang tìm đội cho {activeGame}.
              </p>
              <button
                onClick={() => handleSelectGame('ALL')}
                className="mt-4 px-4 py-1.5 border border-gt-cyan text-gt-cyan font-orbitron text-xs uppercase cursor-pointer"
              >
                Xem tất cả game
              </button>
            </div>
          )}
        </div>

        {/* Pagination Controls */}
        {!isLoading && players.length > 0 && (
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2 border-t border-gt-border/50 text-xs">
            <div className="font-mono text-gt-text-dim">
              Hiển thị{' '}
              <span className="text-white font-semibold">
                {startIndex + 1}–{Math.min(startIndex + PAGE_SIZE, players.length)}
              </span>{' '}
              / <span className="text-white font-semibold">{players.length}</span> người chơi ·{' '}
              <span className="text-gt-cyan font-semibold">
                Trang {safePage} / {totalPages}
              </span>
              {totalPages === 1 && (
                <span className="ml-2 text-emerald-400">(Đã hiển thị toàn bộ)</span>
              )}
            </div>

            <div className="flex items-center gap-1.5 flex-wrap">
              <button
                type="button"
                disabled={safePage <= 1}
                onClick={() => setCurrentPage(Math.max(1, safePage - 1))}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-sm border border-gt-border bg-[#111C2E] text-gt-text-dim hover:text-white hover:border-gt-cyan/50 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer transition-colors"
              >
                <ChevronLeft size={14} />
                Trước
              </button>

              {Array.from({ length: totalPages }, (_, idx) => idx + 1).map(page => (
                <button
                  key={page}
                  type="button"
                  onClick={() => setCurrentPage(page)}
                  className={`min-w-8 px-2.5 py-1.5 rounded-sm border font-mono text-xs transition-colors cursor-pointer ${
                    page === safePage
                      ? 'bg-gt-cyan text-black border-gt-cyan font-bold'
                      : 'bg-[#111C2E] text-gt-text-dim border-gt-border hover:text-white hover:border-gt-cyan/50'
                  }`}
                >
                  {page}
                </button>
              ))}

              <button
                type="button"
                disabled={safePage >= totalPages}
                onClick={() => setCurrentPage(Math.min(totalPages, safePage + 1))}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-sm border border-gt-border bg-[#111C2E] text-gt-text-dim hover:text-white hover:border-gt-cyan/50 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer transition-colors"
              >
                Sau
                <ChevronRight size={14} />
              </button>
            </div>
          </div>
        )}
        
        {/* Browse All Button */}
        <div className="mt-4 flex justify-center">
          <Link
            href={isOnSquadFinderPage ? '/voice-lounges' : '/squad-finder'}
            className="group relative font-orbitron font-extrabold uppercase text-xs tracking-widest text-gt-cyan border border-gt-cyan/80 bg-gt-bg-card/80 px-10 py-4 cyber-cut hover:bg-gt-cyan hover:text-black transition-all duration-300 shadow-[0_0_20px_rgba(34,211,238,0.2)] hover:shadow-[0_0_30px_rgba(34,211,238,0.7)] flex items-center gap-3 active:scale-95 shimmer-effect"
          >
            <span>
              {isOnSquadFinderPage
                ? 'KHÁM PHÁ TẤT CẢ PHÒNG VOICE'
                : 'XEM TẤT CẢ NGƯỜI CHƠI & PHÒNG'}
            </span>
            <ArrowRight size={15} className="group-hover:translate-x-1.5 transition-transform" />
          </Link>
        </div>

      </div>
    </div>
  );
};
