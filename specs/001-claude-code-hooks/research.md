# Technical Research: Claude Code Hooks Development Logging & Metrics

**Date**: 2025-09-18
**Status**: Complete
**Phase**: 0 - Research

## Resolved Technical Decisions

### Integration Method (FR-010)
**Decision**: HTTP POST endpoints for hook events
**Rationale**: Claude Code hooks can execute commands and output JSON, making HTTP integration clean and reliable
**Alternatives considered**:
- IPC: More complex, platform-dependent
- File monitoring: Less reliable, polling overhead

### Hook Event Types and Log Levels (FR-012)
**Decision**: Map Claude Code hook events to structured log levels
**Hook Events**:
- `PreToolUse` → Debug level
- `PostToolUse` → Info level
- `UserPromptSubmit` → Info level
- `Notification` → Warn level
- `Stop/SubagentStop` → Info level
- `SessionStart/SessionEnd` → Info level
- Hook errors → Error level

**Rationale**: Direct mapping from Claude Code event system to standard log levels
**Alternatives considered**: Custom log levels, but standard levels provide better filtering

### Export Formats (FR-008)
**Decision**: Support JSON, CSV, and plain text exports
**Rationale**:
- JSON: Structured data, programmatic access
- CSV: Spreadsheet analysis, business reporting
- Plain text: Human-readable logs, debugging

**Alternatives considered**: Binary formats (too complex), XML (too verbose)

### Log Retention Policy (FR-011)
**Decision**: Default 30 days, configurable from 1 day to 1 year
**Rationale**: Balance storage usage with debugging needs, developer can extend for long projects
**Alternatives considered**:
- 7 days: Too short for complex debugging
- Unlimited: Storage growth issues

### Architecture Approach
**Decision**: Minimal Rust backend serving HTTP requests only, React frontend handles all business logic
**Rationale**:
- Simpler architecture with clear separation (user specified approach)
- IndexedDB provides robust client-side storage (replaces traditional database per user spec)
- Faster development with familiar React patterns
- Offline capability built-in

**Alternatives considered**:
- Full Rust backend with SQLite: More complex, unnecessary for single-user app
- Pure web app: Lacks desktop integration and file system access

## Hook Integration Pattern

### Data Flow
1. Claude Code hook receives event (PreToolUse, PostToolUse, etc.)
2. Hook script formats event data as JSON
3. Hook script sends HTTP POST to desktop app (localhost:3000/api/events)
4. Rust backend receives and validates request
5. Frontend stores event in IndexedDB via Dexie.js
6. UI updates real-time display via WebSocket notification

### Sample Hook Script Integration
```bash
#!/bin/bash
# Claude Code hook script
EVENT_DATA=$(cat)
curl -X POST "http://localhost:3000/api/events" \
  -H "Content-Type: application/json" \
  -d "$EVENT_DATA"
```

### Event Schema
```typescript
interface HookEvent {
  id: string;
  timestamp: number;
  eventType: 'PreToolUse' | 'PostToolUse' | 'UserPromptSubmit' | 'Notification' | 'Stop' | 'SessionStart' | 'SessionEnd';
  sessionId: string;
  toolName?: string;
  projectId: string;
  payload: Record<string, any>;
  metadata: {
    duration?: number;
    success?: boolean;
    error?: ErrorDetails;
  };
}
```

## Performance Optimization Research

### Real-time Data Handling
**Decision**: Virtual scrolling for log display with windowing
**Rationale**:
- Handles 10k+ entries without UI lag
- Memory-efficient rendering
- Smooth scrolling experience

### Data Aggregation
**Decision**: Time-based bucketing with pre-calculated metrics
**Rationale**:
- Fast dashboard rendering
- Efficient storage utilization
- Configurable time granularity

## Security Considerations

### Data Privacy
**Decision**: Local-only data storage with optional export
**Rationale**:
- No cloud dependencies or data transmission
- Full user control over sensitive development data
- Compliance with enterprise security policies

### Inter-process Communication
**Decision**: Tauri's secure IPC mechanisms
**Rationale**:
- Built-in security boundaries
- Type-safe communication
- No external network exposure required

## Development Workflow

### Testing Strategy
**Decision**: Multi-layer testing approach
- Unit tests: Rust backend logic (cargo test)
- Frontend tests: React components (Jest/React Testing Library)
- Integration tests: Tauri commands and IPC (Tauri test harness)
- E2E tests: User workflows (Playwright with Tauri)

### Build and Distribution
**Decision**: Tauri's native build system
**Rationale**:
- Platform-specific optimized binaries
- Code signing support for distribution
- Automatic update mechanisms
- Single binary distribution

## Performance Research

### IndexedDB + Dexie.js Capabilities
- **Capacity**: 50% of disk space per origin (typically 10GB+)
- **Performance**: 1000+ operations/second for typical log entries
- **Indexing**: Supports compound indexes for time-range + project queries
- **Transactions**: ACID compliance for data integrity

### Real-time Streaming Strategy
- WebSocket for push notifications of new events
- React hooks for state management and real-time updates
- Virtual scrolling for large log lists (10k+ entries)
- Incremental loading and pagination

## Technology Stack Validation

### Frontend Dependencies Confirmed
- **React 19.1.0**: Latest stable, excellent TypeScript support
- **Dexie.js 4.0.8**: Mature IndexedDB wrapper with TypeScript bindings
- **Chart.js 4.4.6**: Comprehensive charting for performance metrics
- **Biome**: Fast linting and formatting (user specified)

### Backend Dependencies Confirmed
- **Tauri v2**: Cross-platform desktop with security sandboxing
- **Warp 0.3**: Fast HTTP server framework for Rust
- **Tokio**: Async runtime for WebSocket and HTTP serving
- **Serde**: JSON serialization for API requests

## Security and Safety Considerations
- Validate all incoming hook data to prevent injection
- Rate limiting on API endpoints to prevent flooding
- Secure WebSocket connections with origin validation
- IndexedDB data isolation per project context
- No external network dependencies in production mode

## Development Workflow Integration
- Biome for consistent code formatting and linting (user specified)
- Vitest for frontend unit and integration testing
- Cargo test for Rust backend contract testing
- React Testing Library for component testing
- Hot reload in development mode via Tauri dev server

## Resolved Clarifications

All NEEDS CLARIFICATION items from spec.md resolved:

1. **Export format**: JSON, CSV, plain text (FR-008)
2. **Integration method**: HTTP POST endpoints with WebSocket streaming (FR-010)
3. **Log retention**: Default 30 days, configurable 1 day - 1 year (FR-011)
4. **Log levels**: Mapped from Claude Code hook events to standard levels (FR-012)

---
*Phase 0 complete - All technical unknowns resolved*