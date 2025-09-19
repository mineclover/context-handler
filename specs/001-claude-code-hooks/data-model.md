# Data Model: Claude Code Hooks Logging Desktop App

**Phase 1 Output** | **Generated**: 2025-09-18

## Core Entities

### HookEvent
**Purpose**: Individual hook execution events with lifecycle tracking
**Storage**: IndexedDB table `hook_events`

```typescript
interface HookEvent {
  id: string;                    // UUID for unique identification
  timestamp: number;             // Unix timestamp in milliseconds
  type: 'start' | 'complete' | 'error' | 'config';
  hookName: string;              // Name/identifier of the hook
  projectId: string;             // Associated project context
  sessionId: string;             // Development session grouping
  duration?: number;             // Execution time in milliseconds (for complete events)
  success?: boolean;             // Execution success status
  payload: Record<string, any>;  // Hook-specific data and context
  metadata: HookEventMetadata;
}

interface HookEventMetadata {
  version: string;               // Hook version/commit hash
  environment: string;           // Development environment context
  userId?: string;               // Developer identifier (optional)
  tags: string[];               // User-defined tags for categorization
}
```

**Indexes**:
- Primary: `id`
- Secondary: `[projectId, timestamp]`, `[sessionId, timestamp]`, `[hookName, timestamp]`

**Validation Rules**:
- `id` must be unique UUID v4
- `timestamp` must be positive integer
- `type` must be one of defined enum values
- `hookName` and `projectId` must be non-empty strings

### HookSession
**Purpose**: Groups related hook executions within a development session
**Storage**: IndexedDB table `hook_sessions`

```typescript
interface HookSession {
  id: string;                    // UUID for session identification
  projectId: string;             // Associated project
  startTime: number;             // Session start timestamp
  endTime?: number;              // Session end timestamp (null for active)
  status: 'active' | 'completed' | 'abandoned';
  eventCount: number;            // Cached count of events in session
  errorCount: number;            // Cached count of errors in session
  metadata: SessionMetadata;
}

interface SessionMetadata {
  title?: string;                // User-defined session title
  description?: string;          // Session description/notes
  tags: string[];               // Session categorization tags
  gitBranch?: string;           // Git branch context
  gitCommit?: string;           // Git commit hash
}
```

**Validation Rules**:
- `startTime` must be before `endTime` if endTime is set
- `status` must be valid enum value
- `eventCount` and `errorCount` must be non-negative integers

### PerformanceMetric
**Purpose**: Aggregated statistics about hook performance
**Storage**: IndexedDB table `performance_metrics`

```typescript
interface PerformanceMetric {
  id: string;                    // Composite key: {projectId}-{hookName}-{timeWindow}
  projectId: string;             // Associated project
  hookName: string;              // Hook identifier
  timeWindow: TimeWindow;        // Aggregation time period
  periodStart: number;           // Period start timestamp
  periodEnd: number;             // Period end timestamp
  statistics: PerformanceStats;
}

interface PerformanceStats {
  totalExecutions: number;       // Total execution count
  successCount: number;          // Successful execution count
  errorCount: number;            // Failed execution count
  avgDuration: number;           // Average execution time (ms)
  minDuration: number;           // Fastest execution time (ms)
  maxDuration: number;           // Slowest execution time (ms)
  p50Duration: number;           // 50th percentile execution time
  p95Duration: number;           // 95th percentile execution time
  p99Duration: number;           // 99th percentile execution time
}

type TimeWindow = 'hour' | 'day' | 'week' | 'month';
```

**Validation Rules**:
- All duration values must be non-negative
- `successCount + errorCount <= totalExecutions`
- Percentile values must be between `minDuration` and `maxDuration`

### ProjectContext
**Purpose**: Organizational unit for grouping hooks and logs by development project
**Storage**: IndexedDB table `project_contexts`

```typescript
interface ProjectContext {
  id: string;                    // UUID for project identification
  name: string;                  // User-defined project name
  description?: string;          // Project description
  createdAt: number;             // Project creation timestamp
  lastActiveAt: number;          // Last activity timestamp
  isActive: boolean;             // Currently active project flag
  settings: ProjectSettings;
  statistics: ProjectStatistics;
}

interface ProjectSettings {
  logRetentionDays: number;      // Auto-cleanup after N days (0 = never)
  enableRealTimeSync: boolean;   // Real-time log streaming
  enableMetricsCollection: boolean; // Performance metrics calculation
  hookPatterns: string[];        // Regex patterns for hook filtering
  logLevels: LogLevel[];         // Enabled log levels
}

interface ProjectStatistics {
  totalEvents: number;           // Cached total events
  totalSessions: number;         // Cached total sessions
  uniqueHooks: number;           // Unique hook count
  avgSessionDuration: number;    // Average session length
  lastEventTime?: number;        // Most recent event timestamp
}

type LogLevel = 'debug' | 'info' | 'warn' | 'error' | 'critical';
```

