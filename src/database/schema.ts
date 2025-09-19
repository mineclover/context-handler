/**
 * IndexedDB Database Schema using Dexie
 * Defines the local database structure for the Claude Code Hooks Desktop App
 */

import Dexie, { Table } from 'dexie';
import { HookEvent } from '../models/HookEvent';
import { HookSession } from '../models/HookSession';
import { ProjectContext } from '../models/ProjectContext';
import { PerformanceMetric as PMModel } from '../models/PerformanceMetric';
import { FilterConfiguration as FCModel } from '../models/FilterConfiguration';

// Use the imported models directly
export type PerformanceMetric = PMModel;
export type FilterConfiguration = FCModel;

// Main database class
export class HooksDatabase extends Dexie {
  // Table definitions
  hookEvents!: Table<HookEvent>;
  hookSessions!: Table<HookSession>;
  projectContexts!: Table<ProjectContext>;
  performanceMetrics!: Table<PerformanceMetric>;
  filterConfigurations!: Table<FilterConfiguration>;

  constructor() {
    super('HooksDatabase');

    // Define database schema with indexes for optimal querying
    this.version(1).stores({
      // HookEvent table with composite indexes for filtering
      hookEvents: [
        '++id',                           // Primary key (auto-increment)
        'timestamp',                      // For time-based queries
        'projectId',                      // Project filtering
        'sessionId',                      // Session filtering
        'hookName',                       // Hook name filtering
        'type',                          // Event type filtering
        'success',                       // Success/failure filtering
        '[projectId+timestamp]',         // Compound index for project timeline
        '[projectId+hookName]',          // Compound index for project hook filtering
        '[sessionId+timestamp]',         // Compound index for session timeline
        '[projectId+type]',              // Compound index for project event types
        'duration',                      // Performance filtering
      ].join(','),

      // HookSession table with indexes for session management
      hookSessions: [
        '++id',                          // Primary key
        'projectId',                     // Project filtering
        'startTime',                     // Time-based queries
        'endTime',                       // Completion filtering
        'status',                        // Status filtering
        '[projectId+status]',            // Compound index for project session status
        '[projectId+startTime]',         // Compound index for project session timeline
        'eventCount',                    // Activity level filtering
        'errorCount',                    // Error analysis
      ].join(','),

      // ProjectContext table with basic indexes
      projectContexts: [
        '++id',                          // Primary key
        'name',                          // Name-based lookups
        'isActive',                      // Active project filtering
        'createdAt',                     // Creation time sorting
        'lastActiveAt',                  // Activity-based sorting
      ].join(','),

      // PerformanceMetric table for aggregated analytics
      performanceMetrics: [
        '++id',                          // Primary key
        'projectId',                     // Project filtering
        'hookName',                      // Hook filtering
        'timeWindow',                    // Time window filtering
        '[projectId+hookName+timeWindow]', // Compound index for metric retrieval
        '[projectId+timeWindow+periodStart]', // Timeline queries
        'periodStart',                   // Time range queries
        'periodEnd',                     // Time range queries
        'lastUpdated',                   // Cache management
      ].join(','),

      // FilterConfiguration table for UI state persistence
      filterConfigurations: [
        '++id',                          // Primary key
        'projectId',                     // Project filtering
        'name',                          // Filter name lookup
        'isDefault',                     // Default filter identification
        '[projectId+isDefault]',         // Compound index for default filters
        'lastUsed',                      // Recently used sorting
        'createdAt',                     // Creation time sorting
      ].join(','),
    });

    // Add hooks for data validation and auto-timestamps
    this.hookEvents.hook('creating', (_primKey, obj, _trans) => {
      obj.id = obj.id || crypto.randomUUID();
      obj.timestamp = obj.timestamp || Date.now();
    });

    this.hookSessions.hook('creating', (_primKey, obj, _trans) => {
      obj.id = obj.id || crypto.randomUUID();
      obj.startTime = obj.startTime || Date.now();
    });

    this.projectContexts.hook('creating', (_primKey, obj, _trans) => {
      obj.id = obj.id || crypto.randomUUID();
      obj.createdAt = obj.createdAt || Date.now();
      obj.lastActiveAt = obj.lastActiveAt || Date.now();
    });

    this.performanceMetrics.hook('creating', (_primKey, obj, _trans) => {
      obj.id = obj.id || crypto.randomUUID();
      obj.timestamp = obj.timestamp || Date.now();
    });

    this.filterConfigurations.hook('creating', (_primKey, obj, _trans) => {
      obj.id = obj.id || crypto.randomUUID();
      obj.createdAt = obj.createdAt || Date.now();
      obj.lastUsedAt = obj.lastUsedAt || Date.now();
    });

    // Add hooks for auto-updating timestamps
    this.hookSessions.hook('updating', (modifications: any, _primKey, _obj, _trans) => {
      if (modifications.status && modifications.status !== 'active' && !modifications.endTime) {
        modifications.endTime = Date.now();
      }
    });

    this.projectContexts.hook('updating', (modifications: any, _primKey, _obj, _trans) => {
      modifications.lastActiveAt = Date.now();
    });

    this.filterConfigurations.hook('updating', (modifications: any, _primKey, _obj, _trans) => {
      modifications.lastUsedAt = Date.now();
    });
  }
}

