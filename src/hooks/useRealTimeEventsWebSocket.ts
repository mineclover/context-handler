/**
 * useRealTimeEventsWebSocket - 올바른 WebSocket 패턴을 사용한 실시간 이벤트 hook
 * useRef로 WebSocket 관리, 명시적 연결/해제
 */

import { useState, useCallback, useRef } from 'react';
import { HookEvent } from '../models/HookEvent';
import { HookSession } from '../models/HookSession';
import { useWebSocket } from './useWebSocket';
import DatabaseService from '../services/DatabaseService';

export interface EventFilter {
  hookName?: string;
  startTime?: number;
  endTime?: number;
}

export interface UseRealTimeEventsOptions {
  projectId?: string;
  filters?: EventFilter;
  autoConnect?: boolean;
  persistEvents?: boolean;
  wsUrl?: string;
}

export interface UseRealTimeEventsReturn {
  // Connection state
  connected: boolean;
  connecting: boolean;
  error: string | null;

  // Real-time data
  liveEvents: HookEvent[];
  liveSessions: HookSession[];
  eventCount: number;
  sessionCount: number;

  // Actions - 명시적 연결/해제 (useEffect 사용하지 않음)
  connect: () => Promise<void>;
  disconnect: () => void;
  subscribe: (projectId: string, filters?: EventFilter) => void;
  unsubscribe: (projectId: string) => void;
  clearLiveData: () => void;

  // Subscription state
  subscriptions: string[];
  isSubscribed: (projectId: string) => boolean;
}

