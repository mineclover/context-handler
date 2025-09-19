/**
 * DatabaseService - IndexedDB operations using Dexie
 * Provides high-level database operations for the Claude Code Hooks Desktop App
 */

import { db, DatabaseManager } from '../database/schema';
import { HookEvent, HookEventFilter, HookEventQuery } from '../models/HookEvent';
import { HookSession, HookSessionFilter } from '../models/HookSession';
import { ProjectContext } from '../models/ProjectContext';
import { PerformanceMetric } from '../models/PerformanceMetric';
import { FilterConfiguration } from '../models/FilterConfiguration';

export class DatabaseService {
  /**
   * Initialize the database connection
   */
  static async initialize(): Promise<void> {
    try {
      await DatabaseManager.initialize();
      console.log('DatabaseService: Initialized successfully');
    } catch (error) {
      console.error('DatabaseService: Initialization failed', error);
      throw error;
    }
  }

  // ==================== Hook Events ====================

  /**
   * Add a hook event to the database
   */
  static async addHookEvent(event: HookEvent): Promise<string> {
    try {
      const id = await db.hookEvents.add(event);
      return id.toString();
    } catch (error) {
      console.error('DatabaseService: Failed to add hook event', error);
      throw error;
    }
  }

  /**
   * Add multiple hook events in batch
   */
  static async addHookEventsBatch(events: HookEvent[]): Promise<string[]> {
    try {
      const ids = await db.hookEvents.bulkAdd(events, { allKeys: true });
      return ids.map(id => id.toString());
    } catch (error) {
      console.error('DatabaseService: Failed to add hook events batch', error);
      throw error;
    }
  }

  /**
   * Query hook events with filtering and pagination
   */
  static async queryHookEvents(filter: HookEventFilter, limit = 100, offset = 0): Promise<{
    events: HookEvent[];
    total: number;
    hasMore: boolean;
  }> {
    try {
      let query = db.hookEvents.orderBy('timestamp').reverse();

      // Apply filters
      if (filter.projectId) {
        query = db.hookEvents.where('projectId').equals(filter.projectId).reverse();
      }

      if (filter.sessionId) {
        query = db.hookEvents.where('sessionId').equals(filter.sessionId).reverse();
      }

      if (filter.type && !Array.isArray(filter.type)) {
        query = db.hookEvents.where('type').equals(filter.type).reverse();
      }

      // Apply additional filters programmatically
      let collection = query.filter(event => HookEventQuery.matchesFilter(event, filter));

      // Get total count before pagination
      const total = await collection.count();

      // Apply pagination
      const events = await collection.offset(offset).limit(limit).toArray();

      return {
        events,
        total,
        hasMore: offset + events.length < total
      };
    } catch (error) {
      console.error('DatabaseService: Failed to query hook events', error);
      throw error;
    }
  }

  /**
   * Get hook events for a specific session
   */
  static async getSessionEvents(sessionId: string): Promise<HookEvent[]> {
    try {
      return await db.hookEvents
        .where('sessionId')
        .equals(sessionId)
        .sortBy('timestamp');
    } catch (error) {
      console.error('DatabaseService: Failed to get session events', error);
      throw error;
    }
  }

  /**
   * Get hook events count by project
   */
  static async getProjectEventCount(projectId: string): Promise<number> {
    try {
      return await db.hookEvents.where('projectId').equals(projectId).count();
    } catch (error) {
      console.error('DatabaseService: Failed to get project event count', error);
      throw error;
    }
  }

  // ==================== Hook Sessions ====================

  /**
   * Add a hook session to the database
   */
  static async addHookSession(session: HookSession): Promise<string> {
    try {
      const id = await db.hookSessions.add(session);
      return id.toString();
    } catch (error) {
      console.error('DatabaseService: Failed to add hook session', error);
      throw error;
    }
  }

  /**
   * Update a hook session
   */
  static async updateHookSession(sessionId: string, updates: Partial<HookSession>): Promise<void> {
    try {
      await db.hookSessions.update(sessionId, updates);
    } catch (error) {
      console.error('DatabaseService: Failed to update hook session', error);
      throw error;
    }
  }

  /**
   * Query hook sessions with filtering
   */
  static async queryHookSessions(filter: HookSessionFilter, limit = 50, offset = 0): Promise<{
    sessions: HookSession[];
    total: number;
    hasMore: boolean;
  }> {
    try {
      let query = db.hookSessions.orderBy('startTime').reverse();

      // Apply filters
      if (filter.projectId) {
        query = db.hookSessions.where('projectId').equals(filter.projectId).reverse();
      }

      if (filter.status && !Array.isArray(filter.status)) {
        query = db.hookSessions.where('status').equals(filter.status).reverse();
      }

      // Apply additional filters programmatically
      let collection = query.filter(_session => {
        // Apply complex filters here
        return true; // Placeholder - implement HookSessionQuery.matchesFilter if needed
      });

      // Get total count before pagination
      const total = await collection.count();

      // Apply pagination
      const sessions = await collection.offset(offset).limit(limit).toArray();

      return {
        sessions,
        total,
        hasMore: offset + sessions.length < total
      };
    } catch (error) {
      console.error('DatabaseService: Failed to query hook sessions', error);
      throw error;
    }
  }

  /**
   * Get active sessions for a project
   */
  static async getActiveSessions(projectId: string): Promise<HookSession[]> {
    try {
      return await db.hookSessions
        .where('[projectId+status]')
        .equals([projectId, 'active'])
        .sortBy('startTime');
    } catch (error) {
      console.error('DatabaseService: Failed to get active sessions', error);
      throw error;
    }
  }

  // ==================== Projects ====================

