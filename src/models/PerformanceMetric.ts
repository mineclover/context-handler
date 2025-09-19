/**
 * PerformanceMetric Model - Performance metrics and aggregation logic
 * Handles calculation and storage of hook execution performance data
 */

export interface MetricAggregation {
  count: number;
  sum: number;
  min: number;
  max: number;
  avg: number;
  p50: number;
  p90: number;
  p95: number;
}

export interface HookMetric {
  hookName: string;
  totalExecutions: number;
  successfulExecutions: number;
  failedExecutions: number;
  duration: MetricAggregation;
  errorRate: number;
  lastExecutionTime?: number;
  trend: 'improving' | 'stable' | 'degrading';
}

export interface SessionMetric {
  sessionId: string;
  projectId: string;
  startTime: number;
  endTime?: number;
  duration?: number;
  totalEvents: number;
  uniqueHooks: number;
  averageHookDuration: number;
  errorCount: number;
  errorRate: number;
  slowHookCount: number;
  isActive: boolean;
}

export interface ProjectMetric {
  projectId: string;
  _timeRange: {
    start: number;
    end: number;
  };
  totalSessions: number;
  activeSessions: number;
  totalEvents: number;
  uniqueHooks: number;
  averageSessionDuration: number;
  overallErrorRate: number;
  topHooksByUsage: HookMetric[];
  slowestHooks: HookMetric[];
  mostErrorProneHooks: HookMetric[];
  trends: {
    dailyEventCounts: Array<{ date: string; count: number }>;
    errorRateHistory: Array<{ timestamp: number; rate: number }>;
    performanceTrends: Array<{ timestamp: number; avgDuration: number }>;
  };
}

export interface PerformanceMetric {
  id?: string;
  type: 'hook' | 'session' | 'project';
  timestamp: number;
  projectId: string;
  sessionId?: string;
  hookName?: string;
  data: HookMetric | SessionMetric | ProjectMetric;
}

// Performance metric calculation utilities
export class MetricCalculator {
  static calculateAggregation(values: number[]): MetricAggregation {
    if (values.length === 0) {
      return {
        count: 0,
        sum: 0,
        min: 0,
        max: 0,
        avg: 0,
        p50: 0,
        p90: 0,
        p95: 0,
      };
    }

    const sorted = [...values].sort((a, b) => a - b);
    const sum = values.reduce((total, val) => total + val, 0);

    return {
      count: values.length,
      sum,
      min: sorted[0],
      max: sorted[sorted.length - 1],
      avg: sum / values.length,
      p50: MetricCalculator.percentile(sorted, 50),
      p90: MetricCalculator.percentile(sorted, 90),
      p95: MetricCalculator.percentile(sorted, 95),
    };
  }

  private static percentile(sortedValues: number[], percentile: number): number {
    if (sortedValues.length === 0) return 0;

    const index = (percentile / 100) * (sortedValues.length - 1);
    const lower = Math.floor(index);
    const upper = Math.ceil(index);

    if (lower === upper) {
      return sortedValues[lower];
    }

    const weight = index - lower;
    return sortedValues[lower] * (1 - weight) + sortedValues[upper] * weight;
  }

  static calculateHookMetric(hookName: string, events: import('./HookEvent').HookEvent[]): HookMetric {
    const hookEvents = events.filter(e => e.hookName === hookName);
    const completeEvents = hookEvents.filter(e => e.type === 'complete' && e.duration !== undefined);

    const successfulExecutions = completeEvents.filter(e => e.success === true).length;
    const failedExecutions = completeEvents.filter(e => e.success === false).length;
    const totalExecutions = completeEvents.length;

    const durations = completeEvents.map(e => e.duration!);
    const durationAggregation = MetricCalculator.calculateAggregation(durations);

    const errorRate = totalExecutions > 0 ? failedExecutions / totalExecutions : 0;

    const lastExecution = hookEvents
      .sort((a, b) => (b.timestamp || 0) - (a.timestamp || 0))[0];

    return {
      hookName,
      totalExecutions,
      successfulExecutions,
      failedExecutions,
      duration: durationAggregation,
      errorRate,
      lastExecutionTime: lastExecution?.timestamp,
      trend: MetricCalculator.calculateTrend(durations),
    };
  }

