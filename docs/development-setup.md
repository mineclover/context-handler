# Development Setup and Build Process
개발 환경 설정 및 빌드 프로세스 가이드

## 개요

Claude Code Hooks Desktop Application은 현대적인 개발 도구와 워크플로우를 사용하여 효율적인 개발 경험을 제공합니다. 이 문서는 개발 환경 설정부터 프로덕션 배포까지의 전체 프로세스를 다룹니다.

## 시스템 요구사항

### 개발 환경
- **Node.js**: 18.0.0 이상 (권장: 20.x LTS)
- **Rust**: 1.70.0 이상
- **Bun**: 1.0.0 이상 (권장 패키지 매니저)
- **Git**: 2.30.0 이상

### 운영체제별 요구사항

#### Windows
- Windows 10 1903+ (build 18362+)
- Visual Studio Build Tools 2019/2022
- WebView2 Runtime

#### macOS
- macOS 10.15+
- Xcode Command Line Tools

#### Linux
- Ubuntu 18.04+ / Debian 10+ / Fedora 32+
- `webkit2gtk-4.1-dev`, `libappindicator3-dev` 패키지

## 초기 설정

### 1. 저장소 클론
```bash
git clone https://github.com/your-org/context-handler.git
cd context-handler
```

### 2. 패키지 매니저 설치
```bash
# Bun 설치 (권장)
curl -fsSL https://bun.sh/install | bash

# 또는 npm 사용
npm install -g npm@latest
```

### 3. Rust 및 Tauri 설치
```bash
# Rust 설치
curl --proto '=https' --tlsv1.2 -sSf https://sh.rustup.rs | sh
source ~/.cargo/env

# Tauri CLI 설치
cargo install tauri-cli --version "^2.0"
```

### 4. 의존성 설치
```bash
# Frontend 의존성 설치
bun install

# 또는 npm 사용
npm install
```

## 개발 서버 실행

### 통합 개발 모드
```bash
# Tauri 개발 서버 (Frontend + Backend)
bun run tauri dev

# 또는
npm run tauri dev
```

이 명령어는 다음 작업을 수행합니다:
1. Vite 개발 서버 시작 (포트 1420)
2. Rust 백엔드 컴파일 및 실행
3. 데스크톱 애플리케이션 창 열기
4. 핫 리로드 활성화

### 개별 서비스 실행

#### Frontend만 실행
```bash
bun run dev
# 브라우저에서 http://localhost:1420 접속
```

#### Backend API 서버만 테스트
```bash
# Rust 서버만 실행
cd src-tauri
cargo run
```

## 프로젝트 구조

### 디렉토리 구조
```
context-handler/
├── src/                          # Frontend 소스
│   ├── components/               # React 컴포넌트
│   ├── hooks/                    # React Hooks
│   ├── services/                 # 서비스 레이어
│   ├── models/                   # 데이터 모델
│   ├── database/                 # IndexedDB 스키마
│   ├── contexts/                 # React Context
│   ├── tests/                    # Frontend 테스트
│   └── assets/                   # 정적 자산
├── src-tauri/                    # Backend 소스
│   ├── src/                      # Rust 소스
│   │   ├── handlers/             # HTTP 핸들러
│   │   ├── models/               # 데이터 모델
│   │   └── lib.rs               # 메인 라이브러리
│   ├── tests/                    # Backend 테스트
│   ├── icons/                    # 앱 아이콘
│   └── Cargo.toml              # Rust 의존성
├── docs/                         # 문서
├── specs/                        # 사양 문서
├── public/                       # 정적 파일
├── package.json                  # Frontend 의존성
├── vite.config.ts               # Vite 설정
├── tauri.conf.json              # Tauri 설정
└── tsconfig.json                # TypeScript 설정
```

### 핵심 설정 파일

#### package.json
```json
{
  "name": "context-handler",
  "scripts": {
    "dev": "vite",                    // Frontend 개발 서버
    "build": "vite build",            // Frontend 빌드
    "tauri": "tauri",                 // Tauri CLI
    "test": "vitest",                 // 단위 테스트
    "test:ui": "vitest --ui",         // 테스트 UI
    "lint": "eslint src --ext ts,tsx", // 린트
    "format": "prettier --write src", // 포맷팅
    "type-check": "tsc --noEmit"      // 타입 체크
  }
}
```

#### vite.config.ts
```typescript
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  server: {
    port: 1420,
    strictPort: true,
    watch: {
      ignored: ["**/src-tauri/**"]
    }
  },
  build: {
    target: 'esnext',
    minify: 'esbuild',
    sourcemap: true
  }
});
```

#### tauri.conf.json
```json
{
  "productName": "context-handler",
  "version": "0.1.0",
  "identifier": "com.junwoobang.context-handler",
  "build": {
    "beforeDevCommand": "bun run dev",
    "devUrl": "http://localhost:1420",
    "beforeBuildCommand": "bun run build",
    "frontendDist": "../dist"
  }
}
```

