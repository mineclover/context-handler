# Communication Systems
실시간 통신 시스템 문서 - WebSocket vs REST Polling

## 개요

Claude Code Hooks Desktop Application은 두 가지 실시간 통신 방식을 지원합니다:
1. **WebSocket** (기본 권장)
2. **REST API Polling** (백업 옵션)

사용자는 네트워크 환경과 요구사항에 따라 통신 방식을 동적으로 전환할 수 있습니다.

## 1. WebSocket 통신 (메인)

### 특징
- **실시간성**: 즉시 이벤트 전송 (< 50ms 지연)
- **효율성**: 단일 연결로 양방향 통신
- **확장성**: 많은 수의 이벤트를 효율적으로 처리

### 구현 위치
- **Frontend**: `src/services/WebSocketService.ts`
- **Hook**: `src/hooks/useRealTimeEventsWebSocket.ts`
- **Backend**: `src-tauri/src/handlers/websocket.rs`

### 연결 설정
```typescript
// WebSocket 서비스 초기화
const wsService = new WebSocketService();
await wsService.connect(); // ws://localhost:3030/api/ws/events

// 프로젝트 이벤트 구독
wsService.subscribe(projectId, {
  hookNames: ['auth', 'api'],
  eventTypes: ['start', 'complete'],
  errorsOnly: false
});
```

### 메시지 프로토콜
```typescript
// 구독 메시지
{
  type: 'subscribe',
  data: {
    projectId: 'uuid',
    filters: {
      hookNames: ['hook1', 'hook2'],
      eventTypes: ['start', 'complete'],
      sessionId?: 'uuid',
      errorsOnly?: boolean
    }
  }
}

// 이벤트 메시지
{
  type: 'event',
  data: {
    projectId: 'uuid',
    event: {
      id: 'uuid',
      type: 'complete',
      hookName: 'auth',
      timestamp: 1640995200000,
      duration: 123,
      success: true,
      payload: {...}
    }
  }
}

// 에러 메시지
{
  type: 'error',
  data: {
    message: 'Connection failed',
    code?: 'NETWORK_ERROR'
  }
}
```

### 연결 관리

#### 자동 재연결
```typescript
class WebSocketService {
  private reconnectInterval = 5000; // 5초
  private maxReconnectAttempts = 10;

  private scheduleReconnect(): void {
    this.reconnectAttempts++;
    setTimeout(async () => {
      try {
        await this.connect();
      } catch (error) {
        console.error('Reconnection failed', error);
      }
    }, this.reconnectInterval);
  }
}
```

#### 하트비트
```typescript
// 30초마다 ping 메시지 전송
private startPingTimer(): void {
  this.pingTimer = setInterval(() => {
    if (this.isConnected && this.ws) {
      this.sendMessage({ type: 'ping' });
    }
  }, 30000);
}
```

### 장점
- ✅ 실시간 업데이트 (< 50ms)
- ✅ 낮은 네트워크 오버헤드
- ✅ 서버 푸시 지원
- ✅ 자동 재연결

### 단점
- ❌ 네트워크 환경에 따른 연결 불안정성
- ❌ 프록시/방화벽 이슈 가능성
- ❌ 상태 관리 복잡성

## 2. REST API Polling (보조)

### 특징
- **안정성**: HTTP 기반의 안정적인 통신
- **호환성**: 모든 네트워크 환경에서 동작
- **단순성**: 간단한 구현과 디버깅

### 구현 위치
- **Service**: `src/services/ApiService.ts`
- **Hook**: `src/hooks/useRealTimeEvents.ts`

### 폴링 설정
```typescript
// 폴링 Hook 사용
const { events, connect, disconnect } = useRealTimeEvents({
  pollingInterval: 1000, // 1초마다 폴링
  autoConnect: true,
  persistEvents: true,
  filters: {
    hookName: 'auth',
    startTime: Date.now() - 3600000 // 1시간 전부터
  }
});
```

### API 엔드포인트
```typescript
// 이벤트 조회
GET /api/events?projectId=uuid&since=timestamp&limit=100

// 응답
{
  "events": [
    {
      "id": "uuid",
      "type": "complete",
      "hookName": "auth",
      "timestamp": 1640995200000,
      "duration": 123,
      "success": true,
      "payload": {...}
    }
  ],
  "hasMore": false,
  "total": 156
}
```

### 폴링 최적화

#### 지능형 간격 조정
```typescript
class IntelligentPolling {
  private baseInterval = 1000;
  private maxInterval = 10000;
  private currentInterval = 1000;

  adjustInterval(hasNewEvents: boolean): void {
    if (hasNewEvents) {
      // 새 이벤트가 있으면 폴링 주기 단축
      this.currentInterval = Math.max(
        this.baseInterval,
        this.currentInterval * 0.8
      );
    } else {
      // 새 이벤트가 없으면 폴링 주기 연장
      this.currentInterval = Math.min(
        this.maxInterval,
        this.currentInterval * 1.2
      );
    }
  }
}
```

#### 중복 제거
```typescript
// 마지막 이벤트 타임스탬프 기억
const lastEventTimestamp = useRef<number>(0);

const pollEvents = useCallback(async () => {
  const response = await ApiService.getEvents({
    projectId,
    since: lastEventTimestamp.current,
    limit: 100
  });

  if (response.events.length > 0) {
    lastEventTimestamp.current = Math.max(
      ...response.events.map(e => e.timestamp)
    );
  }
}, [projectId]);
```