  /**
   * Add a project context
   */
  static async addProject(project: ProjectContext): Promise<string> {
    try {
      const id = await db.projectContexts.add(project);
      return id.toString();
    } catch (error) {
      console.error('DatabaseService: Failed to add project', error);
      throw error;
    }
  }

  /**
   * Update a project context
   */
  static async updateProject(projectId: string, updates: Partial<ProjectContext>): Promise<void> {
    try {
      await db.projectContexts.update(projectId, updates);
    } catch (error) {
      console.error('DatabaseService: Failed to update project', error);
      throw error;
    }
  }

  /**
   * Get all projects
   */
  static async getAllProjects(): Promise<ProjectContext[]> {
    try {
      return await db.projectContexts
        .orderBy('lastActiveAt')
        .reverse()
        .toArray();
    } catch (error) {
      console.error('DatabaseService: Failed to get all projects', error);
      throw error;
    }
  }

  /**
   * Get active project
   */
  static async getActiveProject(): Promise<ProjectContext | undefined> {
    try {
      return await db.projectContexts
        .filter(project => project.isActive === true)
        .first();
    } catch (error) {
      console.error('DatabaseService: Failed to get active project', error);
      throw error;
    }
  }

  /**
   * Set project as active (deactivates others)
   */
  static async setActiveProject(projectId: string): Promise<void> {
    try {
      await db.transaction('rw', db.projectContexts, async () => {
        // Deactivate all projects
        await db.projectContexts
          .filter(project => project.isActive === true)
          .modify({ isActive: false });

        // Activate the selected project
        await db.projectContexts.update(projectId, {
          isActive: true,
          lastActiveAt: Date.now()
        });
      });
    } catch (error) {
      console.error('DatabaseService: Failed to set active project', error);
      throw error;
    }
  }

  // ==================== Performance Metrics ====================

  /**
   * Add performance metrics
   */
  static async addPerformanceMetrics(metrics: PerformanceMetric[]): Promise<void> {
    try {
      await db.performanceMetrics.bulkAdd(metrics);
    } catch (error) {
      console.error('DatabaseService: Failed to add performance metrics', error);
      throw error;
    }
  }

  /**
   * Get performance metrics for a project and hook
   */
  static async getPerformanceMetrics(
    projectId: string,
    hookName?: string,
    timeWindow?: string
  ): Promise<PerformanceMetric[]> {
    try {
      let query = db.performanceMetrics.where('projectId').equals(projectId);

      if (hookName && timeWindow) {
        query = db.performanceMetrics
          .where('[projectId+hookName+timeWindow]')
          .equals([projectId, hookName, timeWindow]);
      }

      const results = await query.toArray();
      return results.sort((a, b) => (b.timestamp || 0) - (a.timestamp || 0)).slice(0, 100);
    } catch (error) {
      console.error('DatabaseService: Failed to get performance metrics', error);
      throw error;
    }
  }

  // ==================== Filter Configurations ====================

  /**
   * Save filter configuration
   */
  static async saveFilterConfiguration(config: FilterConfiguration): Promise<string> {
    try {
      const id = await db.filterConfigurations.add(config);
      return id.toString();
    } catch (error) {
      console.error('DatabaseService: Failed to save filter configuration', error);
      throw error;
    }
  }

  /**
   * Get filter configurations for a project
   */
  static async getFilterConfigurations(projectId: string): Promise<FilterConfiguration[]> {
    try {
      const results = await db.filterConfigurations
        .where('projectId')
        .equals(projectId)
        .toArray();
      return results.sort((a, b) => (b.lastUsedAt || 0) - (a.lastUsedAt || 0));
    } catch (error) {
      console.error('DatabaseService: Failed to get filter configurations', error);
      throw error;
    }
  }

  /**
   * Get default filter for a project
   */
  static async getDefaultFilter(projectId: string): Promise<FilterConfiguration | undefined> {
    try {
      return await db.filterConfigurations
        .where('projectId')
        .equals(projectId)
        .filter(config => config.isDefault === true)
        .first();
    } catch (error) {
      console.error('DatabaseService: Failed to get default filter', error);
      throw error;
    }
  }

  // ==================== Data Management ====================

  /**
   * Get database usage statistics
   */
  static async getUsageStats(): Promise<{
    events: number;
    sessions: number;
    projects: number;
    metrics: number;
    filters: number;
    totalSizeBytes: number;
  }> {
    try {
      return await DatabaseManager.getDataUsage();
    } catch (error) {
      console.error('DatabaseService: Failed to get usage stats', error);
      throw error;
    }
  }

  /**
   * Perform database maintenance
   */
  static async performMaintenance(): Promise<{
    deletedEvents: number;
    deletedMetrics: number;
    compactedProjects: number;
  }> {
    try {
      return await DatabaseManager.performMaintenance();
    } catch (error) {
      console.error('DatabaseService: Failed to perform maintenance', error);
      throw error;
    }
  }

  /**
   * Export project data
   */
  static async exportProjectData(projectId?: string): Promise<{
    events: HookEvent[];
    sessions: HookSession[];
    projects: ProjectContext[];
    metrics: PerformanceMetric[];
    filters: FilterConfiguration[];
  }> {
    try {
      return await DatabaseManager.exportData(projectId);
    } catch (error) {
      console.error('DatabaseService: Failed to export data', error);
      throw error;
    }
  }

  /**
   * Clear all data (development/testing only)
   */
  static async clearAllData(): Promise<void> {
    try {
      await DatabaseManager.clearAllData();
      console.log('DatabaseService: All data cleared');
    } catch (error) {
      console.error('DatabaseService: Failed to clear all data', error);
      throw error;
    }
  }
}

export default DatabaseService;