## 빌드 프로세스

### 개발 빌드
```bash
# Frontend 빌드
bun run build

# Tauri 개발 빌드
bun run tauri build --debug
```

### 프로덕션 빌드
```bash
# 전체 애플리케이션 빌드
bun run tauri build
```

빌드 출력:
- **Windows**: `src-tauri/target/release/bundle/msi/`
- **macOS**: `src-tauri/target/release/bundle/dmg/`
- **Linux**: `src-tauri/target/release/bundle/deb/` (또는 rpm)

### 빌드 최적화

#### Frontend 최적화 (vite.config.ts)
```typescript
export default defineConfig({
  build: {
    target: 'esnext',
    minify: 'esbuild',        // 빠른 압축
    sourcemap: false,         // 프로덕션에서 소스맵 제거
    rollupOptions: {
      output: {
        manualChunks: {
          vendor: ['react', 'react-dom'],
          charts: ['chart.js', 'react-chartjs-2'],
          database: ['dexie']
        }
      }
    }
  }
});
```

#### Backend 최적화 (Cargo.toml)
```toml
[profile.release]
opt-level = 3          # 최대 최적화
lto = true            # Link Time Optimization
codegen-units = 1     # 단일 코드 생성 단위
panic = "abort"       # 패닉 시 abort
strip = true          # 디버그 심볼 제거
```

## 테스트

### Frontend 테스트

#### 단위 테스트 (Vitest)
```bash
# 테스트 실행
bun run test

# 감시 모드
bun run test --watch

# 커버리지 포함
bun run test --coverage

# UI 모드
bun run test:ui
```

#### 테스트 설정 (vitest.config.ts)
```typescript
import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    environment: 'jsdom',
    setupFiles: ['./src/tests/setup.ts'],
    globals: true,
    coverage: {
      reporter: ['text', 'html', 'json'],
      exclude: ['node_modules/', 'src/tests/']
    }
  }
});
```

#### 예시 테스트
```typescript
// src/tests/services/ApiService.test.ts
import { describe, it, expect, vi } from 'vitest';
import ApiService from '../../services/ApiService';

describe('ApiService', () => {
  it('should create hook event', async () => {
    const mockEvent = {
      type: 'start',
      hookName: 'PreToolUse',
      projectId: 'test-project',
      sessionId: 'test-session',
      payload: {}
    };

    const result = await ApiService.createHookEvent(mockEvent);
    expect(result).toBeDefined();
    expect(result.id).toBeTruthy();
  });
});
```

### Backend 테스트 (Rust)

#### 단위 테스트
```bash
cd src-tauri
cargo test
```

#### 통합 테스트
```bash
cd src-tauri
cargo test --test integration
```

#### 예시 테스트
```rust
// src-tauri/tests/integration/api_tests.rs
#[tokio::test]
async fn test_create_event() {
    let api = create_api_server();

    let event = serde_json::json!({
        "type": "start",
        "hookName": "PreToolUse",
        "projectId": "test-project",
        "sessionId": "test-session",
        "payload": {}
    });

    let resp = warp::test::request()
        .method("POST")
        .path("/api/events")
        .json(&event)
        .reply(&api)
        .await;

    assert_eq!(resp.status(), 201);
}
```

## 품질 보증

### 코드 품질 도구

#### ESLint 설정
```typescript
// eslint.config.js
export default [
  {
    files: ['src/**/*.{ts,tsx}'],
    rules: {
      '@typescript-eslint/no-unused-vars': 'error',
      'react-hooks/exhaustive-deps': 'warn',
      'prefer-const': 'error'
    }
  }
];
```

#### Prettier 설정
```json
// .prettierrc
{
  "semi": true,
  "trailingComma": "es5",
  "singleQuote": true,
  "printWidth": 100,
  "tabWidth": 2
}
```

#### Rust 포맷팅
```toml
# src-tauri/rustfmt.toml
max_width = 100
tab_spaces = 4
use_field_init_shorthand = true
```

### 지속적 통합 (CI/CD)

#### GitHub Actions 워크플로우
```yaml
# .github/workflows/ci.yml
name: CI/CD

on:
  push:
    branches: [main, develop]
  pull_request:
    branches: [main]

jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: oven-sh/setup-bun@v1

      - name: Install dependencies
        run: bun install

      - name: Run tests
        run: bun run test

      - name: Type check
        run: bun run type-check

      - name: Lint
        run: bun run lint

  build:
    needs: test
    strategy:
      matrix:
        os: [ubuntu-latest, windows-latest, macos-latest]
    runs-on: ${{ matrix.os }}
    steps:
      - uses: actions/checkout@v4
      - uses: oven-sh/setup-bun@v1
      - uses: dtolnay/rust-toolchain@stable

      - name: Install dependencies
        run: bun install

      - name: Build application
        run: bun run tauri build
```

## 디버깅

### Frontend 디버깅

