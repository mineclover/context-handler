# Claude Code Context - Context Handler Project

**Project**: Claude Code Hooks Development Logging & Metrics Desktop App
**Branch**: 001-claude-code-hooks
**Updated**: 2025-09-18

## Current Feature Development

### Feature 001: Claude Code Hooks Logging Desktop App
Desktop application for Claude Code hooks developers to monitor, debug, and analyze hook execution in real-time.

**Tech Stack**:
- **Backend**: Rust with Tauri framework for desktop app (minimal - request serving only)
- **Frontend**: React/TypeScript for UI (handles all business logic)
- **Storage**: IndexedDB via Dexie.js (replaces traditional database)
- **API**: HTTP REST + WebSocket for real-time streaming
- **Platform**: Cross-platform desktop (Windows, macOS, Linux)
- **Linting**: Biome (user specified)

**Architecture**:
- Minimal Rust backend for HTTP request serving only
- Frontend-heavy logic with local IndexedDB storage
- Real-time log streaming via WebSocket
- No traditional database dependencies

**Key Components**:
- Hook event capture and storage
- Real-time log streaming dashboard
- Performance metrics visualization
- Multi-project support with context isolation
- Advanced filtering and search capabilities

## Recent Changes

### Completed Planning Phase
-  Feature specification completed
-  Technical research and architecture decisions
-  Data model design with IndexedDB schema
-  API contracts (REST + WebSocket)
-  Quickstart guide with user journey testing

### Next Phase: Task Implementation
- Ready for `/tasks` command to generate implementation tasks
- TDD approach with contract tests first
- Tauri desktop app development
- Integration with Claude Code hooks runtime

## Integration Context

**Claude Code Hooks Integration**:
- HTTP POST endpoints for hook lifecycle events
- Event types: PreToolUse, PostToolUse, UserPromptSubmit, Notification, Stop, SessionStart, SessionEnd
- Reference: https://docs.claude.com/en/docs/claude-code/hooks

**Hook Event Flow**:
1. Claude Code hook receives event ’ formats as JSON ’ HTTP POST to desktop app
2. Rust backend validates ’ Frontend stores in IndexedDB ’ UI updates real-time

## Development Context

### Constitutional Compliance
- **Library-First**: Modular component architecture
- **Test-First**: TDD with contract tests
- **Integration Testing**: Frontend-backend and IndexedDB operations

### Key Decisions (ADRs)
1. **Client-Side Storage**: IndexedDB over traditional database for offline capability
2. **Minimal Backend**: Rust handles only HTTP requests, frontend owns business logic
3. **Event-Driven Model**: JSON-based extensible schema for hook events

### Performance Requirements
- Real-time log streaming with <100ms UI response
- Handle 10k+ log entries per session
- Client-side storage with configurable retention
- Cross-platform desktop deployment

Keep under 150 lines for token efficiency.