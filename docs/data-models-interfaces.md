# Data Models and Interfaces
데이터 모델 및 인터페이스 문서

## 개요

Claude Code Hooks Desktop Application의 데이터 모델은 Claude Code 훅 시스템과의 완전한 호환성을 제공하면서도 확장 가능한 구조로 설계되었습니다. 모든 데이터는 IndexedDB에 로컬로 저장되며, TypeScript를 통해 타입 안전성을 보장합니다.

## 핵심 데이터 모델

### 1. HookEvent (Hook 이벤트)

Hook 실행의 개별 이벤트를 나타내는 핵심 모델입니다.

#### 인터페이스 정의
```typescript
interface HookEvent {
  // 식별자
  id?: string;                    // UUID, 자동 생성

  // 시간 정보
  timestamp?: number;             // Unix timestamp (milliseconds)

  // 이벤트 분류
  type: string;                   // 'start' | 'complete' | 'error' | 'config'
  hookName: string;               // Hook 이름 (예: 'PreToolUse', 'PostToolUse')

  // 컨텍스트 정보
  projectId: string;              // 프로젝트 UUID
  sessionId: string;              // 세션 UUID

  // 성능 메트릭
  duration?: number;              // 실행 시간 (milliseconds)
  success?: boolean;              // 성공/실패 여부

  // 데이터
  payload: Record<string, any>;   // Hook별 커스텀 데이터
  metadata?: HookEventMetadata;   // 추가 메타데이터
}

interface HookEventMetadata {
  version?: string;               // Claude Code 버전
  environment?: string;           // 실행 환경
  userId?: string;                // 사용자 ID
  tags?: string[];                // 분류 태그
}
```

#### 이벤트 타입

| 타입 | 설명 | 필수 필드 | 선택 필드 |
|------|------|-----------|-----------|
| `start` | Hook 실행 시작 | `type`, `hookName`, `projectId`, `sessionId`, `payload` | `metadata` |
| `complete` | Hook 실행 완료 | 위 + `duration`, `success` | - |
| `error` | Hook 실행 오류 | `type`, `hookName`, `projectId`, `sessionId`, `payload` | `duration` |
| `config` | Hook 설정 변경 | `type`, `hookName`, `projectId`, `sessionId`, `payload` | - |

#### 예시 데이터
```typescript
// PreToolUse Hook 시작 이벤트
const startEvent: HookEvent = {
  id: "550e8400-e29b-41d4-a716-446655440000",
  timestamp: 1640995200000,
  type: "start",
  hookName: "PreToolUse",
  projectId: "proj-uuid",
  sessionId: "session-uuid",
  payload: {
    toolName: "bash",
    command: "ls -la",
    workingDirectory: "/home/user/project"
  },
  metadata: {
    version: "1.0.0",
    environment: "development",
    tags: ["tool-execution"]
  }
};

// 완료 이벤트
const completeEvent: HookEvent = {
  id: "550e8400-e29b-41d4-a716-446655440001",
  timestamp: 1640995200123,
  type: "complete",
  hookName: "PreToolUse",
  projectId: "proj-uuid",
  sessionId: "session-uuid",
  duration: 123,
  success: true,
  payload: {
    result: "validation passed",
    modifications: []
  }
};
```

### 2. HookSession (Hook 세션)

연관된 Hook 이벤트들의 그룹을 나타냅니다.

#### 인터페이스 정의
```typescript
interface HookSession {
  // 식별자
  id?: string;                    // UUID

  // 시간 정보
  startTime?: number;             // 세션 시작 시간
  endTime?: number;               // 세션 종료 시간

  // 세션 정보
  projectId: string;              // 프로젝트 UUID
  status: SessionStatus;          // 세션 상태

  // 메트릭
  totalEvents?: number;           // 총 이벤트 수
  successfulEvents?: number;      // 성공한 이벤트 수
  errorEvents?: number;           // 실패한 이벤트 수

  // 추가 정보
  metadata?: SessionMetadata;
}

type SessionStatus = 'active' | 'completed' | 'error' | 'timeout';

interface SessionMetadata {
  claudeVersion?: string;         // Claude Code 버전
  userAgent?: string;             // 사용자 에이전트
  environment?: string;           // 실행 환경
  tags?: string[];                // 세션 태그
}
```

