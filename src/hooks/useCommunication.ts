/**
 * useCommunication - 단순화된 통합 통신 Hook
 * WebSocket(기본)과 Polling 방식 간단 전환
 */

import { useState, useCallback } from 'react';
import { HookEvent } from '../models/HookEvent';
import { HookSession } from '../models/HookSession';
import { useRealTimeEvents } from './useRealTimeEvents';
import { useRealTimeEventsWebSocket } from './useRealTimeEventsWebSocket';

export type CommunicationType = 'websocket' | 'polling';

export interface EventFilter {
  hookName?: string;
  startTime?: number;
  endTime?: number;
}

export interface CommunicationReturn {
  connected: boolean;
  connecting: boolean;
  error: string | null;
  liveEvents: HookEvent[];
  liveSessions: HookSession[];
  eventCount: number;
  sessionCount: number;
  connect: () => Promise<void>;
  disconnect: () => void;
  subscribe: (projectId: string, filters?: EventFilter) => void;
  unsubscribe: (projectId: string) => void;
  clearLiveData: () => void;
  subscriptions: string[];
  isSubscribed: (projectId: string) => boolean;
  communicationType: CommunicationType;
  switchCommunicationType: (type: CommunicationType) => Promise<void>;
}

interface UseCommunicationOptions {
  projectId?: string;
  filters?: EventFilter;
  autoConnect?: boolean;
  persistEvents?: boolean;
  pollingInterval?: number;
  wsUrl?: string;
}

// 간단한 로컬 스토리지 설정
const SETTINGS_KEY = 'communication_type';

function getStoredType(): CommunicationType {
  try {
    return (localStorage.getItem(SETTINGS_KEY) as CommunicationType) || 'websocket';
  } catch {
    return 'websocket';
  }
}

function setStoredType(type: CommunicationType) {
  try {
    localStorage.setItem(SETTINGS_KEY, type);
  } catch {
    // 무시
  }
}

export function useCommunication(options: UseCommunicationOptions = {}): CommunicationReturn {
  const [communicationType, setCommunicationType] = useState<CommunicationType>(getStoredType);

  // WebSocket Hook
  const webSocketHook = useRealTimeEventsWebSocket({
    projectId: options.projectId,
    wsUrl: options.wsUrl || 'ws://localhost:3030/api/ws/events',
    autoConnect: communicationType === 'websocket' && (options.autoConnect ?? true),
    persistEvents: options.persistEvents
  });

  // Polling Hook
  const pollingHook = useRealTimeEvents({
    projectId: options.projectId,
    filters: options.filters,
    autoConnect: communicationType === 'polling' && (options.autoConnect ?? true),
    persistEvents: options.persistEvents,
    pollingInterval: options.pollingInterval || 1000
  });

  // 현재 활성 Hook
  const activeHook = communicationType === 'websocket' ? webSocketHook : pollingHook;

  // 통신 방식 전환
  const switchCommunicationType = useCallback(async (newType: CommunicationType): Promise<void> => {
    if (newType === communicationType) return;

    // 현재 연결 해제
    if (activeHook.connected) {
      activeHook.disconnect();
    }

    // 타입 변경 및 저장
    setCommunicationType(newType);
    setStoredType(newType);

    // 잠시 후 새 연결
    setTimeout(() => {
      const newActiveHook = newType === 'websocket' ? webSocketHook : pollingHook;
      if (options.autoConnect ?? true) {
        newActiveHook.connect();
      }
    }, 100);
  }, [communicationType, activeHook, webSocketHook, pollingHook, options.autoConnect]);

  return {
    ...activeHook,
    communicationType,
    switchCommunicationType
  };
}

/**
 * 통신 정보 및 설정
 */
export function useCommunicationInfo() {
  return {
    communicationInfo: {
      websocket: {
        name: 'WebSocket (메인)',
        description: '실시간 통신 - 기본 권장',
        pros: ['실시간 업데이트', '효율적', '낮은 지연'],
        cons: ['연결 불안정 가능'],
        recommended: '모든 환경'
      },
      polling: {
        name: 'REST 폴링 (보조)',
        description: 'API 폴링 - 백업 옵션',
        pros: ['안정적', '단순함'],
        cons: ['지연시간', '많은 요청'],
        recommended: '네트워크 이슈시'
      }
    },
    recommendedType: 'websocket' as CommunicationType
  };
}