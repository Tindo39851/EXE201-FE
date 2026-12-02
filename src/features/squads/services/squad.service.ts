import { apiClient, getApiErrorMessage, getApiErrorStatus } from '@/services/api-client';
import type { PlayerProfile, SquadFilterDto, MatchmakingRequestDto, MatchmakingResult, SquadInvite, UpdateSquadProfileDto } from '../types/squad.types';

export const squadService = {
  /**
   * Fetch active players in LFG queue
   */
  async getActivePlayers(filters?: SquadFilterDto): Promise<PlayerProfile[]> {
    try {
      const response = await apiClient.get<PlayerProfile[]>('/squads/players', { params: filters });
      return response.data;
    } catch {
      return [];
    }
  },

  /**
   * Request matchmaking lobby / find squad
   */
  async findSquad(dto: MatchmakingRequestDto): Promise<MatchmakingResult> {
    try {
      const response = await apiClient.post<MatchmakingResult>('/squads/matchmake', dto);
      return response.data;
    } catch (error) {
      throw new Error(getApiErrorMessage(error, 'Matchmaking failed'));
    }
  },

  /**
   * Get current user's squad profile
   */
  async getMyProfile(): Promise<PlayerProfile> {
    const response = await apiClient.get<PlayerProfile>('/squads/me/profile');
    return response.data;
  },

  /**
   * Create or update current user's squad profile
   */
  async updateMyProfile(dto: UpdateSquadProfileDto): Promise<PlayerProfile> {
    const response = await apiClient.put<PlayerProfile>('/squads/me/profile', dto);
    return response.data;
  },

  /**
   * Invite a player to a lobby or room
   */
  async invitePlayer(playerId: string, roomId?: string): Promise<{ success: boolean; message: string; roomId?: string }> {
    try {
      const response = await apiClient.post<{ success: boolean; message: string; roomId?: string }>(
        `/squads/invite/${playerId}`,
        null,
        { params: roomId ? { roomId } : undefined }
      );
      return response.data;
    } catch (err: unknown) {
      if (getApiErrorStatus(err) === 401) {
        throw new Error('Vui lòng đăng nhập để gửi lời mời');
      }
      return { success: false, message: getApiErrorMessage(err, 'Không thể gửi lời mời') };
    }
  },

  async getMyInvites(): Promise<SquadInvite[]> {
    try {
      const response = await apiClient.get<SquadInvite[]>('/squads/invites/my');
      return response.data || [];
    } catch {
      return [];
    }
  },

  async respondToInvite(inviteId: string, accept: boolean): Promise<{ success: boolean; message: string; roomId?: string; status?: string }> {
    try {
      const response = await apiClient.post<{ success: boolean; message: string; roomId?: string; status?: string }>(
        `/squads/invites/${inviteId}/respond`,
        null,
        { params: { accept } }
      );
      return response.data;
    } catch (err: unknown) {
      return { success: false, message: getApiErrorMessage(err, 'Failed to respond to invite') };
    }
  },
};
