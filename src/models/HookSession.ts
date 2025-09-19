/**
 * HookSession Model - Represents a development session with hook activity
 * Manages session lifecycle and state transitions
 */

export interface SessionMetadata {
  title?: string;
  description?: string;
  tags?: string[];
  gitBranch?: string;
  gitCommit?: string;
}

export interface HookSession {
  // Primary identifier
  id?: string;

  // Context
  projectId: string;

  // Timing
  startTime?: number;
  endTime?: number;

  // State
  status: 'active' | 'completed' | 'abandoned';

  // Metrics
  eventCount: number;
  errorCount: number;

  // Metadata
  metadata?: SessionMetadata;
}

export interface HookSessionRequest {
  projectId: string;
  metadata?: SessionMetadata;
}

export interface HookSessionResponse extends HookSession {
  id: string;
  startTime: number;
}

export interface HookSessionUpdateRequest {
  status?: 'completed' | 'abandoned';
  endTime?: number;
  metadata?: SessionMetadata;
}

// Session state management
export class HookSessionManager {
  static create(request: HookSessionRequest): HookSession {
    return {
      id: crypto.randomUUID(),
      projectId: request.projectId,
      startTime: Date.now(),
      endTime: undefined,
      status: 'active',
      eventCount: 0,
      errorCount: 0,
      metadata: request.metadata,
    };
  }

  static canTransition(
    currentStatus: HookSession['status'],
    newStatus: HookSession['status']
  ): boolean {
    const validTransitions: Record<HookSession['status'], HookSession['status'][]> = {
      'active': ['completed', 'abandoned'],
      'completed': [], // Terminal state
      'abandoned': [], // Terminal state
    };

    return validTransitions[currentStatus]?.includes(newStatus) || false;
  }

  static updateSession(
    session: HookSession,
    update: HookSessionUpdateRequest
  ): HookSession {
    const updatedSession = { ...session };

    if (update.status && HookSessionManager.canTransition(session.status, update.status)) {
      updatedSession.status = update.status;

      // Set endTime when transitioning to completed or abandoned
      if ((update.status === 'completed' || update.status === 'abandoned') && !updatedSession.endTime) {
        updatedSession.endTime = update.endTime || Date.now();
      }
    }

    if (update.metadata) {
      updatedSession.metadata = {
        ...updatedSession.metadata,
        ...update.metadata,
      };
    }

    return updatedSession;
  }

  static calculateDuration(session: HookSession): number | undefined {
    if (!session.startTime) return undefined;

    const endTime = session.endTime || (session.status === 'active' ? Date.now() : undefined);
    return endTime ? endTime - session.startTime : undefined;
  }

  static isActive(session: HookSession): boolean {
    return session.status === 'active';
  }

  static incrementEventCount(session: HookSession, isError: boolean = false): HookSession {
    return {
      ...session,
      eventCount: session.eventCount + 1,
      errorCount: isError ? session.errorCount + 1 : session.errorCount,
    };
  }
}

// Session validation
export class HookSessionValidator {
  static validateCreate(request: HookSessionRequest): string[] {
    const errors: string[] = [];

    if (!request.projectId) {
      errors.push('Project ID is required');
    } else if (!HookSessionValidator.isValidUUID(request.projectId)) {
      errors.push('Project ID must be a valid UUID');
    }

    if (request.metadata?.title && request.metadata.title.length > 200) {
      errors.push('Session title must not exceed 200 characters');
    }

    if (request.metadata?.description && request.metadata.description.length > 1000) {
      errors.push('Session description must not exceed 1000 characters');
    }

    if (request.metadata?.tags && request.metadata.tags.length > 20) {
      errors.push('Session cannot have more than 20 tags');
    }

    return errors;
  }

  static validateUpdate(session: HookSession, update: HookSessionUpdateRequest): string[] {
    const errors: string[] = [];

    if (update.status && !HookSessionManager.canTransition(session.status, update.status)) {
      errors.push(`Cannot transition from ${session.status} to ${update.status}`);
    }

    if (update.endTime && session.startTime && update.endTime < session.startTime) {
      errors.push('End time cannot be before start time');
    }

    if (update.metadata?.title && update.metadata.title.length > 200) {
      errors.push('Session title must not exceed 200 characters');
    }

    return errors;
  }

