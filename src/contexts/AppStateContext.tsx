'use client';

import React, { createContext, useContext, useEffect, useState, useCallback, useMemo } from 'react';
import type { AiChatMessage } from '@/features/ai-chat/types/ai-chat.types';
import type { MatchmakingResult } from '@/features/squads/types/squad.types';
import type { VoiceRoom, ChatMessage } from '@/features/voice-lounges/types/voice.types';
import type { TournamentStatus } from '@/features/tournaments/types/tournament.types';

export const AI_WELCOME_MESSAGE: AiChatMessage = {
  role: 'assistant',
  content:
    'Chào bạn! Mình là GameTrust AI Coach. Mình sẵn sàng hỗ trợ bạn về chiến thuật leo rank, phân tích kèo đấu, luyện phản xạ, phối hợp đồng đội hoặc trao đổi về luật thi đấu trong game.',
};

export interface DiscordLobbyState {
  selectedGame: string;
  selectedChannel: string;
  selectedRole: string;
  selectedRank: string;
  selectedRegion: string;
  neededRoles: string[];
  micRequired: boolean;
  matchResult: MatchmakingResult | null;
}

export type ReputationTabType = 'Overview' | 'Reports' | 'Reviews' | 'Leaderboard';

export interface AppStateData {
  // AI Coach
  aiMessages: AiChatMessage[];
  aiInput: string;

  // Squad Finder
  squadFinderTab: 'players' | 'matchmaking';
  squadActiveGame: string;
  aiRoomPreference: string;
  aiRoomAppliedPreference: string;
  discordLobby: DiscordLobbyState;

  // Voice Lounges
  voiceActiveGameId: string;
  voiceSearchQuery: string;
  activeJoinedRoom: VoiceRoom | null;
  voiceRoomMessages: Record<string, ChatMessage[]>;

  // Tournaments
  tournamentStatus: TournamentStatus | 'ALL';
  selectedTournamentId: string | null;

  // Clans
  clanTier: string;
  clanRegion: string;
  selectedClanId: number | null;

  // Reputation
  reputationTab: ReputationTabType;

  // Social Feed
  socialActiveTab: string;
  socialBroadcastText: string;
}

const DEFAULT_DISCORD_LOBBY: DiscordLobbyState = {
  selectedGame: 'LoL',
  selectedChannel: 'ranked-solo-duo',
  selectedRole: 'Mid',
  selectedRank: 'Diamond',
  selectedRegion: 'VN',
  neededRoles: ['Jungle', 'Support'],
  micRequired: true,
  matchResult: null,
};

const DEFAULT_STATE: AppStateData = {
  aiMessages: [AI_WELCOME_MESSAGE],
  aiInput: '',

  squadFinderTab: 'players',
  squadActiveGame: 'ALL',
  aiRoomPreference: '',
  aiRoomAppliedPreference: '',
  discordLobby: DEFAULT_DISCORD_LOBBY,

  voiceActiveGameId: 'all',
  voiceSearchQuery: '',
  activeJoinedRoom: null,
  voiceRoomMessages: {},

  tournamentStatus: 'ALL',
  selectedTournamentId: null,

  clanTier: 'ALL',
  clanRegion: 'ALL',
  selectedClanId: null,

  reputationTab: 'Overview',

  socialActiveTab: 'ALL',
  socialBroadcastText: '',
};

const STORAGE_KEY = 'gametrust_user_progress_v1';

export interface AppStateContextType extends AppStateData {
  isHydrated: boolean;

  // Setters
  setAiMessages: React.Dispatch<React.SetStateAction<AiChatMessage[]>>;
  setAiInput: (val: string) => void;
  resetAiChat: () => void;

  setSquadFinderTab: (tab: 'players' | 'matchmaking') => void;
  setSquadActiveGame: (game: string) => void;
  setAiRoomPreference: (pref: string) => void;
  setAiRoomAppliedPreference: (pref: string) => void;
  setDiscordLobby: (updater: Partial<DiscordLobbyState> | ((prev: DiscordLobbyState) => DiscordLobbyState)) => void;

