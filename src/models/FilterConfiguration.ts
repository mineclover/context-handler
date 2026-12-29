/**
 * FilterConfiguration Model - Manages filtering criteria and configurations
 * Provides flexible filtering system for hook events and metrics
 */

export interface TimeRangeFilter {
  type: 'absolute' | 'relative';
  // For absolute ranges
  startTime?: number;
  endTime?: number;
  // For relative ranges
  duration?: number; // in milliseconds
  unit?: 'minute' | 'hour' | 'day' | 'week' | 'month';
  offset?: number; // offset from current time
}

export interface EventTypeFilter {
  types: ('start' | 'complete' | 'error' | 'config')[];
  includeSuccessful?: boolean;
  includeFailures?: boolean;
  includeUnknownStatus?: boolean;
}

export interface HookFilter {
  patterns: string[]; // glob patterns
  excludePatterns?: string[];
  includeSystemHooks?: boolean;
  minExecutionCount?: number;
  maxExecutionCount?: number;
}

export interface PerformanceFilter {
  minDuration?: number;
  maxDuration?: number;
  slowHookThreshold?: number; // ms
  includeSlowHooks?: boolean;
  performanceRange?: 'fast' | 'normal' | 'slow' | 'all';
}

export interface ProjectFilter {
  projectIds: string[];
  excludeProjectIds?: string[];
  includeInactive?: boolean;
  hasRecentActivity?: boolean;
}

export interface SessionFilter {
  sessionIds?: string[];
  excludeSessionIds?: string[];
  sessionStatus?: ('active' | 'completed' | 'abandoned')[];
  minSessionDuration?: number;
  maxSessionDuration?: number;
  hasErrors?: boolean;
}

export interface MetadataFilter {
  tags?: string[];
  requireAllTags?: boolean; // AND vs OR for tags
  excludeTags?: string[];
  environment?: string[];
  userId?: string[];
  version?: string[];
  customFields?: Record<string, string | string[]>;
}

export interface SortConfiguration {
  field: 'timestamp' | 'duration' | 'hookName' | 'projectId' | 'sessionId' | 'type';
  direction: 'asc' | 'desc';
  secondaryField?: SortConfiguration['field'];
  secondaryDirection?: 'asc' | 'desc';
}

export interface PaginationConfiguration {
  enabled: boolean;
  pageSize?: number;
  maxResults?: number;
  offset?: number;
}

export interface FilterConfiguration {
  id?: string;
  name: string;
  description?: string;

  // Timestamps
  createdAt?: number;
  lastUsedAt?: number;

  // Core filters
  timeRange?: TimeRangeFilter;
  eventTypes?: EventTypeFilter;
  hooks?: HookFilter;
  performance?: PerformanceFilter;
  projects?: ProjectFilter;
  sessions?: SessionFilter;
  metadata?: MetadataFilter;

  // Display configuration
  sorting?: SortConfiguration;
  pagination?: PaginationConfiguration;

  // Filter metadata
  isDefault?: boolean;
  isShared?: boolean;
  createdBy?: string;
  tags?: string[];
}

export interface FilterConfigurationRequest {
  name: string;
  description?: string;
  timeRange?: TimeRangeFilter;
  eventTypes?: EventTypeFilter;
  hooks?: HookFilter;
  performance?: PerformanceFilter;
  projects?: ProjectFilter;
  sessions?: SessionFilter;
  metadata?: MetadataFilter;
  sorting?: SortConfiguration;
  pagination?: PaginationConfiguration;
  tags?: string[];
}

export interface FilterConfigurationResponse extends FilterConfiguration {
  id: string;
  createdAt: number;
}

