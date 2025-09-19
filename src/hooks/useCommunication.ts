/**
 * useCommunication - 통합 통신 Hook
 * WebSocket과 Polling 방식을 통합하여 사용자가 선택할 수 있도록 함
 */

import { useState, useEffect, useCallback, useRef } from 'react';
import {
  CommunicationType,
  CommunicationReturn,
  CommunicationOptions,
  CommunicationServiceFactory,
  CommunicationSettingsStore,
  EventFilter
} from '../services/CommunicationService';
import { useRealTimeEvents } from './useRealTimeEvents';
import { useRealTimeEventsWebSocket } from './useRealTimeEventsWebSocket';

interface UseCommunicationOptions extends Omit<CommunicationOptions, 'type'> {
  preferredType?: CommunicationType;
}

export function useCommunication(options: UseCommunicationOptions = {}): CommunicationReturn {
  // 설정에서 선호하는 통신 방식 로드
  const settings = CommunicationSettingsStore.load();
  const initialType = options.preferredType || settings.preferredType;

  const [communicationType, setCommunicationType] = useState<CommunicationType>(initialType);
  const [isTransitioning, setIsTransitioning] = useState(false);

  // 현재 활성화된 hook의 참조
  const currentHookRef = useRef<any>(null);

  // WebSocket 방식 hook
  const webSocketHook = useRealTimeEventsWebSocket({
    projectId: options.projectId,
    wsUrl: options.wsUrl || 'ws://localhost:3030/api/ws/events',
    autoConnect: communicationType === 'websocket' && (options.autoConnect ?? settings.autoConnect),
    persistEvents: options.persistEvents
  });

  // Polling 방식 hook
  const pollingHook = useRealTimeEvents({
    projectId: options.projectId,
    filters: options.filters,
    autoConnect: communicationType === 'polling' && (options.autoConnect ?? settings.autoConnect),
    persistEvents: options.persistEvents,
    pollingInterval: options.pollingInterval || settings.pollingInterval
  });

  // 현재 활성화된 hook 선택
  const activeHook = communicationType === 'websocket' ? webSocketHook : pollingHook;

  /**
   * 통신 방식 전환
   */
  const switchCommunicationType = useCallback(async (newType: CommunicationType): Promise<void> => {
    if (newType === communicationType || isTransitioning) return;

    setIsTransitioning(true);

    try {
      // 현재 연결 끊기
      if (activeHook.connected) {
        activeHook.disconnect();
      }

      // 새로운 통신 방식으로 전환
      setCommunicationType(newType);

      // 설정 저장
      const currentSettings = CommunicationSettingsStore.load();
      CommunicationSettingsStore.save({
        ...currentSettings,
        preferredType: newType
      });

      // 잠시 대기 후 새로운 방식으로 연결
      setTimeout(() => {
        const newActiveHook = newType === 'websocket' ? webSocketHook : pollingHook;
        if (options.autoConnect ?? settings.autoConnect) {
          newActiveHook.connect();
        }
      }, 100);

    } catch (error) {
      console.error('Failed to switch communication type:', error);
    } finally {
      setIsTransitioning(false);
    }
  }, [communicationType, isTransitioning, activeHook, webSocketHook, pollingHook, options.autoConnect, settings.autoConnect]);

  // 현재 hook의 참조 업데이트
  useEffect(() => {
    currentHookRef.current = activeHook;
  }, [activeHook]);

  // 통신 방식이 변경될 때 이전 연결 정리
  useEffect(() => {
    return () => {
      if (currentHookRef.current?.connected) {
        currentHookRef.current.disconnect();
      }
    };
  }, [communicationType]);

  return {
    // 현재 활성화된 hook의 상태와 메서드들을 그대로 전달
    ...activeHook,

    // 통신 방식 관련 추가 기능
    communicationType,
    switchCommunicationType,

    // 전환 중일 때는 연결 상태를 false로 표시
    connected: isTransitioning ? false : activeHook.connected,
    connecting: isTransitioning ? true : activeHook.connecting,

    // 에러에 전환 상태 포함
    error: isTransitioning ? null : activeHook.error
  };
}

/**
 * 통신 방식 정보를 가져오는 별도 hook
 */
export function useCommunicationInfo() {
  const [communicationInfo] = useState(() => CommunicationServiceFactory.getCommunicationTypeInfo());
  const [settings, setSettings] = useState(() => CommunicationSettingsStore.load());

  const updateSettings = useCallback((newSettings: {
    preferredType?: CommunicationType;
    pollingInterval?: number;
    autoConnect?: boolean;
  }) => {
    const updated = { ...settings, ...newSettings };
    setSettings(updated);
    CommunicationSettingsStore.save(updated);
  }, [settings]);

  const resetSettings = useCallback(() => {
    CommunicationSettingsStore.clear();
    const defaultSettings = CommunicationSettingsStore.load();
    setSettings(defaultSettings);
  }, []);

  return {
    communicationInfo,
    settings,
    updateSettings,
    resetSettings,
    recommendedType: CommunicationServiceFactory.getRecommendedType()
  };
}