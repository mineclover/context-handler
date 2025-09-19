/**
 * useRealTimeEvents - React hook for real-time event streaming
 * Manages WebSocket connections and live event updates
 */

import { useState, useEffect, useCallback, useRef } from 'react';
import { HookEvent } from '../models/HookEvent';
import { HookSession } from '../models/HookSession';
import webSocketService, { EventFilter } from '../services/WebSocketService';
import { HookEventResponse, HookSessionResponse } from '../services/ApiService';
import DatabaseService from '../services/DatabaseService';

export interface UseRealTimeEventsOptions {
  projectId?: string;
  filters?: EventFilter;
  autoConnect?: boolean;
  persistEvents?: boolean;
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

  // Actions
  connect: () => Promise<void>;
  disconnect: () => void;
  subscribe: (projectId: string, filters?: EventFilter) => void;
  unsubscribe: (projectId: string) => void;
  clearLiveData: () => void;

  // Subscription state
  subscriptions: string[];
  isSubscribed: (projectId: string) => boolean;
}

export function useRealTimeEvents(options: UseRealTimeEventsOptions = {}): UseRealTimeEventsReturn {
  const {
    projectId,
    filters,
    autoConnect = true,
    persistEvents = true
  } = options;

  // Connection state
  const [connected, setConnected] = useState(false);
  const [connecting, setConnecting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Real-time data
  const [liveEvents, setLiveEvents] = useState<HookEvent[]>([]);
  const [liveSessions, setLiveSessions] = useState<HookSession[]>([]);
  const [eventCount, setEventCount] = useState(0);
  const [sessionCount, setSessionCount] = useState(0);
  const [subscriptions, setSubscriptions] = useState<string[]>([]);

  // Refs for handlers
  const eventHandlerRef = useRef<((event: HookEventResponse) => void) | null>(null);
  const sessionHandlerRef = useRef<((session: HookSessionResponse) => void) | null>(null);
  const errorHandlerRef = useRef<((error: { message: string; code?: string }) => void) | null>(null);
  const connectionHandlerRef = useRef<((connected: boolean) => void) | null>(null);

  /**
   * Connect to WebSocket server
   */
  const connect = useCallback(async (): Promise<void> => {
    if (connecting || connected) return;

    try {
      setConnecting(true);
      setError(null);

      await webSocketService.connect();

      // Subscribe to project if specified
      if (projectId) {
        subscribe(projectId, filters);
      }

    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to connect';
      setError(message);
      console.error('useRealTimeEvents: Connection failed', err);
    } finally {
      setConnecting(false);
    }
  }, [connecting, connected, projectId, filters]);

  /**
   * Disconnect from WebSocket server
   */
  const disconnect = useCallback((): void => {
    webSocketService.disconnect();
    setSubscriptions([]);
  }, []);

  /**
   * Subscribe to project events
   */
  const subscribe = useCallback((projectId: string, eventFilters?: EventFilter): void => {
    webSocketService.subscribe(projectId, eventFilters);
    setSubscriptions(prev => {
      if (!prev.includes(projectId)) {
        return [...prev, projectId];
      }
      return prev;
    });
  }, []);

  /**
   * Unsubscribe from project events
   */
  const unsubscribe = useCallback((projectId: string): void => {
    webSocketService.unsubscribe(projectId);
    setSubscriptions(prev => prev.filter(id => id !== projectId));
  }, []);

  /**
   * Check if subscribed to a project
   */
  const isSubscribed = useCallback((projectId: string): boolean => {
    return subscriptions.includes(projectId);
  }, [subscriptions]);

  /**
   * Clear live data
   */
  const clearLiveData = useCallback((): void => {
    setLiveEvents([]);
    setLiveSessions([]);
    setEventCount(0);
    setSessionCount(0);
  }, []);

  /**
   * Handle incoming event
   */
  const handleEvent = useCallback(async (eventResponse: HookEventResponse): Promise<void> => {
    try {
      // Convert API response to HookEvent model
      const event: HookEvent = {
        id: eventResponse.id,
        timestamp: eventResponse.timestamp,
        type: eventResponse.type,
        hookName: eventResponse.hookName,
        projectId: eventResponse.projectId,
        sessionId: eventResponse.sessionId,
        duration: eventResponse.duration,
        success: eventResponse.success,
        payload: eventResponse.payload,
        metadata: eventResponse.metadata
      };

      // Update live events (keep latest 1000 events)
      setLiveEvents(prev => {
        const newEvents = [event, ...prev];
        return newEvents.slice(0, 1000);
      });

      setEventCount(prev => prev + 1);

      // Persist to database if enabled
      if (persistEvents) {
        try {
          await DatabaseService.addHookEvent(event);
        } catch (error) {
          console.warn('useRealTimeEvents: Failed to persist event', error);
        }
      }

    } catch (error) {
      console.error('useRealTimeEvents: Failed to handle event', error);
    }
  }, [persistEvents]);

  /**
   * Handle incoming session update
   */
  const handleSession = useCallback(async (sessionResponse: HookSessionResponse): Promise<void> => {
    try {
      // Convert API response to HookSession model
      const session: HookSession = {
        id: sessionResponse.id,
        projectId: sessionResponse.projectId,
        startTime: sessionResponse.startTime,
        endTime: sessionResponse.endTime,
        status: sessionResponse.status,
        eventCount: sessionResponse.eventCount,
        errorCount: sessionResponse.errorCount,
        metadata: sessionResponse.metadata
      };

      // Update live sessions
      setLiveSessions(prev => {
        const existingIndex = prev.findIndex(s => s.id === session.id);
        if (existingIndex >= 0) {
          // Update existing session
          const newSessions = [...prev];
          newSessions[existingIndex] = session;
          return newSessions;
        } else {
          // Add new session (keep latest 100 sessions)
          return [session, ...prev].slice(0, 100);
        }
      });

      setSessionCount(prev => prev + 1);

      // Persist to database if enabled
      if (persistEvents) {
        try {
          // Check if session already exists
          const existingSessions = await DatabaseService.queryHookSessions(
            { projectId: session.projectId },
            100,
            0
          );
          const existingSession = existingSessions.sessions.find(s => s.id === session.id);

          if (existingSession) {
            await DatabaseService.updateHookSession(session.id!, session);
          } else {
            await DatabaseService.addHookSession(session);
          }
        } catch (error) {
          console.warn('useRealTimeEvents: Failed to persist session', error);
        }
      }

    } catch (error) {
      console.error('useRealTimeEvents: Failed to handle session', error);
    }
  }, [persistEvents]);

  /**
   * Handle WebSocket error
   */
  const handleError = useCallback((wsError: { message: string; code?: string }): void => {
    setError(`WebSocket error: ${wsError.message}`);
    console.error('useRealTimeEvents: WebSocket error', wsError);
  }, []);

  /**
   * Handle connection status change
   */
  const handleConnectionChange = useCallback((isConnected: boolean): void => {
    setConnected(isConnected);
    if (!isConnected) {
      setSubscriptions([]);
    }
  }, []);

  // Set up event handlers
  useEffect(() => {
    // Remove old handlers
    if (eventHandlerRef.current) {
      // WebSocket service should support removing handlers
    }
    if (sessionHandlerRef.current) {
      // WebSocket service should support removing handlers
    }
    if (errorHandlerRef.current) {
      // WebSocket service should support removing handlers
    }
    if (connectionHandlerRef.current) {
      // WebSocket service should support removing handlers
    }

    // Add new handlers
    eventHandlerRef.current = handleEvent;
    sessionHandlerRef.current = handleSession;
    errorHandlerRef.current = handleError;
    connectionHandlerRef.current = handleConnectionChange;

    const removeEventHandler = webSocketService.onEvent(handleEvent);
    const removeSessionHandler = webSocketService.onSession(handleSession);
    const removeErrorHandler = webSocketService.onError(handleError);
    const removeConnectionHandler = webSocketService.onConnection(handleConnectionChange);

    return () => {
      removeEventHandler();
      removeSessionHandler();
      removeErrorHandler();
      removeConnectionHandler();
    };
  }, [handleEvent, handleSession, handleError, handleConnectionChange]);

  // Auto-connect effect
  useEffect(() => {
    if (autoConnect && !connected && !connecting) {
      connect();
    }
  }, [autoConnect, connected, connecting, connect]);

  // Sync connection status
  useEffect(() => {
    setConnected(webSocketService.getConnectionStatus());
    setSubscriptions(webSocketService.getSubscriptions());
  }, []);

  // Subscribe to project when it changes
  useEffect(() => {
    if (connected && projectId && !isSubscribed(projectId)) {
      subscribe(projectId, filters);
    }
  }, [connected, projectId, filters, isSubscribed, subscribe]);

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

    // Actions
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