// Filter configuration management
export class FilterConfigurationManager {
  static createDefault(): FilterConfiguration {
    return {
      id: crypto.randomUUID(),
      name: 'Default Filter',
      description: 'Show all recent hook events',
      createdAt: Date.now(),
      lastUsedAt: Date.now(),
      isDefault: true,
      timeRange: {
        type: 'relative',
        duration: 24 * 60 * 60 * 1000, // 24 hours
        unit: 'hour',
        offset: 0,
      },
      eventTypes: {
        types: ['start', 'complete', 'error', 'config'],
        includeSuccessful: true,
        includeFailures: true,
        includeUnknownStatus: true,
      },
      hooks: {
        patterns: ['*'],
        includeSystemHooks: true,
      },
      projects: {
        projectIds: [],
        includeInactive: false,
        hasRecentActivity: true,
      },
      sorting: {
        field: 'timestamp',
        direction: 'desc',
      },
      pagination: {
        enabled: true,
        pageSize: 100,
        maxResults: 10000,
      },
    };
  }

  static create(request: FilterConfigurationRequest): FilterConfiguration {
    return {
      id: crypto.randomUUID(),
      name: request.name.trim(),
      description: request.description?.trim(),
      createdAt: Date.now(),
      lastUsedAt: Date.now(),
      isDefault: false,
      isShared: false,
      timeRange: request.timeRange,
      eventTypes: request.eventTypes,
      hooks: request.hooks,
      performance: request.performance,
      projects: request.projects,
      sessions: request.sessions,
      metadata: request.metadata,
      sorting: request.sorting || {
        field: 'timestamp',
        direction: 'desc',
      },
      pagination: request.pagination || {
        enabled: true,
        pageSize: 100,
      },
      tags: request.tags,
    };
  }

  static updateLastUsed(config: FilterConfiguration): FilterConfiguration {
    return {
      ...config,
      lastUsedAt: Date.now(),
    };
  }

  static clone(config: FilterConfiguration, newName: string): FilterConfiguration {
    return {
      ...config,
      id: crypto.randomUUID(),
      name: newName,
      description: `Copy of ${config.name}`,
      createdAt: Date.now(),
      lastUsedAt: Date.now(),
      isDefault: false,
    };
  }

  static resolveTimeRange(timeRange: TimeRangeFilter): { startTime: number; endTime: number } {
    if (timeRange.type === 'absolute' && timeRange.startTime && timeRange.endTime) {
      return {
        startTime: timeRange.startTime,
        endTime: timeRange.endTime,
      };
    }

    if (timeRange.type === 'relative' && timeRange.duration) {
      const now = Date.now();
      const offset = timeRange.offset || 0;
      const endTime = now - offset;
      const startTime = endTime - timeRange.duration;

      return { startTime, endTime };
    }

    // Default to last hour if no valid range
    const now = Date.now();
    return {
      startTime: now - (60 * 60 * 1000),
      endTime: now,
    };
  }
}

// Filter application logic
export class FilterApplicator {
  static matchesConfiguration(
    event: import('./HookEvent').HookEvent,
    config: FilterConfiguration
  ): boolean {
    // Time range filtering
    if (config.timeRange && event.timestamp) {
      const { startTime, endTime } = FilterConfigurationManager.resolveTimeRange(config.timeRange);
      if (event.timestamp < startTime || event.timestamp > endTime) {
        return false;
      }
    }

    // Event type filtering
    if (config.eventTypes && !FilterApplicator.matchesEventType(event, config.eventTypes)) {
      return false;
    }

    // Hook filtering
    if (config.hooks && !FilterApplicator.matchesHook(event, config.hooks)) {
      return false;
    }

    // Performance filtering
    if (config.performance && !FilterApplicator.matchesPerformance(event, config.performance)) {
      return false;
    }

    // Project filtering
    if (config.projects && !FilterApplicator.matchesProject(event, config.projects)) {
      return false;
    }

    // Session filtering
    if (config.sessions && !FilterApplicator.matchesSession(event, config.sessions)) {
      return false;
    }

    // Metadata filtering
    if (config.metadata && !FilterApplicator.matchesMetadata(event, config.metadata)) {
      return false;
    }

    return true;
  }