  setVoiceActiveGameId: (gameId: string) => void;
  setVoiceSearchQuery: (query: string) => void;
  setActiveJoinedRoom: (room: VoiceRoom | null) => void;
  setVoiceRoomMessages: React.Dispatch<React.SetStateAction<Record<string, ChatMessage[]>>>;

  setTournamentStatus: (status: TournamentStatus | 'ALL') => void;
  setSelectedTournamentId: (id: string | null) => void;

  setClanTier: (tier: string) => void;
  setClanRegion: (region: string) => void;
  setSelectedClanId: (id: number | null) => void;

  setReputationTab: (tab: ReputationTabType) => void;

  setSocialActiveTab: (tab: string) => void;
  setSocialBroadcastText: (text: string) => void;

  clearAllProgress: () => void;
}

const AppStateContext = createContext<AppStateContextType | null>(null);

export const AppStateProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [isHydrated, setIsHydrated] = useState(false);

  // AI Coach
  const [aiMessages, setAiMessages] = useState<AiChatMessage[]>(DEFAULT_STATE.aiMessages);
  const [aiInput, setAiInput] = useState<string>(DEFAULT_STATE.aiInput);

  // Squad Finder
  const [squadFinderTab, setSquadFinderTab] = useState<'players' | 'matchmaking'>(DEFAULT_STATE.squadFinderTab);
  const [squadActiveGame, setSquadActiveGame] = useState<string>(DEFAULT_STATE.squadActiveGame);
  const [aiRoomPreference, setAiRoomPreference] = useState<string>(DEFAULT_STATE.aiRoomPreference);
  const [aiRoomAppliedPreference, setAiRoomAppliedPreference] = useState<string>(DEFAULT_STATE.aiRoomAppliedPreference);
  const [discordLobby, setDiscordLobbyState] = useState<DiscordLobbyState>(DEFAULT_STATE.discordLobby);

  // Voice Lounges
  const [voiceActiveGameId, setVoiceActiveGameId] = useState<string>(DEFAULT_STATE.voiceActiveGameId);
  const [voiceSearchQuery, setVoiceSearchQuery] = useState<string>(DEFAULT_STATE.voiceSearchQuery);
  const [activeJoinedRoom, setActiveJoinedRoom] = useState<VoiceRoom | null>(DEFAULT_STATE.activeJoinedRoom);
  const [voiceRoomMessages, setVoiceRoomMessages] = useState<Record<string, ChatMessage[]>>(DEFAULT_STATE.voiceRoomMessages);

  // Tournaments
  const [tournamentStatus, setTournamentStatus] = useState<TournamentStatus | 'ALL'>(DEFAULT_STATE.tournamentStatus);
  const [selectedTournamentId, setSelectedTournamentId] = useState<string | null>(DEFAULT_STATE.selectedTournamentId);

  // Clans
  const [clanTier, setClanTier] = useState<string>(DEFAULT_STATE.clanTier);
  const [clanRegion, setClanRegion] = useState<string>(DEFAULT_STATE.clanRegion);
  const [selectedClanId, setSelectedClanId] = useState<number | null>(DEFAULT_STATE.selectedClanId);

  // Reputation
  const [reputationTab, setReputationTab] = useState<ReputationTabType>(DEFAULT_STATE.reputationTab);

  // Social Feed
  const [socialActiveTab, setSocialActiveTab] = useState<string>(DEFAULT_STATE.socialActiveTab);
  const [socialBroadcastText, setSocialBroadcastText] = useState<string>(DEFAULT_STATE.socialBroadcastText);

  // Hydrate from localStorage once on mount
  useEffect(() => {
    const timer = window.setTimeout(() => {
      try {
        const saved = localStorage.getItem(STORAGE_KEY);
        if (saved) {
          const parsed = JSON.parse(saved) as Partial<AppStateData>;
          if (parsed.aiMessages && Array.isArray(parsed.aiMessages) && parsed.aiMessages.length > 0) {
            setAiMessages(parsed.aiMessages);
          }
          if (typeof parsed.aiInput === 'string') setAiInput(parsed.aiInput);
          if (parsed.squadFinderTab) setSquadFinderTab(parsed.squadFinderTab);
          if (parsed.squadActiveGame) setSquadActiveGame(parsed.squadActiveGame);
          if (typeof parsed.aiRoomPreference === 'string') setAiRoomPreference(parsed.aiRoomPreference);
          if (typeof parsed.aiRoomAppliedPreference === 'string') setAiRoomAppliedPreference(parsed.aiRoomAppliedPreference);
          if (parsed.discordLobby) setDiscordLobbyState(prev => ({ ...prev, ...parsed.discordLobby }));
          if (parsed.voiceActiveGameId) setVoiceActiveGameId(parsed.voiceActiveGameId);
          if (typeof parsed.voiceSearchQuery === 'string') setVoiceSearchQuery(parsed.voiceSearchQuery);
          if (parsed.activeJoinedRoom) setActiveJoinedRoom(parsed.activeJoinedRoom);
          if (parsed.voiceRoomMessages && typeof parsed.voiceRoomMessages === 'object') {
            setVoiceRoomMessages(parsed.voiceRoomMessages);
          }
          if (parsed.tournamentStatus) setTournamentStatus(parsed.tournamentStatus);
          if (parsed.selectedTournamentId !== undefined) setSelectedTournamentId(parsed.selectedTournamentId);
          if (parsed.clanTier) setClanTier(parsed.clanTier);
          if (parsed.clanRegion) setClanRegion(parsed.clanRegion);
          if (parsed.selectedClanId !== undefined) setSelectedClanId(parsed.selectedClanId);
          if (parsed.reputationTab) setReputationTab(parsed.reputationTab);
          if (parsed.socialActiveTab) setSocialActiveTab(parsed.socialActiveTab);
          if (typeof parsed.socialBroadcastText === 'string') setSocialBroadcastText(parsed.socialBroadcastText);
        }
      } catch {
        // Ignored if JSON parsing fails
      } finally {
        setIsHydrated(true);
      }
    }, 0);
    return () => window.clearTimeout(timer);
  }, []);

  // Save to localStorage when hydrated and state changes
  useEffect(() => {
    if (!isHydrated) return;
    try {
      const dataToSave: AppStateData = {
        aiMessages,
        aiInput,
        squadFinderTab,
        squadActiveGame,
        aiRoomPreference,
        aiRoomAppliedPreference,
        discordLobby,
        voiceActiveGameId,
        voiceSearchQuery,
        activeJoinedRoom,
        voiceRoomMessages,
        tournamentStatus,
        selectedTournamentId,
        clanTier,
        clanRegion,
        selectedClanId,
        reputationTab,
        socialActiveTab,
        socialBroadcastText,
      };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(dataToSave));
    } catch {
      // Storage quota or disabled cookies
    }
  }, [
    isHydrated,
    aiMessages,
    aiInput,
    squadFinderTab,
    squadActiveGame,
    aiRoomPreference,
    aiRoomAppliedPreference,
    discordLobby,
    voiceActiveGameId,
    voiceSearchQuery,
    activeJoinedRoom,
    voiceRoomMessages,
    tournamentStatus,
    selectedTournamentId,
    clanTier,
    clanRegion,
    selectedClanId,
    reputationTab,
    socialActiveTab,
    socialBroadcastText,
  ]);

  const resetAiChat = useCallback(() => {
    setAiMessages([AI_WELCOME_MESSAGE]);
    setAiInput('');
  }, []);

  const setDiscordLobby = useCallback(
    (updater: Partial<DiscordLobbyState> | ((prev: DiscordLobbyState) => DiscordLobbyState)) => {
      setDiscordLobbyState((prev) => (typeof updater === 'function' ? updater(prev) : { ...prev, ...updater }));
    },
    []
  );

  const clearAllProgress = useCallback(() => {
    localStorage.removeItem(STORAGE_KEY);
    setAiMessages(DEFAULT_STATE.aiMessages);
    setAiInput(DEFAULT_STATE.aiInput);
    setSquadFinderTab(DEFAULT_STATE.squadFinderTab);
    setSquadActiveGame(DEFAULT_STATE.squadActiveGame);
    setAiRoomPreference(DEFAULT_STATE.aiRoomPreference);
    setAiRoomAppliedPreference(DEFAULT_STATE.aiRoomAppliedPreference);
    setDiscordLobbyState(DEFAULT_STATE.discordLobby);
    setVoiceActiveGameId(DEFAULT_STATE.voiceActiveGameId);
    setVoiceSearchQuery(DEFAULT_STATE.voiceSearchQuery);
    setActiveJoinedRoom(DEFAULT_STATE.activeJoinedRoom);
    setVoiceRoomMessages(DEFAULT_STATE.voiceRoomMessages);
    setTournamentStatus(DEFAULT_STATE.tournamentStatus);
    setSelectedTournamentId(DEFAULT_STATE.selectedTournamentId);
    setClanTier(DEFAULT_STATE.clanTier);
    setClanRegion(DEFAULT_STATE.clanRegion);
    setSelectedClanId(DEFAULT_STATE.selectedClanId);
    setReputationTab(DEFAULT_STATE.reputationTab);
    setSocialActiveTab(DEFAULT_STATE.socialActiveTab);
    setSocialBroadcastText(DEFAULT_STATE.socialBroadcastText);
  }, []);

  const value = useMemo<AppStateContextType>(
    () => ({
      isHydrated,
      aiMessages,
      aiInput,
      squadFinderTab,
      squadActiveGame,
      aiRoomPreference,
      aiRoomAppliedPreference,
      discordLobby,
      voiceActiveGameId,
      voiceSearchQuery,
      activeJoinedRoom,
      voiceRoomMessages,
      tournamentStatus,
      selectedTournamentId,
      clanTier,
      clanRegion,
      selectedClanId,
      reputationTab,
      socialActiveTab,
      socialBroadcastText,

      setAiMessages,
      setAiInput,
      resetAiChat,

      setSquadFinderTab,
      setSquadActiveGame,
      setAiRoomPreference,
      setAiRoomAppliedPreference,
      setDiscordLobby,

      setVoiceActiveGameId,
      setVoiceSearchQuery,
      setActiveJoinedRoom,
      setVoiceRoomMessages,

      setTournamentStatus,
      setSelectedTournamentId,

      setClanTier,
      setClanRegion,
      setSelectedClanId,

      setReputationTab,

      setSocialActiveTab,
      setSocialBroadcastText,

      clearAllProgress,
    }),
    [
      isHydrated,
      aiMessages,
      aiInput,
      squadFinderTab,
      squadActiveGame,
      aiRoomPreference,
      aiRoomAppliedPreference,
      discordLobby,
      voiceActiveGameId,
      voiceSearchQuery,
      activeJoinedRoom,
      voiceRoomMessages,
      tournamentStatus,
      selectedTournamentId,
      clanTier,
      clanRegion,
      selectedClanId,
      reputationTab,
      socialActiveTab,
      socialBroadcastText,
      resetAiChat,
      setDiscordLobby,
      clearAllProgress,
    ]
  );

  return <AppStateContext.Provider value={value}>{children}</AppStateContext.Provider>;
};

export const useAppState = (): AppStateContextType => {
  const context = useContext(AppStateContext);
  if (!context) {
    throw new Error('useAppState must be used within an AppStateProvider');
  }
  return context;
};
