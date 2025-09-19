/**
 * ApiGuide - API 사용법 안내 컴포넌트
 */

import React, { useState } from 'react';

export const ApiGuide: React.FC = () => {
  const [activeSection, setActiveSection] = useState<'overview' | 'endpoints' | 'examples' | 'hooks'>('overview');

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
  };

  return (
    <div className="max-w-6xl mx-auto p-6 bg-gray-50 dark:bg-gray-900 text-gray-900 dark:text-white min-h-screen transition-colors">
      <h2 className="text-3xl font-bold mb-6 text-gray-900 dark:text-white">API 사용 안내</h2>

      {/* 탭 네비게이션 */}
      <div className="border-b border-gray-200 dark:border-gray-700 mb-8">
        <nav className="flex space-x-8">
          {[
            { id: 'overview', label: '개요' },
            { id: 'endpoints', label: 'API 엔드포인트' },
            { id: 'examples', label: '사용 예제' },
            { id: 'hooks', label: 'Claude Code Hooks' }
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveSection(tab.id as any)}
              className={`py-4 px-1 border-b-2 font-medium text-sm transition-colors ${
                activeSection === tab.id
                  ? 'border-blue-600 text-blue-600'
                  : 'border-transparent text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-300 hover:border-gray-300 dark:hover:border-gray-600'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </nav>
      </div>

      {/* 개요 섹션 */}
      {activeSection === 'overview' && (
        <div className="space-y-6">
          <div className="bg-white dark:bg-gray-800 p-6 rounded-lg border border-gray-200 dark:border-gray-700">
            <h3 className="text-xl font-semibold mb-4 text-gray-900 dark:text-white">Claude Code Hooks API 서버</h3>
            <div className="space-y-4 text-gray-600 dark:text-gray-300">
              <p>이 애플리케이션은 Claude Code의 Hook 이벤트를 수신하고 모니터링하는 데스크톱 앱입니다.</p>

              <div className="bg-blue-50 dark:bg-blue-900/20 p-4 rounded-lg border border-blue-200 dark:border-blue-800">
                <h4 className="font-semibold text-blue-800 dark:text-blue-400 mb-2">🔗 서버 정보</h4>
                <ul className="space-y-1 text-sm">
                  <li><strong>HTTP API:</strong> <code className="bg-gray-100 dark:bg-gray-700 px-2 py-1 rounded">http://127.0.0.1:3030</code></li>
                  <li><strong>WebSocket:</strong> <code className="bg-gray-100 dark:bg-gray-700 px-2 py-1 rounded">ws://127.0.0.1:3030/api/ws/events</code></li>
                  <li><strong>개발 서버:</strong> <code className="bg-gray-100 dark:bg-gray-700 px-2 py-1 rounded">http://localhost:1420</code></li>
                </ul>
              </div>

              <div className="bg-green-50 dark:bg-green-900/20 p-4 rounded-lg border border-green-200 dark:border-green-800">
                <h4 className="font-semibold text-green-800 dark:text-green-400 mb-2">📡 지원 통신 방식</h4>
                <ul className="space-y-1 text-sm">
                  <li><strong>WebSocket (권장):</strong> 실시간 이벤트 스트리밍</li>
                  <li><strong>REST API 폴링:</strong> 정기적 데이터 조회</li>
                </ul>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* API 엔드포인트 섹션 */}
      {activeSection === 'endpoints' && (
        <div className="space-y-6">
          <div className="bg-white dark:bg-gray-800 p-6 rounded-lg border border-gray-200 dark:border-gray-700">
            <h3 className="text-xl font-semibold mb-4 text-gray-900 dark:text-white">HTTP API 엔드포인트</h3>

            <div className="space-y-6">
              {/* Hook 이벤트 전송 */}
              <div className="border-l-4 border-blue-500 pl-4">
                <h4 className="font-semibold text-gray-900 dark:text-white mb-2">POST /api/hooks/event</h4>
                <p className="text-gray-600 dark:text-gray-300 mb-3">Claude Code Hook 이벤트를 전송합니다.</p>

                <div className="bg-gray-100 dark:bg-gray-700 p-4 rounded-lg">
                  <p className="text-sm font-medium mb-2">Request Body:</p>
                  <pre className="text-sm overflow-x-auto">
{`{
  "id": "event-123",
  "timestamp": 1640995200000,
  "type": "PreToolUse",
  "hookName": "user-prompt-submit",
  "projectId": "my-project",
  "sessionId": "session-456",
  "duration": 150,
  "success": true,
  "payload": {
    "toolName": "read_file",
    "args": { "path": "/example/file.ts" }
  },
  "metadata": {
    "source": "claude-code",
    "version": "1.0.0"
  }
}`}
                  </pre>
                </div>
              </div>

              {/* 이벤트 조회 */}
              <div className="border-l-4 border-green-500 pl-4">
                <h4 className="font-semibold text-gray-900 dark:text-white mb-2">GET /api/events</h4>
                <p className="text-gray-600 dark:text-gray-300 mb-3">저장된 이벤트 목록을 조회합니다.</p>

                <div className="bg-gray-100 dark:bg-gray-700 p-4 rounded-lg">
                  <p className="text-sm font-medium mb-2">Query Parameters:</p>
                  <pre className="text-sm">
{`?projectId=my-project&limit=50&offset=0&hookName=user-prompt-submit`}
                  </pre>
                </div>
              </div>

              {/* 세션 조회 */}
              <div className="border-l-4 border-purple-500 pl-4">
                <h4 className="font-semibold text-gray-900 dark:text-white mb-2">GET /api/sessions</h4>
                <p className="text-gray-600 dark:text-gray-300 mb-3">Hook 세션 정보를 조회합니다.</p>

                <div className="bg-gray-100 dark:bg-gray-700 p-4 rounded-lg">
                  <p className="text-sm font-medium mb-2">Query Parameters:</p>
                  <pre className="text-sm">
{`?projectId=my-project&active=true`}
                  </pre>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 사용 예제 섹션 */}
      {activeSection === 'examples' && (
        <div className="space-y-6">
          <div className="bg-white dark:bg-gray-800 p-6 rounded-lg border border-gray-200 dark:border-gray-700">
            <h3 className="text-xl font-semibold mb-4 text-gray-900 dark:text-white">코드 예제</h3>

            <div className="space-y-6">
              {/* JavaScript/Node.js 예제 */}
              <div>
                <h4 className="font-semibold text-gray-900 dark:text-white mb-3">JavaScript/Node.js</h4>
                <div className="relative">
                  <button
                    onClick={() => copyToClipboard(`const sendHookEvent = async (eventData) => {
  try {
    const response = await fetch('http://127.0.0.1:3030/api/hooks/event', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        id: \`event-\${Date.now()}\`,
        timestamp: Date.now(),
        type: 'PreToolUse',
        hookName: 'user-prompt-submit',
        projectId: 'my-project',
        sessionId: 'current-session',
        duration: 150,
        success: true,
        payload: eventData,
        metadata: {
          source: 'claude-code',
          version: '1.0.0'
        }
      })
    });

    if (response.ok) {
      console.log('Hook event sent successfully');
    }
  } catch (error) {
    console.error('Failed to send hook event:', error);
  }
};

// 사용 예제
sendHookEvent({
  toolName: 'read_file',
  args: { path: '/example/file.ts' }
});`)}
                    className="absolute top-2 right-2 px-2 py-1 bg-blue-500 text-white text-xs rounded hover:bg-blue-600 transition-colors"
                  >
                    복사
                  </button>
                  <pre className="bg-gray-100 dark:bg-gray-700 p-4 rounded-lg text-sm overflow-x-auto">
{`const sendHookEvent = async (eventData) => {
  try {
    const response = await fetch('http://127.0.0.1:3030/api/hooks/event', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        id: \`event-\${Date.now()}\`,
        timestamp: Date.now(),
        type: 'PreToolUse',
        hookName: 'user-prompt-submit',
        projectId: 'my-project',
        sessionId: 'current-session',
        duration: 150,
        success: true,
        payload: eventData,
        metadata: {
          source: 'claude-code',
          version: '1.0.0'
        }
      })
    });

    if (response.ok) {
      console.log('Hook event sent successfully');
    }
  } catch (error) {
    console.error('Failed to send hook event:', error);
  }
};

// 사용 예제
sendHookEvent({
  toolName: 'read_file',
  args: { path: '/example/file.ts' }
});`}
                  </pre>
                </div>
              </div>

              {/* Python 예제 */}
              <div>
                <h4 className="font-semibold text-gray-900 dark:text-white mb-3">Python</h4>
                <div className="relative">
                  <button
                    onClick={() => copyToClipboard(`import requests
import json
import time

def send_hook_event(event_data):
    url = 'http://127.0.0.1:3030/api/hooks/event'

    payload = {
        'id': f'event-{int(time.time() * 1000)}',
        'timestamp': int(time.time() * 1000),
        'type': 'PreToolUse',
        'hookName': 'user-prompt-submit',
        'projectId': 'my-project',
        'sessionId': 'current-session',
        'duration': 150,
        'success': True,
        'payload': event_data,
        'metadata': {
            'source': 'claude-code',
            'version': '1.0.0'
        }
    }

    try:
        response = requests.post(url, json=payload)
        if response.status_code == 200:
            print('Hook event sent successfully')
        else:
            print(f'Failed to send event: {response.status_code}')
    except Exception as e:
        print(f'Error sending hook event: {e}')

# 사용 예제
send_hook_event({
    'toolName': 'read_file',
    'args': {'path': '/example/file.ts'}
})`)}
                    className="absolute top-2 right-2 px-2 py-1 bg-blue-500 text-white text-xs rounded hover:bg-blue-600 transition-colors"
                  >
                    복사
                  </button>
                  <pre className="bg-gray-100 dark:bg-gray-700 p-4 rounded-lg text-sm overflow-x-auto">
{`import requests
import json
import time

def send_hook_event(event_data):
    url = 'http://127.0.0.1:3030/api/hooks/event'

    payload = {
        'id': f'event-{int(time.time() * 1000)}',
        'timestamp': int(time.time() * 1000),
        'type': 'PreToolUse',
        'hookName': 'user-prompt-submit',
        'projectId': 'my-project',
        'sessionId': 'current-session',
        'duration': 150,
        'success': True,
        'payload': event_data,
        'metadata': {
            'source': 'claude-code',
            'version': '1.0.0'
        }
    }

    try:
        response = requests.post(url, json=payload)
        if response.status_code == 200:
            print('Hook event sent successfully')
        else:
            print(f'Failed to send event: {response.status_code}')
    except Exception as e:
        print(f'Error sending hook event: {e}')

# 사용 예제
send_hook_event({
    'toolName': 'read_file',
    'args': {'path': '/example/file.ts'}
})`}
                  </pre>
                </div>
              </div>

              {/* curl 예제 */}
              <div>
                <h4 className="font-semibold text-gray-900 dark:text-white mb-3">curl 명령어</h4>
                <div className="relative">
                  <button
                    onClick={() => copyToClipboard(`curl -X POST http://127.0.0.1:3030/api/hooks/event \\
  -H "Content-Type: application/json" \\
  -d '{
    "id": "event-123",
    "timestamp": 1640995200000,
    "type": "PreToolUse",
    "hookName": "user-prompt-submit",
    "projectId": "my-project",
    "sessionId": "session-456",
    "duration": 150,
    "success": true,
    "payload": {
      "toolName": "read_file",
      "args": {"path": "/example/file.ts"}
    },
    "metadata": {
      "source": "claude-code",
      "version": "1.0.0"
    }
  }'`)}
                    className="absolute top-2 right-2 px-2 py-1 bg-blue-500 text-white text-xs rounded hover:bg-blue-600 transition-colors"
                  >
                    복사
                  </button>
                  <pre className="bg-gray-100 dark:bg-gray-700 p-4 rounded-lg text-sm overflow-x-auto">
{`curl -X POST http://127.0.0.1:3030/api/hooks/event \\
  -H "Content-Type: application/json" \\
  -d '{
    "id": "event-123",
    "timestamp": 1640995200000,
    "type": "PreToolUse",
    "hookName": "user-prompt-submit",
    "projectId": "my-project",
    "sessionId": "session-456",
    "duration": 150,
    "success": true,
    "payload": {
      "toolName": "read_file",
      "args": {"path": "/example/file.ts"}
    },
    "metadata": {
      "source": "claude-code",
      "version": "1.0.0"
    }
  }'`}
                  </pre>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Claude Code Hooks 섹션 */}
      {activeSection === 'hooks' && (
        <div className="space-y-6">
          <div className="bg-white dark:bg-gray-800 p-6 rounded-lg border border-gray-200 dark:border-gray-700">
            <h3 className="text-xl font-semibold mb-4 text-gray-900 dark:text-white">Claude Code Hooks 통합</h3>

            <div className="space-y-6">
              <div className="bg-amber-50 dark:bg-amber-900/20 p-4 rounded-lg border border-amber-200 dark:border-amber-800">
                <h4 className="font-semibold text-amber-800 dark:text-amber-400 mb-2">📋 지원되는 Hook 타입</h4>
                <ul className="space-y-2 text-sm">
                  <li><code className="bg-gray-100 dark:bg-gray-700 px-2 py-1 rounded">PreToolUse</code> - 도구 사용 전</li>
                  <li><code className="bg-gray-100 dark:bg-gray-700 px-2 py-1 rounded">PostToolUse</code> - 도구 사용 후</li>
                  <li><code className="bg-gray-100 dark:bg-gray-700 px-2 py-1 rounded">UserPromptSubmit</code> - 사용자 프롬프트 제출</li>
                  <li><code className="bg-gray-100 dark:bg-gray-700 px-2 py-1 rounded">Notification</code> - 알림</li>
                  <li><code className="bg-gray-100 dark:bg-gray-700 px-2 py-1 rounded">Stop</code> - 중지</li>
                  <li><code className="bg-gray-100 dark:bg-gray-700 px-2 py-1 rounded">SessionStart</code> - 세션 시작</li>
                  <li><code className="bg-gray-100 dark:bg-gray-700 px-2 py-1 rounded">SessionEnd</code> - 세션 종료</li>
                </ul>
              </div>

              <div className="bg-blue-50 dark:bg-blue-900/20 p-4 rounded-lg border border-blue-200 dark:border-blue-800">
                <h4 className="font-semibold text-blue-800 dark:text-blue-400 mb-2">🔧 Hook 설정 방법</h4>
                <ol className="space-y-2 text-sm list-decimal list-inside">
                  <li>Claude Code에서 <code className="bg-gray-100 dark:bg-gray-700 px-2 py-1 rounded">/hooks</code> 명령어 실행</li>
                  <li>Hook 스크립트 생성 및 설정</li>
                  <li>Hook 스크립트에서 이 애플리케이션의 API 호출</li>
                  <li>실시간으로 이벤트 모니터링</li>
                </ol>
              </div>

              <div className="bg-green-50 dark:bg-green-900/20 p-4 rounded-lg border border-green-200 dark:border-green-800">
                <h4 className="font-semibold text-green-800 dark:text-green-400 mb-2">💡 활용 사례</h4>
                <ul className="space-y-1 text-sm">
                  <li>• 코드 작성 과정 모니터링</li>
                  <li>• 도구 사용 패턴 분석</li>
                  <li>• 개발 워크플로우 최적화</li>
                  <li>• 성능 메트릭 수집</li>
                  <li>• 디버깅 및 문제 해결</li>
                </ul>
              </div>

              <div>
                <h4 className="font-semibold text-gray-900 dark:text-white mb-3">Hook 스크립트 예제</h4>
                <div className="relative">
                  <button
                    onClick={() => copyToClipboard(`#!/bin/bash
# Claude Code Hook Script

# Hook 이벤트 정보
HOOK_TYPE="$1"
HOOK_NAME="$2"
PROJECT_ID="$3"
SESSION_ID="$4"

# API 서버 정보
API_URL="http://127.0.0.1:3030/api/hooks/event"

# 이벤트 데이터 생성
EVENT_DATA=$(cat <<EOF
{
  "id": "$(uuidgen)",
  "timestamp": $(date +%s)000,
  "type": "$HOOK_TYPE",
  "hookName": "$HOOK_NAME",
  "projectId": "$PROJECT_ID",
  "sessionId": "$SESSION_ID",
  "duration": 0,
  "success": true,
  "payload": {
    "arguments": "$@"
  },
  "metadata": {
    "source": "claude-code-hook",
    "version": "1.0.0"
  }
}
EOF
)

# API 서버로 이벤트 전송
curl -X POST "$API_URL" \\
  -H "Content-Type: application/json" \\
  -d "$EVENT_DATA" \\
  --silent --show-error

echo "Hook event sent: $HOOK_TYPE"
`)}
                    className="absolute top-2 right-2 px-2 py-1 bg-blue-500 text-white text-xs rounded hover:bg-blue-600 transition-colors"
                  >
                    복사
                  </button>
                  <pre className="bg-gray-100 dark:bg-gray-700 p-4 rounded-lg text-sm overflow-x-auto">
{`#!/bin/bash
# Claude Code Hook Script

# Hook 이벤트 정보
HOOK_TYPE="$1"
HOOK_NAME="$2"
PROJECT_ID="$3"
SESSION_ID="$4"

# API 서버 정보
API_URL="http://127.0.0.1:3030/api/hooks/event"

# 이벤트 데이터 생성
EVENT_DATA=$(cat <<EOF
{
  "id": "$(uuidgen)",
  "timestamp": $(date +%s)000,
  "type": "$HOOK_TYPE",
  "hookName": "$HOOK_NAME",
  "projectId": "$PROJECT_ID",
  "sessionId": "$SESSION_ID",
  "duration": 0,
  "success": true,
  "payload": {
    "arguments": "$@"
  },
  "metadata": {
    "source": "claude-code-hook",
    "version": "1.0.0"
  }
}
EOF
)

# API 서버로 이벤트 전송
curl -X POST "$API_URL" \\
  -H "Content-Type: application/json" \\
  -d "$EVENT_DATA" \\
  --silent --show-error

echo "Hook event sent: $HOOK_TYPE"
`}
                  </pre>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};