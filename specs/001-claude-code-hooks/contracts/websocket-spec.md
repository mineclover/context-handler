# WebSocket Contract: Real-time Event Streaming

**Endpoint**: `ws://localhost:3000/api/ws/events`
**Protocol**: WebSocket over HTTP/1.1

## Connection Lifecycle

### 1. Connection Establishment
```
Client → Server: WebSocket upgrade request
Server → Client: 101 Switching Protocols
```

### 2. Authentication (Optional)
```json
Client → Server: {
  "type": "auth",
  "payload": {
    "projectId": "uuid",
    "sessionToken": "optional-token"
  }
}

Server → Client: {
  "type": "auth_response",
  "success": true,
  "payload": {
    "connectedAt": 1702345600000
  }
}
```

### 3. Filter Subscription
```json
Client → Server: {
  "type": "subscribe",
  "payload": {
    "projectId": "uuid",
    "filters": {
      "hookNames": ["hook1", "hook2"],
      "eventTypes": ["start", "complete"],
      "logLevels": ["info", "warn", "error"]
    }
  }
}

Server → Client: {
  "type": "subscription_confirmed",
  "success": true,
  "payload": {
    "filterId": "generated-uuid",
    "activeFilters": { /* echo of applied filters */ }
  }
}
```

### 4. Real-time Event Streaming
```json
Server → Client: {
  "type": "event",
  "payload": {
    "id": "event-uuid",
    "timestamp": 1702345600123,
    "type": "complete",
    "hookName": "validate_auth",
    "projectId": "project-uuid",
    "sessionId": "session-uuid",
    "duration": 45,
    "success": true,
    "payload": {
      "user": "developer",
      "result": "valid"
    },
    "metadata": {
      "version": "1.0.0",
      "environment": "development",
      "tags": ["auth", "validation"]
    }
  }
}
```

### 5. Heartbeat/Keep-alive
```json
Client → Server: {
  "type": "ping",
  "timestamp": 1702345600000
}

Server → Client: {
  "type": "pong",
  "timestamp": 1702345600001
}
```

### 6. Connection Close
```json
Client → Server: {
  "type": "unsubscribe",
  "payload": {
    "filterId": "filter-uuid"
  }
}

Server → Client: {
  "type": "unsubscribe_confirmed",
  "payload": {
    "filterId": "filter-uuid"
  }
}
```

## Message Types

### Client → Server Messages

#### Subscribe to Events
```typescript
interface SubscribeMessage {
  type: 'subscribe';
  payload: {
    projectId?: string;          // Filter by project (optional)
    sessionId?: string;          // Filter by session (optional)
    filters?: {
      hookNames?: string[];      // Filter by hook names
      eventTypes?: ('start' | 'complete' | 'error' | 'config')[];
      logLevels?: ('debug' | 'info' | 'warn' | 'error' | 'critical')[];
      tags?: string[];           // Filter by metadata tags
      success?: boolean;         // Filter by success status
      minDuration?: number;      // Minimum execution duration
      maxDuration?: number;      // Maximum execution duration
    };
    realTimeOnly?: boolean;      // Only new events (default: true)
  };
}
```

#### Update Filters
```typescript
interface UpdateFiltersMessage {
  type: 'update_filters';
  payload: {
    filterId: string;
    filters: { /* same as subscribe filters */ };
  };
}
```

#### Request Historical Events
```typescript
interface HistoricalMessage {
  type: 'historical';
  payload: {
    projectId: string;
    startTime: number;           // Unix timestamp
    endTime: number;             // Unix timestamp
    limit?: number;              // Max events (default: 1000)
    filters?: { /* same as subscribe filters */ };
  };
}
```

### Server → Client Messages

#### Event Notification
```typescript
interface EventMessage {
  type: 'event';
  payload: HookEventResponse;    // Same as REST API response
}
```

#### Batch Event Notification
```typescript
interface BatchEventMessage {
  type: 'event_batch';
  payload: {
    events: HookEventResponse[];
    count: number;
  };
}
```

#### Session Status Update
```typescript
interface SessionUpdateMessage {
  type: 'session_update';
  payload: {
    sessionId: string;
    status: 'active' | 'completed' | 'abandoned';
    eventCount: number;
    errorCount: number;
    endTime?: number;
  };
}
```

#### Performance Metrics Update
```typescript
interface MetricsUpdateMessage {
  type: 'metrics_update';
  payload: {
    projectId: string;
    hookName: string;
    statistics: PerformanceStats;
    updated: number;             // Update timestamp
  };
}
```

#### Error Messages
```typescript
interface ErrorMessage {
  type: 'error';
  payload: {
    code: string;
    message: string;
    details?: any;
  };
}
```

## Error Handling

### Client Errors
- **invalid_message**: Malformed JSON or unknown message type
- **invalid_filters**: Invalid filter criteria
- **subscription_failed**: Unable to create subscription
- **auth_required**: Authentication needed for project access

### Server Errors
- **connection_limit**: Too many concurrent connections
- **rate_limit**: Message rate limit exceeded
- **internal_error**: Server-side processing error
- **project_not_found**: Invalid project ID

### Reconnection Strategy
1. Exponential backoff starting at 1 second
2. Maximum retry interval: 30 seconds
3. Maximum retry attempts: 10
4. Reset backoff on successful connection
5. Re-establish subscriptions after reconnection

## Performance Considerations

### Rate Limiting
- Maximum 100 messages per second per connection
- Batch events when possible to reduce message frequency
- Implement client-side buffering for high-frequency events

### Connection Limits
- Maximum 50 concurrent WebSocket connections per server
- Idle connections closed after 5 minutes
- New connections drop oldest idle connections if at limit

### Message Size Limits
- Maximum message size: 1MB
- Large event payloads truncated with continuation token
- Binary data should be base64 encoded

## Example Usage Patterns

### Basic Event Monitoring
```javascript
const ws = new WebSocket('ws://localhost:3000/api/ws/events');

ws.onopen = () => {
  ws.send(JSON.stringify({
    type: 'subscribe',
    payload: {
      projectId: 'my-project-uuid',
      realTimeOnly: true
    }
  }));
};

ws.onmessage = (event) => {
  const message = JSON.parse(event.data);
  if (message.type === 'event') {
    console.log('New hook event:', message.payload);
  }
};
```

### Filtered Error Monitoring
```javascript
ws.send(JSON.stringify({
  type: 'subscribe',
  payload: {
    projectId: 'my-project-uuid',
    filters: {
      eventTypes: ['error'],
      logLevels: ['error', 'critical']
    }
  }
}));
```

### Performance Monitoring
```javascript
ws.send(JSON.stringify({
  type: 'subscribe',
  payload: {
    projectId: 'my-project-uuid',
    filters: {
      eventTypes: ['complete'],
      minDuration: 1000  // Only slow hooks (>1 second)
    }
  }
}));
```