#### 세션 상태 전이
```
active → completed  (정상 종료)
active → error      (오류로 종료)
active → timeout    (타임아웃)
```

### 3. ProjectContext (프로젝트 컨텍스트)

프로젝트별 설정과 메타데이터를 관리합니다.

#### 인터페이스 정의
```typescript
interface ProjectContext {
  // 식별자
  id?: string;                    // UUID

  // 프로젝트 정보
  name: string;                   // 프로젝트 이름
  description?: string;           // 프로젝트 설명

  // 상태
  isActive?: boolean;             // 현재 활성 프로젝트 여부
  lastActiveAt?: number;          // 마지막 활성 시간

  // 설정
  settings: ProjectSettings;

  // 메트릭
  totalSessions?: number;         // 총 세션 수
  totalEvents?: number;           // 총 이벤트 수

  // 시간 정보
  createdAt?: number;             // 생성 시간
  updatedAt?: number;             // 수정 시간
}

interface ProjectSettings {
  // 데이터 보존
  retentionDays: number;          // 데이터 보존 일수 (기본: 30일)
  maxEvents: number;              // 최대 이벤트 수 (기본: 100,000)

  // 필터링
  defaultFilters: HookEventFilter; // 기본 필터 설정

  // 알림
  notifications: {
    enabled: boolean;             // 알림 활성화
    errorThreshold: number;       // 오류 임계값
    performanceThreshold: number; // 성능 임계값
  };

  // 내보내기
  autoExport: {
    enabled: boolean;             // 자동 내보내기
    interval: number;             // 내보내기 간격 (시간)
    format: 'json' | 'csv';       // 내보내기 형식
  };
}
```

### 4. PerformanceMetric (성능 메트릭)

시간 기반 성능 통계를 저장합니다.

#### 인터페이스 정의
```typescript
interface PerformanceMetric {
  // 식별자
  id?: string;                    // UUID

  // 분류
  projectId: string;              // 프로젝트 UUID
  hookName: string;               // Hook 이름
  timeWindow: string;             // 시간 윈도우 ('1h', '1d', '1w')

  // 시간
  timestamp?: number;             // 메트릭 생성 시간
  windowStart: number;            // 윈도우 시작 시간
  windowEnd: number;              // 윈도우 종료 시간

  // 메트릭
  metrics: PerformanceData;
}

interface PerformanceData {
  // 기본 통계
  totalExecutions: number;        // 총 실행 횟수
  successfulExecutions: number;   // 성공한 실행 횟수
  failedExecutions: number;       // 실패한 실행 횟수

  // 성능 통계
  averageDuration: number;        // 평균 실행 시간
  minDuration: number;            // 최소 실행 시간
  maxDuration: number;            // 최대 실행 시간
  p95Duration: number;            // 95백분위수 실행 시간

  // 트렌드
  errorRate: number;              // 오류율 (0-100)
  successRate: number;            // 성공률 (0-100)

  // 추가 메트릭
  throughput: number;             // 처리량 (executions/second)
  reliability: number;            // 신뢰성 점수 (0-100)
}
```

### 5. FilterConfiguration (필터 설정)

사용자 정의 필터 설정을 저장합니다.

#### 인터페이스 정의
```typescript
interface FilterConfiguration {
  // 식별자
  id?: string;                    // UUID

  // 기본 정보
  name: string;                   // 필터 이름
  description?: string;           // 필터 설명

  // 소속
  projectId: string;              // 프로젝트 UUID

  // 필터 조건
  filter: HookEventFilter;        // 실제 필터 조건

  // 상태
  isDefault?: boolean;            // 기본 필터 여부
  isPublic?: boolean;             // 공개 필터 여부

  // 사용 통계
  usageCount?: number;            // 사용 횟수
  lastUsedAt?: number;            // 마지막 사용 시간

  // 시간 정보
  createdAt?: number;             // 생성 시간
  updatedAt?: number;             // 수정 시간
}

interface HookEventFilter {
  // 기본 필터
  projectId?: string;             // 프로젝트 필터
  sessionId?: string;             // 세션 필터
  hookName?: string;              // Hook 이름 (부분 일치)
  type?: string | string[];       // 이벤트 타입

  // 시간 필터
  startTime?: number;             // 시작 시간
  endTime?: number;               // 종료 시간

  // 상태 필터
  success?: boolean;              // 성공/실패 필터

  // 성능 필터
  minDuration?: number;           // 최소 실행 시간
  maxDuration?: number;           // 최대 실행 시간

  // 메타데이터 필터
  tags?: string[];                // 태그 필터
}
```

