# Configuration Management
설정 관리 시스템 문서

## 개요

Claude Code Hooks Desktop Application의 설정 관리 시스템은 다층 구조로 설계되어 있어, 다양한 환경과 사용자 요구사항에 유연하게 대응할 수 있습니다. Tauri 환경과 브라우저 환경 모두를 지원하며, 설정의 지속성과 동기화를 보장합니다.

## 설정 아키텍처

### 계층 구조
```
┌─────────────────────────────────────────────────────┐
│  Application Configuration                          │
├─────────────────────────────────────────────────────┤
│  ConfigService (Single Source of Truth)            │
├─────────────────────────────────────────────────────┤
│  Storage Layer                                      │
│  ├─ Tauri Store (.claude-hooks-config.dat)         │
│  └─ localStorage (Browser Fallback)                │
├─────────────────────────────────────────────────────┤
│  Default Configuration                              │
└─────────────────────────────────────────────────────┘
```

### 저장소 우선순위
1. **Tauri Store** (우선) - 네이티브 애플리케이션 환경
2. **localStorage** (폴백) - 브라우저 환경 또는 Tauri Store 실패 시
3. **메모리** (최후) - 저장소 접근 불가 시

## 핵심 설정 구조

### AppConfig 인터페이스
```typescript
interface AppConfig {
  server: ServerConfig;           // 서버 설정
  ui: UiConfig;                  // UI 설정
  development: DevelopmentConfig; // 개발 설정
}

interface ServerConfig {
  port: number;                  // API 서버 포트 (기본: 3030)
  host: string;                  // 바인딩 호스트 (기본: '127.0.0.1')
  autoStart: boolean;            // 자동 시작 여부 (기본: true)
}

interface UiConfig {
  theme: 'light' | 'dark' | 'system'; // 테마 설정
  language: string;              // 언어 설정 (기본: 'ko')
}

interface DevelopmentConfig {
  debugMode: boolean;            // 디버그 모드
  verbose: boolean;              // 상세 로그
}
```

### 기본 설정
```typescript
const DEFAULT_CONFIG: AppConfig = {
  server: {
    port: 3030,
    host: '127.0.0.1',
    autoStart: true
  },
  ui: {
    theme: 'system',
    language: 'ko'
  },
  development: {
    debugMode: false,
    verbose: false
  }
};
```

## ConfigService 클래스

### 초기화 과정
```typescript
class ConfigService {
  static async initialize(): Promise<void> {
    try {
      // 1. Tauri 환경 감지
      if (typeof window !== 'undefined' && (window as any).__TAURI__) {
        try {
          // 2. Tauri Store 로드 시도
          const { Store } = await import('@tauri-apps/plugin-store');
          this.store = await Store.load('.claude-hooks-config.dat');
          await this.loadConfig();
        } catch (storeError) {
          // 3. Tauri Store 실패 시 localStorage 폴백
          console.warn('Tauri Store failed, falling back to localStorage');
          this.store = null;
          await this.loadConfigFromLocalStorage();
        }
      } else {
        // 4. 브라우저 환경 - localStorage 사용
        this.store = null;
        await this.loadConfigFromLocalStorage();
      }
    } catch (error) {
      // 5. 모든 방법 실패 시 기본 설정 사용
      console.error('ConfigService initialization failed:', error);
      this.config = { ...DEFAULT_CONFIG };
      this.store = null;
    }
  }
}
```

### 설정 로드 및 저장

#### Tauri Store 방식
```typescript
// 설정 로드
private static async loadConfig(): Promise<void> {
  if (!this.store) return;

  try {
    const storedConfig = await this.store.get('config') as Partial<AppConfig>;
    if (storedConfig) {
      // 기본 설정과 저장된 설정 병합
      this.config = { ...DEFAULT_CONFIG, ...storedConfig };
    }
  } catch (error) {
    console.error('Failed to load config from Tauri Store:', error);
  }
}

// 설정 저장
private static async saveConfig(): Promise<void> {
  if (this.store) {
    try {
      await this.store.set('config', this.config);
      await this.store.save(); // 파일에 실제 저장
    } catch (error) {
      console.error('Failed to save config to Tauri Store:', error);
      // 폴백으로 localStorage 사용
      this.saveToLocalStorage();
    }
  } else {
    this.saveToLocalStorage();
  }
}
```

