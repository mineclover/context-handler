# Architecture Overview
Claude Code Hooks Desktop Application 아키텍처 문서

## 개요

Claude Code Hooks Desktop Application은 Claude Code 훅 개발자를 위한 실시간 모니터링 및 디버깅 도구입니다. 정리된 현재 시스템은 단순하고 효율적인 아키텍처를 채택하여 안정성과 유지보수성을 확보했습니다.

## 시스템 아키텍처

### 전체 구조
```
┌─────────────────────────────────────────────────────────────┐
│                    Desktop Application                      │
├─────────────────────────────────────────────────────────────┤
│  Frontend (React/TypeScript)                               │
│  ├─ Dashboard & UI Components                              │
│  ├─ Real-time Communication (WebSocket/Polling)            │
│  ├─ Local Storage (IndexedDB via Dexie.js)                │
│  └─ Configuration Management                               │
├─────────────────────────────────────────────────────────────┤
│  Backend (Rust/Tauri)                                      │
│  ├─ HTTP REST API Server                                   │
│  ├─ WebSocket Server                                       │
│  └─ Desktop App Framework                                  │
└─────────────────────────────────────────────────────────────┘
```

### 핵심 원칙

1. **Frontend-Heavy Architecture**: 모든 비즈니스 로직이 React 프론트엔드에 위치
2. **Minimal Backend**: Rust 백엔드는 HTTP 요청 처리만 담당
3. **Local Storage**: IndexedDB를 활용한 완전한 클라이언트 사이드 데이터 저장
4. **Real-time Communication**: WebSocket과 REST 폴링의 이중 통신 방식

## 주요 컴포넌트

### 1. Frontend (React/TypeScript)

**위치**: `src/`

**역할**:
- 모든 애플리케이션 로직 처리
- 실시간 이벤트 수신 및 표시
- 데이터 저장 및 검색 (IndexedDB)
- 사용자 인터페이스 제공

**핵심 구성요소**:
- **Dashboard**: 메인 대시보드 및 이벤트 모니터링
- **Services**: API 통신, WebSocket, 데이터베이스, 설정 관리
- **Hooks**: 실시간 통신 및 상태 관리
- **Models**: 데이터 모델 및 검증 로직

### 2. Backend (Rust/Tauri)

**위치**: `src-tauri/`

**역할**:
- HTTP REST API 서버 제공
- WebSocket 연결 관리
- 데스크톱 애플리케이션 프레임워크

**핵심 기능**:
- 포트 3030에서 API 서버 자동 시작
- CORS 설정으로 프론트엔드 통신 허용
- 건강 상태 체크 엔드포인트
- 에러 처리 및 로깅

## 데이터 흐름

### 1. Hook Event 수신 흐름
```
Claude Code Hook → HTTP POST → Rust API → Frontend → IndexedDB
                                      ↓
WebSocket Broadcast → Frontend Real-time Update → UI Update
```

### 2. 실시간 모니터링 흐름
```
Frontend → WebSocket/Polling → Backend → Event Stream → UI Update
```

### 3. 설정 관리 흐름
```
Frontend → ConfigService → Tauri Store/localStorage → 지속성
```

## 기술 스택

### Frontend
- **React 19.1.0**: UI 프레임워크
- **TypeScript**: 타입 안전성
- **Tailwind CSS**: 스타일링
- **Dexie.js**: IndexedDB 래퍼
- **Chart.js**: 메트릭 시각화
- **Vite**: 빌드 도구

### Backend
- **Rust**: 시스템 프로그래밍 언어
- **Tauri 2.x**: 데스크톱 앱 프레임워크
- **Warp**: HTTP 웹 서버
- **Tokio**: 비동기 런타임

### 데이터 저장
- **IndexedDB**: 클라이언트 사이드 데이터베이스
- **Tauri Store**: 애플리케이션 설정
- **localStorage**: 브라우저 환경 폴백

## 네트워크 아키텍처

### API 엔드포인트
- **Health Check**: `GET /health`
- **Events**: `POST /api/events`, `GET /api/events`
- **Sessions**: `POST /api/sessions`, `GET /api/sessions`
- **WebSocket**: `WS /api/ws/events`

### 포트 설정
- **기본 포트**: 3030
- **자동 검색**: 사용 중인 경우 다른 포트 자동 할당
- **CORS**: 모든 origin 허용 (개발 환경)

## 보안 고려사항

### Content Security Policy
```javascript
"default-src 'self';
 style-src 'self' 'unsafe-inline';
 font-src 'self';
 script-src 'self';
 img-src 'self' data: blob:;
 connect-src 'self' http://localhost:* http://127.0.0.1:* ws://localhost:* ws://127.0.0.1:*;"
```

### 로컬 통신
- 모든 통신은 localhost/127.0.0.1로 제한
- 외부 네트워크 접근 없음
- 데이터는 로컬에만 저장

## 성능 특성

### 응답 시간
- **UI 업데이트**: < 100ms
- **WebSocket 지연**: < 50ms
- **API 응답**: < 200ms

### 데이터 처리
- **동시 이벤트**: 10,000+개 지원
- **메모리 사용**: 효율적인 IndexedDB 활용
- **실시간 스트리밍**: 부드러운 UI 업데이트

### 확장성
- **이벤트 필터링**: 클라이언트 사이드에서 고속 처리
- **데이터 유지**: 사용자 설정 가능한 보존 정책
- **크로스 플랫폼**: Windows, macOS, Linux 지원

## 배포 모델

### 개발 환경
```bash
# Frontend 개발 서버
bun run dev

# Backend 자동 시작
tauri dev
```

### 프로덕션 빌드
```bash
# 전체 애플리케이션 빌드
bun run build
tauri build
```

### 패키징
- **Windows**: .exe 인스톨러
- **macOS**: .dmg/.app 번들
- **Linux**: .deb/.rpm 패키지

## 향후 확장 가능성

### 플러그인 아키텍처
- Tauri의 플러그인 시스템 활용 가능
- 추가 기능 모듈화

### 데이터 동기화
- 여러 인스턴스 간 데이터 공유
- 클라우드 백업 및 복원

### 고급 분석
- 머신러닝 기반 패턴 분석
- 자동화된 성능 최적화 제안

---

이 아키텍처는 단순성과 효율성에 중점을 두어 설계되었으며, Claude Code 훅 개발자가 쉽게 이해하고 확장할 수 있도록 구성되었습니다.