  private static matchesEventType(event: import('./HookEvent').HookEvent, filter: EventTypeFilter): boolean {
    if (!filter.types.includes(event.type as 'start' | 'complete' | 'error' | 'config')) {
      return false;
    }

    if (event.type === 'complete') {
      if (event.success === true && filter.includeSuccessful === false) {
        return false;
      }
      if (event.success === false && filter.includeFailures === false) {
        return false;
      }
      if (event.success === undefined && filter.includeUnknownStatus === false) {
        return false;
      }
    }

    return true;
  }

  private static matchesHook(event: import('./HookEvent').HookEvent, filter: HookFilter): boolean {
    // Check inclusion patterns
    const includePatterns = filter.patterns;
    const matchesInclude = includePatterns.some(pattern => {
      const regex = FilterApplicator.globToRegex(pattern);
      return regex.test(event.hookName);
    });

    if (!matchesInclude) {
      return false;
    }

    // Check exclusion patterns
    if (filter.excludePatterns) {
      const matchesExclude = filter.excludePatterns.some(pattern => {
        const regex = FilterApplicator.globToRegex(pattern);
        return regex.test(event.hookName);
      });

      if (matchesExclude) {
        return false;
      }
    }

    // System hooks filtering (hooks starting with '_' or 'system:')
    const isSystemHook = event.hookName.startsWith('_') || event.hookName.startsWith('system:');
    if (isSystemHook && filter.includeSystemHooks === false) {
      return false;
    }

    return true;
  }

  private static matchesPerformance(event: import('./HookEvent').HookEvent, filter: PerformanceFilter): boolean {
    if (event.type !== 'complete' || event.duration === undefined) {
      return true; // Non-performance events pass through
    }

    const duration = event.duration;

    if (filter.minDuration !== undefined && duration < filter.minDuration) {
      return false;
    }

    if (filter.maxDuration !== undefined && duration > filter.maxDuration) {
      return false;
    }

    if (filter.slowHookThreshold) {
      const isSlow = duration >= filter.slowHookThreshold;
      if (filter.includeSlowHooks === false && isSlow) {
        return false;
      }
    }

    if (filter.performanceRange) {
      const threshold = filter.slowHookThreshold || 1000;
      const fastThreshold = threshold / 3;

      switch (filter.performanceRange) {
        case 'fast':
          return duration < fastThreshold;
        case 'normal':
          return duration >= fastThreshold && duration < threshold;
        case 'slow':
          return duration >= threshold;
        case 'all':
          return true;
      }
    }

    return true;
  }

  private static matchesProject(event: import('./HookEvent').HookEvent, filter: ProjectFilter): boolean {
    if (filter.projectIds.length > 0 && !filter.projectIds.includes(event.projectId)) {
      return false;
    }

    if (filter.excludeProjectIds?.includes(event.projectId)) {
      return false;
    }

    return true;
  }

  private static matchesSession(event: import('./HookEvent').HookEvent, filter: SessionFilter): boolean {
    if (filter.sessionIds && !filter.sessionIds.includes(event.sessionId)) {
      return false;
    }

    if (filter.excludeSessionIds?.includes(event.sessionId)) {
      return false;
    }

    return true;
  }