#### localStorage 폴백
```typescript
// localStorage에서 설정 로드
private static async loadConfigFromLocalStorage(): Promise<void> {
  try {
    const storedConfig = localStorage.getItem('claude-hooks-config');
    if (storedConfig) {
      const parsedConfig = JSON.parse(storedConfig) as Partial<AppConfig>;
      this.config = { ...DEFAULT_CONFIG, ...parsedConfig };
    }
  } catch (error) {
    console.error('Failed to load config from localStorage:', error);
  }
}

// localStorage에 설정 저장
private static saveToLocalStorage(): void {
  try {
    localStorage.setItem('claude-hooks-config', JSON.stringify(this.config));
    console.log('Config saved to localStorage');
  } catch (error) {
    console.error('Failed to save config to localStorage:', error);
    console.warn('Config kept in memory only');
  }
}
```

## 서버 설정 관리

### 동적 포트 관리
```typescript
class ConfigService {
  // 포트 사용 가능 여부 확인
  static async isPortAvailable(port: number): Promise<boolean> {
    try {
      // health 엔드포인트로 포트 사용 여부 확인
      const response = await fetch(`http://127.0.0.1:${port}/health`, {
        method: 'GET',
        signal: AbortSignal.timeout(1000) // 1초 타임아웃
      });
      return false; // 응답이 오면 포트가 사용 중
    } catch (error) {
      return true; // 연결 실패하면 포트 사용 가능
    }
  }

  // 사용 가능한 포트 찾기
  static async findAvailablePort(
    startPort: number = 3030,
    maxAttempts: number = 10
  ): Promise<number> {
    for (let i = 0; i < maxAttempts; i++) {
      const port = startPort + i;
      if (await this.isPortAvailable(port)) {
        return port;
      }
    }
    throw new Error(`No available port found in range ${startPort}-${startPort + maxAttempts - 1}`);
  }

  // 추천 포트 목록
  static getSuggestedPorts(): number[] {
    return [3030, 3000, 8080, 8000, 5000, 4000, 9000, 3001, 8001];
  }
}
```

### 서버 설정 검증
```typescript
// 서버 설정 유효성 검증
static validateServerConfig(config: Partial<ServerConfig>): string[] {
  const errors: string[] = [];

  // 포트 검증
  if (config.port !== undefined) {
    if (!Number.isInteger(config.port) || config.port < 1024 || config.port > 65535) {
      errors.push('포트는 1024-65535 범위의 정수여야 합니다');
    }
  }

  // 호스트 검증
  if (config.host !== undefined) {
    if (!config.host || typeof config.host !== 'string') {
      errors.push('호스트는 유효한 문자열이어야 합니다');
    }
  }

  return errors;
}

// 서버 URL 생성
static getServerUrl(): string {
  const { host, port } = this.config.server;
  return `http://${host}:${port}`;
}
```

## 테마 및 UI 설정

### 테마 관리
```typescript
// 테마 설정 인터페이스
interface ThemeConfig {
  mode: 'light' | 'dark' | 'system';
  primaryColor?: string;
  fontSize?: 'small' | 'medium' | 'large';
  compactMode?: boolean;
}

// 시스템 테마 감지
function detectSystemTheme(): 'light' | 'dark' {
  if (typeof window !== 'undefined') {
    return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  }
  return 'light';
}

// 테마 적용
function applyTheme(theme: 'light' | 'dark'): void {
  document.documentElement.classList.remove('light', 'dark');
  document.documentElement.classList.add(theme);
}
```

### 언어 설정
```typescript
// 지원 언어 목록
const SUPPORTED_LANGUAGES = {
  'ko': '한국어',
  'en': 'English',
  'ja': '日本語',
  'zh': '中文'
} as const;

// 브라우저 언어 감지
function detectBrowserLanguage(): string {
  if (typeof navigator !== 'undefined') {
    const lang = navigator.language.split('-')[0];
    return SUPPORTED_LANGUAGES[lang as keyof typeof SUPPORTED_LANGUAGES] ? lang : 'ko';
  }
  return 'ko';
}
```

## 개발 설정

### 디버그 모드
```typescript
interface DebugConfig {
  enabled: boolean;               // 디버그 모드 활성화
  logLevel: 'error' | 'warn' | 'info' | 'debug'; // 로그 레벨
  showPerformance: boolean;       // 성능 메트릭 표시
  enableHotReload: boolean;       // 핫 리로드 (개발 시)
  mockData: boolean;              // 모의 데이터 사용
}

