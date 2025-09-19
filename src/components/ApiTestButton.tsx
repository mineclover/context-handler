/**
 * ApiTestButton - Component for testing API connectivity and generating test events
 * Allows users to ping the API server and create test log entries
 */

import React, { useState } from 'react';
import ApiService from '../services/ApiService';

interface TestResult {
  success: boolean;
  message: string;
  timestamp: number;
  duration: number;
}

interface ApiTestButtonProps {
  projectId?: string;
}

export const ApiTestButton: React.FC<ApiTestButtonProps> = ({ projectId }) => {
  const [isLoading, setIsLoading] = useState(false);
  const [lastResult, setLastResult] = useState<TestResult | null>(null);

  const handlePingTest = async () => {
    setIsLoading(true);
    const startTime = Date.now();

    try {
      // Test health endpoint first
      const healthResponse = await ApiService.checkHealth();
      const duration = Date.now() - startTime;

      console.log('API Health Check:', healthResponse);

      setLastResult({
        success: true,
        message: `Health check successful - Server version: ${healthResponse.version}`,
        timestamp: Date.now(),
        duration
      });

    } catch (error) {
      const duration = Date.now() - startTime;
      const errorMessage = error instanceof Error ? error.message : 'Health check failed';

      console.error('API Health Check Failed:', error);

      setLastResult({
        success: false,
        message: errorMessage,
        timestamp: Date.now(),
        duration
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleCreateTestEvent = async () => {
    setIsLoading(true);
    const startTime = Date.now();

    try {
      // Create a test event
      const testEvent = {
        type: 'start' as const,
        hookName: 'ping-test',
        projectId: projectId || '00000000-0000-0000-0000-000000000001',
        sessionId: '00000000-0000-0000-0000-000000000002',
        payload: {
          testType: 'manual-ping',
          timestamp: new Date().toISOString(),
          userAgent: navigator.userAgent,
          random: Math.random()
        },
        metadata: {
          version: '1.0.0',
          environment: 'development',
          tags: ['test', 'ping']
        }
      };

      const response = await ApiService.createHookEvent(testEvent);
      const duration = Date.now() - startTime;

      console.log('Test Event Created:', response);

      setLastResult({
        success: true,
        message: `Test event created successfully - ID: ${response.id}`,
        timestamp: Date.now(),
        duration
      });

      // Create a completion event 1 second later
      setTimeout(async () => {
        try {
          const completeEvent = {
            type: 'complete' as const,
            hookName: 'ping-test',
            projectId: projectId || '00000000-0000-0000-0000-000000000001',
            sessionId: '00000000-0000-0000-0000-000000000002',
            duration: duration,
            success: true,
            payload: {
              testType: 'manual-ping-complete',
              originalEventId: response.id,
              processingTime: duration
            }
          };

          const completeResponse = await ApiService.createHookEvent(completeEvent);
          console.log('Test Complete Event Created:', completeResponse);
        } catch (completeError) {
          console.error('Failed to create completion event:', completeError);
        }
      }, 1000);

    } catch (error) {
      const duration = Date.now() - startTime;
      const errorMessage = error instanceof Error ? error.message : 'Event creation failed';

      console.error('Test Event Creation Failed:', error);

      setLastResult({
        success: false,
        message: errorMessage,
        timestamp: Date.now(),
        duration
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="bg-surface dark:bg-dark-surface rounded-lg shadow-sm border border-border dark:border-dark-border p-4">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-lg font-semibold text-text-primary dark:text-dark-text-primary">
          API 테스트
        </h3>
        <div className="flex space-x-2">
          <button
            onClick={handlePingTest}
            disabled={isLoading}
            className="px-3 py-2 text-sm bg-blue-600 text-white rounded hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed flex items-center space-x-2"
          >
            {isLoading ? (
              <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
            ) : (
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            )}
            <span>Health Check</span>
          </button>

          <button
            onClick={handleCreateTestEvent}
            disabled={isLoading}
            className="px-3 py-2 text-sm bg-green-600 text-white rounded hover:bg-green-700 disabled:opacity-50 disabled:cursor-not-allowed flex items-center space-x-2"
          >
            {isLoading ? (
              <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
            ) : (
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
              </svg>
            )}
            <span>테스트 이벤트</span>
          </button>
        </div>
      </div>

      {lastResult && (
        <div className={`p-3 rounded border ${
          lastResult.success
            ? 'bg-success-50 border-success-200 text-success-800'
            : 'bg-error-50 border-error-200 text-error-800'
        }`}>
          <div className="flex items-start justify-between">
            <div className="flex-1">
              <div className="flex items-center space-x-2 mb-1">
                {lastResult.success ? (
                  <svg className="w-4 h-4 text-success-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                  </svg>
                ) : (
                  <svg className="w-4 h-4 text-error-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                )}
                <span className="font-medium text-sm">
                  {lastResult.success ? '성공' : '실패'}
                </span>
                <span className="text-xs opacity-75">
                  ({lastResult.duration}ms)
                </span>
              </div>
              <p className="text-sm">{lastResult.message}</p>
              <p className="text-xs opacity-75 mt-1">
                {new Date(lastResult.timestamp).toLocaleTimeString()}
              </p>
            </div>
          </div>
        </div>
      )}

      <div className="mt-4 text-xs text-text-muted dark:text-dark-text-muted">
        <p>• Health Check: API 서버 상태 확인</p>
        <p>• 테스트 이벤트: 샘플 이벤트 생성 및 로그 확인</p>
        <p className="mt-2 font-medium">브라우저 개발자 도구(F12) → Console 탭에서 상세 로그를 확인하세요</p>
      </div>
    </div>
  );
};

export default ApiTestButton;