// Database instance
export const db = new HooksDatabase();

// Database management utilities
export class DatabaseManager {
  static async initialize(): Promise<void> {
    try {
      await db.open();
      console.log('Database initialized successfully');
    } catch (error) {
      console.error('Failed to initialize database:', error);
      throw error;
    }
  }

  static async clearAllData(): Promise<void> {
    await db.transaction('rw', [db.hookEvents, db.hookSessions, db.projectContexts, db.performanceMetrics, db.filterConfigurations], async () => {
      await db.hookEvents.clear();
      await db.hookSessions.clear();
      await db.projectContexts.clear();
      await db.performanceMetrics.clear();
      await db.filterConfigurations.clear();
    });
  }

  static async clearTestData(): Promise<void> {
    // Clear only test data (projects with names starting with 'test' or 'Test')
    await db.transaction('rw', [db.hookEvents, db.hookSessions, db.projectContexts, db.performanceMetrics, db.filterConfigurations], async () => {
      const testProjects = await db.projectContexts
        .where('name')
        .startsWithIgnoreCase('test')
        .toArray();

      const testProjectIds = testProjects.map(p => p.id!);

      for (const projectId of testProjectIds) {
        await db.hookEvents.where('projectId').equals(projectId).delete();
        await db.hookSessions.where('projectId').equals(projectId).delete();
        await db.performanceMetrics.where('projectId').equals(projectId).delete();
        await db.filterConfigurations.where('projectId').equals(projectId).delete();
      }

      await db.projectContexts.where('id').anyOf(testProjectIds).delete();
    });
  }

  static async getDataUsage(): Promise<{
    events: number;
    sessions: number;
    projects: number;
    metrics: number;
    filters: number;
    totalSizeBytes: number;
  }> {
    const [eventCount, sessionCount, projectCount, metricCount, filterCount] = await Promise.all([
      db.hookEvents.count(),
      db.hookSessions.count(),
      db.projectContexts.count(),
      db.performanceMetrics.count(),
      db.filterConfigurations.count(),
    ]);

    // Estimate storage usage (rough approximation)
    const avgEventSize = 2000; // Average bytes per hook event
    const avgSessionSize = 500; // Average bytes per session
    const avgProjectSize = 1000; // Average bytes per project
    const avgMetricSize = 800; // Average bytes per metric
    const avgFilterSize = 600; // Average bytes per filter

    const totalSizeBytes =
      (eventCount * avgEventSize) +
      (sessionCount * avgSessionSize) +
      (projectCount * avgProjectSize) +
      (metricCount * avgMetricSize) +
      (filterCount * avgFilterSize);

    return {
      events: eventCount,
      sessions: sessionCount,
      projects: projectCount,
      metrics: metricCount,
      filters: filterCount,
      totalSizeBytes,
    };
  }

