'use client';

import { useState } from 'react';
import { squadService } from '../services/squad.service';
import type { MatchmakingRequestDto, MatchmakingResult } from '../types/squad.types';

export function useSquadMatchmaking() {
  const [isSearching, setIsSearching] = useState(false);
  const [matchResult, setMatchResult] = useState<MatchmakingResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  const startMatchmaking = async (dto: MatchmakingRequestDto): Promise<MatchmakingResult | null> => {
    setIsSearching(true);
    setMatchResult(null);
    setError(null);

    const payload: MatchmakingRequestDto = {
      ...dto,
      neededRoles: dto.neededRoles.length > 0 ? dto.neededRoles : ['Any'],
    };

    try {
      await new Promise((resolve) => setTimeout(resolve, 650));
      const result = await squadService.findSquad(payload);
      setMatchResult(result);
      return result;
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Không thể ghép đội lúc này. Vui lòng thử lại sau.'
      );
      return null;
    } finally {
      setIsSearching(false);
    }
  };

  const resetMatchmaking = () => {
    setMatchResult(null);
    setError(null);
  };

  return {
    isSearching,
    matchResult,
    error,
    startMatchmaking,
    resetMatchmaking,
  };
}
