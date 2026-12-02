'use client';

import { useState, useEffect, useCallback } from 'react';
import { getApiErrorMessage } from '@/services/api-client';
import { voiceService } from '../services/voice.service';
import type { VoiceRoom, ChatMessage } from '../types/voice.types';
import { useAppState } from '@/contexts/AppStateContext';

const sameMessages = (current: ChatMessage[], incoming: ChatMessage[]) =>
  current.length === incoming.length && current.every((message, index) => {
    const next = incoming[index];
    return message.id === next.id
      && message.content === next.content
      && message.imageUrl === next.imageUrl
      && message.createdAt === next.createdAt
      && message.editedAt === next.editedAt
      && message.authorUsername === next.authorUsername;
  });

export function useVoiceRoom(roomId: string | null) {
  const { voiceRoomMessages, setVoiceRoomMessages } = useAppState();
  const [room, setRoom] = useState<VoiceRoom | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>(() => {
    return (roomId && voiceRoomMessages[roomId]) ? voiceRoomMessages[roomId] : [];
  });
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const roomGameId = room?.gameId;

  // Sync initial cached messages if roomId changes
  useEffect(() => {
    const timer = window.setTimeout(() => {
      if (!roomId) {
        setMessages([]);
        return;
      }
      setMessages(voiceRoomMessages[roomId] || []);
    }, 0);
    return () => window.clearTimeout(timer);
  }, [roomId, voiceRoomMessages]);

  // Load room details & sync presence
  const loadRoom = useCallback(async () => {
    if (!roomId) return;
    try {
      const data = await voiceService.getRoomDetails(roomId);
      if (data) setRoom(data);
      setError(null);
    } catch (reason) {
      setError(getApiErrorMessage(reason, 'Không thể đồng bộ voice room.'));
    } finally {
      setLoading(false);
    }
  }, [roomId]);

  // Load chat messages
  const loadMessages = useCallback(async () => {
    if (!roomId) return;
    try {
      const msgs = await voiceService.getMessages(roomId, roomGameId);
      setMessages(current => {
        if (sameMessages(current, msgs)) return current;
        setVoiceRoomMessages(prev => ({ ...prev, [roomId]: msgs }));
        return msgs;
      });
    } catch (reason) {
      setError(getApiErrorMessage(reason, 'Không thể đồng bộ tin nhắn.'));
    }
  }, [roomId, roomGameId, setVoiceRoomMessages]);

  useEffect(() => {
    if (!roomId) {
      return;
    }

    const initialLoad = window.setTimeout(() => {
      void loadRoom();
      void loadMessages();
    }, 0);

    // Polling room state & chat
    const roomInterval = setInterval(loadRoom, 4000);
    const msgInterval = setInterval(loadMessages, 3000);

    return () => {
      clearInterval(roomInterval);
      clearInterval(msgInterval);
      window.clearTimeout(initialLoad);
    };
  }, [roomId, loadRoom, loadMessages]);

  const sendMessage = async (content: string, imageUrl?: string) => {
    const trimmed = content.trim();
    if (!roomId || (!trimmed && !imageUrl)) return;
    const sent = await voiceService.sendMessage(
      roomId,
      trimmed,
      room?.gameId,
      imageUrl
    );
    setMessages(prev => [...prev, sent]);
    setVoiceRoomMessages(prev => ({
      ...prev,
      [roomId]: [...(prev[roomId] || []), sent],
    }));
  };

  const editMessage = async (messageId: string, content: string) => {
    const trimmed = content.trim();
    if (!roomId || !trimmed) return;
    const updated = await voiceService.updateMessage(messageId, trimmed);
    const applyUpdate = (list: ChatMessage[]) =>
      list.map(m => (m.id === messageId ? { ...m, content: updated.content, editedAt: updated.editedAt || new Date().toISOString() } : m));
    setMessages(applyUpdate);
    setVoiceRoomMessages(prev => ({
      ...prev,
      [roomId]: applyUpdate(prev[roomId] || []),
    }));
  };

  const deleteMessage = async (messageId: string) => {
    if (!roomId) return;
    await voiceService.deleteMessage(messageId);
    const applyRemove = (list: ChatMessage[]) => list.filter(m => m.id !== messageId);
    setMessages(applyRemove);
    setVoiceRoomMessages(prev => ({
      ...prev,
      [roomId]: applyRemove(prev[roomId] || []),
    }));
  };

  return {
    room,
    messages,
    loading,
    error,
    sendMessage,
    editMessage,
    deleteMessage,
    refreshRoom: loadRoom,
  };
}
