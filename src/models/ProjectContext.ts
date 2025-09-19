/**
 * ProjectContext Model - Represents a project configuration and settings
 * Contains project-specific settings for hook logging and metrics collection
 */

export interface ProjectSettings {
  // Data retention
  logRetentionDays: number;

  // Real-time features
  enableRealTimeSync: boolean;
  enableMetricsCollection: boolean;

  // Hook filtering
  hookPatterns: string[];
  logLevels: ('debug' | 'info' | 'warn' | 'error' | 'critical')[];

  // Performance thresholds
  slowHookThresholdMs?: number;
  maxEventsPerSession?: number;

  // UI preferences
  defaultTimeRange?: 'hour' | 'day' | 'week' | 'month';
  autoRefreshInterval?: number;
}

export interface ProjectStatistics {
  totalEvents: number;
  totalSessions: number;
  uniqueHooks: number;
  avgSessionDuration: number;
  lastEventTime?: number;
  errorRate?: number;
  slowHookCount?: number;
}

export interface ProjectContext {
  // Primary identifier
  id?: string;

  // Basic information
  name: string;
  description?: string;

  // Timestamps
  createdAt?: number;
  lastActiveAt?: number;

  // Status
  isActive: boolean;

  // Configuration
  settings: ProjectSettings;

  // Analytics
  statistics?: ProjectStatistics;
}

export interface ProjectContextRequest {
  name: string;
  description?: string;
  settings?: Partial<ProjectSettings>;
}

export interface ProjectContextResponse extends ProjectContext {
  id: string;
  createdAt: number;
  statistics: ProjectStatistics;
}

// Project settings management
export class ProjectSettingsManager {
  static getDefaultSettings(): ProjectSettings {
    return {
      logRetentionDays: 30,
      enableRealTimeSync: true,
      enableMetricsCollection: true,
      hookPatterns: ['*'], // All hooks by default
      logLevels: ['info', 'warn', 'error', 'critical'],
      slowHookThresholdMs: 1000,
      maxEventsPerSession: 10000,
      defaultTimeRange: 'day',
      autoRefreshInterval: 5000, // 5 seconds
    };
  }

  static mergeSettings(
    defaults: ProjectSettings,
    overrides: Partial<ProjectSettings>
  ): ProjectSettings {
    return {
      ...defaults,
      ...overrides,
      // Ensure arrays are properly merged, not replaced
      hookPatterns: overrides.hookPatterns || defaults.hookPatterns,
      logLevels: overrides.logLevels || defaults.logLevels,
    };
  }

  static validateHookPattern(pattern: string): boolean {
    // Allow wildcards (* and ?) and alphanumeric characters with common symbols
    const validPatternRegex = /^[a-zA-Z0-9_*?.-]+$/;
    return validPatternRegex.test(pattern) && pattern.length > 0 && pattern.length <= 100;
  }

  static matchesHookPattern(hookName: string, patterns: string[]): boolean {
    if (patterns.length === 0 || patterns.includes('*')) {
      return true;
    }

    return patterns.some(pattern => {
      // Convert glob pattern to regex
      const regexPattern = pattern
        .replace(/[.+^${}()|[\]\\]/g, '\\$&') // Escape special regex chars
        .replace(/\*/g, '.*') // * matches any sequence
        .replace(/\?/g, '.'); // ? matches single character

      const regex = new RegExp(`^${regexPattern}$`, 'i');
      return regex.test(hookName);
    });
  }

  static shouldLogLevel(
    eventLevel: ProjectSettings['logLevels'][0],
    enabledLevels: ProjectSettings['logLevels']
  ): boolean {
    const levelPriority = {
      debug: 0,
      info: 1,
      warn: 2,
      error: 3,
      critical: 4,
    };

    const eventPriority = levelPriority[eventLevel];
    const minEnabledPriority = Math.min(
      ...enabledLevels.map(level => levelPriority[level])
    );

    return eventPriority >= minEnabledPriority;
  }
}

// Project context validation
export class ProjectContextValidator {
  static validateCreate(request: ProjectContextRequest): string[] {
    const errors: string[] = [];

    // Name validation
    if (!request.name || request.name.trim().length === 0) {
      errors.push('Project name is required');
    } else if (request.name.length < 3) {
      errors.push('Project name must be at least 3 characters');
    } else if (request.name.length > 100) {
      errors.push('Project name must not exceed 100 characters');
    }

    // Description validation
    if (request.description && request.description.length > 500) {
      errors.push('Project description must not exceed 500 characters');
    }

    // Settings validation
    if (request.settings) {
      const settingsErrors = ProjectContextValidator.validateSettings(request.settings);
      errors.push(...settingsErrors);
    }

    return errors;
  }