  private static isValidUUID(uuid: string): boolean {
    const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
    return uuidRegex.test(uuid);
  }
}

// Session querying and filtering
export interface HookSessionFilter {
  projectId?: string;
  status?: HookSession['status'] | HookSession['status'][];
  startTimeAfter?: number;
  startTimeBefore?: number;
  minDuration?: number;
  maxDuration?: number;
  hasErrors?: boolean;
  tags?: string[];
}

export class HookSessionQuery {
  static matchesFilter(session: HookSession, filter: HookSessionFilter): boolean {
    // Project filtering
    if (filter.projectId && session.projectId !== filter.projectId) {
      return false;
    }

    // Status filtering
    if (filter.status) {
      const statuses = Array.isArray(filter.status) ? filter.status : [filter.status];
      if (!statuses.includes(session.status)) {
        return false;
      }
    }

    // Start time filtering
    if (filter.startTimeAfter && (!session.startTime || session.startTime < filter.startTimeAfter)) {
      return false;
    }

    if (filter.startTimeBefore && (!session.startTime || session.startTime > filter.startTimeBefore)) {
      return false;
    }

    // Duration filtering
    const duration = HookSessionManager.calculateDuration(session);
    if (filter.minDuration !== undefined && (!duration || duration < filter.minDuration)) {
      return false;
    }

    if (filter.maxDuration !== undefined && (!duration || duration > filter.maxDuration)) {
      return false;
    }

    // Error filtering
    if (filter.hasErrors !== undefined) {
      const hasErrors = session.errorCount > 0;
      if (filter.hasErrors !== hasErrors) {
        return false;
      }
    }

    // Tag filtering
    if (filter.tags && filter.tags.length > 0) {
      const sessionTags = session.metadata?.tags || [];
      const hasRequiredTags = filter.tags.every(tag =>
        sessionTags.some(sessionTag => sessionTag.includes(tag))
      );
      if (!hasRequiredTags) {
        return false;
      }
    }

    return true;
  }

  static sortByStartTime(sessions: HookSession[], ascending: boolean = false): HookSession[] {
    return [...sessions].sort((a, b) => {
      const timeA = a.startTime || 0;
      const timeB = b.startTime || 0;
      return ascending ? timeA - timeB : timeB - timeA;
    });
  }

  static groupByProject(sessions: HookSession[]): Map<string, HookSession[]> {
    const groups = new Map<string, HookSession[]>();

    for (const session of sessions) {
      const projectSessions = groups.get(session.projectId) || [];
      projectSessions.push(session);
      groups.set(session.projectId, projectSessions);
    }

    return groups;
  }

  static calculateProjectMetrics(sessions: HookSession[]) {
    const activeSessions = sessions.filter(s => s.status === 'active').length;
    const completedSessions = sessions.filter(s => s.status === 'completed').length;
    const abandonedSessions = sessions.filter(s => s.status === 'abandoned').length;

    const completedWithDuration = sessions.filter(s =>
      s.status === 'completed' && s.startTime && s.endTime
    );

    const totalDuration = completedWithDuration.reduce((sum, session) => {
      const duration = HookSessionManager.calculateDuration(session);
      return sum + (duration || 0);
    }, 0);

    const avgDuration = completedWithDuration.length > 0
      ? totalDuration / completedWithDuration.length
      : 0;

    const totalEvents = sessions.reduce((sum, s) => sum + s.eventCount, 0);
    const totalErrors = sessions.reduce((sum, s) => sum + s.errorCount, 0);

    return {
      total: sessions.length,
      active: activeSessions,
      completed: completedSessions,
      abandoned: abandonedSessions,
      avgDuration,
      totalEvents,
      totalErrors,
      errorRate: totalEvents > 0 ? totalErrors / totalEvents : 0,
    };
  }
}