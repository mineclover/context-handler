/**
 * EventList - Display list of hook events with virtual scrolling
 * Shows hook events in real-time with filtering and search capabilities
 */

import React, { useState, useMemo } from 'react';
import { HookEvent } from '../models/HookEvent';
import { useHookEvents } from '../hooks/useHookEvents';
import { useRealTimeEvents } from '../hooks/useRealTimeEvents';

interface EventListProps {
  projectId?: string;
  sessionId?: string;
  showRealTime?: boolean;
  autoRefresh?: boolean;
  refreshInterval?: number;
  maxHeight?: string;
  onEventClick?: (event: HookEvent) => void;
}

interface EventItemProps {
  event: HookEvent;
  onClick?: (event: HookEvent) => void;
}

const EventItem: React.FC<EventItemProps> = ({ event, onClick }) => {
  const handleClick = () => {
    onClick?.(event);
  };

  const getEventTypeColor = (type: string): string => {
    switch (type) {
      case 'start':
        return 'bg-blue-100 text-blue-800';
      case 'complete':
        return event.success ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800';
      case 'error':
        return 'bg-red-100 text-red-800';
      case 'config':
        return 'bg-purple-100 text-purple-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  const formatDuration = (duration?: number): string => {
    if (!duration) return '';
    if (duration < 1000) return `${duration}ms`;
    return `${(duration / 1000).toFixed(2)}s`;
  };

  const formatTimestamp = (timestamp?: number): string => {
    if (!timestamp) return '';
    const date = new Date(timestamp);
    return date.toLocaleTimeString();
  };

  return (
    <div
      className={`
        border-b border-gray-200 px-4 py-3 hover:bg-gray-50 cursor-pointer
        flex items-center justify-between
      `}
      onClick={handleClick}
    >
      <div className="flex items-center space-x-3 flex-1 min-w-0">
        {/* Event Type Badge */}
        <span
          className={`
            inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium
            ${getEventTypeColor(event.type)}
          `}
        >
          {event.type}
        </span>

        {/* Hook Name */}
        <div className="flex-1 min-w-0">
          <h3 className="text-sm font-medium text-gray-900 truncate">
            {event.hookName}
          </h3>
          {event.payload && Object.keys(event.payload).length > 0 && (
            <p className="text-xs text-gray-500 truncate">
              {Object.keys(event.payload).join(', ')}
            </p>
          )}
        </div>

        {/* Duration */}
        {event.duration && (
          <div className="text-sm text-gray-500">
            {formatDuration(event.duration)}
          </div>
        )}

        {/* Success Status */}
        {event.success !== undefined && (
          <div className="flex items-center">
            {event.success ? (
              <svg className="w-4 h-4 text-green-500" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
              </svg>
            ) : (
              <svg className="w-4 h-4 text-red-500" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
              </svg>
            )}
          </div>
        )}

        {/* Timestamp */}
        <div className="text-xs text-gray-400">
          {formatTimestamp(event.timestamp)}
        </div>
      </div>
    </div>
  );
};

export const EventList: React.FC<EventListProps> = ({
  projectId,
  sessionId,
  showRealTime = true,
  autoRefresh = false,
  refreshInterval = 30000,
  maxHeight = '400px',
  onEventClick
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedType, setSelectedType] = useState<string>('all');

  // Hook for loading events from database
  const {
    events: storedEvents,
    loading,
    error,
    hasMore,
    loadMore,
    refreshEvents
  } = useHookEvents({
    projectId,
    sessionId,
    autoRefresh: autoRefresh || !showRealTime,
    refreshInterval
  });

  // Hook for real-time events
  const {
    liveEvents,
    connected,
    connecting
  } = useRealTimeEvents({
    projectId,
    autoConnect: showRealTime
  });

  // Combine stored and live events
  const allEvents = useMemo(() => {
    if (showRealTime) {
      // Merge live events with stored events, removing duplicates
      const eventMap = new Map<string, HookEvent>();

      // Add stored events first
      storedEvents.forEach(event => {
        if (event.id) {
          eventMap.set(event.id, event);
        }
      });

      // Add live events (may overwrite stored events)
      liveEvents.forEach(event => {
        if (event.id) {
          eventMap.set(event.id, event);
        }
      });

      return Array.from(eventMap.values()).sort((a, b) => (b.timestamp || 0) - (a.timestamp || 0));
    } else {
      return storedEvents;
    }
  }, [storedEvents, liveEvents, showRealTime]);

  // Filter events based on search and type
  const filteredEvents = useMemo(() => {
    return allEvents.filter(event => {
      // Search filter
      if (searchTerm) {
        const searchLower = searchTerm.toLowerCase();
        const matchesSearch =
          event.hookName.toLowerCase().includes(searchLower) ||
          event.type.toLowerCase().includes(searchLower) ||
          (event.metadata?.tags?.some(tag => tag.toLowerCase().includes(searchLower)));

        if (!matchesSearch) return false;
      }

      // Type filter
      if (selectedType !== 'all' && event.type !== selectedType) {
        return false;
      }

      return true;
    });
  }, [allEvents, searchTerm, selectedType]);

  // Handle scroll to load more
  const handleScroll = (e: React.UIEvent<HTMLDivElement>) => {
    const { scrollTop, scrollHeight, clientHeight } = e.currentTarget;
    const scrollPercentage = (scrollTop + clientHeight) / scrollHeight;

    if (scrollPercentage > 0.9 && hasMore && !loading) {
      loadMore();
    }
  };

  // Event type options
  const eventTypes = ['all', 'start', 'complete', 'error', 'config'];

  return (
    <div className="bg-white rounded-lg shadow">
      {/* Header */}
      <div className="px-4 py-3 border-b border-gray-200">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-medium text-gray-900">
            Hook Events
            {showRealTime && (
              <span className="ml-2 text-sm text-gray-500">
                ({connected ? 'Live' : connecting ? 'Connecting...' : 'Offline'})
              </span>
            )}
          </h2>

          <div className="flex items-center space-x-2">
            {/* Event count */}
            <span className="text-sm text-gray-500">
              {filteredEvents.length} events
            </span>

            {/* Refresh button */}
            {!showRealTime && (
              <button
                onClick={refreshEvents}
                disabled={loading}
                className="px-3 py-1 text-sm bg-blue-600 text-white rounded hover:bg-blue-700 disabled:opacity-50"
              >
                {loading ? 'Loading...' : 'Refresh'}
              </button>
            )}
          </div>
        </div>

        {/* Filters */}
        <div className="mt-3 flex items-center space-x-4">
          {/* Search */}
          <div className="flex-1 max-w-sm">
            <input
              type="text"
              placeholder="Search events..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-1 focus:ring-blue-500"
            />
          </div>

          {/* Type filter */}
          <select
            value={selectedType}
            onChange={(e) => setSelectedType(e.target.value)}
            className="px-3 py-2 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-1 focus:ring-blue-500"
          >
            {eventTypes.map(type => (
              <option key={type} value={type}>
                {type === 'all' ? 'All Types' : type.charAt(0).toUpperCase() + type.slice(1)}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Event List */}
      <div
        className="overflow-y-auto"
        style={{ maxHeight }}
        onScroll={handleScroll}
      >
        {error && (
          <div className="p-4 text-red-600 bg-red-50 border-b">
            Error: {error}
          </div>
        )}

        {filteredEvents.length === 0 && !loading ? (
          <div className="p-8 text-center text-gray-500">
            {searchTerm || selectedType !== 'all' ? (
              <div>
                <p>No events match your filters</p>
                <button
                  onClick={() => {
                    setSearchTerm('');
                    setSelectedType('all');
                  }}
                  className="mt-2 text-blue-600 hover:text-blue-800"
                >
                  Clear filters
                </button>
              </div>
            ) : (
              <p>No events found</p>
            )}
          </div>
        ) : (
          <div>
            {filteredEvents.map((event, index) => (
              <EventItem
                key={`${event.id}-${index}`}
                event={event}
                onClick={onEventClick}
              />
            ))}

            {loading && (
              <div className="p-4 text-center text-gray-500">
                Loading more events...
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default EventList;