  static validateSettings(settings: Partial<ProjectSettings>): string[] {
    const errors: string[] = [];

    // Log retention validation
    if (settings.logRetentionDays !== undefined) {
      if (settings.logRetentionDays < 1 || settings.logRetentionDays > 365) {
        errors.push('Log retention must be between 1 and 365 days');
      }
    }

    // Hook patterns validation
    if (settings.hookPatterns) {
      if (settings.hookPatterns.length === 0) {
        errors.push('At least one hook pattern is required');
      } else if (settings.hookPatterns.length > 50) {
        errors.push('Cannot have more than 50 hook patterns');
      }

      for (const pattern of settings.hookPatterns) {
        if (!ProjectSettingsManager.validateHookPattern(pattern)) {
          errors.push(`Invalid hook pattern: ${pattern}`);
        }
      }
    }

    // Log levels validation
    if (settings.logLevels) {
      if (settings.logLevels.length === 0) {
        errors.push('At least one log level must be enabled');
      }

      const validLevels = ['debug', 'info', 'warn', 'error', 'critical'];
      for (const level of settings.logLevels) {
        if (!validLevels.includes(level)) {
          errors.push(`Invalid log level: ${level}`);
        }
      }
    }

    // Threshold validation
    if (settings.slowHookThresholdMs !== undefined) {
      if (settings.slowHookThresholdMs < 1 || settings.slowHookThresholdMs > 60000) {
        errors.push('Slow hook threshold must be between 1ms and 60 seconds');
      }
    }

    if (settings.maxEventsPerSession !== undefined) {
      if (settings.maxEventsPerSession < 100 || settings.maxEventsPerSession > 100000) {
        errors.push('Max events per session must be between 100 and 100,000');
      }
    }

    if (settings.autoRefreshInterval !== undefined) {
      if (settings.autoRefreshInterval < 1000 || settings.autoRefreshInterval > 300000) {
        errors.push('Auto refresh interval must be between 1 second and 5 minutes');
      }
    }

    return errors;
  }
}

// Project context management
export class ProjectContextManager {
  static create(request: ProjectContextRequest): ProjectContext {
    const defaultSettings = ProjectSettingsManager.getDefaultSettings();
    const mergedSettings = ProjectSettingsManager.mergeSettings(
      defaultSettings,
      request.settings || {}
    );

    return {
      id: crypto.randomUUID(),
      name: request.name.trim(),
      description: request.description?.trim(),
      createdAt: Date.now(),
      lastActiveAt: Date.now(),
      isActive: true,
      settings: mergedSettings,
      statistics: {
        totalEvents: 0,
        totalSessions: 0,
        uniqueHooks: 0,
        avgSessionDuration: 0,
        errorRate: 0,
        slowHookCount: 0,
      },
    };
  }

  static updateLastActivity(project: ProjectContext): ProjectContext {
    return {
      ...project,
      lastActiveAt: Date.now(),
    };
  }

  static updateStatistics(
    project: ProjectContext,
    statistics: Partial<ProjectStatistics>
  ): ProjectContext {
    return {
      ...project,
      statistics: {
        totalEvents: 0,
        totalSessions: 0,
        uniqueHooks: 0,
        avgSessionDuration: 0,
        lastEventTime: undefined,
        errorRate: 0,
        slowHookCount: 0,
        ...project.statistics,
        ...statistics,
      },
    };
  }

  static shouldRetainEvent(project: ProjectContext, eventTimestamp: number): boolean {
    const retentionPeriodMs = project.settings.logRetentionDays * 24 * 60 * 60 * 1000;
    const cutoffTime = Date.now() - retentionPeriodMs;
    return eventTimestamp >= cutoffTime;
  }

  static isSlowHook(project: ProjectContext, duration?: number): boolean {
    if (!duration || !project.settings.slowHookThresholdMs) {
      return false;
    }
    return duration >= project.settings.slowHookThresholdMs;
  }
}

// Project querying and filtering
export interface ProjectContextFilter {
  isActive?: boolean;
  nameContains?: string;
  createdAfter?: number;
  createdBefore?: number;
  lastActiveAfter?: number;
  hasRecentActivity?: boolean; // Activity within last 24 hours
}

export class ProjectContextQuery {
  static matchesFilter(project: ProjectContext, filter: ProjectContextFilter): boolean {
    // Active status filtering
    if (filter.isActive !== undefined && project.isActive !== filter.isActive) {
      return false;
    }

    // Name filtering
    if (filter.nameContains && !project.name.toLowerCase().includes(filter.nameContains.toLowerCase())) {
      return false;
    }

    // Creation time filtering
    if (filter.createdAfter && (!project.createdAt || project.createdAt < filter.createdAfter)) {
      return false;
    }

    if (filter.createdBefore && (!project.createdAt || project.createdAt > filter.createdBefore)) {
      return false;
    }

    // Last activity filtering
    if (filter.lastActiveAfter && (!project.lastActiveAt || project.lastActiveAt < filter.lastActiveAfter)) {
      return false;
    }

    // Recent activity filtering (last 24 hours)
    if (filter.hasRecentActivity !== undefined) {
      const twentyFourHoursAgo = Date.now() - (24 * 60 * 60 * 1000);
      const hasRecentActivity = !!(project.lastActiveAt && project.lastActiveAt > twentyFourHoursAgo);
      if (filter.hasRecentActivity !== hasRecentActivity) {
        return false;
      }
    }

    return true;
  }

  static sortByLastActivity(projects: ProjectContext[], ascending: boolean = false): ProjectContext[] {
    return [...projects].sort((a, b) => {
      const timeA = a.lastActiveAt || 0;
      const timeB = b.lastActiveAt || 0;
      return ascending ? timeA - timeB : timeB - timeA;
    });
  }

  static sortByCreationTime(projects: ProjectContext[], ascending: boolean = false): ProjectContext[] {
    return [...projects].sort((a, b) => {
      const timeA = a.createdAt || 0;
      const timeB = b.createdAt || 0;
      return ascending ? timeA - timeB : timeB - timeA;
    });
  }
}