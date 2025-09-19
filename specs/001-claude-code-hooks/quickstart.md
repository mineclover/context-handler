# Quickstart Guide: Claude Code Hooks Logging Desktop App

**Generated**: 2025-09-18 | **Prerequisites**: Node.js 18+, Rust 1.75+, Git

## Quick Start (5 minutes)

### 1. Clone and Setup
```bash
git clone <repository>
cd context-handler

# Install frontend dependencies
cd frontend && npm install

# Install backend dependencies (Rust/Tauri)
cd ../backend && cargo install tauri-cli
```

### 2. Environment Setup
```bash
# Create environment file
cp .env.example .env

# Configure local settings
echo "RUST_LOG=debug" >> .env
echo "API_PORT=3000" >> .env
echo "FRONTEND_PORT=3001" >> .env
```

### 3. Start Development
```bash
# Terminal 1: Start Rust backend
cd backend && cargo tauri dev

# Terminal 2: Start frontend (if not auto-started by Tauri)
cd frontend && npm run dev
```

### 4. Verify Installation
1. Desktop app should open automatically
2. Navigate to "Projects" and create your first project
3. Check that the app connects to local backend (status indicator in bottom-right)

## User Journey Testing

### Scenario 1: First-Time Setup
**Goal**: Verify new user can create project and see dashboard

1. **Create Project**:
   - Click "New Project" button
   - Enter name: "Test Hooks Development"
   - Enter description: "Testing Claude Code hooks integration"
   - Click "Create Project"
   - ✅ Project appears in projects list

2. **View Empty Dashboard**:
   - Navigate to dashboard for new project
   - ✅ Empty state shows "No hooks data yet"
   - ✅ Integration instructions are displayed
   - ✅ Sample hook event curl command is shown

### Scenario 2: Hook Integration Testing
**Goal**: Send test hook events and verify display

1. **Send Test Events**:
   ```bash
   # Hook execution start
   curl -X POST http://localhost:3000/api/events \
     -H "Content-Type: application/json" \
     -d '{
       "type": "start",
       "hookName": "validate_auth",
       "projectId": "YOUR_PROJECT_ID",
       "sessionId": "test-session-123",
       "payload": {
         "user": "developer",
         "action": "login_attempt"
       },
       "metadata": {
         "version": "1.0.0",
         "environment": "development",
         "tags": ["auth", "validation"]
       }
     }'

   # Hook execution complete
   curl -X POST http://localhost:3000/api/events \
     -H "Content-Type: application/json" \
     -d '{
       "type": "complete",
       "hookName": "validate_auth",
       "projectId": "YOUR_PROJECT_ID",
       "sessionId": "test-session-123",
       "duration": 45,
       "success": true,
       "payload": {
         "user": "developer",
         "result": "authenticated"
       },
       "metadata": {
         "version": "1.0.0",
         "environment": "development",
         "tags": ["auth", "validation"]
       }
     }'
   ```

2. **Verify Real-time Display**:
   - ✅ Events appear in real-time log stream
   - ✅ Hook execution shows start → complete sequence
   - ✅ Duration is calculated and displayed
   - ✅ Success status is indicated with green icon

### Scenario 3: Error Handling and Debugging
**Goal**: Test error event capture and debugging features

1. **Send Error Event**:
   ```bash
   curl -X POST http://localhost:3000/api/events \
     -H "Content-Type: application/json" \
     -d '{
       "type": "error",
       "hookName": "validate_auth",
       "projectId": "YOUR_PROJECT_ID",
       "sessionId": "test-session-123",
       "success": false,
       "payload": {
         "error": "Authentication failed",
         "stackTrace": "Error at validateUser:15\n  at hookExecution:42",
         "context": {
           "user": "invalid_user",
           "attempt": 3
         }
       },
       "metadata": {
         "version": "1.0.0",
         "environment": "development",
         "tags": ["auth", "validation", "error"]
       }
     }'
   ```

2. **Verify Error Display**:
   - ✅ Error event shows with red error icon
   - ✅ Expandable error details show stack trace
   - ✅ Context information is displayed
   - ✅ Error count updates in session summary

### Scenario 4: Filtering and Search
**Goal**: Test log filtering and search capabilities

1. **Generate Mixed Events**:
   - Send 5 successful auth events
   - Send 2 error events
   - Send 3 config change events
   - Use different hook names: `validate_auth`, `load_config`, `process_request`

2. **Test Filtering**:
   - ✅ Filter by hook name shows only matching events
   - ✅ Filter by event type (error) shows only error events
   - ✅ Filter by time range excludes events outside range
   - ✅ Text search in payload finds matching content
   - ✅ Combined filters work correctly (AND logic)

### Scenario 5: Performance Metrics
**Goal**: Verify metrics calculation and visualization

