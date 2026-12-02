export type RelationshipStatus = 'SELF' | 'NONE' | 'PENDING' | 'FRIENDS' | 'DECLINED';
export type RelationshipDirection = 'NONE' | 'INCOMING' | 'OUTGOING';

export interface PlayerRelationship {
  userId: string;
  username: string;
  avatarUrl?: string | null;
  avatarDecoration?: string | null;
  reputationScore?: number;
  premium?: boolean;
  relationship: RelationshipStatus;
  direction: RelationshipDirection;
  requestId?: string;
  senderId?: string;
  senderUsername?: string;
  receiverId?: string;
  receiverUsername?: string;
  createdAt?: string;
  respondedAt?: string;
}

export interface FriendRequestItem {
  requestId: string;
  relationship: RelationshipStatus;
  direction: RelationshipDirection;
  senderId: string;
  senderUsername: string;
  receiverId: string;
  receiverUsername: string;
  createdAt: string;
  respondedAt?: string;
}

export interface FriendProfile {
  userId: string;
  username: string;
  avatarUrl?: string | null;
  avatarDecoration?: string | null;
  reputationScore?: number;
  premium?: boolean;
  relationship: 'FRIENDS';
  requestId?: string;
}

export interface DirectMessage {
  id: string;
  conversationId: string;
  senderId: string;
  senderUsername: string;
  recipientId: string;
  recipientUsername: string;
  content: string;
  createdAt: string;
  readAt?: string | null;
}
