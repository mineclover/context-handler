/**
 * WebSocketService - Real-time communication with the backend
 * Handles WebSocket connections for live event streaming
 */

import { HookEventResponse, HookSessionResponse } from './ApiService';

// WebSocket message types
export interface WebSocketMessage {
  type: 'subscribe' | 'unsubscribe' | 'event' | 'session' | 'error' | 'ping' | 'pong';
  data?: any;
}

export interface SubscribeMessage {
  type: 'subscribe';
  data: {
    projectId: string;
    filters?: EventFilter;
  };
}

export interface UnsubscribeMessage {
  type: 'unsubscribe';
  data: {
    projectId: string;
  };
}

export interface EventMessage {
  type: 'event';
  data: {
    projectId: string;
    event: HookEventResponse;
  };
}

export interface SessionMessage {
  type: 'session';
  data: {
    projectId: string;
    session: HookSessionResponse;
  };
}

export interface ErrorMessage {
  type: 'error';
  data: {
    message: string;
    code?: string;
  };
}

export interface EventFilter {
  hookNames?: string[];
  eventTypes?: string[];
  sessionId?: string;
  errorsOnly?: boolean;
}

// Event handlers
export type EventHandler = (event: HookEventResponse) => void;
export type SessionHandler = (session: HookSessionResponse) => void;
export type ErrorHandler = (error: { message: string; code?: string }) => void;
export type ConnectionHandler = (connected: boolean) => void;

export class WebSocketService {
  private ws: WebSocket | null = null;
  private url: string = 'ws://localhost:3030/ws';
  private reconnectInterval: number = 5000;
  private maxReconnectAttempts: number = 10;
  private reconnectAttempts: number = 0;
  private reconnectTimer: NodeJS.Timeout | null = null;
  private pingTimer: NodeJS.Timeout | null = null;
  private isManualClose: boolean = false;

  // Event handlers
  private eventHandlers: Set<EventHandler> = new Set();
  private sessionHandlers: Set<SessionHandler> = new Set();
  private errorHandlers: Set<ErrorHandler> = new Set();
  private connectionHandlers: Set<ConnectionHandler> = new Set();

  // Subscription state
  private subscriptions: Map<string, EventFilter | undefined> = new Map();
  private isConnected: boolean = false;

  /**
   * Connect to WebSocket server
   */
  async connect(): Promise<void> {
    return new Promise((resolve, reject) => {
      try {
        this.isManualClose = false;
        this.ws = new WebSocket(this.url);

        this.ws.onopen = () => {
          console.log('WebSocketService: Connected');
          this.isConnected = true;
          this.reconnectAttempts = 0;
          this.clearReconnectTimer();
          this.startPingTimer();
          this.notifyConnectionHandlers(true);

          // Restore subscriptions
          this.restoreSubscriptions();

          resolve();
        };

        this.ws.onmessage = (event) => {
          this.handleMessage(event.data);
        };

        this.ws.onclose = (event) => {
          console.log('WebSocketService: Disconnected', event.code, event.reason);
          this.isConnected = false;
          this.stopPingTimer();
          this.notifyConnectionHandlers(false);

          if (!this.isManualClose && this.reconnectAttempts < this.maxReconnectAttempts) {
            this.scheduleReconnect();
          }
        };

        this.ws.onerror = (error) => {
          console.error('WebSocketService: WebSocket error', error);
          this.notifyErrorHandlers({ message: 'WebSocket connection error' });
          reject(error);
        };

        // Timeout for connection
        setTimeout(() => {
          if (!this.isConnected) {
            reject(new Error('WebSocket connection timeout'));
          }
        }, 10000);

      } catch (error) {
        console.error('WebSocketService: Failed to connect', error);
        reject(error);
      }
    });
  }

  /**
   * Disconnect from WebSocket server
   */
  disconnect(): void {
    this.isManualClose = true;
    this.clearReconnectTimer();
    this.stopPingTimer();

    if (this.ws) {
      this.ws.close(1000, 'Manual disconnect');
      this.ws = null;
    }

    this.isConnected = false;
    this.notifyConnectionHandlers(false);
  }

  /**
   * Subscribe to events for a project
   */
  subscribe(projectId: string, filters?: EventFilter): void {
    this.subscriptions.set(projectId, filters);

    if (this.isConnected && this.ws) {
      const message: SubscribeMessage = {
        type: 'subscribe',
        data: {
          projectId,
          filters
        }
      };

      this.sendMessage(message);
      console.log(`WebSocketService: Subscribed to project ${projectId}`);
    }
  }

  /**
   * Unsubscribe from events for a project
   */
  unsubscribe(projectId: string): void {
    this.subscriptions.delete(projectId);

    if (this.isConnected && this.ws) {
      const message: UnsubscribeMessage = {
        type: 'unsubscribe',
        data: { projectId }
      };

      this.sendMessage(message);
      console.log(`WebSocketService: Unsubscribed from project ${projectId}`);
    }
  }