export function useRealTimeEventsWebSocket(options: UseRealTimeEventsOptions = {}): UseRealTimeEventsReturn {
  const {
    projectId,
    filters,
    persistEvents = true,
    wsUrl = 'ws://localhost:3030/api/ws/events'
  } = options;

  // 상태 관리
  const [liveEvents, setLiveEvents] = useState<HookEvent[]>([]);
  const [liveSessions, setLiveSessions] = useState<HookSession[]>([]);
  const [eventCount, setEventCount] = useState(0);
  const [sessionCount, setSessionCount] = useState(0);
  const [subscriptions, setSubscriptions] = useState<string[]>([]);

  // 메시지 핸들러들을 useRef로 관리 (리렌더링 시에도 유지)
  const handleMessage = useCallback(async (event: MessageEvent) => {
    try {
      const data = JSON.parse(event.data);

      switch (data.type) {
        case 'event':
          await handleEventMessage(data.payload);
          break;
        case 'session':
          await handleSessionMessage(data.payload);
          break;
        case 'subscription_confirmed':
          console.log('Subscription confirmed for project:', data.projectId);
          break;
        case 'error':
          console.error('WebSocket error:', data.message);
          break;
        default:
          console.warn('Unknown message type:', data.type);
      }
    } catch (err) {
      console.error('Failed to parse WebSocket message:', err);
    }
  }, []);

  const handleOpen = useCallback((event: Event) => {
    console.log('WebSocket connected');

    // 기존 구독이 있으면 다시 구독
    subscriptions.forEach(projectId => {
      subscribe(projectId, filters);
    });
  }, [subscriptions, filters]);

  const handleError = useCallback((event: Event) => {
    console.error('WebSocket error:', event);
  }, []);

  const handleClose = useCallback((event: CloseEvent) => {
    console.log('WebSocket disconnected:', event.code, event.reason);
  }, []);

  // useRef로 WebSocket 관리하는 custom hook 사용
  const {
    connect: wsConnect,
    disconnect: wsDisconnect,
    send,
    isConnected: connected,
    isConnecting: connecting,
    error
  } = useWebSocket({
    url: wsUrl,
    onOpen: handleOpen,
    onMessage: handleMessage,
    onError: handleError,
    onClose: handleClose,
    reconnectAttempts: 5,
    reconnectInterval: 1000
  });

  /**
   * 이벤트 메시지 처리
   */
  const handleEventMessage = useCallback(async (eventData: any) => {
    try {
      const event: HookEvent = {
        id: eventData.id,
        timestamp: eventData.timestamp,
        type: eventData.type || eventData.event_type,
        hookName: eventData.hookName || eventData.hook_name,
        projectId: eventData.projectId || eventData.project_id,
        sessionId: eventData.sessionId || eventData.session_id,
        duration: eventData.duration,
        success: eventData.success,
        payload: eventData.payload,
        metadata: eventData.metadata
      };

      // 실시간 이벤트 목록 업데이트 (최신 1000개만 유지)
      setLiveEvents(prev => {
        const newEvents = [event, ...prev];
        return newEvents.slice(0, 1000);
      });

      setEventCount(prev => prev + 1);

      // 데이터베이스에 저장 (옵션)
      if (persistEvents) {
        try {
          await DatabaseService.addHookEvent(event);
        } catch (error) {
          console.warn('Failed to persist event:', error);
        }
      }

    } catch (error) {
      console.error('Failed to handle event message:', error);
    }
  }, [persistEvents]);

  /**
   * 세션 메시지 처리
   */
  const handleSessionMessage = useCallback(async (sessionData: any) => {
    try {
      const session: HookSession = {
        id: sessionData.id,
        projectId: sessionData.projectId || sessionData.project_id,
        startTime: sessionData.startTime || sessionData.start_time,
        endTime: sessionData.endTime || sessionData.end_time,
        status: sessionData.status,
        eventCount: sessionData.eventCount || sessionData.event_count,
        errorCount: sessionData.errorCount || sessionData.error_count,
        metadata: sessionData.metadata
      };

      // 실시간 세션 목록 업데이트
      setLiveSessions(prev => {
        const existingIndex = prev.findIndex(s => s.id === session.id);
        if (existingIndex >= 0) {
          const newSessions = [...prev];
          newSessions[existingIndex] = session;
          return newSessions;
        } else {
          return [session, ...prev].slice(0, 100);
        }
      });

      setSessionCount(prev => prev + 1);

      // 데이터베이스에 저장 (옵션)
      if (persistEvents) {
        try {
          await DatabaseService.addHookSession(session);
        } catch (error) {
          console.warn('Failed to persist session:', error);
        }
      }

    } catch (error) {
      console.error('Failed to handle session message:', error);
    }
  }, [persistEvents]);

  /**
   * 명시적 연결 (useEffect 사용하지 않음)
   */
  const connect = useCallback(async (): Promise<void> => {
    wsConnect();
  }, [wsConnect]);

  /**
   * 명시적 연결 해제
   */
  const disconnect = useCallback(() => {
    wsDisconnect();
    setSubscriptions([]);
  }, [wsDisconnect]);

  /**
   * 프로젝트 구독
   */
  const subscribe = useCallback((projectId: string, eventFilters?: EventFilter) => {
    if (!connected) {
      console.warn('WebSocket not connected. Cannot subscribe.');
      return;
    }

    const subscribeMessage = {
      type: 'subscribe',
      projectId,
      filters: eventFilters || filters
    };

    const success = send(JSON.stringify(subscribeMessage));

    if (success) {
      setSubscriptions(prev => {
        if (!prev.includes(projectId)) {
          return [...prev, projectId];
        }
        return prev;
      });
    }
  }, [connected, send, filters]);

  /**
   * 프로젝트 구독 해제
   */
  const unsubscribe = useCallback((projectId: string) => {
    if (!connected) {
      return;
    }

    const unsubscribeMessage = {
      type: 'unsubscribe',
      projectId
    };

    const success = send(JSON.stringify(unsubscribeMessage));

    if (success) {
      setSubscriptions(prev => prev.filter(id => id !== projectId));
    }
  }, [connected, send]);

  /**
   * 구독 여부 확인
   */
  const isSubscribed = useCallback((projectId: string): boolean => {
    return subscriptions.includes(projectId);
  }, [subscriptions]);

  /**
   * 실시간 데이터 초기화
   */
  const clearLiveData = useCallback(() => {
    setLiveEvents([]);
    setLiveSessions([]);
    setEventCount(0);
    setSessionCount(0);
  }, []);

  return {
    // Connection state
    connected,
    connecting,
    error,

    // Real-time data
    liveEvents,
    liveSessions,
    eventCount,
    sessionCount,

    // Actions - 명시적 호출
    connect,
    disconnect,
    subscribe,
    unsubscribe,
    clearLiveData,

    // Subscription state
    subscriptions,
    isSubscribed,
  };
}