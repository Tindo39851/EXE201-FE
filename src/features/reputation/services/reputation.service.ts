import { apiClient, getApiErrorMessage, getApiErrorStatus } from '@/services/api-client';
import type {
  PlatformMetrics,
  ReputationReport,
  ReputationReview,
  TopRepPlayer,
  MyReputationSummary,
  CreateReviewDto,
  CreateReportDto,
} from '../types/reputation.types';

const EMPTY_METRICS: PlatformMetrics = {
  avgRepScore: 0,
  squadsFormed: 0,
  activeNow: 0,
  totalSessions: 0,
  toxicityRate: 0,
  successRate: 0,
  totalReviews: 0,
  totalReports: 0,
  starCounts: { '5': 0, '4': 0, '3': 0, '2': 0, '1': 0 },
  ringScores: { repRatio: 0, cleanRate: 0, positiveReviewRate: 0, resolvedReportRate: 0 },
};

export const reputationService = {
  async getMetrics(): Promise<PlatformMetrics> {
    try {
      const response = await apiClient.get<PlatformMetrics>('/reputation/metrics');
      return response.data;
    } catch {
      return EMPTY_METRICS;
    }
  },

  async getReports(): Promise<ReputationReport[]> {
    try {
      const response = await apiClient.get<ReputationReport[]>('/reputation/reports');
      return response.data;
    } catch {
      return [];
    }
  },

  async getReviews(): Promise<ReputationReview[]> {
    try {
      const response = await apiClient.get<ReputationReview[]>('/reputation/reviews');
      return response.data;
    } catch {
      return [];
    }
  },

  async getTopPlayers(): Promise<TopRepPlayer[]> {
    try {
      const response = await apiClient.get<TopRepPlayer[]>('/reputation/top-players');
      return response.data;
    } catch {
      return [];
    }
  },

  async getMyReputation(): Promise<MyReputationSummary | null> {
    try {
      const response = await apiClient.get<MyReputationSummary>('/reputation/me');
      return response.data;
    } catch {
      return null;
    }
  },

  async submitReview(dto: CreateReviewDto): Promise<ReputationReview> {
    try {
      const response = await apiClient.post<ReputationReview>('/reputation/reviews', dto);
      return response.data;
    } catch (err: unknown) {
      if (getApiErrorStatus(err) === 401) {
        throw new Error('Vui lòng đăng nhập để gửi đánh giá đồng đội');
      }
      throw new Error(getApiErrorMessage(err, 'Không thể gửi đánh giá'));
    }
  },

  async submitReport(dto: CreateReportDto): Promise<ReputationReport> {
    try {
      const response = await apiClient.post<ReputationReport>('/reputation/reports', dto);
      return response.data;
    } catch (err: unknown) {
      if (getApiErrorStatus(err) === 401) {
        throw new Error('Vui lòng đăng nhập để gửi báo cáo vi phạm');
      }
      throw new Error(getApiErrorMessage(err, 'Không thể gửi báo cáo vi phạm'));
    }
  },
};