  /**
   * Add event handler
   */
  onEvent(handler: EventHandler): () => void {
    this.eventHandlers.add(handler);
    return () => this.eventHandlers.delete(handler);
  }

  /**
   * Add session handler
   */
  onSession(handler: SessionHandler): () => void {
    this.sessionHandlers.add(handler);
    return () => this.sessionHandlers.delete(handler);
  }

  /**
   * Add error handler
   */
  onError(handler: ErrorHandler): () => void {
    this.errorHandlers.add(handler);
    return () => this.errorHandlers.delete(handler);
  }

  /**
   * Add connection handler
   */
  onConnection(handler: ConnectionHandler): () => void {
    this.connectionHandlers.add(handler);
    return () => this.connectionHandlers.delete(handler);
  }

  /**
   * Get connection status
   */
  getConnectionStatus(): boolean {
    return this.isConnected;
  }

  /**
   * Get active subscriptions
   */
  getSubscriptions(): string[] {
    return Array.from(this.subscriptions.keys());
  }

  // ==================== Private Methods ====================

  /**
   * Handle incoming WebSocket message
   */
  private handleMessage(data: string): void {
    try {
      const message: WebSocketMessage = JSON.parse(data);

      switch (message.type) {
        case 'event':
          const eventMsg = message as EventMessage;
          this.notifyEventHandlers(eventMsg.data.event);
          break;

        case 'session':
          const sessionMsg = message as SessionMessage;
          this.notifySessionHandlers(sessionMsg.data.session);
          break;

        case 'error':
          const errorMsg = message as ErrorMessage;
          this.notifyErrorHandlers(errorMsg.data);
          break;

        case 'pong':
          // Heartbeat response received
          break;

        default:
          console.warn('WebSocketService: Unknown message type', message.type);
      }
    } catch (error) {
      console.error('WebSocketService: Failed to parse message', error);
    }
  }

  /**
   * Send message to WebSocket server
   */
  private sendMessage(message: WebSocketMessage): void {
    if (this.ws && this.isConnected) {
      try {
        this.ws.send(JSON.stringify(message));
      } catch (error) {
        console.error('WebSocketService: Failed to send message', error);
      }
    }
  }

  /**
   * Restore subscriptions after reconnection
   */
  private restoreSubscriptions(): void {
    for (const [projectId, filters] of this.subscriptions) {
      this.subscribe(projectId, filters);
    }
  }

  /**
   * Schedule reconnection attempt
   */
  private scheduleReconnect(): void {
    this.reconnectAttempts++;
    console.log(`WebSocketService: Scheduling reconnect attempt ${this.reconnectAttempts}`);

    this.reconnectTimer = setTimeout(async () => {
      try {
        await this.connect();
      } catch (error) {
        console.error('WebSocketService: Reconnection failed', error);
      }
    }, this.reconnectInterval);
  }

  /**
   * Clear reconnection timer
   */
  private clearReconnectTimer(): void {
    if (this.reconnectTimer) {
      clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }
  }

  /**
   * Start ping timer for heartbeat
   */
  private startPingTimer(): void {
    this.pingTimer = setInterval(() => {
      if (this.isConnected && this.ws) {
        this.sendMessage({ type: 'ping' });
      }
    }, 30000); // Ping every 30 seconds
  }

  /**
   * Stop ping timer
   */
  private stopPingTimer(): void {
    if (this.pingTimer) {
      clearInterval(this.pingTimer);
      this.pingTimer = null;
    }
  }

  /**
   * Notify event handlers
   */
  private notifyEventHandlers(event: HookEventResponse): void {
    this.eventHandlers.forEach(handler => {
      try {
        handler(event);
      } catch (error) {
        console.error('WebSocketService: Event handler error', error);
      }
    });
  }

  /**
   * Notify session handlers
   */
  private notifySessionHandlers(session: HookSessionResponse): void {
    this.sessionHandlers.forEach(handler => {
      try {
        handler(session);
      } catch (error) {
        console.error('WebSocketService: Session handler error', error);
      }
    });
  }

  /**
   * Notify error handlers
   */
  private notifyErrorHandlers(error: { message: string; code?: string }): void {
    this.errorHandlers.forEach(handler => {
      try {
        handler(error);
      } catch (handlerError) {
        console.error('WebSocketService: Error handler error', handlerError);
      }
    });
  }

  /**
   * Notify connection handlers
   */
  private notifyConnectionHandlers(connected: boolean): void {
    this.connectionHandlers.forEach(handler => {
      try {
        handler(connected);
      } catch (error) {
        console.error('WebSocketService: Connection handler error', error);
      }
    });
  }
}

// Singleton instance
export const webSocketService = new WebSocketService();
export default webSocketService;