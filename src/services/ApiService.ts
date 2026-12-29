/**
 * ApiService - HTTP API client for Tauri backend communication
 * Handles REST API calls to the Rust backend server
 */

import ConfigService from './ConfigService';

// Type for invoke function to avoid TypeScript errors
type InvokeFunction = (command: string) => Promise<any>;

// Dynamically import Tauri API only when available
let invoke: InvokeFunction | null = null;

// Check if we're in a Tauri environment and import invoke
const initializeTauriApi = async (): Promise<void> => {
  try {
    if (typeof window !== 'undefined' && (window as any).__TAURI__) {
      const tauriApi = await import('@tauri-apps/api/core');
      invoke = tauriApi.invoke;
    }
  } catch (error) {
    console.log('ApiService: Tauri API not available, running in browser mode');
    invoke = null;
  }
};

// Initialize immediately
initializeTauriApi();

// API Types matching backend models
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

export interface HookEventMetadata {
  version?: string;
  environment?: string;
  userId?: string;
  tags?: string[];
}

export interface HookEventResponse {
  id: string;
  timestamp: number;
  type: string;
  hookName: string;
  projectId: string;
  sessionId: string;
  duration?: number;
  success?: boolean;
  payload: Record<string, any>;
  metadata?: HookEventMetadata;
}

export interface HookSessionRequest {
  projectId: string;
  metadata?: SessionMetadata;
}

export interface SessionMetadata {
  title?: string;
  description?: string;
  tags?: string[];
  gitBranch?: string;
  gitCommit?: string;
}

export interface HookSessionResponse extends HookSessionRequest {
  id: string;
  startTime: number;
  endTime?: number;
  status: 'active' | 'completed' | 'abandoned';
  eventCount: number;
  errorCount: number;
}

export interface HookSessionUpdateRequest {
  status?: 'completed' | 'abandoned';
  endTime?: number;
  metadata?: SessionMetadata;
}

export interface ApiError {
  error: string;
  message: string;
  timestamp: number;
}

export class ApiService {
  /**
   * Get base URL from config service
   */
  private static getBaseUrl(): string {
    return ConfigService.getServerUrl();
  }

  /**
   * Start the API server via Tauri command
   */
  static async startServer(): Promise<string> {
    try {
      if (!invoke) {
        console.log('ApiService: Running in browser mode, server management not available');
        return 'Browser mode: Server management not available';
      }
      return await invoke('start_api_server');
    } catch (error) {
      console.error('ApiService: Failed to start server', error);
      throw error;
    }
  }

  /**
   * Stop the API server via Tauri command
   */
  static async stopServer(): Promise<string> {
    try {
      if (!invoke) {
        console.log('ApiService: Running in browser mode, server management not available');
        return 'Browser mode: Server management not available';
      }
      return await invoke('stop_api_server');
    } catch (error) {
      console.error('ApiService: Failed to stop server', error);
      throw error;
    }
  }

  /**
   * Get server status via Tauri command
   */
  static async getServerStatus(): Promise<'running' | 'stopped' | 'not_started'> {
    try {
      if (!invoke) {
        // In browser mode, check server status by trying to reach it
        console.log('ApiService: Browser mode - checking server status via health endpoint');
        try {
          await this.checkHealth();
          return 'running';
        } catch {
          return 'not_started';
        }
      }
      return await invoke('get_server_status');
    } catch (error) {
      console.error('ApiService: Failed to get server status', error);
      throw error;
    }
  }

  /**
   * Check if the API server is healthy
   */
  static async checkHealth(): Promise<{ status: string; timestamp: number; version: string }> {
    try {
      const response = await fetch(`${this.getBaseUrl()}/health`);
      if (!response.ok) {
        throw new Error(`Health check failed: ${response.status}`);
      }
      return await response.json();
    } catch (error) {
      console.error('ApiService: Health check failed', error);
      throw error;
    }
  }

  // ==================== Hook Events API ====================

