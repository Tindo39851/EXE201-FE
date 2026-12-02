'use client';

import React from 'react';
import Navbar from '@/components/layout/Navbar';
import { DiscordLobby, SquadFinderSection } from '@/features/squads';
import { Users, Radio } from 'lucide-react';
import { useAppState } from '@/contexts/AppStateContext';

export default function SquadFinderPage() {
  const { squadFinderTab: activeTab, setSquadFinderTab: setActiveTab } = useAppState();

  return (
    <div className="min-h-screen bg-gt-bg text-gt-text flex flex-col font-rajdhani selection:bg-gt-cyan selection:text-black">
      <Navbar />

      <main className="pt-24 pb-20 px-4 md:px-8 max-w-7xl mx-auto w-full flex-1">
        {/* Mode Selector Tabs */}
        <div className="grid grid-cols-2 sm:flex border-b border-gt-border/80 mb-6 sm:mb-8 gap-1.5 sm:gap-2 pb-1">
          <button
            onClick={() => setActiveTab('players')}
            className={`px-2.5 sm:px-5 py-2.5 font-sans text-xs font-medium rounded-lg transition-colors flex items-center justify-center gap-1.5 sm:gap-2 cursor-pointer text-center ${
              activeTab === 'players'
                ? 'bg-gt-cyan text-black font-semibold'
                : 'text-gt-text-dim hover:text-white hover:bg-gt-bg-card-hover'
            }`}
          >
            <Users size={14} className="shrink-0" />
            <span>Danh sách người chơi</span>
          </button>

          <button
            onClick={() => setActiveTab('matchmaking')}
            className={`px-2.5 sm:px-5 py-2.5 font-sans text-xs font-medium rounded-lg transition-colors flex items-center justify-center gap-1.5 sm:gap-2 cursor-pointer text-center ${
              activeTab === 'matchmaking'
                ? 'bg-gt-cyan text-black font-semibold'
                : 'text-gt-text-dim hover:text-white hover:bg-gt-bg-card-hover'
            }`}
          >
            <Radio size={14} className="shrink-0" />
            <span>Ghép đội tự động</span>
          </button>
        </div>

        {/* Content Body */}
        {activeTab === 'players' ? (
          <div>
            <SquadFinderSection />
          </div>
        ) : (
          <div className="bg-[#0B1220] border border-gt-border rounded-sm overflow-hidden min-h-[680px]">
            <DiscordLobby />
          </div>
        )}
      </main>
    </div>
  );
}
