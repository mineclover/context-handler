/**
 * CommunicationSettings - 통신 방식 설정 및 관리 컴포넌트
 */

import React, { useState } from 'react';
import { useCommunication, useCommunicationInfo } from '../hooks/useCommunication';
import { CommunicationType } from '../services/CommunicationService';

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

  const {
    communicationInfo,
    settings,
    updateSettings,
    resetSettings,
    recommendedType
  } = useCommunicationInfo();

  const [isChangingType, setIsChangingType] = useState(false);
  const [tempPollingInterval, setTempPollingInterval] = useState(settings.pollingInterval);

  const handleSwitchType = async (newType: CommunicationType) => {
    setIsChangingType(true);
    try {
      await switchCommunicationType(newType);
    } finally {
      setIsChangingType(false);
    }
  };

  const handleConnect = () => {
    connect();
  };

  const handleDisconnect = () => {
    disconnect();
  };

  const handleSubscribe = () => {
    if (projectId) {
      subscribe(projectId);
    }
  };

  const handleUnsubscribe = () => {
    if (projectId) {
      unsubscribe(projectId);
    }
  };

  const handleUpdatePollingInterval = () => {
    updateSettings({ pollingInterval: tempPollingInterval });
  };

  const handleToggleAutoConnect = () => {
    updateSettings({ autoConnect: !settings.autoConnect });
  };

  return (
    <div className="max-w-4xl mx-auto p-6 bg-white text-gray-900 min-h-screen">
      <h2 className="text-3xl font-bold mb-6 text-gray-800">통신 설정 관리</h2>

      {/* 현재 상태 카드 */}
      <div className="mb-8 p-6 border border-gray-300 rounded-lg bg-gray-50">
        <h3 className="text-xl font-semibold mb-4 text-gray-800">현재 연결 상태</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 text-sm">
          <div className="p-3 bg-white rounded border">
            <div className="font-medium text-gray-700">통신 방식</div>
            <div className="text-lg font-bold text-blue-600">
              {communicationInfo[communicationType].name}
            </div>
          </div>
          <div className="p-3 bg-white rounded border">
            <div className="font-medium text-gray-700">연결 상태</div>
            <div className={`text-lg font-bold ${
              connected ? 'text-green-600' : connecting ? 'text-yellow-600' : 'text-red-600'
            }`}>
              {connected ? '연결됨' : connecting ? '연결 중' : '연결 안됨'}
            </div>
          </div>
          <div className="p-3 bg-white rounded border">
            <div className="font-medium text-gray-700">구독 상태</div>
            <div className="text-lg font-bold text-blue-600">
              {subscriptions.length > 0 ? `${subscriptions.length}개 구독` : '구독 없음'}
            </div>
          </div>
          <div className="p-3 bg-white rounded border">
            <div className="font-medium text-gray-700">받은 이벤트</div>
            <div className="text-lg font-bold text-green-600">
              {eventCount}개
            </div>
          </div>
        </div>

        {error && (
          <div className="mt-4 p-3 bg-red-50 border border-red-200 rounded text-red-700">
            <strong>오류:</strong> {error}
          </div>
        )}
      </div>

      {/* 통신 방식 선택 */}
      <div className="mb-8 p-6 border border-gray-300 rounded-lg bg-gray-50">
        <h3 className="text-xl font-semibold mb-4 text-gray-800">통신 방식 선택</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {(Object.keys(communicationInfo) as CommunicationType[]).map((type) => {
            const info = communicationInfo[type];
            const isActive = communicationType === type;
            const isRecommended = type === recommendedType;

            return (
              <div key={type} className={`p-4 border rounded-lg ${
                isActive ? 'border-blue-500 bg-blue-50' : 'border-gray-200 bg-white'
              }`}>
                <div className="flex justify-between items-start mb-3">
                  <h4 className="text-lg font-medium text-gray-800">{info.name}</h4>
                  <div className="flex gap-2">
                    {isRecommended && (
                      <span className="px-2 py-1 text-xs bg-green-100 text-green-800 rounded">
                        추천
                      </span>
                    )}
                    {isActive && (
                      <span className="px-2 py-1 text-xs bg-blue-100 text-blue-800 rounded">
                        현재
                      </span>
                    )}
                  </div>
                </div>

                <p className="text-sm text-gray-600 mb-3">{info.description}</p>

                <div className="mb-3">
                  <div className="text-sm font-medium text-gray-700 mb-1">장점:</div>
                  <ul className="text-xs text-gray-600 space-y-1">
                    {info.pros.map((pro, index) => (
                      <li key={index} className="flex items-center">
                        <span className="text-green-500 mr-1">✓</span>
                        {pro}
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="mb-4">
                  <div className="text-sm font-medium text-gray-700 mb-1">단점:</div>
                  <ul className="text-xs text-gray-600 space-y-1">
                    {info.cons.map((con, index) => (
                      <li key={index} className="flex items-center">
                        <span className="text-red-500 mr-1">×</span>
                        {con}
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="text-xs text-gray-500 mb-3">
                  <strong>추천 환경:</strong> {info.recommended}
                </div>

                <button
                  onClick={() => handleSwitchType(type)}
                  disabled={isActive || isChangingType}
                  className={`w-full py-2 px-4 rounded font-medium ${
                    isActive
                      ? 'bg-blue-500 text-white cursor-default'
                      : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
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
      <div className="mb-8 p-6 border border-gray-300 rounded-lg bg-gray-50">
        <h3 className="text-xl font-semibold mb-4 text-gray-800">연결 제어</h3>
        <div className="flex flex-wrap gap-3 mb-4">
          <button
            onClick={handleConnect}
            disabled={connected || connecting}
            className="px-4 py-2 bg-green-500 text-white rounded hover:bg-green-600 disabled:opacity-50"
          >
            연결
          </button>
          <button
            onClick={handleDisconnect}
            disabled={!connected}
            className="px-4 py-2 bg-red-500 text-white rounded hover:bg-red-600 disabled:opacity-50"
          >
            연결 해제
          </button>
          {projectId && (
            <>
              <button
                onClick={handleSubscribe}
                disabled={!connected || isSubscribed(projectId)}
                className="px-4 py-2 bg-blue-500 text-white rounded hover:bg-blue-600 disabled:opacity-50"
              >
                프로젝트 구독
              </button>
              <button
                onClick={handleUnsubscribe}
                disabled={!connected || !isSubscribed(projectId)}
                className="px-4 py-2 bg-orange-500 text-white rounded hover:bg-orange-600 disabled:opacity-50"
              >
                구독 해제
              </button>
            </>
          )}
        </div>

        {projectId && (
          <div className="text-sm text-gray-600">
            현재 프로젝트: <span className="font-medium text-blue-600">{projectId}</span>
          </div>
        )}
      </div>

      {/* 설정 옵션 */}
      <div className="mb-8 p-6 border border-gray-300 rounded-lg bg-gray-50">
        <h3 className="text-xl font-semibold mb-4 text-gray-800">상세 설정</h3>

        <div className="space-y-4">
          {/* 자동 연결 설정 */}
          <div className="flex items-center justify-between">
            <div>
              <div className="font-medium text-gray-700">자동 연결</div>
              <div className="text-sm text-gray-600">페이지 로드 시 자동으로 연결</div>
            </div>
            <button
              onClick={handleToggleAutoConnect}
              className={`px-4 py-2 rounded font-medium ${
                settings.autoConnect
                  ? 'bg-green-500 text-white'
                  : 'bg-gray-200 text-gray-700'
              }`}
            >
              {settings.autoConnect ? '켜짐' : '꺼짐'}
            </button>
          </div>

          {/* 폴링 간격 설정 */}
          {communicationType === 'polling' && (
            <div className="flex items-center justify-between">
              <div>
                <div className="font-medium text-gray-700">폴링 간격</div>
                <div className="text-sm text-gray-600">API 호출 주기 (밀리초)</div>
              </div>
              <div className="flex items-center gap-2">
                <input
                  type="number"
                  value={tempPollingInterval}
                  onChange={(e) => setTempPollingInterval(Number(e.target.value))}
                  className="w-20 p-1 border border-gray-300 rounded text-center"
                  min="500"
                  max="10000"
                  step="100"
                />
                <span className="text-sm text-gray-600">ms</span>
                <button
                  onClick={handleUpdatePollingInterval}
                  className="px-3 py-1 bg-blue-500 text-white rounded hover:bg-blue-600"
                >
                  적용
                </button>
              </div>
            </div>
          )}

          {/* 설정 초기화 */}
          <div className="flex items-center justify-between pt-4 border-t border-gray-200">
            <div>
              <div className="font-medium text-gray-700">설정 초기화</div>
              <div className="text-sm text-gray-600">모든 설정을 기본값으로 되돌리기</div>
            </div>
            <button
              onClick={resetSettings}
              className="px-4 py-2 bg-gray-500 text-white rounded hover:bg-gray-600"
            >
              초기화
            </button>
          </div>
        </div>
      </div>

      {/* 실시간 이벤트 미리보기 */}
      <div className="p-6 border border-gray-300 rounded-lg bg-gray-50">
        <h3 className="text-xl font-semibold mb-4 text-gray-800">실시간 이벤트 미리보기</h3>

        {liveEvents.length === 0 ? (
          <div className="text-center py-8 text-gray-500">
            아직 받은 이벤트가 없습니다
          </div>
        ) : (
          <div className="space-y-2 max-h-60 overflow-y-auto">
            {liveEvents.slice(0, 5).map((event) => (
              <div key={event.id} className="p-3 bg-white border border-gray-200 rounded shadow-sm">
                <div className="flex justify-between items-start">
                  <div className="font-mono text-sm text-gray-800">
                    {event.hookName} - {event.type}
                  </div>
                  <div className="text-xs text-gray-500">
                    {new Date(event.timestamp).toLocaleTimeString()}
                  </div>
                </div>
                <div className="text-xs text-gray-600 mt-1">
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