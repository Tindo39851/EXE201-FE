'use client';

import { useState, useEffect, useCallback, useMemo } from 'react';
import { tournamentService } from '../services/tournament.service';
import type { Tournament, TournamentStatus, MatchBracketNode } from '../types/tournament.types';
import { useAppState } from '@/contexts/AppStateContext';

export function useTournaments(initialStatus: TournamentStatus | 'ALL' = 'ALL') {
  const {
    tournamentStatus: activeTab,
    setTournamentStatus: setActiveTab,
    selectedTournamentId,
    setSelectedTournamentId,
  } = useAppState();
  const [tournaments, setTournaments] = useState<Tournament[]>([]);
  const [bracket, setBracket] = useState<MatchBracketNode[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const selectedTournament = useMemo(() => {
    if (tournaments.length === 0) return null;
    if (selectedTournamentId) {
      const found = tournaments.find((t) => t.id === selectedTournamentId);
      if (found) return found;
    }
    return tournaments[0];
  }, [tournaments, selectedTournamentId]);

  const fetchTournaments = useCallback(async (status: TournamentStatus | 'ALL') => {
    setIsLoading(true);
    setError(null);
    try {
      const data = await tournamentService.getTournaments({ status });
      setTournaments(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to fetch tournaments');
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    // Refresh whenever the tournament status filter changes.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    fetchTournaments(activeTab);
  }, [activeTab, fetchTournaments]);

  useEffect(() => {
    if (selectedTournament) {
      tournamentService.getBracket(selectedTournament.id).then(setBracket);
    }
  }, [selectedTournament]);

  const selectTournamentById = (id: string) => {
    setSelectedTournamentId(id);
  };

  const registerSquad = async (tournamentId: string, teamData: { teamName: string; captainDiscord: string }) => {
    return await tournamentService.registerTeam(tournamentId, teamData);
  };

  return {
    tournaments,
    selectedTournament,
    bracket,
    activeTab,
    isLoading,
    error,
    setActiveTab,
    selectTournamentById,
    registerSquad,
    refetch: () => fetchTournaments(activeTab),
  };
}
