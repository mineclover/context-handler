/**
 * CommunicationService - 통합 통신 모듈
 * WebSocket과 Polling 방식을 통합 관리하는 서비스
 */

import { HookEvent } from '../models/HookEvent';
import { HookSession } from '../models/HookSession';

export type CommunicationType = 'websocket' | 'polling';

export interface EventFilter {
  hookName?: string;
  startTime?: number;
  endTime?: number;
}

export interface CommunicationOptions {
  projectId?: string;
  filters?: EventFilter;
  type: CommunicationType;
  pollingInterval?: number;
  wsUrl?: string;
  autoConnect?: boolean;
  persistEvents?: boolean;
}

export interface CommunicationReturn {
  // 연결 상태
  connected: boolean;
  connecting: boolean;
  error: string | null;

  // 실시간 데이터
  liveEvents: HookEvent[];
  liveSessions: HookSession[];
  eventCount: number;
  sessionCount: number;

  // 액션
  connect: () => Promise<void>;
  disconnect: () => void;
  subscribe: (projectId: string, filters?: EventFilter) => void;
  unsubscribe: (projectId: string) => void;
  clearLiveData: () => void;

  // 구독 상태
  subscriptions: string[];
  isSubscribed: (projectId: string) => boolean;

  // 통신 방식 제어
  communicationType: CommunicationType;
  switchCommunicationType: (type: CommunicationType) => Promise<void>;
}

/**
 * 통합 통신 팩토리 - 선택된 방식에 따라 적절한 hook 반환
 */
export class CommunicationServiceFactory {
  /**
   * 통신 방식에 따라 적절한 hook을 생성
   */
  static createCommunicationHook(type: CommunicationType) {
    switch (type) {
      case 'websocket':
        // WebSocket hook을 동적으로 import
        return async () => {
          const { useRealTimeEventsWebSocket } = await import('../hooks/useRealTimeEventsWebSocket');
          return useRealTimeEventsWebSocket;
        };

      case 'polling':
        // Polling hook을 동적으로 import
        return async () => {
          const { useRealTimeEvents } = await import('../hooks/useRealTimeEvents');
          return useRealTimeEvents;
        };

      default:
        throw new Error(`Unknown communication type: ${type}`);
    }
  }

  /**
   * 추천 통신 방식 반환
   */
  static getRecommendedType(): CommunicationType {
    // WebSocket을 메인 기능으로 설정 - 실시간 통신이 기본
    // 폴링은 보조 선택지로 제공
    return 'websocket';
  }

  /**
   * 통신 방식별 장단점 정보
   */
  static getCommunicationTypeInfo() {
    return {
      websocket: {
        name: 'WebSocket (메인 기능)',
        description: 'useRef 패턴 기반 실시간 통신 - 기본 권장 방식',
        pros: [
          '진짜 실시간 업데이트',
          '서버 리소스 효율적',
          '낮은 지연시간',
          '메인 통신 방식'
        ],
        cons: [
          '네트워크 불안정성에 민감',
          '방화벽/프록시 이슈 가능',
          '연결 관리 복잡'
        ],
        recommended: '모든 환경 (기본 권장)'
      },
      polling: {
        name: 'REST API 폴링 (보조 선택)',
        description: '최적화된 REST API 폴링 방식 - 보조 통신 옵션',
        pros: [
          '안정적이고 예측 가능',
          '방화벽 친화적',
          '단순한 구현'
        ],
        cons: [
          '약간의 지연시간',
          '더 많은 서버 요청',
          '배터리 소모 가능성'
        ],
        recommended: '네트워크 이슈 시 대안'
      }
    };
  }
}

/**
 * 설정 관리를 위한 통신 설정 저장소
 */
export class CommunicationSettingsStore {
  private static readonly STORAGE_KEY = 'communication_settings';

  static save(settings: {
    preferredType: CommunicationType;
    pollingInterval?: number;
    autoConnect?: boolean;
  }): void {
    localStorage.setItem(this.STORAGE_KEY, JSON.stringify(settings));
  }

  static load(): {
    preferredType: CommunicationType;
    pollingInterval: number;
    autoConnect: boolean;
  } {
    try {
      const stored = localStorage.getItem(this.STORAGE_KEY);
      if (stored) {
        const parsed = JSON.parse(stored);
        return {
          preferredType: parsed.preferredType || CommunicationServiceFactory.getRecommendedType(),
          pollingInterval: parsed.pollingInterval || 1000,
          autoConnect: parsed.autoConnect ?? true
        };
      }
    } catch (error) {
      console.warn('Failed to load communication settings:', error);
    }

    // 기본값 반환
    return {
      preferredType: CommunicationServiceFactory.getRecommendedType(),
      pollingInterval: 1000,
      autoConnect: true
    };
  }

  static clear(): void {
    localStorage.removeItem(this.STORAGE_KEY);
  }
}

export default CommunicationServiceFactory;