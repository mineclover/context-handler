# Suggested Commands

## Development Commands
- `bun dev` - Start development server (Vite + Tauri)
- `bun run tauri dev` - Start Tauri development mode with hot reload
- `bun run build` - Build TypeScript and create production bundle
- `bun run preview` - Preview production build locally
- `bun run tauri build` - Build Tauri desktop app for distribution

## Tauri-Specific Commands
- `bun run tauri dev` - Development mode with desktop app window
- `bun run tauri build` - Create platform-specific installers
- `bun run tauri info` - Display Tauri environment information

## Rust Backend Commands (in src-tauri/)
- `cargo build` - Build Rust backend
- `cargo check` - Check Rust code without building
- `cargo test` - Run Rust tests
- `cargo clippy` - Rust linter
- `cargo fmt` - Format Rust code

## TypeScript Commands
- `tsc` - TypeScript compiler check
- `tsc --noEmit` - Type check without output

## Git Commands
- `git status` - Check repository status
- `git branch` - List branches
- `git checkout -b feature/name` - Create feature branch

## System Commands (macOS)
- `ls -la` - List files with permissions
- `find . -name "*.ts"` - Find TypeScript files
- `grep -r "pattern" src/` - Search in source files