export type AiChatRole = 'user' | 'assistant';

export type AiResponseLength = 'short' | 'balanced' | 'detailed';

export type AiTone = 'friendly' | 'strict_coach' | 'concise_tactical' | 'casual_fun';

export interface AiChatPreferences {
  customSystemPrompt: string;
  responseLength: AiResponseLength;
  tone: AiTone;
  allowProfileRead: boolean;
  allowVoiceRoomsRead: boolean;
  allowTournamentsRead: boolean;
  allowWebSearch: boolean;
}

export interface AiChatMessage {
  role: AiChatRole;
  content: string;
  imageDataUrl?: string;
  hadImage?: boolean;
  recommendations?: AiRoomRecommendation[];
}

export interface AiChatResponse {
  reply: string;
  model: string;
  recommendations?: AiRoomRecommendation[];
  remainingToday?: number;
  dailyLimit?: number;
}

export interface AiRoomRecommendation {
  id: string;
  roomName: string;
  gameId: string;
  gameName: string;
  rankRequirement: string;
  playMode: string;
  onlineCount: number;
  capacity: number;
  availableSlots: number;
  joinUrl: string;
}

export interface AiStatusResponse {
  configured: boolean;
  model: string;
  webSearchEnabled?: boolean;
  dailyLimit?: number;
  usedToday?: number;
  remainingToday?: number;
}

export interface AiPlayerAnalysisResponse {
  toxicityScore: number;
  isToxic: boolean;
  riskLevel: 'LOW' | 'MEDIUM' | 'HIGH';
  summary: string;
  evidence: string[];
  recommendation: 'NO_ACTION' | 'WARN' | 'REVIEW_FOR_POSSIBLE_BAN';
  humanReviewRequired: boolean;
  model: string;
}