  /**
   * Create a hook event
   */
  static async createHookEvent(event: HookEventRequest): Promise<HookEventResponse> {
    try {
      const response = await fetch(`${this.getBaseUrl()}/api/events`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(event),
      });

      if (!response.ok) {
        const error: ApiError = await response.json();
        throw new Error(`API Error: ${error.message}`);
      }

      return await response.json();
    } catch (error) {
      console.error('ApiService: Failed to create hook event', error);
      throw error;
    }
  }

  /**
   * Create multiple hook events in batch
   */
  static async createHookEventsBatch(events: HookEventRequest[]): Promise<{
    created: HookEventResponse[];
    failed: Array<{ index: number; error: string }>;
    totalCreated: number;
    totalFailed: number;
  }> {
    try {
      const response = await fetch(`${this.getBaseUrl()}/api/events/batch`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ events }),
      });

      if (!response.ok) {
        const error: ApiError = await response.json();
        throw new Error(`API Error: ${error.message}`);
      }

      return await response.json();
    } catch (error) {
      console.error('ApiService: Failed to create hook events batch', error);
      throw error;
    }
  }

  /**
   * Query hook events with filtering
   */
  static async queryHookEvents(params: {
    projectId?: string;
    sessionId?: string;
    hookName?: string;
    startTime?: number;
    endTime?: number;
    limit?: number;
    offset?: number;
  }): Promise<{
    events: HookEventResponse[];
    total: number;
    page: number;
    pageSize: number;
  }> {
    try {
      const searchParams = new URLSearchParams();

      Object.entries(params).forEach(([key, value]) => {
        if (value !== undefined) {
          searchParams.append(key, value.toString());
        }
      });

      const response = await fetch(`${this.getBaseUrl()}/api/events?${searchParams}`);

      if (!response.ok) {
        const error: ApiError = await response.json();
        throw new Error(`API Error: ${error.message}`);
      }

      return await response.json();
    } catch (error) {
      console.error('ApiService: Failed to query hook events', error);
      throw error;
    }
  }

  // ==================== Hook Sessions API ====================

  /**
   * Create a hook session
   */
  static async createHookSession(session: HookSessionRequest): Promise<HookSessionResponse> {
    try {
      const response = await fetch(`${this.getBaseUrl()}/api/sessions`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(session),
      });

      if (!response.ok) {
        const error: ApiError = await response.json();
        throw new Error(`API Error: ${error.message}`);
      }

      return await response.json();
    } catch (error) {
      console.error('ApiService: Failed to create hook session', error);
      throw error;
    }
  }

  /**
   * Update a hook session
   */
  static async updateHookSession(
    sessionId: string,
    updates: HookSessionUpdateRequest
  ): Promise<HookSessionResponse> {
    try {
      const response = await fetch(`${this.getBaseUrl()}/api/sessions/${sessionId}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(updates),
      });

      if (!response.ok) {
        const error: ApiError = await response.json();
        throw new Error(`API Error: ${error.message}`);
      }

      return await response.json();
    } catch (error) {
      console.error('ApiService: Failed to update hook session', error);
      throw error;
    }
  }

  /**
   * Query hook sessions with filtering
   */
  static async queryHookSessions(params: {
    projectId?: string;
    status?: 'active' | 'completed' | 'abandoned';
    limit?: number;
    offset?: number;
  }): Promise<{
    sessions: HookSessionResponse[];
    totalCount: number;
  }> {
    try {
      const searchParams = new URLSearchParams();

      Object.entries(params).forEach(([key, value]) => {
        if (value !== undefined) {
          searchParams.append(key, value.toString());
        }
      });

      const response = await fetch(`${this.getBaseUrl()}/api/sessions?${searchParams}`);

      if (!response.ok) {
        const error: ApiError = await response.json();
        throw new Error(`API Error: ${error.message}`);
      }

      return await response.json();
    } catch (error) {
      console.error('ApiService: Failed to query hook sessions', error);
      throw error;
    }
  }

  // ==================== Utility Methods ====================


  /**
   * Check if API server is reachable
   */
  static async isServerReachable(): Promise<boolean> {
    try {
      await this.checkHealth();
      return true;
    } catch {
      return false;
    }
  }

  /**
   * Wait for server to be ready (with timeout)
   */
  static async waitForServer(timeoutMs = 10000): Promise<boolean> {
    const startTime = Date.now();

    while (Date.now() - startTime < timeoutMs) {
      try {
        if (await this.isServerReachable()) {
          return true;
        }
      } catch {
        // Server not ready yet
      }

      // Wait 500ms before retrying
      await new Promise(resolve => setTimeout(resolve, 500));
    }

    return false;
  }

  /**
   * Initialize API service (start server and wait for it to be ready)
   */
  static async initialize(): Promise<void> {
    try {
      if (!invoke) {
        console.log('ApiService: Browser mode - checking if external server is available...');
        const isReady = await this.waitForServer(5000);
        if (isReady) {
          console.log('ApiService: External server is available');
        } else {
          console.log('ApiService: No external server found - manual server management required');
        }
        return;
      }

      console.log('ApiService: Tauri mode - starting server...');
      await this.startServer();

      console.log('ApiService: Waiting for server to be ready...');
      const isReady = await this.waitForServer();

      if (!isReady) {
        throw new Error('Server failed to start within timeout period');
      }

      console.log('ApiService: Server is ready');
    } catch (error) {
      console.error('ApiService: Failed to initialize', error);
      throw error;
    }
  }
}

export default ApiService;