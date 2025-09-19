# Development Guidelines

## Design Patterns and Architecture

### Tauri Desktop App Pattern
- **Frontend-Heavy Architecture**: React handles business logic, Rust provides minimal HTTP serving
- **Client-Side Storage**: IndexedDB via Dexie.js for offline capability
- **Real-Time Updates**: WebSocket streaming for live event updates
- **Context Isolation**: Multi-project support with separate data contexts

### React Patterns
- **Functional Components**: Prefer hooks over class components
- **TypeScript First**: Comprehensive typing for props and state
- **Component Composition**: Small, focused components over large monoliths
- **Custom Hooks**: Extract reusable logic into custom hooks

### Rust Backend Patterns
- **Minimal Surface Area**: Handle only HTTP requests and WebSocket connections
- **Serde Integration**: JSON serialization/deserialization for frontend communication
- **Error Handling**: Proper Result<T, E> patterns for error management

## Testing Strategy (Planned)
- **Contract Tests First**: TDD approach with failing tests before implementation
- **Integration Tests**: Frontend-backend communication validation
- **Component Tests**: React component behavior and rendering
- **E2E Tests**: Complete user workflows with Playwright

## Security Considerations
- **Tauri Permissions**: Minimal permission model in tauri.conf.json
- **Input Validation**: Sanitize all user inputs and API data
- **CORS Configuration**: Proper cross-origin resource sharing setup
- **No Secrets in Frontend**: Sensitive data handled in Rust backend only

## Performance Guidelines
- **Lazy Loading**: Load components and data on demand
- **Virtual Scrolling**: Handle large datasets efficiently
- **Debounced Inputs**: Prevent excessive API calls
- **IndexedDB Optimization**: Efficient queries and indexing strategies

## Development Workflow
- **Feature Branches**: Never work directly on main branch
- **TDD Approach**: Tests before implementation as specified in tasks
- **Incremental Commits**: Small, focused commits with descriptive messages
- **Code Review**: Self-review changes before committing