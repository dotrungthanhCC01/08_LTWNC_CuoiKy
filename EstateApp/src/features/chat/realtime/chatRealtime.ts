import { useCallback, useEffect, useRef } from 'react';
import type { Socket } from 'socket.io-client';
import { getSocket } from '../../../shared/realtime/socket';
import { useChatStore } from '../store/useChatStore';
import {
  ChatMessage,
  PresenceEvent,
  ReadEvent,
  TypingEvent,
} from '../types/chat.types';

export const attachChatRealtime = (socket: Socket, meId: string) => {
  const store = useChatStore.getState;
  let everConnected = false;

  const onConnect = () => {
    store().setConnected(true);
    if (everConnected) {
      store().loadConversations();
      const active = store().activeId;
      if (active) store().loadMessages(active);
    }
    everConnected = true;
  };
  const onDisconnect = () => store().setConnected(false);
  const onMessage = (msg: ChatMessage) => store().receiveMessage(msg, meId);
  const onTyping = (e: TypingEvent) => store().applyTyping(e, meId);
  const onRead = (e: ReadEvent) => store().applyRead(e, meId);
  const onPresence = (e: PresenceEvent) => store().applyPresence(e);

  socket.on('connect', onConnect);
  socket.on('disconnect', onDisconnect);
  socket.on('message', onMessage);
  socket.on('typing', onTyping);
  socket.on('read', onRead);
  socket.on('presence', onPresence);

  const timer = setInterval(() => store().expireTyping(), 1000);

  return () => {
    clearInterval(timer);
    socket.off('connect', onConnect);
    socket.off('disconnect', onDisconnect);
    socket.off('message', onMessage);
    socket.off('typing', onTyping);
    socket.off('read', onRead);
    socket.off('presence', onPresence);
  };
};

const HEARTBEAT_MS = 2_000;
const IDLE_MS = 3_000;

export const useTypingSender = (conversationId: string) => {
  const state = useRef<{ typing: boolean; lastSent: number; idle?: ReturnType<typeof setTimeout> }>({
    typing: false,
    lastSent: 0,
  });

  const emit = useCallback(
    (isTyping: boolean) => {
      const socket = getSocket();
      if (socket.connected) socket.emit('typing', { conversationId, isTyping });
    },
    [conversationId],
  );

  const stop = useCallback(() => {
    const s = state.current;
    clearTimeout(s.idle);
    if (s.typing) emit(false);
    s.typing = false;
    s.lastSent = 0;
  }, [emit]);

  const onInput = useCallback(
    (text: string) => {
      const s = state.current;
      clearTimeout(s.idle);
      if (!text.trim()) return stop();
      const now = Date.now();
      if (!s.typing || now - s.lastSent >= HEARTBEAT_MS) {
        emit(true);
        s.typing = true;
        s.lastSent = now;
      }
      s.idle = setTimeout(stop, IDLE_MS);
    },
    [emit, stop],
  );

  useEffect(() => stop, [stop]);

  return { onInput, stop };
};