## 데이터 검증 및 유틸리티

### HookEventValidator

Hook 이벤트의 유효성을 검증하는 유틸리티 클래스입니다.

```typescript
class HookEventValidator {
  // 필수 필드 검증
  static validateRequired(event: Partial<HookEvent>): string[] {
    const errors: string[] = [];

    // 이벤트 타입 검증
    if (!event.type || !['start', 'complete', 'error', 'config'].includes(event.type)) {
      errors.push('Invalid event type');
    }

    // Hook 이름 검증
    if (!event.hookName || event.hookName.length > 100) {
      errors.push('Invalid hook name');
    }

    // UUID 검증
    if (!event.projectId || !this.isValidUUID(event.projectId)) {
      errors.push('Invalid project ID');
    }

    return errors;
  }

  // UUID 형식 검증
  static isValidUUID(uuid: string): boolean {
    const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
    return uuidRegex.test(uuid);
  }

  // 데이터 정제
  static sanitize(event: HookEvent): HookEvent {
    return {
      ...event,
      timestamp: event.timestamp || Date.now(),
      id: event.id || crypto.randomUUID(),
      hookName: event.hookName.trim(),
      payload: event.payload || {}
    };
  }
}
```

### HookEventQuery

Hook 이벤트 쿼리 및 분석 유틸리티입니다.

```typescript
class HookEventQuery {
  // 필터 매칭
  static matchesFilter(event: HookEvent, filter: HookEventFilter): boolean {
    // 각 필터 조건을 순차적으로 검사
    if (filter.projectId && event.projectId !== filter.projectId) return false;
    if (filter.sessionId && event.sessionId !== filter.sessionId) return false;
    if (filter.hookName && !event.hookName.includes(filter.hookName)) return false;

    return true;
  }

  // 시간순 정렬
  static sortByTimestamp(events: HookEvent[], ascending: boolean = false): HookEvent[] {
    return [...events].sort((a, b) => {
      const timeA = a.timestamp || 0;
      const timeB = b.timestamp || 0;
      return ascending ? timeA - timeB : timeB - timeA;
    });
  }

  // 세션별 그룹화
  static groupBySession(events: HookEvent[]): Map<string, HookEvent[]> {
    const groups = new Map<string, HookEvent[]>();

    for (const event of events) {
      const sessionEvents = groups.get(event.sessionId) || [];
      sessionEvents.push(event);
      groups.set(event.sessionId, sessionEvents);
    }

    return groups;
  }

  // 메트릭 계산
  static calculateMetrics(events: HookEvent[]): {
    total: number;
    successful: number;
    failed: number;
    avgDuration: number;
    uniqueHooks: number;
    uniqueSessions: number;
  } {
    const completeEvents = events.filter(e => e.type === 'complete' && e.duration !== undefined);
    const successful = completeEvents.filter(e => e.success === true).length;
    const failed = completeEvents.filter(e => e.success === false).length;

    const totalDuration = completeEvents.reduce((sum, e) => sum + (e.duration || 0), 0);
    const avgDuration = completeEvents.length > 0 ? totalDuration / completeEvents.length : 0;

    return {
      total: events.length,
      successful,
      failed,
      avgDuration,
      uniqueHooks: new Set(events.map(e => e.hookName)).size,
      uniqueSessions: new Set(events.map(e => e.sessionId)).size
    };
  }
}
```

## IndexedDB 스키마

