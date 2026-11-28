'use client';

import { useState, useEffect, useCallback } from 'react';
import { squadService } from '../services/squad.service';
import type { PlayerProfile, SquadFilterDto } from '../types/squad.types';
import { useAppState } from '@/contexts/AppStateContext';

export function useSquads(initialGame: string = 'ALL') {
  const { squadActiveGame, setSquadActiveGame } = useAppState();
  const activeGame = squadActiveGame || initialGame;
  const [players, setPlayers] = useState<PlayerProfile[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const fetchPlayers = useCallback(async (game: string) => {
    setIsLoading(true);
    setError(null);
    try {
      const filters: SquadFilterDto = game === 'ALL' ? {} : { game };
      const data = await squadService.getActivePlayers(filters);
      setPlayers(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to fetch players');
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    // Refresh whenever the selected game changes.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    fetchPlayers(activeGame);
  }, [activeGame, fetchPlayers]);

  const selectGame = (game: string) => {
    setSquadActiveGame(game);
  };

  const invitePlayer = async (playerId: string, roomId?: string) => {
    try {
      return await squadService.invitePlayer(playerId, roomId);
    } catch (err) {
      throw err;
    }
  };

  return {
    players,
    activeGame,
    isLoading,
    error,
    selectGame,
    refetch: () => fetchPlayers(activeGame),
    invitePlayer,
  };
}
