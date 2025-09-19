/**
 * useRealTimeEvents - React hook for real-time event streaming
 * Uses optimized REST API polling for fast real-time updates
 */

import { useState, useEffect, useCallback, useRef } from 'react';
import { HookEvent } from '../models/HookEvent';
import { HookSession } from '../models/HookSession';
import ApiService, { HookEventResponse } from '../services/ApiService';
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
  pollingInterval?: number; // milliseconds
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
    persistEvents = true,
    pollingInterval = 1000 // 1 second for ultra-fast updates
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

  // Refs for managing polling
  const pollingIntervalRef = useRef<NodeJS.Timeout | null>(null);
  const lastEventTimestamp = useRef<number>(0);
  const isMountedRef = useRef<boolean>(true);

  /**
   * Fetch latest events from API
   */
  const fetchLatestEvents = useCallback(async (): Promise<void> => {
    if (!connected || subscriptions.length === 0) return;

    try {
      // Query events since last update
      const response = await ApiService.queryHookEvents({
        startTime: lastEventTimestamp.current,
        limit: 100 // Get up to 100 new events
      });

      if (!isMountedRef.current) return;

      const newEvents = response.events || [];

      if (newEvents.length > 0) {
        // Convert API responses to HookEvent models
        const convertedEvents: HookEvent[] = newEvents.map((eventResponse: HookEventResponse) => ({
          id: eventResponse.id,
          timestamp: eventResponse.timestamp,
          type: eventResponse.event_type,
          hookName: eventResponse.hook_name,
          projectId: eventResponse.project_id,
          sessionId: eventResponse.session_id,
          duration: eventResponse.duration,
          success: eventResponse.success,
          payload: eventResponse.payload,
          metadata: eventResponse.metadata
        }));

        // Update live events (keep latest 1000 events)
        setLiveEvents(prev => {
          const combinedEvents = [...convertedEvents, ...prev];
          return combinedEvents.slice(0, 1000);
        });

        setEventCount(prev => prev + convertedEvents.length);

        // Update last timestamp for next poll
        const maxTimestamp = Math.max(...newEvents.map(e => e.timestamp));
        if (maxTimestamp > lastEventTimestamp.current) {
          lastEventTimestamp.current = maxTimestamp;
        }

        // Persist to database if enabled
        if (persistEvents) {
          try {
            for (const event of convertedEvents) {
              await DatabaseService.addHookEvent(event);
            }
          } catch (error) {
            console.warn('useRealTimeEvents: Failed to persist events', error);
          }
        }
      }

    } catch (err) {
      if (isMountedRef.current) {
        const message = err instanceof Error ? err.message : 'Failed to fetch events';
        setError(message);
        console.error('useRealTimeEvents: Polling failed', err);
      }
    }
  }, [connected, subscriptions, persistEvents]);

  /**
   * Start polling for events
   */
  const startPolling = useCallback((): void => {
    if (pollingIntervalRef.current) {
      clearInterval(pollingIntervalRef.current);
    }

    // Initial fetch
    fetchLatestEvents();

    // Set up interval polling
    pollingIntervalRef.current = setInterval(() => {
      fetchLatestEvents();
    }, pollingInterval);
  }, [fetchLatestEvents, pollingInterval]);

  /**
   * Stop polling for events
   */
  const stopPolling = useCallback((): void => {
    if (pollingIntervalRef.current) {
      clearInterval(pollingIntervalRef.current);
      pollingIntervalRef.current = null;
    }
  }, []);

  /**
   * Connect to polling service
   */
  const connect = useCallback(async (): Promise<void> => {
    if (connecting || connected) return;

    try {
      setConnecting(true);
      setError(null);

      // Test API connectivity
      await ApiService.queryHookEvents({ limit: 1 });

      if (!isMountedRef.current) return;

      setConnected(true);

      // Subscribe to project if specified
      if (projectId) {
        subscribe(projectId, filters);
      }

    } catch (err) {
      if (isMountedRef.current) {
        const message = err instanceof Error ? err.message : 'Failed to connect to API';
        setError(message);
        console.error('useRealTimeEvents: Connection failed', err);
      }
    } finally {
      if (isMountedRef.current) {
        setConnecting(false);
      }
    }
  }, [connecting, connected, projectId, filters]);

  /**
   * Disconnect from polling service
   */
  const disconnect = useCallback((): void => {
    stopPolling();
    setConnected(false);
    setSubscriptions([]);
  }, [stopPolling]);

  /**
   * Subscribe to project events
   */
  const subscribe = useCallback((projectId: string, eventFilters?: EventFilter): void => {
    setSubscriptions(prev => {
      const newSubscriptions = prev.includes(projectId) ? prev : [...prev, projectId];

      // Start polling when we have subscriptions
      if (newSubscriptions.length > 0 && connected) {
        startPolling();
      }

      return newSubscriptions;
    });
  }, [connected, startPolling]);

  /**
   * Unsubscribe from project events
   */
  const unsubscribe = useCallback((projectId: string): void => {
    setSubscriptions(prev => {
      const newSubscriptions = prev.filter(id => id !== projectId);

      // Stop polling when no subscriptions
      if (newSubscriptions.length === 0) {
        stopPolling();
      }

      return newSubscriptions;
    });
  }, [stopPolling]);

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
    lastEventTimestamp.current = 0;
  }, []);

  // Auto-connect effect
  useEffect(() => {
    if (autoConnect && !connected && !connecting) {
      connect();
    }
  }, [autoConnect, connected, connecting, connect]);

  // Subscribe to project when it changes
  useEffect(() => {
    if (connected && projectId && !isSubscribed(projectId)) {
      subscribe(projectId, filters);
    }
  }, [connected, projectId, filters, isSubscribed, subscribe]);

  // Start/stop polling based on subscription status
  useEffect(() => {
    if (connected && subscriptions.length > 0) {
      startPolling();
    } else {
      stopPolling();
    }

    return () => {
      stopPolling();
    };
  }, [connected, subscriptions.length, startPolling, stopPolling]);

  // Cleanup on unmount
  useEffect(() => {
    isMountedRef.current = true;

    return () => {
      isMountedRef.current = false;
      stopPolling();
    };
  }, [stopPolling]);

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