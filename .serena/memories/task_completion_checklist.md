# Task Completion Checklist

## Before Marking Tasks Complete

### TypeScript Validation
- [ ] `tsc --noEmit` - Type check passes without errors
- [ ] No `any` types introduced without documentation
- [ ] Imports resolve correctly

### Code Quality
- [ ] Follow naming conventions (camelCase, PascalCase appropriately)
- [ ] No unused variables or parameters
- [ ] Error handling implemented where needed
- [ ] Comments added for complex logic

### Rust Backend (when modified)
- [ ] `cargo check` - Rust compilation passes
- [ ] `cargo clippy` - Linter warnings addressed
- [ ] `cargo fmt` - Code formatted consistently
- [ ] `cargo test` - All tests pass

### Development Testing
- [ ] `bun run dev` - Development server starts without errors
- [ ] `bun run tauri dev` - Desktop app launches successfully
- [ ] Core functionality tested manually
- [ ] No console errors in browser/desktop app

### Build Validation
- [ ] `bun run build` - Production build succeeds
- [ ] TypeScript compilation completes
- [ ] Bundle size reasonable for desktop app

### Integration Testing (when applicable)
- [ ] Components integrate with Tauri backend
- [ ] WebSocket connections work (when implemented)
- [ ] IndexedDB operations function correctly (when implemented)

### Documentation
- [ ] README updated if public API changes
- [ ] Inline documentation for complex functions
- [ ] Type definitions accurate and complete

## Final Validation
- [ ] Git status clean (no uncommitted debugging code)
- [ ] Feature works end-to-end as specified
- [ ] No broken functionality in existing features