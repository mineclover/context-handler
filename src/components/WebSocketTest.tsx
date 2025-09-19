import React, { useState } from 'react';
import { useRealTimeEventsWebSocket } from '../hooks/useRealTimeEventsWebSocket';

export function WebSocketTest() {
  const [message, setMessage] = useState('');

  const {
    connected,
    connecting,
    error,
    liveEvents,
    eventCount,
    connect,
    disconnect,
    subscribe,
    unsubscribe,
    clearLiveData,
    subscriptions,
    isSubscribed
  } = useRealTimeEventsWebSocket({
    projectId: 'test-project',
    wsUrl: 'ws://localhost:3030/api/ws/events'
  });

  const handleConnect = () => {
    console.log('명시적 연결 시도');
    connect();
  };

  const handleDisconnect = () => {
    console.log('명시적 연결 해제');
    disconnect();
  };

  const handleSubscribe = () => {
    console.log('test-project 구독');
    subscribe('test-project');
  };

  const handleUnsubscribe = () => {
    console.log('test-project 구독 해제');
    unsubscribe('test-project');
  };

  const handleSendTestEvent = () => {
    // 테스트용 이벤트 생성 (실제로는 서버에서 받게 됨)
    const testMessage = {
      type: 'event',
      payload: {
        id: `test-${Date.now()}`,
        timestamp: Date.now(),
        type: 'test',
        hookName: 'test-hook',
        projectId: 'test-project',
        sessionId: 'test-session',
        duration: 100,
        success: true,
        payload: { message: 'Test event from useRef WebSocket' },
        metadata: {}
      }
    };

    setMessage(JSON.stringify(testMessage));
  };

  return (
    <div className="p-4 max-w-2xl mx-auto bg-white text-gray-900 min-h-screen">
      <h2 className="text-2xl font-bold mb-4 text-gray-800">WebSocket 연결 테스트 (useRef 패턴)</h2>

      {/* 연결 상태 */}
      <div className="mb-4 p-3 border border-gray-300 rounded bg-gray-50">
        <h3 className="font-semibold mb-2 text-gray-800">연결 상태</h3>
        <div className="space-y-1 text-sm text-gray-700">
          <div>연결됨: <span className={connected ? 'text-green-600 font-medium' : 'text-red-600 font-medium'}>{connected ? '예' : '아니오'}</span></div>
          <div>연결 중: <span className={connecting ? 'text-yellow-600 font-medium' : 'text-gray-600'}>{connecting ? '예' : '아니오'}</span></div>
          <div>오류: <span className="text-red-600 font-medium">{error || '없음'}</span></div>
        </div>
      </div>

      {/* 연결 제어 */}
      <div className="mb-4 p-3 border border-gray-300 rounded bg-gray-50">
        <h3 className="font-semibold mb-2 text-gray-800">연결 제어 (명시적 useRef 패턴)</h3>
        <div className="space-x-2">
          <button
            onClick={handleConnect}
            disabled={connected || connecting}
            className="px-3 py-1 bg-blue-500 text-white rounded disabled:opacity-50"
          >
            연결
          </button>
          <button
            onClick={handleDisconnect}
            disabled={!connected}
            className="px-3 py-1 bg-red-500 text-white rounded disabled:opacity-50"
          >
            연결 해제
          </button>
        </div>
      </div>

      {/* 구독 제어 */}
      <div className="mb-4 p-3 border border-gray-300 rounded bg-gray-50">
        <h3 className="font-semibold mb-2 text-gray-800">구독 제어</h3>
        <div className="space-x-2 mb-2">
          <button
            onClick={handleSubscribe}
            disabled={!connected || isSubscribed('test-project')}
            className="px-3 py-1 bg-green-500 text-white rounded disabled:opacity-50 font-medium"
          >
            test-project 구독
          </button>
          <button
            onClick={handleUnsubscribe}
            disabled={!connected || !isSubscribed('test-project')}
            className="px-3 py-1 bg-orange-500 text-white rounded disabled:opacity-50 font-medium"
          >
            test-project 구독 해제
          </button>
          <button
            onClick={clearLiveData}
            className="px-3 py-1 bg-gray-600 text-white rounded font-medium"
          >
            데이터 초기화
          </button>
        </div>
        <div className="text-sm text-gray-700">
          구독 중인 프로젝트: <span className="font-medium text-blue-600">{subscriptions.join(', ') || '없음'}</span>
        </div>
      </div>

      {/* 이벤트 통계 */}
      <div className="mb-4 p-3 border border-gray-300 rounded bg-gray-50">
        <h3 className="font-semibold mb-2 text-gray-800">실시간 이벤트</h3>
        <div className="space-y-1 text-sm text-gray-700">
          <div>총 이벤트 수: <span className="font-medium text-blue-600">{eventCount}</span></div>
          <div>라이브 이벤트 수: <span className="font-medium text-blue-600">{liveEvents.length}</span></div>
        </div>
        <button
          onClick={handleSendTestEvent}
          className="mt-2 px-3 py-1 bg-purple-500 text-white rounded font-medium"
        >
          테스트 이벤트 생성
        </button>
      </div>

      {/* 최근 이벤트 목록 */}
      <div className="mb-4 p-3 border border-gray-300 rounded bg-gray-50">
        <h3 className="font-semibold mb-2 text-gray-800">최근 이벤트 (최대 5개)</h3>
        <div className="space-y-2 text-xs">
          {liveEvents.slice(0, 5).map((event, index) => (
            <div key={event.id} className="p-2 bg-white border border-gray-200 rounded shadow-sm">
              <div className="font-mono text-gray-800">
                {event.hookName} - {event.type} - {new Date(event.timestamp).toLocaleTimeString()}
              </div>
              <div className="text-gray-600">
                Success: {event.success ? '✅' : '❌'} | Duration: {event.duration}ms
              </div>
            </div>
          ))}
          {liveEvents.length === 0 && (
            <div className="text-gray-500 text-center p-4">아직 받은 이벤트가 없습니다</div>
          )}
        </div>
      </div>

      {/* 디버그 정보 */}
      <div className="p-3 border border-gray-300 rounded bg-blue-50">
        <h3 className="font-semibold mb-2 text-gray-800">디버그 정보</h3>
        <div className="text-xs text-gray-700 space-y-1">
          <div>• useRef 패턴 사용: WebSocket 객체가 리렌더링 시에도 유지됨</div>
          <div>• useEffect 사용 안함: 명시적 connect/disconnect 호출</div>
          <div>• 현재 메시지: <span className="font-mono text-blue-600">{message || '없음'}</span></div>
        </div>
      </div>
    </div>
  );
}