  static calculateSessionMetric(sessionId: string, events: import('./HookEvent').HookEvent[], session?: import('./HookSession').HookSession): SessionMetric {
    const sessionEvents = events.filter(e => e.sessionId === sessionId);
    const completeEvents = sessionEvents.filter(e => e.type === 'complete' && e.duration !== undefined);

    const uniqueHooks = new Set(sessionEvents.map(e => e.hookName)).size;
    const totalDuration = completeEvents.reduce((sum, e) => sum + (e.duration || 0), 0);
    const averageHookDuration = completeEvents.length > 0 ? totalDuration / completeEvents.length : 0;

    const errorCount = sessionEvents.filter(e => e.type === 'error' || (e.type === 'complete' && e.success === false)).length;
    const errorRate = sessionEvents.length > 0 ? errorCount / sessionEvents.length : 0;

    const slowHookCount = completeEvents.filter(e => (e.duration || 0) > 1000).length;

    const startTime = session?.startTime || Math.min(...sessionEvents.map(e => e.timestamp || 0));
    const endTime = session?.endTime;
    const duration = endTime ? endTime - startTime : undefined;

    return {
      sessionId,
      projectId: sessionEvents[0]?.projectId || '',
      startTime,
      endTime,
      duration,
      totalEvents: sessionEvents.length,
      uniqueHooks,
      averageHookDuration,
      errorCount,
      errorRate,
      slowHookCount,
      isActive: session?.status === 'active' || false,
    };
  }

  static calculateProjectMetric(
    projectId: string,
    events: import('./HookEvent').HookEvent[],
    sessions: import('./HookSession').HookSession[],
    _timeRange: { start: number; end: number }
  ): ProjectMetric {
    const projectEvents = events.filter(e =>
      e.projectId === projectId &&
      e.timestamp &&
      e.timestamp >= _timeRange.start &&
      e.timestamp <= _timeRange.end
    );

    const projectSessions = sessions.filter(s => s.projectId === projectId);
    const activeSessions = projectSessions.filter(s => s.status === 'active').length;

    const uniqueHooks = new Set(projectEvents.map(e => e.hookName)).size;

    const completedSessions = projectSessions.filter(s => s.status === 'completed');
    const sessionDurations = completedSessions
      .map(s => s.endTime && s.startTime ? s.endTime - s.startTime : 0)
      .filter(d => d > 0);
    const averageSessionDuration = sessionDurations.length > 0
      ? sessionDurations.reduce((sum, d) => sum + d, 0) / sessionDurations.length
      : 0;

    const errorEvents = projectEvents.filter(e => e.type === 'error' || (e.type === 'complete' && e.success === false));
    const overallErrorRate = projectEvents.length > 0 ? errorEvents.length / projectEvents.length : 0;

    // Calculate hook metrics for top performers
    const hookNames = [...new Set(projectEvents.map(e => e.hookName))];
    const hookMetrics = hookNames.map(name => MetricCalculator.calculateHookMetric(name, projectEvents));

    const topHooksByUsage = hookMetrics
      .sort((a, b) => b.totalExecutions - a.totalExecutions)
      .slice(0, 10);

    const slowestHooks = hookMetrics
      .filter(h => h.duration.avg > 0)
      .sort((a, b) => b.duration.avg - a.duration.avg)
      .slice(0, 10);

    const mostErrorProneHooks = hookMetrics
      .filter(h => h.errorRate > 0)
      .sort((a, b) => b.errorRate - a.errorRate)
      .slice(0, 10);

    // Calculate trends
    const dailyEventCounts = MetricCalculator.calculateDailyEventCounts(projectEvents, _timeRange);
    const errorRateHistory = MetricCalculator.calculateErrorRateHistory(projectEvents, _timeRange);
    const performanceTrends = MetricCalculator.calculatePerformanceTrends(projectEvents, _timeRange);

    return {
      projectId,
      _timeRange,
      totalSessions: projectSessions.length,
      activeSessions,
      totalEvents: projectEvents.length,
      uniqueHooks,
      averageSessionDuration,
      overallErrorRate,
      topHooksByUsage,
      slowestHooks,
      mostErrorProneHooks,
      trends: {
        dailyEventCounts,
        errorRateHistory,
        performanceTrends,
      },
    };
  }

  private static calculateTrend(recentDurations: number[]): 'improving' | 'stable' | 'degrading' {
    if (recentDurations.length < 2) return 'stable';

    const half = Math.floor(recentDurations.length / 2);
    const firstHalf = recentDurations.slice(0, half);
    const secondHalf = recentDurations.slice(half);

    const firstAvg = firstHalf.reduce((sum, d) => sum + d, 0) / firstHalf.length;
    const secondAvg = secondHalf.reduce((sum, d) => sum + d, 0) / secondHalf.length;

    const changePercent = ((secondAvg - firstAvg) / firstAvg) * 100;

    if (changePercent > 10) return 'degrading';
    if (changePercent < -10) return 'improving';
    return 'stable';
  }