### 장점
- ✅ 높은 호환성과 안정성
- ✅ 간단한 구현 및 디버깅
- ✅ 네트워크 이슈에 강함
- ✅ 캐싱 및 최적화 용이

### 단점
- ❌ 지연 시간 (1-5초)
- ❌ 서버 부하 (불필요한 요청)
- ❌ 배터리 소모
- ❌ 실시간성 제한

## 3. 통합 통신 시스템

### useCommunication Hook

이 Hook은 두 통신 방식을 통합하여 관리합니다:

```typescript
const {
  connected,
  liveEvents,
  eventCount,
  communicationType,
  switchCommunicationType
} = useCommunication({
  autoConnect: true,
  persistEvents: true
});

// 통신 방식 전환
await switchCommunicationType('polling'); // websocket → polling
await switchCommunicationType('websocket'); // polling → websocket
```

### 동적 전환

#### 자동 전환 시나리오
```typescript
// WebSocket 연결 실패 시 자동으로 폴링으로 전환
useEffect(() => {
  if (communicationType === 'websocket' && !connected && retryCount > 3) {
    console.log('WebSocket 연결 실패, 폴링으로 전환');
    switchCommunicationType('polling');
  }
}, [connected, retryCount, communicationType]);
```

#### 수동 전환
```typescript
// 사용자가 UI에서 통신 방식 선택
const handleCommunicationChange = async (type: 'websocket' | 'polling') => {
  try {
    await switchCommunicationType(type);
    toast.success(`${type === 'websocket' ? 'WebSocket' : '폴링'}으로 전환되었습니다`);
  } catch (error) {
    toast.error('통신 방식 전환에 실패했습니다');
  }
};
```

## 4. 성능 비교

### 지연 시간
| 통신 방식 | 평균 지연 | 최대 지연 | 실시간성 |
|-----------|-----------|-----------|----------|
| WebSocket | < 50ms    | < 100ms   | 우수     |
| Polling   | 1-5초     | 10초      | 보통     |

### 네트워크 사용량
| 통신 방식 | 연결 오버헤드 | 메시지 오버헤드 | 총 사용량 |
|-----------|---------------|-----------------|-----------|
| WebSocket | 낮음          | 매우 낮음       | 효율적    |
| Polling   | 높음          | 높음            | 비효율적  |

### 배터리 소모
- **WebSocket**: 낮은 CPU 사용량, 효율적
- **Polling**: 지속적인 HTTP 요청으로 높은 소모

## 5. 사용 가이드

### 권장 사용 환경

#### WebSocket 권장
- 🏢 일반적인 개발 환경
- 🏠 홈 네트워크
- ⚡ 실시간성이 중요한 경우
- 📱 배터리 효율성이 중요한 경우

#### Polling 권장
- 🏛️ 기업 환경 (프록시/방화벽)
- 🌐 제한적인 네트워크 환경
- 🔧 디버깅 및 문제 해결 시
- 📶 불안정한 네트워크 연결

### 설정 가이드

#### CommunicationSettings 컴포넌트
```tsx
<CommunicationSettings>
  <MethodSelector
    current={communicationType}
    onChange={switchCommunicationType}
  />
  <PollingIntervalSlider
    value={pollingInterval}
    onChange={setPollingInterval}
    min={500}
    max={10000}
  />
  <ConnectionStatus
    connected={connected}
    type={communicationType}
  />
</CommunicationSettings>
```

### 문제 해결

#### WebSocket 연결 실패
1. **포트 확인**: 3030 포트가 열려있는지 확인
2. **방화벽 설정**: localhost 통신 허용 확인
3. **프록시 설정**: WebSocket 트래픽 허용 확인
4. **대안 사용**: 폴링 방식으로 전환

#### 폴링 성능 문제
1. **간격 조정**: 폴링 간격을 늘려서 서버 부하 감소
2. **필터링**: 필요한 이벤트만 조회하도록 필터 설정
3. **캐싱**: 브라우저 캐싱 활용
4. **배치 처리**: 여러 이벤트를 한 번에 처리

## 6. 모니터링 및 진단

### 연결 상태 모니터링
```typescript
// 실시간 연결 상태 표시
const ConnectionIndicator = () => (
  <div className="flex items-center space-x-2">
    <div className={`w-2 h-2 rounded-full ${
      connected ? 'bg-green-500' : 'bg-red-500'
    }`} />
    <span>{communicationType === 'websocket' ? 'WebSocket' : 'Polling'}</span>
    <span>{connected ? 'Connected' : 'Disconnected'}</span>
  </div>
);
```

### 성능 메트릭
```typescript
// 통신 성능 추적
interface CommunicationMetrics {
  messagesSent: number;
  messagesReceived: number;
  averageLatency: number;
  connectionUptime: number;
  errorCount: number;
  lastError?: string;
}
```

### 디버그 로그
```typescript
// 개발 모드에서 상세 로그
if (process.env.NODE_ENV === 'development') {
  console.log(`${communicationType} message:`, message);
  console.log('Connection state:', { connected, retryCount });
  console.log('Performance:', metrics);
}
```

---

이 통신 시스템은 사용자의 다양한 네트워크 환경과 요구사항에 맞춰 최적의 실시간 경험을 제공하도록 설계되었습니다.