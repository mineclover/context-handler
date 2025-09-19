# Context Handler - Project Overview

## Purpose
Claude Code Hooks Development Logging & Metrics Desktop App - A Tauri-based desktop application for monitoring, debugging, and analyzing Claude Code hook execution in real-time. This is part of Feature 001 development as specified in the specs directory.

## Tech Stack
- **Frontend**: React 19.1.0 with TypeScript
- **Build Tool**: Vite 7.0.4 with React plugin
- **Desktop Framework**: Tauri v2 (Rust backend)
- **Package Manager**: Bun (based on bun.lock file)
- **Language**: TypeScript with strict mode enabled
- **Runtime**: Node.js ESNext modules

## Key Dependencies
- **Tauri**: Desktop app framework with Rust backend
- **React**: Frontend UI framework (v19.1.0)
- **TypeScript**: Static typing (v5.8.3)
- **Vite**: Development server and bundler
- **Serde**: Rust serialization library for data handling

## Project Structure
```
/
├── src/                 # React frontend source
│   ├── app/            # Application components
│   ├── assets/         # Static assets
│   ├── App.tsx         # Main app component
│   └── main.tsx        # React app entry point
├── src-tauri/          # Rust backend
│   ├── src/           # Rust source code
│   ├── Cargo.toml     # Rust dependencies
│   └── tauri.conf.json # Tauri configuration
├── specs/              # Feature specifications
└── public/            # Static public assets
```

## Development Context
- **Current Phase**: Ready for task implementation following TDD approach
- **Architecture**: Desktop app with minimal Rust backend, React frontend
- **Storage**: Plans to use IndexedDB via Dexie.js for client-side storage
- **Real-time**: WebSocket streaming for live hook events
- **Multi-project**: Context isolation for different Claude Code projects