  private static matchesMetadata(event: import('./HookEvent').HookEvent, filter: MetadataFilter): boolean {
    if (!event.metadata) {
      return !filter.tags && !filter.environment && !filter.userId && !filter.version;
    }

    // Tag filtering
    if (filter.tags && filter.tags.length > 0) {
      const eventTags = event.metadata.tags || [];

      if (filter.requireAllTags) {
        // All tags must be present
        const hasAllTags = filter.tags.every(tag =>
          eventTags.some(eventTag => eventTag.includes(tag))
        );
        if (!hasAllTags) {
          return false;
        }
      } else {
        // At least one tag must be present
        const hasAnyTag = filter.tags.some(tag =>
          eventTags.some(eventTag => eventTag.includes(tag))
        );
        if (!hasAnyTag) {
          return false;
        }
      }
    }

    // Exclude tags
    if (filter.excludeTags) {
      const eventTags = event.metadata.tags || [];
      const hasExcludedTag = filter.excludeTags.some(tag =>
        eventTags.some(eventTag => eventTag.includes(tag))
      );
      if (hasExcludedTag) {
        return false;
      }
    }

    // Environment filtering
    if (filter.environment && filter.environment.length > 0) {
      if (!event.metadata.environment || !filter.environment.includes(event.metadata.environment)) {
        return false;
      }
    }

    // User ID filtering
    if (filter.userId && filter.userId.length > 0) {
      if (!event.metadata.userId || !filter.userId.includes(event.metadata.userId)) {
        return false;
      }
    }

    // Version filtering
    if (filter.version && filter.version.length > 0) {
      if (!event.metadata.version || !filter.version.includes(event.metadata.version)) {
        return false;
      }
    }

    return true;
  }

  private static globToRegex(pattern: string): RegExp {
    const escaped = pattern
      .replace(/[.+^${}()|[\]\\]/g, '\\$&') // Escape special regex chars
      .replace(/\*/g, '.*') // * matches any sequence
      .replace(/\?/g, '.'); // ? matches single character

    return new RegExp(`^${escaped}$`, 'i');
  }

  static applySorting(
    events: import('./HookEvent').HookEvent[],
    sorting: SortConfiguration
  ): import('./HookEvent').HookEvent[] {
    return [...events].sort((a, b) => {
      const primary = FilterApplicator.compareByField(a, b, sorting.field, sorting.direction);

      if (primary !== 0 || !sorting.secondaryField) {
        return primary;
      }

      return FilterApplicator.compareByField(
        a,
        b,
        sorting.secondaryField,
        sorting.secondaryDirection || 'asc'
      );
    });
  }

  private static compareByField(
    a: import('./HookEvent').HookEvent,
    b: import('./HookEvent').HookEvent,
    field: SortConfiguration['field'],
    direction: 'asc' | 'desc'
  ): number {
    let aValue: any;
    let bValue: any;

    switch (field) {
      case 'timestamp':
        aValue = a.timestamp || 0;
        bValue = b.timestamp || 0;
        break;
      case 'duration':
        aValue = a.duration || 0;
        bValue = b.duration || 0;
        break;
      case 'hookName':
        aValue = a.hookName.toLowerCase();
        bValue = b.hookName.toLowerCase();
        break;
      case 'projectId':
        aValue = a.projectId.toLowerCase();
        bValue = b.projectId.toLowerCase();
        break;
      case 'sessionId':
        aValue = a.sessionId.toLowerCase();
        bValue = b.sessionId.toLowerCase();
        break;
      case 'type':
        aValue = a.type;
        bValue = b.type;
        break;
      default:
        return 0;
    }

    let result: number;
    if (typeof aValue === 'string') {
      result = aValue.localeCompare(bValue);
    } else {
      result = aValue < bValue ? -1 : aValue > bValue ? 1 : 0;
    }

    return direction === 'desc' ? -result : result;
  }

  static applyPagination<T>(items: T[], pagination: PaginationConfiguration): T[] {
    if (!pagination.enabled) {
      return items;
    }

    const offset = pagination.offset || 0;
    const pageSize = pagination.pageSize || 100;
    const maxResults = pagination.maxResults || items.length;

    const startIndex = offset;
    const endIndex = Math.min(startIndex + pageSize, startIndex + maxResults);

    return items.slice(startIndex, endIndex);
  }
}