  static async performMaintenance(): Promise<{
    deletedEvents: number;
    deletedMetrics: number;
    compactedProjects: number;
  }> {
    let deletedEvents = 0;
    let deletedMetrics = 0;
    let compactedProjects = 0;

    await db.transaction('rw', db.hookEvents, db.hookSessions, db.projectContexts, db.performanceMetrics, async () => {
      const projects = await db.projectContexts.toArray();

      for (const project of projects) {
        // Clean up old events based on retention policy
        const retentionCutoff = Date.now() - (project.settings.logRetentionDays * 24 * 60 * 60 * 1000);

        const oldEventsCount = await db.hookEvents
          .where('[projectId+timestamp]')
          .between([project.id!, 0], [project.id!, retentionCutoff])
          .count();

        await db.hookEvents
          .where('[projectId+timestamp]')
          .between([project.id!, 0], [project.id!, retentionCutoff])
          .delete();

        deletedEvents += oldEventsCount;

        // Clean up old performance metrics (keep last 90 days)
        const metricsCutoff = Date.now() - (90 * 24 * 60 * 60 * 1000);

        const oldMetricsCount = await db.performanceMetrics
          .where('projectId')
          .equals(project.id!)
          .and(metric => metric.timestamp < metricsCutoff)
          .count();

        await db.performanceMetrics
          .where('projectId')
          .equals(project.id!)
          .and(metric => metric.timestamp < metricsCutoff)
          .delete();

        deletedMetrics += oldMetricsCount;

        if (deletedEvents > 0 || deletedMetrics > 0) {
          compactedProjects++;
        }
      }
    });

    return {
      deletedEvents,
      deletedMetrics,
      compactedProjects,
    };
  }

  static async exportData(projectId?: string): Promise<{
    events: HookEvent[];
    sessions: HookSession[];
    projects: ProjectContext[];
    metrics: PerformanceMetric[];
    filters: FilterConfiguration[];
  }> {
    if (projectId) {
      // Export specific project
      const [events, sessions, projects, metrics, filters] = await Promise.all([
        db.hookEvents.where('projectId').equals(projectId).toArray(),
        db.hookSessions.where('projectId').equals(projectId).toArray(),
        db.projectContexts.where('id').equals(projectId).toArray(),
        db.performanceMetrics.where('projectId').equals(projectId).toArray(),
        db.filterConfigurations.where('projectId').equals(projectId).toArray(),
      ]);

      return { events, sessions, projects, metrics, filters };
    } else {
      // Export all data
      const [events, sessions, projects, metrics, filters] = await Promise.all([
        db.hookEvents.toArray(),
        db.hookSessions.toArray(),
        db.projectContexts.toArray(),
        db.performanceMetrics.toArray(),
        db.filterConfigurations.toArray(),
      ]);

      return { events, sessions, projects, metrics, filters };
    }
  }

  static async importData(data: {
    events?: HookEvent[];
    sessions?: HookSession[];
    projects?: ProjectContext[];
    metrics?: PerformanceMetric[];
    filters?: FilterConfiguration[];
  }): Promise<void> {
    await db.transaction('rw', [db.hookEvents, db.hookSessions, db.projectContexts, db.performanceMetrics, db.filterConfigurations], async () => {
      if (data.projects) {
        await db.projectContexts.bulkAdd(data.projects);
      }
      if (data.sessions) {
        await db.hookSessions.bulkAdd(data.sessions);
      }
      if (data.events) {
        await db.hookEvents.bulkAdd(data.events);
      }
      if (data.metrics) {
        await db.performanceMetrics.bulkAdd(data.metrics);
      }
      if (data.filters) {
        await db.filterConfigurations.bulkAdd(data.filters);
      }
    });
  }
}