// 개발 설정 적용
function applyDevelopmentConfig(config: DevelopmentConfig): void {
  // 콘솔 로그 레벨 설정
  if (config.debugMode) {
    console.log('Debug mode enabled');
    window.__DEBUG__ = true;
  }

  // 상세 로그 설정
  if (config.verbose) {
    window.__VERBOSE__ = true;
  }
}
```

### 환경별 설정
```typescript
// 환경 감지
function detectEnvironment(): 'development' | 'production' | 'test' {
  if (typeof process !== 'undefined') {
    return process.env.NODE_ENV as any || 'production';
  }
  return 'production';
}

// 환경별 기본 설정
const ENV_CONFIGS = {
  development: {
    server: { port: 3030, autoStart: true },
    development: { debugMode: true, verbose: true }
  },
  production: {
    server: { port: 3030, autoStart: true },
    development: { debugMode: false, verbose: false }
  },
  test: {
    server: { port: 3031, autoStart: false },
    development: { debugMode: true, verbose: false }
  }
};
```

## 설정 이벤트 및 반응형 업데이트

### 설정 변경 이벤트
```typescript
// 설정 변경 이벤트 타입
interface ConfigChangeEvent {
  section: keyof AppConfig;
  key: string;
  oldValue: any;
  newValue: any;
  timestamp: number;
}

// 이벤트 리스너 시스템
class ConfigEventManager {
  private static listeners: Map<string, Function[]> = new Map();

  // 리스너 등록
  static addEventListener(event: string, callback: Function): void {
    const callbacks = this.listeners.get(event) || [];
    callbacks.push(callback);
    this.listeners.set(event, callbacks);
  }

  // 이벤트 발생
  static emitEvent(event: ConfigChangeEvent): void {
    const callbacks = this.listeners.get('configChange') || [];
    callbacks.forEach(callback => callback(event));
  }
}

// 설정 변경 시 이벤트 발생
static async updateServerConfig(serverConfig: Partial<ServerConfig>): Promise<void> {
  const oldConfig = { ...this.config.server };
  this.config.server = { ...this.config.server, ...serverConfig };

  await this.saveConfig();

  // 변경 이벤트 발생
  ConfigEventManager.emitEvent({
    section: 'server',
    key: 'config',
    oldValue: oldConfig,
    newValue: this.config.server,
    timestamp: Date.now()
  });
}
```

### React Hook 통합
```typescript
// useConfig Hook
function useConfig() {
  const [config, setConfig] = useState<AppConfig>(ConfigService.getConfig());

  useEffect(() => {
    // 설정 변경 리스너 등록
    const handleConfigChange = (event: ConfigChangeEvent) => {
      setConfig(ConfigService.getConfig());
    };

    ConfigEventManager.addEventListener('configChange', handleConfigChange);

    return () => {
      // 정리 작업
      ConfigEventManager.removeEventListener('configChange', handleConfigChange);
    };
  }, []);

  return {
    config,
    updateServerConfig: ConfigService.updateServerConfig,
    updateUiConfig: ConfigService.updateUiConfig,
    resetConfig: ConfigService.resetConfig
  };
}

// 특정 설정 섹션 Hook
function useServerConfig() {
  const { config, updateServerConfig } = useConfig();
  return {
    serverConfig: config.server,
    updateServerConfig,
    serverUrl: ConfigService.getServerUrl()
  };
}
```

## 설정 마이그레이션

### 버전 관리
```typescript
interface ConfigVersion {
  version: number;
  migrations: ConfigMigration[];
}

interface ConfigMigration {
  from: number;
  to: number;
  migrate: (config: any) => any;
}

// 마이그레이션 정의
const CONFIG_MIGRATIONS: ConfigMigration[] = [
  {
    from: 1,
    to: 2,
    migrate: (config: any) => {
      // v1 → v2: server.hostname을 server.host로 변경
      if (config.server?.hostname) {
        config.server.host = config.server.hostname;
        delete config.server.hostname;
      }
      return config;
    }
  }
];

// 마이그레이션 실행
function migrateConfig(config: any, currentVersion: number): any {
  let migratedConfig = { ...config };

  CONFIG_MIGRATIONS.forEach(migration => {
    if (currentVersion >= migration.from && currentVersion < migration.to) {
      migratedConfig = migration.migrate(migratedConfig);
    }
  });

  return migratedConfig;
}
```

## 설정 백업 및 복원

### 설정 내보내기
```typescript
interface ConfigExport {
  version: number;
  timestamp: number;
  config: AppConfig;
  metadata: {
    platform: string;
    appVersion: string;
    exportedBy: string;
  };
}