### 데이터베이스 구조
```typescript
// Dexie 스키마 정의
class HooksDatabase extends Dexie {
  hookEvents!: Table<HookEvent>;
  hookSessions!: Table<HookSession>;
  projectContexts!: Table<ProjectContext>;
  performanceMetrics!: Table<PerformanceMetric>;
  filterConfigurations!: Table<FilterConfiguration>;

  constructor() {
    super('ClaudeHooksDB');

    this.version(1).stores({
      hookEvents: '++id, timestamp, type, hookName, projectId, sessionId, success',
      hookSessions: '++id, startTime, projectId, status',
      projectContexts: '++id, name, isActive, lastActiveAt',
      performanceMetrics: '++id, projectId, hookName, timeWindow, timestamp',
      filterConfigurations: '++id, projectId, name, isDefault, lastUsedAt'
    });
  }
}
```

### 인덱스 전략

#### 성능 최적화를 위한 복합 인덱스
```typescript
// 주요 쿼리 패턴에 맞춘 인덱스
hookEvents: [
  'timestamp',                    // 시간순 정렬
  '[projectId+timestamp]',        // 프로젝트별 시간순
  '[sessionId+timestamp]',        // 세션별 시간순
  '[projectId+hookName]',         // 프로젝트별 Hook
  '[projectId+type]',             // 프로젝트별 타입
  '[hookName+type]'               // Hook별 타입
]
```

## API 인터페이스

### HTTP API 스키마

#### 이벤트 생성 API
```typescript
// POST /api/events
interface CreateEventRequest {
  type: string;
  hookName: string;
  projectId: string;
  sessionId: string;
  duration?: number;
  success?: boolean;
  payload: Record<string, any>;
  metadata?: HookEventMetadata;
}

interface CreateEventResponse {
  id: string;
  timestamp: number;
  success: boolean;
  message?: string;
}
```

#### 이벤트 조회 API
```typescript
// GET /api/events
interface GetEventsQuery {
  projectId?: string;
  sessionId?: string;
  hookName?: string;
  type?: string;
  since?: number;               // timestamp
  until?: number;               // timestamp
  limit?: number;               // 기본: 100, 최대: 1000
  offset?: number;              // 기본: 0
  orderBy?: 'timestamp' | 'hookName' | 'type';
  order?: 'asc' | 'desc';       // 기본: desc
}

interface GetEventsResponse {
  events: HookEventResponse[];
  total: number;
  hasMore: boolean;
  nextOffset?: number;
}
```

### WebSocket 메시지 스키마

#### 구독 메시지
```typescript
interface SubscribeMessage {
  type: 'subscribe';
  data: {
    projectId: string;
    filters?: {
      hookNames?: string[];
      eventTypes?: string[];
      sessionId?: string;
      errorsOnly?: boolean;
    };
  };
}
```

#### 실시간 이벤트 메시지
```typescript
interface EventMessage {
  type: 'event';
  data: {
    projectId: string;
    event: HookEventResponse;
  };
}
```

## 데이터 관리 정책

### 보존 정책
```typescript
// 기본 데이터 보존 설정
const defaultRetentionPolicy = {
  events: {
    maxAge: 30 * 24 * 60 * 60 * 1000,    // 30일
    maxCount: 100000,                     // 10만개
    compactionInterval: 24 * 60 * 60 * 1000 // 24시간마다 정리
  },
  sessions: {
    maxAge: 90 * 24 * 60 * 60 * 1000,    // 90일
    maxCount: 10000                       // 1만개
  },
  metrics: {
    maxAge: 365 * 24 * 60 * 60 * 1000,   // 1년
    aggregationLevels: ['1h', '1d', '1w', '1m'] // 집계 단위
  }
};
```

### 압축 및 아카이브
```typescript
// 오래된 데이터 압축
interface DataCompactionStrategy {
  // 1시간 이상 된 이벤트는 메트릭으로 집계
  aggregateOldEvents: boolean;

  // 성공한 이벤트는 더 빨리 삭제
  successEventRetention: number;

  // 오류 이벤트는 더 오래 보존
  errorEventRetention: number;

  // 압축된 메트릭 형태로 저장
  useCompressedMetrics: boolean;
}
```

---

이 데이터 모델과 인터페이스는 Claude Code Hooks의 모든 요구사항을 충족하면서도 확장 가능하고 성능이 우수한 구조를 제공합니다.