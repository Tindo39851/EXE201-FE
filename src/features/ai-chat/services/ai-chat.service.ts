import { apiClient } from '@/services/api-client';
import type {
  AiChatMessage,
  AiChatPreferences,
  AiChatResponse,
  AiPlayerAnalysisResponse,
  AiStatusResponse,
} from '../types/ai-chat.types';

export const MAX_OUTGOING_AI_IMAGES = 2;

export function prepareOutgoingAiChatMessages(
  messages: ReadonlyArray<AiChatMessage>,
  maxImages: number = MAX_OUTGOING_AI_IMAGES
): Array<{ role: 'user' | 'assistant'; content: string; imageDataUrl?: string }> {
  const keepImageIndices = new Set<number>();
  for (let i = messages.length - 1; i >= 0 && keepImageIndices.size < maxImages; i -= 1) {
    const msg = messages[i];
    if (msg.role === 'user' && msg.imageDataUrl) {
      keepImageIndices.add(i);
    }
  }
  return messages.map((msg, idx) => ({
    role: msg.role,
    content: msg.content,
    ...(keepImageIndices.has(idx) && msg.imageDataUrl ? { imageDataUrl: msg.imageDataUrl } : {}),
  }));
}

export const aiChatService = {
  async getStatus(): Promise<AiStatusResponse> {
    const response = await apiClient.get<AiStatusResponse>('/ai/status');
    return response.data;
  },

  async chat(messages: AiChatMessage[], preferences?: AiChatPreferences): Promise<AiChatResponse> {
    const cleanMessages = prepareOutgoingAiChatMessages(messages);

    const payload: {
      messages: Array<{ role: 'user' | 'assistant'; content: string; imageDataUrl?: string }>;
      preferences?: {
        customSystemPrompt?: string;
        responseLength: AiChatPreferences['responseLength'];
        tone: AiChatPreferences['tone'];
        allowProfileRead: boolean;
        allowVoiceRoomsRead: boolean;
        allowTournamentsRead: boolean;
        allowWebSearch: boolean;
      };
    } = {
      messages: cleanMessages,
    };

    if (preferences) {
      const trimmedPrompt = preferences.customSystemPrompt.trim();
      payload.preferences = {
        ...(trimmedPrompt ? { customSystemPrompt: trimmedPrompt } : {}),
        responseLength: preferences.responseLength,
        tone: preferences.tone,
        allowProfileRead: preferences.allowProfileRead,
        allowVoiceRoomsRead: preferences.allowVoiceRoomsRead,
        allowTournamentsRead: preferences.allowTournamentsRead,
        allowWebSearch: preferences.allowWebSearch,
      };
    }

    const response = await apiClient.post<AiChatResponse>('/ai/chat', payload);
    return response.data;
  },

  async analyzePlayer(playerData: Record<string, unknown>): Promise<AiPlayerAnalysisResponse> {
    const response = await apiClient.post<AiPlayerAnalysisResponse>('/ai/analyze-player', { playerData });
    return response.data;
  },
};
