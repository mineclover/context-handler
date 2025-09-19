/**
 * useWebSocket - 올바른 WebSocket 관리를 위한 React hook
 * useRef로 WebSocket 객체 관리, useEffect 대신 명시적 연결/해제
 */

import { useRef, useCallback, useState } from 'react';

export interface WebSocketConfig {
  url: string;
  protocols?: string | string[];
  onOpen?: (event: Event) => void;
  onMessage?: (event: MessageEvent) => void;
  onError?: (event: Event) => void;
  onClose?: (event: CloseEvent) => void;
  reconnectAttempts?: number;
  reconnectInterval?: number;
}

export interface WebSocketReturn {
  connect: () => void;
  disconnect: () => void;
  send: (data: string | ArrayBuffer | Blob) => boolean;
  isConnected: boolean;
  isConnecting: boolean;
  error: string | null;
}

export function useWebSocket(config: WebSocketConfig): WebSocketReturn {
  const {
    url,
    protocols,
    onOpen,
    onMessage,
    onError,
    onClose,
    reconnectAttempts = 3,
    reconnectInterval = 1000
  } = config;

  // useRef로 WebSocket 객체 관리 (리렌더링 시에도 유지됨)
  const wsRef = useRef<WebSocket | null>(null);
  const reconnectTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const reconnectCountRef = useRef<number>(0);

  // 상태 관리
  const [isConnected, setIsConnected] = useState(false);
  const [isConnecting, setIsConnecting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  /**
   * WebSocket 연결 (useEffect 사용하지 않음)
   */
  const connect = useCallback(() => {
    // 이미 연결되어 있거나 연결 시도 중이면 무시
    if (wsRef.current?.readyState === WebSocket.OPEN ||
        wsRef.current?.readyState === WebSocket.CONNECTING) {
      return;
    }

    try {
      setIsConnecting(true);
      setError(null);

      // 새 WebSocket 연결 생성
      wsRef.current = new WebSocket(url, protocols);

      // 이벤트 핸들러 설정
      wsRef.current.onopen = (event) => {
        setIsConnected(true);
        setIsConnecting(false);
        setError(null);
        reconnectCountRef.current = 0; // 성공 시 재연결 카운터 리셋
        onOpen?.(event);
      };

      wsRef.current.onmessage = (event) => {
        onMessage?.(event);
      };

      wsRef.current.onerror = (event) => {
        setError('WebSocket connection error');
        onError?.(event);
      };

      wsRef.current.onclose = (event) => {
        setIsConnected(false);
        setIsConnecting(false);

        // 정상적인 종료가 아니면 재연결 시도
        if (!event.wasClean && reconnectCountRef.current < reconnectAttempts) {
          reconnectCountRef.current += 1;

          reconnectTimeoutRef.current = setTimeout(() => {
            connect(); // 재귀적으로 재연결 시도
          }, reconnectInterval * reconnectCountRef.current); // 지수 백오프
        }

        onClose?.(event);
      };

    } catch (err) {
      setIsConnecting(false);
      setError(err instanceof Error ? err.message : 'Failed to create WebSocket');
    }
  }, [url, protocols, onOpen, onMessage, onError, onClose, reconnectAttempts, reconnectInterval]);

  /**
   * WebSocket 연결 해제
   */
  const disconnect = useCallback(() => {
    // 재연결 타이머가 있으면 취소
    if (reconnectTimeoutRef.current) {
      clearTimeout(reconnectTimeoutRef.current);
      reconnectTimeoutRef.current = null;
    }

    // WebSocket 연결 종료
    if (wsRef.current && wsRef.current.readyState !== WebSocket.CLOSED) {
      wsRef.current.close(1000, 'Normal closure'); // 정상 종료 코드
    }

    // 상태 초기화
    setIsConnected(false);
    setIsConnecting(false);
    setError(null);
    reconnectCountRef.current = 0;
  }, []);

  /**
   * 메시지 전송
   */
  const send = useCallback((data: string | ArrayBuffer | Blob): boolean => {
    if (wsRef.current?.readyState === WebSocket.OPEN) {
      try {
        wsRef.current.send(data);
        return true;
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to send message');
        return false;
      }
    }
    return false;
  }, []);

  return {
    connect,
    disconnect,
    send,
    isConnected,
    isConnecting,
    error
  };
}