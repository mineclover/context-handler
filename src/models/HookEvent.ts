/**
 * HookEvent Model - Represents a single hook execution event
 * This model matches the OpenAPI schema for hook events
 */

export interface HookEventMetadata {
  version?: string;
  environment?: string;
  userId?: string;
  tags?: string[];
}

export interface HookEvent {
  // Primary identifier
  id?: string;

  // Timing information
  timestamp?: number;

  // Event classification
  type: 'start' | 'complete' | 'error' | 'config';
  hookName: string;

  // Context information
  projectId: string;
  sessionId: string;

  // Performance metrics (for complete events)
  duration?: number;
  success?: boolean;

  // Event data
  payload: Record<string, any>;
  metadata?: HookEventMetadata;
}

export interface HookEventRequest {
  type: 'start' | 'complete' | 'error' | 'config';
  hookName: string;
  projectId: string;
  sessionId: string;
  duration?: number;
  success?: boolean;
  payload: Record<string, any>;
  metadata?: HookEventMetadata;
}

export interface HookEventResponse extends HookEvent {
  id: string;
  timestamp: number;
}

// IndexedDB validation and utilities
export class HookEventValidator {
  static validateRequired(event: Partial<HookEvent>): string[] {
    const errors: string[] = [];

    if (!event.type) {
      errors.push('Event type is required');
    } else if (!['start', 'complete', 'error', 'config'].includes(event.type)) {
      errors.push('Event type must be one of: start, complete, error, config');
    }

    if (!event.hookName || event.hookName.length === 0) {
      errors.push('Hook name is required');
    } else if (event.hookName.length > 100) {
      errors.push('Hook name must not exceed 100 characters');
    }

    if (!event.projectId) {
      errors.push('Project ID is required');
    } else if (!HookEventValidator.isValidUUID(event.projectId)) {
      errors.push('Project ID must be a valid UUID');
    }

    if (!event.sessionId) {
      errors.push('Session ID is required');
    } else if (!HookEventValidator.isValidUUID(event.sessionId)) {
      errors.push('Session ID must be a valid UUID');
    }

    if (!event.payload) {
      errors.push('Payload is required');
    }

    // Validate type-specific requirements
    if (event.type === 'complete') {
      if (event.duration !== undefined && event.duration < 0) {
        errors.push('Duration must be non-negative');
      }
      if (event.success === undefined) {
        errors.push('Success status is required for complete events');
      }
    }

    return errors;
  }

  static isValidUUID(uuid: string): boolean {
    const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
    return uuidRegex.test(uuid);
  }

  static sanitize(event: HookEvent): HookEvent {
    return {
      ...event,
      timestamp: event.timestamp || Date.now(),
      id: event.id || crypto.randomUUID(),
      hookName: event.hookName.trim(),
      payload: event.payload || {},
    };
  }
}

// Query and filtering utilities
export interface HookEventFilter {
  projectId?: string;
  sessionId?: string;
  hookName?: string;
  type?: HookEvent['type'] | HookEvent['type'][];
  startTime?: number;
  endTime?: number;
  success?: boolean;
  tags?: string[];
  minDuration?: number;
  maxDuration?: number;
}

export class HookEventQuery {
  static matchesFilter(event: HookEvent, filter: HookEventFilter): boolean {
    // Project filtering
    if (filter.projectId && event.projectId !== filter.projectId) {
      return false;
    }

    // Session filtering
    if (filter.sessionId && event.sessionId !== filter.sessionId) {
      return false;
    }

    // Hook name filtering
    if (filter.hookName && !event.hookName.includes(filter.hookName)) {
      return false;
    }

    // Event type filtering
    if (filter.type) {
      const types = Array.isArray(filter.type) ? filter.type : [filter.type];
      if (!types.includes(event.type)) {
        return false;
      }
    }

    // Time range filtering
    if (filter.startTime && (!event.timestamp || event.timestamp < filter.startTime)) {
      return false;
    }

    if (filter.endTime && (!event.timestamp || event.timestamp > filter.endTime)) {
      return false;
    }

    // Success filtering
    if (filter.success !== undefined && event.success !== filter.success) {
      return false;
    }

    // Tag filtering
    if (filter.tags && filter.tags.length > 0) {
      const eventTags = event.metadata?.tags || [];
      const hasRequiredTags = filter.tags.every(tag =>
        eventTags.some(eventTag => eventTag.includes(tag))
      );
      if (!hasRequiredTags) {
        return false;
      }
    }

    // Duration filtering
    if (filter.minDuration !== undefined &&
        (!event.duration || event.duration < filter.minDuration)) {
      return false;
    }

    if (filter.maxDuration !== undefined &&
        (!event.duration || event.duration > filter.maxDuration)) {
      return false;
    }

    return true;
  }

  static sortByTimestamp(events: HookEvent[], ascending: boolean = false): HookEvent[] {
    return [...events].sort((a, b) => {
      const timeA = a.timestamp || 0;
      const timeB = b.timestamp || 0;
      return ascending ? timeA - timeB : timeB - timeA;
    });
  }

  static groupBySession(events: HookEvent[]): Map<string, HookEvent[]> {
    const groups = new Map<string, HookEvent[]>();

    for (const event of events) {
      const sessionEvents = groups.get(event.sessionId) || [];
      sessionEvents.push(event);
      groups.set(event.sessionId, sessionEvents);
    }

    return groups;
  }

  static calculateMetrics(events: HookEvent[]): {
    total: number;
    successful: number;
    failed: number;
    avgDuration: number;
    uniqueHooks: number;
    uniqueSessions: number;
  } {
    const completeEvents = events.filter(e => e.type === 'complete' && e.duration !== undefined);
    const successful = completeEvents.filter(e => e.success === true).length;
    const failed = completeEvents.filter(e => e.success === false).length;

    const totalDuration = completeEvents.reduce((sum, e) => sum + (e.duration || 0), 0);
    const avgDuration = completeEvents.length > 0 ? totalDuration / completeEvents.length : 0;

    const uniqueHooks = new Set(events.map(e => e.hookName)).size;
    const uniqueSessions = new Set(events.map(e => e.sessionId)).size;

    return {
      total: events.length,
      successful,
      failed,
      avgDuration,
      uniqueHooks,
      uniqueSessions,
    };
  }
}