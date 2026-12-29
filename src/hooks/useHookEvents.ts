/**
 * useHookEvents - React hook for managing hook events data
 * Provides CRUD operations and state management for hook events
 */

import { useState, useEffect, useCallback, useRef } from 'react';
import { HookEvent, HookEventFilter } from '../models/HookEvent';
// HookEventRequest and HookEventResponse imports removed - not used
import ApiService from '../services/ApiService';

export interface UseHookEventsOptions {
  projectId?: string;
  sessionId?: string;
  autoRefresh?: boolean;
  refreshInterval?: number;
}

export interface UseHookEventsReturn {
  // Data state
  events: HookEvent[];
  loading: boolean;
  error: string | null;
  total: number;
  hasMore: boolean;

  // Actions
  loadEvents: (filter?: HookEventFilter, limit?: number, offset?: number) => Promise<void>;
  addEvent: (event: HookEvent) => Promise<void>;
  clearEvents: () => void;
  refreshEvents: () => Promise<void>;

  // Pagination
  loadMore: () => Promise<void>;
  page: number;
  pageSize: number;

  // Filtering
  filter: HookEventFilter;
  setFilter: (filter: HookEventFilter) => void;
}

export function useHookEvents(options: UseHookEventsOptions = {}): UseHookEventsReturn {
  const {
    projectId,
    sessionId,
    autoRefresh = false,
    refreshInterval = 30000 // 30 seconds
  } = options;

  // State
  const [events, setEvents] = useState<HookEvent[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [total, setTotal] = useState(0);
  const [hasMore, setHasMore] = useState(false);
  const [page, setPage] = useState(1);
  const [pageSize] = useState(50);
  const [filter, setFilterState] = useState<HookEventFilter>({
    projectId,
    sessionId,
  });

  // Refs
  const refreshTimer = useRef<NodeJS.Timeout | null>(null);
  const lastLoadTime = useRef<number>(0);

  /**
   * Load events from database
   */
  const loadEvents = useCallback(async (
    customFilter?: HookEventFilter,
    limit = pageSize,
    offset = 0
  ): Promise<void> => {
    try {
      setLoading(true);
      setError(null);

      const activeFilter = customFilter || filter;
      const params = {
        projectId: activeFilter.projectId,
        sessionId: activeFilter.sessionId,
        hookName: activeFilter.hookName,
        startTime: activeFilter.startTime,
        endTime: activeFilter.endTime,
        limit,
        offset
      };

      const result = await ApiService.queryHookEvents(params);

      // Transform API response to match expected format
      const transformedResult = {
        events: result.events,
        total: result.total,
        hasMore: result.events.length === limit && result.total > (offset + result.events.length)
      };

      if (offset === 0) {
        // New query - replace events
        setEvents(transformedResult.events);
        setPage(1);
      } else {
        // Pagination - append events
        setEvents(prev => [...prev, ...transformedResult.events]);
        setPage(prev => prev + 1);
      }

      setTotal(transformedResult.total);
      setHasMore(transformedResult.hasMore);
      lastLoadTime.current = Date.now();

    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to load events';
      setError(message);
      console.error('useHookEvents: Failed to load events', err);
    } finally {
      setLoading(false);
    }
  }, [filter, pageSize]);

  /**
   * Load more events (pagination)
   */
  const loadMore = useCallback(async (): Promise<void> => {
    if (!hasMore || loading) return;

    const offset = (page - 1) * pageSize;
    await loadEvents(filter, pageSize, offset);
  }, [hasMore, loading, page, pageSize, filter, loadEvents]);

  /**
   * Add a new event (optimistic update + database)
   */
  const addEvent = useCallback(async (event: HookEvent): Promise<void> => {
    try {
      // Optimistic update
      setEvents(prev => [event, ...prev]);
      setTotal(prev => prev + 1);

      // Save via API
      await ApiService.createHookEvent({
        type: event.type as 'start' | 'complete' | 'error' | 'config',
        hookName: event.hookName,
        projectId: event.projectId || '',
        sessionId: event.sessionId || '',
        duration: event.duration,
        success: event.success,
        payload: event.payload || {},
        metadata: event.metadata
      });

    } catch (err) {
      // Rollback optimistic update
      setEvents(prev => prev.slice(1));
      setTotal(prev => prev - 1);

      const message = err instanceof Error ? err.message : 'Failed to add event';
      setError(message);
      console.error('useHookEvents: Failed to add event', err);
      throw err;
    }
  }, []);

  /**
   * Clear all events from state
   */
  const clearEvents = useCallback((): void => {
    setEvents([]);
    setTotal(0);
    setHasMore(false);
    setPage(1);
    setError(null);
  }, []);

  /**
   * Refresh events from database
   */
  const refreshEvents = useCallback(async (): Promise<void> => {
    await loadEvents(filter, pageSize, 0);
  }, [loadEvents, filter, pageSize]);

  /**
   * Set filter and reload events
   */
  const setFilter = useCallback((newFilter: HookEventFilter): void => {
    setFilterState(newFilter);
    setPage(1);
    // Events will be reloaded by useEffect
  }, []);

  // Auto-refresh effect
  useEffect(() => {
    if (!autoRefresh) return;

    const startAutoRefresh = () => {
      refreshTimer.current = setInterval(async () => {
        if (Date.now() - lastLoadTime.current >= refreshInterval) {
          try {
            await refreshEvents();
          } catch (error) {
            console.warn('useHookEvents: Auto-refresh failed', error);
          }
        }
      }, refreshInterval);
    };

    startAutoRefresh();

    return () => {
      if (refreshTimer.current) {
        clearInterval(refreshTimer.current);
        refreshTimer.current = null;
      }
    };
  }, [autoRefresh, refreshInterval, refreshEvents]);

  // Load events when filter changes
  useEffect(() => {
    loadEvents(filter, pageSize, 0);
  }, [filter]);

  // Update filter when options change
  useEffect(() => {
    setFilterState(prev => ({
      ...prev,
      projectId,
      sessionId,
    }));
  }, [projectId, sessionId]);

  return {
    // Data state
    events,
    loading,
    error,
    total,
    hasMore,

    // Actions
    loadEvents,
    addEvent,
    clearEvents,
    refreshEvents,

    // Pagination
    loadMore,
    page,
    pageSize,

    // Filtering
    filter,
    setFilter,
  };
}