#### Chrome DevTools
```typescript
// 개발 환경에서 디버그 정보 활성화
if (import.meta.env.DEV) {
  window.__CONTEXT_HANDLER_DEBUG__ = {
    apiService: ApiService,
    webSocketService: webSocketService,
    configService: ConfigService
  };
}
```

#### React DevTools
```bash
# React DevTools 브라우저 확장 설치
# 또는 standalone 버전
bun add -D react-devtools
bunx react-devtools
```

### Backend 디버깅

#### Rust 디버깅
```rust
// 디버그 로그 활성화
#[cfg(debug_assertions)]
fn setup_logging() {
    env_logger::init();
}

// 디버그 매크로 사용
#[cfg(debug_assertions)]
macro_rules! debug_log {
    ($($arg:tt)*) => {
        println!("[DEBUG] {}", format!($($arg)*));
    };
}
```

#### API 디버깅
```bash
# curl을 사용한 API 테스트
curl -X POST http://localhost:3030/api/events \
  -H "Content-Type: application/json" \
  -d '{
    "type": "start",
    "hookName": "PreToolUse",
    "projectId": "test",
    "sessionId": "test",
    "payload": {}
  }'
```

## 성능 최적화

### Bundle 분석
```bash
# Bundle 분석
bun run build --analyze

# 또는 rollup-plugin-visualizer 사용
bun add -D rollup-plugin-visualizer
```

### 메모리 프로파일링
```typescript
// 메모리 사용량 모니터링
function trackMemoryUsage() {
  if (performance.memory) {
    console.log({
      used: Math.round(performance.memory.usedJSHeapSize / 1048576) + ' MB',
      total: Math.round(performance.memory.totalJSHeapSize / 1048576) + ' MB',
      limit: Math.round(performance.memory.jsHeapSizeLimit / 1048576) + ' MB'
    });
  }
}
```

### 코드 분할
```typescript
// 동적 import를 사용한 코드 분할
const MetricsChart = React.lazy(() => import('./components/MetricsChart'));
const Dashboard = React.lazy(() => import('./components/Dashboard'));

function App() {
  return (
    <Suspense fallback={<div>Loading...</div>}>
      <Dashboard />
    </Suspense>
  );
}
```

## 배포 프로세스

### 릴리스 준비
```bash
# 1. 버전 업데이트
npm version patch  # 또는 minor, major

# 2. CHANGELOG 업데이트
# CHANGELOG.md 파일 수정

# 3. 빌드 및 테스트
bun run test
bun run tauri build

# 4. Git 태그 생성
git tag v0.1.1
git push --tags
```

### 자동화된 릴리스
```yaml
# .github/workflows/release.yml
name: Release

on:
  push:
    tags:
      - 'v*'

jobs:
  release:
    strategy:
      matrix:
        os: [ubuntu-latest, windows-latest, macos-latest]
    runs-on: ${{ matrix.os }}
    steps:
      - uses: actions/checkout@v4
      - uses: oven-sh/setup-bun@v1
      - uses: dtolnay/rust-toolchain@stable

      - name: Build
        run: bun run tauri build

      - name: Upload artifacts
        uses: actions/upload-artifact@v3
        with:
          name: app-${{ matrix.os }}
          path: src-tauri/target/release/bundle/
```

## 문제 해결

### 일반적인 문제들

#### 1. Tauri 빌드 실패
```bash
# Rust 업데이트
rustup update

# Tauri CLI 업데이트
cargo install tauri-cli --force

# 종속성 재설치
rm -rf node_modules bun.lockb
bun install
```

#### 2. WebView2 관련 오류 (Windows)
```bash
# WebView2 Runtime 설치
winget install Microsoft.WebView2
```

#### 3. 포트 충돌
```bash
# 사용 중인 포트 확인
netstat -an | grep :1420
lsof -i :1420

# 다른 포트 사용
VITE_PORT=1421 bun run dev
```

#### 4. IndexedDB 오류
```typescript
// 브라우저 데이터 초기화
if (import.meta.env.DEV) {
  // 개발 중 데이터베이스 리셋
  indexedDB.deleteDatabase('ClaudeHooksDB');
}
```

### 로그 및 모니터링

#### 개발 로그
```typescript
// 통합 로거
class Logger {
  static debug(message: string, data?: any) {
    if (import.meta.env.DEV) {
      console.log(`[DEBUG] ${message}`, data);
    }
  }

  static error(message: string, error?: Error) {
    console.error(`[ERROR] ${message}`, error);
    // 프로덕션에서는 외부 서비스로 전송
  }
}
```

#### 성능 모니터링
```typescript
// 성능 메트릭 수집
function measurePerformance<T>(name: string, fn: () => T): T {
  const start = performance.now();
  const result = fn();
  const end = performance.now();

  console.log(`${name}: ${end - start}ms`);
  return result;
}
```

---

이 개발 가이드는 효율적이고 안정적인 개발 워크플로우를 제공하여 Claude Code Hooks Desktop Application의 지속적인 개선을 지원합니다.