**Validation Rules**:
- `name` must be non-empty and unique
- `logRetentionDays` must be non-negative
- `logLevels` must contain at least one valid level

### FilterConfiguration
**Purpose**: User-defined criteria for displaying specific subsets of log data
**Storage**: IndexedDB table `filter_configurations`

```typescript
interface FilterConfiguration {
  id: string;                    // UUID for filter identification
  name: string;                  // User-defined filter name
  projectId?: string;            // Project scope (null = global filter)
  isDefault: boolean;            // Default filter for project/global
  createdAt: number;             // Filter creation timestamp
  lastUsedAt: number;            // Last usage timestamp
  criteria: FilterCriteria;
}

interface FilterCriteria {
  timeRange?: {
    start: number;               // Start timestamp
    end: number;                 // End timestamp
  };
  hookNames: string[];           // Hook name patterns/exact matches
  sessionIds: string[];          // Specific session IDs
  eventTypes: HookEvent['type'][]; // Event type filters
  logLevels: LogLevel[];         // Log level filters
  success?: boolean;             // Success/failure filter
  textSearch?: string;           // Full-text search in payload
  durationRange?: {
    min: number;                 // Minimum duration (ms)
    max: number;                 // Maximum duration (ms)
  };
  tags: string[];               // Tag-based filtering
}
```

**Validation Rules**:
- Filter `name` must be unique within project scope
- `timeRange.start` must be before `timeRange.end`
- `durationRange.min` must be less than `durationRange.max`

## Entity Relationships

```
ProjectContext 1:N HookSession
  └─ ProjectContext.id = HookSession.projectId

HookSession 1:N HookEvent
  └─ HookSession.id = HookEvent.sessionId

ProjectContext 1:N HookEvent
  └─ ProjectContext.id = HookEvent.projectId

ProjectContext 1:N PerformanceMetric
  └─ ProjectContext.id = PerformanceMetric.projectId

ProjectContext 1:N FilterConfiguration
  └─ ProjectContext.id = FilterConfiguration.projectId
```

## State Transitions

### HookSession Status Flow
```
[New Session] → active → completed
                    ↓
                abandoned (if inactive > 1 hour)
```

### HookEvent Lifecycle
```
start → complete (success = true/false)
     → error (for critical failures)
```

## Storage Schema

### IndexedDB Database: `claude_hooks_logs`
**Version**: 1

**Object Stores**:
1. `hook_events` - Primary key: `id`, Indexes: `[projectId, timestamp]`, `[sessionId, timestamp]`
2. `hook_sessions` - Primary key: `id`, Indexes: `projectId`, `[projectId, startTime]`
3. `performance_metrics` - Primary key: `id`, Indexes: `[projectId, hookName]`, `[projectId, timeWindow]`
4. `project_contexts` - Primary key: `id`, Indexes: `name`, `lastActiveAt`
5. `filter_configurations` - Primary key: `id`, Indexes: `[projectId, name]`, `lastUsedAt`

### Data Lifecycle Management

**Retention Policies**:
- Events: Configurable per project (default: 30 days)
- Sessions: Linked to oldest retained event
- Metrics: Aggregated data retained longer (6 months)
- Projects: Manual deletion only
- Filters: No automatic cleanup

**Cleanup Strategy**:
- Background task runs daily
- Removes events older than retention policy
- Recalculates cached statistics
- Compacts IndexedDB storage

## Performance Considerations

### Indexing Strategy
- Time-based queries: Composite indexes on `[projectId, timestamp]`
- Session-based queries: Direct index on `sessionId`
- Hook-specific queries: Composite indexes on `[hookName, timestamp]`

### Batch Operations
- Event ingestion: Batch inserts for performance
- Metrics calculation: Background aggregation
- Cleanup operations: Chunked deletion to avoid UI blocking

### Memory Management
- Virtual scrolling for large result sets
- Lazy loading of event details
- Pagination for metrics views
- Connection pooling for IndexedDB transactions