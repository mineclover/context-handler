/**
 * CommunicationSettings - 단순화된 통신 설정 컴포넌트
 */

import React from 'react';
import { useCommunication, useCommunicationInfo, CommunicationType } from '../hooks/useCommunication';

interface CommunicationSettingsProps {
  projectId?: string;
}

export const CommunicationSettings: React.FC<CommunicationSettingsProps> = ({ projectId }) => {
  const {
    connected,
    connecting,
    error,
    communicationType,
    switchCommunicationType,
    connect,
    disconnect,
    subscribe,
    unsubscribe,
    isSubscribed,
    subscriptions,
    liveEvents,
    eventCount
  } = useCommunication({
    projectId,
    autoConnect: false
  });

  const { communicationInfo } = useCommunicationInfo();

  const handleSwitchType = async (newType: CommunicationType) => {
    await switchCommunicationType(newType);
  };

  const handleConnect = () => connect();
  const handleDisconnect = () => disconnect();

  const handleSubscribe = () => {
    if (projectId) subscribe(projectId);
  };

  const handleUnsubscribe = () => {
    if (projectId) unsubscribe(projectId);
  };

  return (
    <div className="max-w-4xl mx-auto p-6 bg-gray-50 dark:bg-gray-900 text-gray-900 dark:text-white min-h-screen transition-colors">
      <h2 className="text-3xl font-bold mb-6 text-gray-900 dark:text-white">통신 설정</h2>

      {/* 현재 상태 */}
      <div className="mb-8 p-6 border border-gray-200 dark:border-gray-700 rounded-lg bg-white dark:bg-gray-800 transition-all">
        <h3 className="text-xl font-semibold mb-4 text-gray-900 dark:text-white">연결 상태</h3>
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 text-sm">
          <div className="p-3 bg-gray-50 dark:bg-gray-700 rounded border border-gray-200 dark:border-gray-600 transition-all">
            <div className="font-medium text-gray-700 dark:text-gray-300">통신 방식</div>
            <div className="text-lg font-bold text-blue-600 transition-colors">
              {communicationInfo[communicationType].name}
            </div>
          </div>
          <div className="p-3 bg-gray-50 dark:bg-gray-700 rounded border border-gray-200 dark:border-gray-600 transition-all">
            <div className="font-medium text-gray-700 dark:text-gray-300">연결 상태</div>
            <div className={`text-lg font-bold transition-colors ${
              connected ? 'text-green-600' : connecting ? 'text-yellow-600' : 'text-red-600'
            }`}>
              {connected ? '연결됨' : connecting ? '연결 중' : '연결 안됨'}
            </div>
          </div>
          <div className="p-3 bg-gray-50 dark:bg-gray-700 rounded border border-gray-200 dark:border-gray-600 transition-all">
            <div className="font-medium text-gray-700 dark:text-gray-300">구독 상태</div>
            <div className="text-lg font-bold text-blue-600 transition-colors">
              {subscriptions.length > 0 ? `${subscriptions.length}개 구독` : '구독 없음'}
            </div>
          </div>
          <div className="p-3 bg-gray-50 dark:bg-gray-700 rounded border border-gray-200 dark:border-gray-600 transition-all">
            <div className="font-medium text-gray-700 dark:text-gray-300">받은 이벤트</div>
            <div className="text-lg font-bold text-green-600 transition-colors">
              {eventCount}개
            </div>
          </div>
        </div>

        {error && (
          <div className="mt-4 p-3 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded text-red-700 dark:text-red-400 transition-all">
            <strong>오류:</strong> {error}
          </div>
        )}
      </div>

      {/* 통신 방식 선택 */}
      <div className="mb-8 p-6 border border-gray-200 dark:border-gray-700 rounded-lg bg-white dark:bg-gray-800 transition-all">
        <h3 className="text-xl font-semibold mb-4 text-gray-900 dark:text-white">통신 방식 선택</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {(Object.keys(communicationInfo) as CommunicationType[]).map((type) => {
            const info = communicationInfo[type];
            const isActive = communicationType === type;

            return (
              <div key={type} className={`p-4 border rounded-lg transition-all duration-200 ${
                isActive ? 'border-blue-500 bg-blue-50 dark:bg-blue-900/20 dark:border-blue-400' : 'border-gray-200 dark:border-gray-600 bg-white dark:bg-gray-700'
              }`}>
                <div className="flex justify-between items-start mb-3">
                  <h4 className="text-lg font-medium text-gray-900 dark:text-white">{info.name}</h4>
                  {isActive && (
                    <span className="px-2 py-1 text-xs bg-blue-100 dark:bg-blue-900/30 text-blue-800 dark:text-blue-400 rounded transition-colors">
                      현재
                    </span>
                  )}
                </div>

                <p className="text-sm text-gray-600 dark:text-gray-300 mb-3">{info.description}</p>

                <div className="mb-3">
                  <div className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">장점:</div>
                  <ul className="text-xs text-gray-600 dark:text-gray-400 space-y-1">
                    {info.pros.map((pro, index) => (
                      <li key={index} className="flex items-center">
                        <span className="text-green-500 mr-1">✓</span>
                        {pro}
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="mb-4">
                  <div className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">단점:</div>
                  <ul className="text-xs text-gray-600 dark:text-gray-400 space-y-1">
                    {info.cons.map((con, index) => (
                      <li key={index} className="flex items-center">
                        <span className="text-red-500 mr-1">×</span>
                        {con}
                      </li>
                    ))}
                  </ul>
                </div>

                <button
                  onClick={() => handleSwitchType(type)}
                  disabled={isActive}
                  className={`w-full py-2 px-4 rounded font-medium transition-all ${
                    isActive
                      ? 'bg-blue-500 text-white cursor-default'
                      : 'bg-gray-200 dark:bg-gray-600 text-gray-700 dark:text-gray-300 hover:bg-gray-300 dark:hover:bg-gray-500'
                  } disabled:opacity-50`}
                >
                  {isActive ? '현재 사용 중' : '이 방식으로 전환'}
                </button>
              </div>
            );
          })}
        </div>
      </div>

      {/* 연결 제어 */}
      <div className="mb-8 p-6 border border-gray-200 dark:border-gray-700 rounded-lg bg-white dark:bg-gray-800 transition-all">
        <h3 className="text-xl font-semibold mb-4 text-gray-900 dark:text-white">연결 제어</h3>
        <div className="flex flex-wrap gap-3 mb-4">
          <button
            onClick={handleConnect}
            disabled={connected || connecting}
            className="px-4 py-2 bg-green-500 text-white rounded hover:bg-green-600 disabled:opacity-50 transition-colors"
          >
            연결
          </button>
          <button
            onClick={handleDisconnect}
            disabled={!connected}
            className="px-4 py-2 bg-red-500 text-white rounded hover:bg-red-600 disabled:opacity-50 transition-colors"
          >
            연결 해제
          </button>
          {projectId && (
            <>
              <button
                onClick={handleSubscribe}
                disabled={!connected || isSubscribed(projectId)}
                className="px-4 py-2 bg-blue-500 text-white rounded hover:bg-blue-600 disabled:opacity-50 transition-colors"
              >
                프로젝트 구독
              </button>
              <button
                onClick={handleUnsubscribe}
                disabled={!connected || !isSubscribed(projectId)}
                className="px-4 py-2 bg-orange-500 text-white rounded hover:bg-orange-600 disabled:opacity-50 transition-colors"
              >
                구독 해제
              </button>
            </>
          )}
        </div>

        {projectId && (
          <div className="text-sm text-gray-600 dark:text-gray-400">
            현재 프로젝트: <span className="font-medium text-blue-600">{projectId}</span>
          </div>
        )}
      </div>

      {/* 최근 이벤트 */}
      <div className="p-6 border border-gray-200 dark:border-gray-700 rounded-lg bg-white dark:bg-gray-800 transition-all">
        <h3 className="text-xl font-semibold mb-4 text-gray-900 dark:text-white">최근 이벤트</h3>

        {liveEvents.length === 0 ? (
          <div className="text-center py-8 text-gray-500 dark:text-gray-400">
            아직 받은 이벤트가 없습니다
          </div>
        ) : (
          <div className="space-y-2 max-h-60 overflow-y-auto">
            {liveEvents.slice(0, 5).map((event) => (
              <div key={event.id} className="p-3 bg-gray-50 dark:bg-gray-700 border border-gray-200 dark:border-gray-600 rounded shadow-sm transition-all">
                <div className="flex justify-between items-start">
                  <div className="font-mono text-sm text-gray-800 dark:text-gray-200">
                    {event.hookName} - {event.type}
                  </div>
                  <div className="text-xs text-gray-500 dark:text-gray-400">
                    {new Date(event.timestamp).toLocaleTimeString()}
                  </div>
                </div>
                <div className="text-xs text-gray-600 dark:text-gray-400 mt-1">
                  Success: {event.success ? '✅' : '❌'} |
                  Duration: {event.duration}ms |
                  Project: {event.projectId}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};