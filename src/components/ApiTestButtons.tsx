/**
 * ApiTestButtons - API 테스트를 위한 다양한 샘플 데이터 전송 버튼들
 */

import React, { useState } from 'react';

interface ApiTestButtonsProps {
  projectId?: string;
}

export const ApiTestButtons: React.FC<ApiTestButtonsProps> = ({ projectId = 'test-project' }) => {
  const [loading, setLoading] = useState<string | null>(null);
  const [lastResponse, setLastResponse] = useState<string | null>(null);

  const sendApiRequest = async (endpoint: string, data: any, buttonId: string) => {
    setLoading(buttonId);
    setLastResponse(null);

    try {
      const response = await fetch(`http://localhost:3030/api/${endpoint}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(data),
      });

      const result = await response.text();
      setLastResponse(`✅ ${endpoint}: ${response.status} - ${result}`);
    } catch (error) {
      setLastResponse(`❌ ${endpoint}: ${error instanceof Error ? error.message : 'Unknown error'}`);
    } finally {
      setLoading(null);
    }
  };

  // 테스트 데이터들
  const testCases = [
    {
      id: 'pre-tool-use',
      name: 'PreToolUse 이벤트',
      endpoint: 'hooks/events',
      data: {
        id: `test-${Date.now()}-1`,
        timestamp: Date.now(),
        type: 'PreToolUse',
        hookName: 'pre-tool-use-hook',
        projectId,
        sessionId: `session-${Date.now()}`,
        success: true,
        duration: 45,
        payload: {
          toolName: 'Read',
          filePath: '/src/components/Dashboard.tsx',
          purpose: 'Reading file for analysis'
        },
        metadata: {
          userId: 'test-user',
          environment: 'development'
        }
      }
    },
    {
      id: 'post-tool-use',
      name: 'PostToolUse 이벤트',
      endpoint: 'hooks/events',
      data: {
        id: `test-${Date.now()}-2`,
        timestamp: Date.now(),
        type: 'PostToolUse',
        hookName: 'post-tool-use-hook',
        projectId,
        sessionId: `session-${Date.now()}`,
        success: true,
        duration: 120,
        payload: {
          toolName: 'Edit',
          filePath: '/src/components/Dashboard.tsx',
          changes: 15,
          linesModified: 8
        },
        metadata: {
          userId: 'test-user',
          environment: 'development'
        }
      }
    },
    {
      id: 'user-prompt-submit',
      name: 'UserPromptSubmit 이벤트',
      endpoint: 'hooks/events',
      data: {
        id: `test-${Date.now()}-3`,
        timestamp: Date.now(),
        type: 'UserPromptSubmit',
        hookName: 'user-prompt-submit-hook',
        projectId,
        sessionId: `session-${Date.now()}`,
        success: true,
        duration: 25,
        payload: {
          promptLength: 156,
          command: 'API 테스트 버튼들 만들어줘',
          hasAttachments: false
        },
        metadata: {
          userId: 'test-user',
          environment: 'development'
        }
      }
    },
    {
      id: 'session-start',
      name: 'SessionStart 이벤트',
      endpoint: 'hooks/sessions',
      data: {
        id: `session-${Date.now()}`,
        projectId,
        startTime: Date.now(),
        status: 'active',
        metadata: {
          userId: 'test-user',
          environment: 'development',
          claudeVersion: '3.5-sonnet'
        }
      }
    },
    {
      id: 'notification',
      name: 'Notification 이벤트',
      endpoint: 'hooks/events',
      data: {
        id: `test-${Date.now()}-4`,
        timestamp: Date.now(),
        type: 'Notification',
        hookName: 'notification-hook',
        projectId,
        sessionId: `session-${Date.now()}`,
        success: true,
        duration: 15,
        payload: {
          level: 'info',
          message: '테스트 알림입니다',
          category: 'system'
        },
        metadata: {
          userId: 'test-user',
          environment: 'development'
        }
      }
    },
    {
      id: 'error-event',
      name: 'Error 이벤트',
      endpoint: 'hooks/events',
      data: {
        id: `test-${Date.now()}-5`,
        timestamp: Date.now(),
        type: 'PostToolUse',
        hookName: 'failed-operation-hook',
        projectId,
        sessionId: `session-${Date.now()}`,
        success: false,
        duration: 200,
        payload: {
          toolName: 'Bash',
          command: 'invalid-command',
          error: 'Command not found',
          exitCode: 127
        },
        metadata: {
          userId: 'test-user',
          environment: 'development'
        }
      }
    }
  ];

  return (
    <div className="space-y-6">
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6 border border-gray-200 dark:border-gray-700">
        <h3 className="text-lg font-semibold mb-4 text-gray-900 dark:text-white">API 테스트 버튼들</h3>
        <p className="text-sm text-gray-600 dark:text-gray-400 mb-4">
          다양한 Claude Code Hooks 이벤트를 시뮬레이션해보세요.
        </p>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {testCases.map((testCase) => (
            <button
              key={testCase.id}
              onClick={() => sendApiRequest(testCase.endpoint, testCase.data, testCase.id)}
              disabled={loading === testCase.id}
              className={`p-3 text-left rounded-lg border transition-all duration-200 ${
                loading === testCase.id
                  ? 'bg-blue-50 dark:bg-blue-900/20 border-blue-300 dark:border-blue-600 cursor-not-allowed'
                  : 'bg-gray-50 dark:bg-gray-700 border-gray-200 dark:border-gray-600 hover:bg-gray-100 dark:hover:bg-gray-600 hover:border-gray-300 dark:hover:border-gray-500'
              }`}
            >
              <div className="flex items-center justify-between">
                <div>
                  <div className="font-medium text-gray-900 dark:text-white text-sm">
                    {testCase.name}
                  </div>
                  <div className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                    POST /api/{testCase.endpoint}
                  </div>
                </div>
                {loading === testCase.id ? (
                  <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-blue-600"></div>
                ) : (
                  <div className="text-blue-600 text-xs">전송</div>
                )}
              </div>
            </button>
          ))}
        </div>

        {/* 추가 테스트 옵션들 */}
        <div className="mt-6 pt-4 border-t border-gray-200 dark:border-gray-700">
          <h4 className="text-md font-medium mb-3 text-gray-900 dark:text-white">빠른 테스트</h4>
          <div className="flex flex-wrap gap-2">
            <button
              onClick={() => {
                // 연속으로 여러 이벤트 전송
                const events = ['pre-tool-use', 'post-tool-use', 'notification'];
                events.forEach((id, index) => {
                  setTimeout(() => {
                    const testCase = testCases.find(tc => tc.id === id);
                    if (testCase) {
                      sendApiRequest(testCase.endpoint, testCase.data, `batch-${index}`);
                    }
                  }, index * 1000);
                });
              }}
              className="px-3 py-2 text-sm bg-green-600 text-white rounded hover:bg-green-700 transition-colors"
            >
              연속 이벤트 전송
            </button>
            <button
              onClick={() => {
                // 10개의 랜덤 이벤트 생성
                for (let i = 0; i < 10; i++) {
                  setTimeout(() => {
                    const randomCase = testCases[Math.floor(Math.random() * testCases.length)];
                    const data = {
                      ...randomCase.data,
                      id: `random-${Date.now()}-${i}`,
                      timestamp: Date.now(),
                      sessionId: `session-${Date.now()}`
                    };
                    sendApiRequest(randomCase.endpoint, data, `random-${i}`);
                  }, i * 500);
                }
              }}
              className="px-3 py-2 text-sm bg-purple-600 text-white rounded hover:bg-purple-700 transition-colors"
            >
              랜덤 이벤트 10개
            </button>
            <button
              onClick={() => {
                setLastResponse(null);
              }}
              className="px-3 py-2 text-sm bg-gray-600 text-white rounded hover:bg-gray-700 transition-colors"
            >
              응답 초기화
            </button>
          </div>
        </div>

        {/* 응답 결과 표시 */}
        {lastResponse && (
          <div className="mt-4 p-3 bg-gray-100 dark:bg-gray-700 rounded border border-gray-200 dark:border-gray-600">
            <div className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">마지막 응답:</div>
            <div className="text-xs font-mono text-gray-900 dark:text-white">
              {lastResponse}
            </div>
          </div>
        )}

        {/* 현재 프로젝트 ID 표시 */}
        <div className="mt-4 text-xs text-gray-500 dark:text-gray-400">
          현재 프로젝트 ID: <span className="font-mono text-blue-600">{projectId}</span>
        </div>
      </div>
    </div>
  );
};