import { apiClient, getApiErrorMessage, getApiErrorStatus } from '@/services/api-client';
import type { Clan, ClanFilterDto } from '../types/clan.types';

export const clanService = {
  async getClans(filter?: ClanFilterDto): Promise<Clan[]> {
    try {
      const response = await apiClient.get<Clan[]>('/clans', { params: filter });
      return response.data;
    } catch {
      return [];
    }
  },

  async getClanById(id: number): Promise<Clan> {
    try {
      const response = await apiClient.get<Clan>(`/clans/${id}`);
      return response.data;
    } catch (err: unknown) {
      throw new Error(getApiErrorMessage(err, 'Không tìm thấy thông tin Clan'));
    }
  },

  async requestJoinClan(clanId: number): Promise<{ success: boolean; message: string }> {
    try {
      const response = await apiClient.post(`/clans/${clanId}/join-request`);
      return response.data;
    } catch (err: unknown) {
      if (getApiErrorStatus(err) === 401) {
        throw new Error('Please sign in to apply for this clan');
      }
      throw new Error(getApiErrorMessage(err, 'Failed to submit clan membership application'));
    }
  },
};
