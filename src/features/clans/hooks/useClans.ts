'use client';

import { useState, useEffect, useCallback, useMemo } from 'react';
import { clanService } from '../services/clan.service';
import type { Clan, ClanFilterDto } from '../types/clan.types';
import { useAppState } from '@/contexts/AppStateContext';

export function useClans() {
  const {
    clanTier: activeTier,
    setClanTier: setActiveTier,
    clanRegion: activeRegion,
    setClanRegion: setActiveRegion,
    selectedClanId,
    setSelectedClanId,
  } = useAppState();
  const [clans, setClans] = useState<Clan[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const selectedClan = useMemo(() => {
    if (clans.length === 0) return null;
    if (selectedClanId !== null) {
      const match = clans.find((c) => c.id === selectedClanId);
      if (match) return match;
    }
    return clans[0];
  }, [clans, selectedClanId]);

  const fetchClans = useCallback(async (tier: string, region: string) => {
    setIsLoading(true);
    setError(null);
    try {
      const filters: ClanFilterDto = { tier, region };
      const data = await clanService.getClans(filters);
      setClans(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to fetch clans');
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    // Data loading is intentionally triggered by filter changes.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    fetchClans(activeTier, activeRegion);
  }, [activeTier, activeRegion, fetchClans]);

  const selectClanById = (id: number) => {
    setSelectedClanId(id);
  };

  return {
    clans,
    selectedClan,
    activeTier,
    activeRegion,
    isLoading,
    error,
    setActiveTier,
    setActiveRegion,
    selectClanById,
    refetch: () => fetchClans(activeTier, activeRegion),
  };
}
