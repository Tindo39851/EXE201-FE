import { apiClient, getApiErrorMessage, getApiErrorStatus } from '@/services/api-client';
import type { Tournament, TournamentFilterDto, MatchBracketNode, TournamentRegistration, TournamentTeamData } from '../types/tournament.types';

export const tournamentService = {
  async getTournaments(filter?: TournamentFilterDto): Promise<Tournament[]> {
    try {
      const response = await apiClient.get<Tournament[]>('/tournaments', { params: filter });
      return response.data;
    } catch {
      return [];
    }
  },

  async getTournamentById(id: string): Promise<Tournament> {
    try {
      const response = await apiClient.get<Tournament>(`/tournaments/${id}`);
      return response.data;
    } catch (err: unknown) {
      throw new Error(getApiErrorMessage(err, 'Không tìm thấy thông tin giải đấu'));
    }
  },

  async getBracket(tournamentId: string): Promise<MatchBracketNode[]> {
    try {
      const response = await apiClient.get<MatchBracketNode[]>(`/tournaments/${tournamentId}/bracket`);
      return response.data;
    } catch {
      return [];
    }
  },

  async registerTeam(tournamentId: string, teamData?: TournamentTeamData): Promise<{ success: boolean; message: string }> {
    try {
      const response = await apiClient.post(`/tournaments/${tournamentId}/register`, teamData);
      return response.data;
    } catch (err: unknown) {
      if (getApiErrorStatus(err) === 401) {
        throw new Error('Please sign in to register your squad for this tournament');
      }
      throw new Error(getApiErrorMessage(err, 'Failed to register for tournament'));
    }
  },

  async getMyTournaments(): Promise<TournamentRegistration[]> {
    try {
      const response = await apiClient.get<TournamentRegistration[]>('/tournaments/my');
      return response.data || [];
    } catch {
      return [];
    }
  },
};