// Filter configuration validation
export class FilterConfigurationValidator {
  static validate(config: FilterConfiguration): string[] {
    const errors: string[] = [];

    if (!config.name || config.name.trim().length === 0) {
      errors.push('Filter name is required');
    } else if (config.name.length > 100) {
      errors.push('Filter name must not exceed 100 characters');
    }

    if (config.description && config.description.length > 500) {
      errors.push('Filter description must not exceed 500 characters');
    }

    // Time range validation
    if (config.timeRange) {
      const timeErrors = FilterConfigurationValidator.validateTimeRange(config.timeRange);
      errors.push(...timeErrors);
    }

    // Hook filter validation
    if (config.hooks) {
      const hookErrors = FilterConfigurationValidator.validateHookFilter(config.hooks);
      errors.push(...hookErrors);
    }

    // Performance filter validation
    if (config.performance) {
      const perfErrors = FilterConfigurationValidator.validatePerformanceFilter(config.performance);
      errors.push(...perfErrors);
    }

    // Pagination validation
    if (config.pagination) {
      const pageErrors = FilterConfigurationValidator.validatePagination(config.pagination);
      errors.push(...pageErrors);
    }

    return errors;
  }

  private static validateTimeRange(timeRange: TimeRangeFilter): string[] {
    const errors: string[] = [];

    if (timeRange.type === 'absolute') {
      if (!timeRange.startTime || !timeRange.endTime) {
        errors.push('Absolute time range requires both start and end times');
      } else if (timeRange.startTime >= timeRange.endTime) {
        errors.push('Time range start must be before end');
      }
    }

    if (timeRange.type === 'relative') {
      if (!timeRange.duration || timeRange.duration <= 0) {
        errors.push('Relative time range requires positive duration');
      }

      if (timeRange.unit && !['minute', 'hour', 'day', 'week', 'month'].includes(timeRange.unit)) {
        errors.push('Invalid time unit');
      }
    }

    return errors;
  }

  private static validateHookFilter(hookFilter: HookFilter): string[] {
    const errors: string[] = [];

    if (!hookFilter.patterns || hookFilter.patterns.length === 0) {
      errors.push('Hook filter requires at least one pattern');
    }

    if (hookFilter.patterns.length > 50) {
      errors.push('Hook filter cannot have more than 50 patterns');
    }

    if (hookFilter.minExecutionCount !== undefined && hookFilter.minExecutionCount < 0) {
      errors.push('Minimum execution count cannot be negative');
    }

    if (hookFilter.maxExecutionCount !== undefined && hookFilter.maxExecutionCount < 0) {
      errors.push('Maximum execution count cannot be negative');
    }

    if (hookFilter.minExecutionCount !== undefined &&
        hookFilter.maxExecutionCount !== undefined &&
        hookFilter.minExecutionCount > hookFilter.maxExecutionCount) {
      errors.push('Minimum execution count cannot be greater than maximum');
    }

    return errors;
  }

  private static validatePerformanceFilter(perfFilter: PerformanceFilter): string[] {
    const errors: string[] = [];

    if (perfFilter.minDuration !== undefined && perfFilter.minDuration < 0) {
      errors.push('Minimum duration cannot be negative');
    }

    if (perfFilter.maxDuration !== undefined && perfFilter.maxDuration < 0) {
      errors.push('Maximum duration cannot be negative');
    }

    if (perfFilter.minDuration !== undefined &&
        perfFilter.maxDuration !== undefined &&
        perfFilter.minDuration > perfFilter.maxDuration) {
      errors.push('Minimum duration cannot be greater than maximum duration');
    }

    if (perfFilter.slowHookThreshold !== undefined && perfFilter.slowHookThreshold <= 0) {
      errors.push('Slow hook threshold must be positive');
    }

    return errors;
  }

  private static validatePagination(pagination: PaginationConfiguration): string[] {
    const errors: string[] = [];

    if (pagination.pageSize !== undefined && pagination.pageSize <= 0) {
      errors.push('Page size must be positive');
    }

    if (pagination.maxResults !== undefined && pagination.maxResults <= 0) {
      errors.push('Max results must be positive');
    }

    if (pagination.offset !== undefined && pagination.offset < 0) {
      errors.push('Offset cannot be negative');
    }

    return errors;
  }
}