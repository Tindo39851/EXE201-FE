import { apiClient } from '@/services/api-client';
import type { DirectMessage, FriendProfile, FriendRequestItem, PlayerRelationship } from '../types/connection.types';

export const connectionService = {
  async getRelationship(userId: string): Promise<PlayerRelationship> {
    const response = await apiClient.get<PlayerRelationship>(`/connections/users/${userId}`);
    return response.data;
  },

  async sendFriendRequest(userId: string): Promise<PlayerRelationship> {
    const response = await apiClient.post<PlayerRelationship>(`/connections/requests/${userId}`);
    return response.data;
  },

  async respondToFriendRequest(requestId: string, action: 'ACCEPT' | 'DECLINE'): Promise<PlayerRelationship> {
    const response = await apiClient.patch<PlayerRelationship>(`/connections/requests/${requestId}`, { action });
    return response.data;
  },

  async getFriendRequests(): Promise<FriendRequestItem[]> {
    const response = await apiClient.get<FriendRequestItem[]>('/connections/requests');
    return response.data;
  },

  async getFriends(): Promise<FriendProfile[]> {
    const response = await apiClient.get<FriendProfile[]>('/connections/friends');
    return response.data;
  },

  async removeFriend(userId: string): Promise<void> {
    await apiClient.delete(`/connections/friends/${userId}`);
  },

  async getMessages(userId: string): Promise<DirectMessage[]> {
    const response = await apiClient.get<DirectMessage[]>(`/connections/conversations/${userId}/messages`);
    return response.data;
  },

  async sendMessage(userId: string, content: string): Promise<DirectMessage> {
    const response = await apiClient.post<DirectMessage>(`/connections/conversations/${userId}/messages`, { content });
    return response.data;
  },
};