  private static calculateDailyEventCounts(
    events: import('./HookEvent').HookEvent[],
    _timeRange: { start: number; end: number }
  ): Array<{ date: string; count: number }> {
    const dailyCounts = new Map<string, number>();

    events.forEach(event => {
      if (!event.timestamp) return;

      const date = new Date(event.timestamp).toISOString().split('T')[0];
      dailyCounts.set(date, (dailyCounts.get(date) || 0) + 1);
    });

    return Array.from(dailyCounts.entries()).map(([date, count]) => ({
      date,
      count,
    })).sort((a, b) => a.date.localeCompare(b.date));
  }

  private static calculateErrorRateHistory(
    events: import('./HookEvent').HookEvent[],
    _timeRange: { start: number; end: number }
  ): Array<{ timestamp: number; rate: number }> {
    const hourlyBuckets = new Map<number, { total: number; errors: number }>();
    const hourMs = 60 * 60 * 1000;

    events.forEach(event => {
      if (!event.timestamp) return;

      const bucket = Math.floor(event.timestamp / hourMs) * hourMs;
      const stats = hourlyBuckets.get(bucket) || { total: 0, errors: 0 };

      stats.total++;
      if (event.type === 'error' || (event.type === 'complete' && event.success === false)) {
        stats.errors++;
      }

      hourlyBuckets.set(bucket, stats);
    });

    return Array.from(hourlyBuckets.entries()).map(([timestamp, stats]) => ({
      timestamp,
      rate: stats.total > 0 ? stats.errors / stats.total : 0,
    })).sort((a, b) => a.timestamp - b.timestamp);
  }

  private static calculatePerformanceTrends(
    events: import('./HookEvent').HookEvent[],
    _timeRange: { start: number; end: number }
  ): Array<{ timestamp: number; avgDuration: number }> {
    const hourlyBuckets = new Map<number, number[]>();
    const hourMs = 60 * 60 * 1000;

    events
      .filter(e => e.type === 'complete' && e.duration !== undefined)
      .forEach(event => {
        if (!event.timestamp || !event.duration) return;

        const bucket = Math.floor(event.timestamp / hourMs) * hourMs;
        const durations = hourlyBuckets.get(bucket) || [];
        durations.push(event.duration);
        hourlyBuckets.set(bucket, durations);
      });

    return Array.from(hourlyBuckets.entries()).map(([timestamp, durations]) => ({
      timestamp,
      avgDuration: durations.length > 0
        ? durations.reduce((sum, d) => sum + d, 0) / durations.length
        : 0,
    })).sort((a, b) => a.timestamp - b.timestamp);
  }
}

// Performance metric validation
export class PerformanceMetricValidator {
  static validate(metric: PerformanceMetric): string[] {
    const errors: string[] = [];

    if (!metric.type || !['hook', 'session', 'project'].includes(metric.type)) {
      errors.push('Metric type must be one of: hook, session, project');
    }

    if (!metric.timestamp || metric.timestamp <= 0) {
      errors.push('Timestamp is required and must be positive');
    }

    if (!metric.projectId) {
      errors.push('Project ID is required');
    }

    if (!metric.data) {
      errors.push('Metric data is required');
    }

    // Type-specific validation
    if (metric.type === 'hook' && !metric.hookName) {
      errors.push('Hook name is required for hook metrics');
    }

    if (metric.type === 'session' && !metric.sessionId) {
      errors.push('Session ID is required for session metrics');
    }

    return errors;
  }
}

// Performance metric storage and querying
export interface PerformanceMetricFilter {
  projectId?: string;
  sessionId?: string;
  hookName?: string;
  type?: PerformanceMetric['type'] | PerformanceMetric['type'][];
  _timeRange?: { start: number; end: number };
}

export class PerformanceMetricQuery {
  static matchesFilter(metric: PerformanceMetric, filter: PerformanceMetricFilter): boolean {
    if (filter.projectId && metric.projectId !== filter.projectId) {
      return false;
    }

    if (filter.sessionId && metric.sessionId !== filter.sessionId) {
      return false;
    }

    if (filter.hookName && metric.hookName !== filter.hookName) {
      return false;
    }

    if (filter.type) {
      const types = Array.isArray(filter.type) ? filter.type : [filter.type];
      if (!types.includes(metric.type)) {
        return false;
      }
    }

    if (filter._timeRange) {
      if (metric.timestamp < filter._timeRange.start || metric.timestamp > filter._timeRange.end) {
        return false;
      }
    }

    return true;
  }

  static sortByTimestamp(metrics: PerformanceMetric[], ascending: boolean = false): PerformanceMetric[] {
    return [...metrics].sort((a, b) => {
      return ascending ? a.timestamp - b.timestamp : b.timestamp - a.timestamp;
    });
  }
}