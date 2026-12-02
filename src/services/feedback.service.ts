import { apiClient } from '@/services/api-client';

export type FeedbackCategory = 'BUG' | 'FEATURE' | 'UX' | 'OTHER';
export type FeedbackStatus = 'OPEN' | 'IN_REVIEW' | 'RESOLVED' | 'DISMISSED';

export interface FeedbackPayload {
  category: FeedbackCategory;
  title: string;
  description: string;
  pageUrl?: string;
}

export interface FeedbackItem {
  id: string;
  userId?: string;
  username?: string;
  category: FeedbackCategory;
  title: string;
  description: string;
  pageUrl?: string;
  status: FeedbackStatus;
  createdAt?: string;
  updatedAt?: string;
}

export const feedbackService = {
  async submitFeedback(payload: FeedbackPayload): Promise<FeedbackItem> {
    const res = await apiClient.post<FeedbackItem>('/feedback', payload);
    return res.data;
  },
};