1. **Generate Performance Data**:
   ```bash
   # Generate 20 hook executions with varying durations
   for i in {1..20}; do
     duration=$((RANDOM % 200 + 10))  # Random duration 10-210ms
     success=$([[ $((RANDOM % 10)) -lt 8 ]] && echo "true" || echo "false")  # 80% success rate

     curl -X POST http://localhost:3000/api/events \
       -H "Content-Type: application/json" \
       -d '{
         "type": "complete",
         "hookName": "process_request",
         "projectId": "YOUR_PROJECT_ID",
         "sessionId": "perf-test-session",
         "duration": '$duration',
         "success": '$success',
         "payload": {"iteration": '$i'},
         "metadata": {"tags": ["performance"]}
       }'

     sleep 0.1  # Small delay between requests
   done
   ```

2. **Verify Metrics Dashboard**:
   - ✅ Navigate to Metrics tab
   - ✅ Performance chart shows execution time distribution
   - ✅ Success rate percentage is displayed
   - ✅ Average, min, max durations are calculated
   - ✅ P95 and P99 percentiles are shown
   - ✅ Time-series chart shows trends

### Scenario 6: Multi-Project Support
**Goal**: Test project isolation and switching

1. **Create Second Project**:
   - Create project "Test Project B"
   - Generate events with different projectId
   - ✅ Events only appear in correct project context

2. **Project Switching**:
   - ✅ Switch between projects shows different data sets
   - ✅ Filters are preserved per project
   - ✅ Metrics are calculated separately per project

## Integration Testing

### Backend API Tests
```bash
# Run contract tests
cd backend && cargo test

# Expected output:
# test_create_hook_event ... ok
# test_batch_create_events ... ok
# test_get_events_with_filters ... ok
# test_websocket_connection ... ok
# test_performance_metrics ... ok
```

### Frontend Component Tests
```bash
# Run frontend tests
cd frontend && npm test

# Expected output:
# ✓ EventList renders events correctly
# ✓ MetricsChart displays performance data
# ✓ FilterPanel applies filters correctly
# ✓ ProjectSwitcher handles project changes
# ✓ Real-time updates work via WebSocket
```

### End-to-End Tests
```bash
# Run E2E tests with Playwright
cd frontend && npx playwright test

# Expected scenarios:
# ✓ User can create new project
# ✓ Hook events are captured and displayed
# ✓ Filtering works correctly
# ✓ Metrics are calculated and displayed
# ✓ Real-time updates function properly
```

## Performance Validation

### Load Testing
1. **Event Ingestion Rate**:
   ```bash
   # Test bulk event creation
   cd testing && ./load-test-events.sh 1000

   # Expected: <100ms average response time
   # Expected: 0% error rate for 1000 events
   ```

2. **Real-time Streaming**:
   ```bash
   # Test WebSocket streaming with high frequency
   cd testing && ./websocket-load-test.sh 50

   # Expected: <50ms event delivery latency
   # Expected: No dropped events under load
   ```

3. **Storage Performance**:
   - Generate 10,000 events
   - ✅ UI remains responsive during bulk operations
   - ✅ IndexedDB operations complete within 5 seconds
   - ✅ Memory usage stays under 200MB

## Troubleshooting

### Common Issues

#### Backend Not Starting
```bash
# Check Rust installation
rustc --version  # Should be 1.75+

# Check port availability
lsof -i :3000    # Should be empty

# Reset Cargo cache
cargo clean && cargo build
```

#### Frontend Connection Issues
```bash
# Check frontend config
cat frontend/.env  # Verify API_URL

# Check browser console
# Look for CORS or WebSocket connection errors

# Test API directly
curl http://localhost:3000/api/health
```

#### IndexedDB Issues
- Clear browser data for localhost
- Check browser DevTools → Storage → IndexedDB
- Verify `claude_hooks_logs` database exists

#### Performance Issues
- Check browser memory usage in Task Manager
- Monitor network tab for excessive API calls
- Verify WebSocket connection is stable

### Validation Checklist

- [ ] ✅ Backend starts without errors
- [ ] ✅ Frontend connects to backend successfully
- [ ] ✅ Can create new project
- [ ] ✅ Can send and receive hook events via API
- [ ] ✅ Events display in real-time
- [ ] ✅ Filtering and search work correctly
- [ ] ✅ Metrics are calculated and displayed
- [ ] ✅ WebSocket connection is stable
- [ ] ✅ Performance is acceptable under load
- [ ] ✅ All tests pass (unit, integration, E2E)

## Next Steps

After successful quickstart validation:

1. **Review Architecture**: Check [data-model.md](./data-model.md) for data structure details
2. **Implement Integration**: Follow Claude Code hooks integration guide
3. **Customize Settings**: Configure project settings and retention policies
4. **Set Up Monitoring**: Enable performance metrics collection
5. **Production Setup**: Follow deployment guide for production usage

## Support

- **Documentation**: See `/docs` directory for detailed guides
- **API Reference**: OpenAPI spec at `/contracts/hooks-api.yaml`
- **Issues**: Report bugs via GitHub issues
- **Development**: See `CONTRIBUTING.md` for development guidelines