// 설정 내보내기
static async exportConfig(): Promise<ConfigExport> {
  return {
    version: CONFIG_VERSION,
    timestamp: Date.now(),
    config: this.getConfig(),
    metadata: {
      platform: navigator.platform,
      appVersion: '1.0.0',
      exportedBy: 'Claude Code Hooks'
    }
  };
}

// 설정 가져오기
static async importConfig(exported: ConfigExport): Promise<void> {
  try {
    // 버전 호환성 확인
    if (exported.version > CONFIG_VERSION) {
      throw new Error('호환되지 않는 설정 버전입니다');
    }

    // 마이그레이션 적용
    const migratedConfig = migrateConfig(exported.config, exported.version);

    // 설정 검증
    const errors = this.validateConfig(migratedConfig);
    if (errors.length > 0) {
      throw new Error(`설정 검증 실패: ${errors.join(', ')}`);
    }

    // 설정 적용
    this.config = migratedConfig;
    await this.saveConfig();

  } catch (error) {
    console.error('설정 가져오기 실패:', error);
    throw error;
  }
}
```

## 설정 UI 컴포넌트

### ServerSettings 컴포넌트
```tsx
const ServerSettings: React.FC = () => {
  const { serverConfig, updateServerConfig } = useServerConfig();
  const [tempConfig, setTempConfig] = useState(serverConfig);

  const handleSave = async () => {
    try {
      // 설정 검증
      const errors = ConfigService.validateServerConfig(tempConfig);
      if (errors.length > 0) {
        alert(`설정 오류: ${errors.join(', ')}`);
        return;
      }

      // 포트 사용 가능 여부 확인
      if (tempConfig.port !== serverConfig.port) {
        const isAvailable = await ConfigService.isPortAvailable(tempConfig.port);
        if (!isAvailable) {
          alert('선택한 포트가 이미 사용 중입니다');
          return;
        }
      }

      // 설정 저장
      await updateServerConfig(tempConfig);
      alert('설정이 저장되었습니다');
    } catch (error) {
      alert('설정 저장에 실패했습니다');
    }
  };

  return (
    <div className="space-y-4">
      <div>
        <label className="block text-sm font-medium">포트</label>
        <input
          type="number"
          value={tempConfig.port}
          onChange={(e) => setTempConfig({
            ...tempConfig,
            port: parseInt(e.target.value)
          })}
          min={1024}
          max={65535}
          className="mt-1 block w-full rounded-md border-gray-300"
        />
      </div>

      <div>
        <label className="block text-sm font-medium">호스트</label>
        <input
          type="text"
          value={tempConfig.host}
          onChange={(e) => setTempConfig({
            ...tempConfig,
            host: e.target.value
          })}
          className="mt-1 block w-full rounded-md border-gray-300"
        />
      </div>

      <div>
        <label className="flex items-center">
          <input
            type="checkbox"
            checked={tempConfig.autoStart}
            onChange={(e) => setTempConfig({
              ...tempConfig,
              autoStart: e.target.checked
            })}
            className="rounded border-gray-300"
          />
          <span className="ml-2 text-sm">자동 시작</span>
        </label>
      </div>

      <button
        onClick={handleSave}
        className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700"
      >
        설정 저장
      </button>
    </div>
  );
};
```

## 보안 고려사항

### 민감한 정보 처리
```typescript
// 민감한 설정 암호화 (필요시)
interface SecureConfig {
  apiKeys?: Record<string, string>;
  tokens?: Record<string, string>;
  certificates?: Record<string, string>;
}

// 암호화된 설정 저장 (Tauri 환경에서)
async function saveSecureConfig(config: SecureConfig): Promise<void> {
  if (this.store) {
    // Tauri Store는 기본적으로 암호화됨
    await this.store.set('secure', config);
    await this.store.save();
  } else {
    // 브라우저 환경에서는 민감한 정보 저장 금지
    console.warn('Secure config cannot be saved in browser environment');
  }
}
```

### 설정 유효성 검증
```typescript
// 전체 설정 검증
static validateConfig(config: Partial<AppConfig>): string[] {
  const errors: string[] = [];

  // 서버 설정 검증
  if (config.server) {
    errors.push(...this.validateServerConfig(config.server));
  }

  // UI 설정 검증
  if (config.ui) {
    if (config.ui.theme && !['light', 'dark', 'system'].includes(config.ui.theme)) {
      errors.push('유효하지 않은 테마 설정입니다');
    }
  }

  return errors;
}
```

---

이 설정 관리 시스템은 사용자의 다양한 환경과 요구사항에 맞춰 유연하고 안정적인 설정 경험을 제공하도록 설계되었습니다.