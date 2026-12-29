/**
 * ConfigService - Application configuration management
 * Handles server settings, port configuration, and other app settings
 */

// Store will be imported dynamically when needed

export interface ServerConfig {
  port: number;
  host: string;
  autoStart: boolean;
}

export interface AppConfig {
  server: ServerConfig;
  ui: {
    theme: 'light' | 'dark' | 'system';
    language: string;
  };
  development: {
    debugMode: boolean;
    verbose: boolean;
  };
}

const DEFAULT_CONFIG: AppConfig = {
  server: {
    port: 3030,
    host: '127.0.0.1',
    autoStart: true,
  },
  ui: {
    theme: 'system',
    language: 'en',
  },
  development: {
    debugMode: false,
    verbose: false,
  },
};

export class ConfigService {
  private static store: any | null = null;
  private static config: AppConfig = { ...DEFAULT_CONFIG };

  /**
   * Initialize the configuration service
   */
  static async initialize(): Promise<void> {
    try {
      // Check if we're in a Tauri environment
      if (typeof window !== 'undefined' && (window as any).__TAURI__) {
        try {
          const { Store } = await import('@tauri-apps/plugin-store');
          this.store = await Store.load('.claude-hooks-config.dat');
          await this.loadConfig();
        } catch (storeError) {
          console.warn('ConfigService: Tauri Store failed, falling back to localStorage', storeError);
          this.store = null;
          await this.loadConfigFromLocalStorage();
        }
      } else {
        // Browser environment - use localStorage fallback
        console.log('ConfigService: Running in browser mode, using localStorage');
        this.store = null;
        await this.loadConfigFromLocalStorage();
      }
    } catch (error) {
      console.error('ConfigService: Failed to initialize', error);
      // Use default config if initialization fails
      this.config = { ...DEFAULT_CONFIG };
      this.store = null;
    }
  }

  /**
   * Load configuration from storage
   */
  private static async loadConfig(): Promise<void> {
    if (!this.store) return;

    try {
      const storedConfig = await this.store.get('config') as Partial<AppConfig>;
      if (storedConfig) {
        this.config = { ...DEFAULT_CONFIG, ...storedConfig };
      }
    } catch (error) {
      console.error('ConfigService: Failed to load config', error);
    }
  }

  /**
   * Load configuration from localStorage (browser fallback)
   */
  private static async loadConfigFromLocalStorage(): Promise<void> {
    try {
      const storedConfig = localStorage.getItem('claude-hooks-config');
      if (storedConfig) {
        const parsedConfig = JSON.parse(storedConfig) as Partial<AppConfig>;
        this.config = { ...DEFAULT_CONFIG, ...parsedConfig };
      }
    } catch (error) {
      console.error('ConfigService: Failed to load config from localStorage', error);
    }
  }

  /**
   * Save configuration to storage
   */
  private static async saveConfig(): Promise<void> {
    if (this.store) {
      // Tauri environment - use Store
      try {
        await this.store.set('config', this.config);
        await this.store.save();
      } catch (error) {
        console.error('ConfigService: Failed to save config to Tauri store', error);
        // Fall back to localStorage
        this.saveToLocalStorage();
      }
    } else {
      // Browser environment or Store unavailable - use localStorage
      this.saveToLocalStorage();
    }
  }

  /**
   * Save configuration to localStorage (browser fallback)
   */
  private static saveToLocalStorage(): void {
    try {
      localStorage.setItem('claude-hooks-config', JSON.stringify(this.config));
      console.log('ConfigService: Config saved to localStorage');
    } catch (error) {
      console.error('ConfigService: Failed to save config to localStorage', error);
      console.warn('ConfigService: Config kept in memory only');
    }
  }

  /**
   * Get current configuration
   */
  static getConfig(): AppConfig {
    return { ...this.config };
  }

  /**
   * Get server configuration
   */
  static getServerConfig(): ServerConfig {
    return { ...this.config.server };
  }

  /**
   * Update server configuration
   */
  static async updateServerConfig(serverConfig: Partial<ServerConfig>): Promise<void> {
    this.config.server = { ...this.config.server, ...serverConfig };
    await this.saveConfig();
  }

  /**
   * Get server URL
   */
  static getServerUrl(): string {
    const { host, port } = this.config.server;
    return `http://${host}:${port}`;
  }

  /**
   * Update UI configuration
   */
  static async updateUiConfig(uiConfig: Partial<AppConfig['ui']>): Promise<void> {
    this.config.ui = { ...this.config.ui, ...uiConfig };
    await this.saveConfig();
  }

  /**
   * Update development configuration
   */
  static async updateDevelopmentConfig(devConfig: Partial<AppConfig['development']>): Promise<void> {
    this.config.development = { ...this.config.development, ...devConfig };
    await this.saveConfig();
  }

  /**
   * Reset to default configuration
   */
  static async resetConfig(): Promise<void> {
    this.config = { ...DEFAULT_CONFIG };
    await this.saveConfig();
  }

  /**
   * Check if a port is available
   */
  static async isPortAvailable(port: number): Promise<boolean> {
    try {
      // Try to connect to the port to see if it's in use
      const response = await fetch(`http://127.0.0.1:${port}/health`, {
        method: 'GET',
        // Short timeout to quickly determine if port is in use
        signal: AbortSignal.timeout(1000),
      });
      // If we get a response, the port is in use
      return false;
    } catch (error) {
      // If we can't connect, the port is likely available
      // (unless there's another network issue, but we'll assume it's available)
      return true;
    }
  }

  /**
   * Find next available port starting from the given port
   */
  static async findAvailablePort(startPort: number = 3030, maxAttempts: number = 10): Promise<number> {
    for (let i = 0; i < maxAttempts; i++) {
      const port = startPort + i;
      if (await this.isPortAvailable(port)) {
        return port;
      }
    }
    throw new Error(`No available port found in range ${startPort}-${startPort + maxAttempts - 1}`);
  }

  /**
   * Validate server configuration
   */
  static validateServerConfig(config: Partial<ServerConfig>): string[] {
    const errors: string[] = [];

    if (config.port !== undefined) {
      if (!Number.isInteger(config.port) || config.port < 1024 || config.port > 65535) {
        errors.push('Port must be an integer between 1024 and 65535');
      }
    }

    if (config.host !== undefined) {
      // Basic host validation (could be more comprehensive)
      if (!config.host || typeof config.host !== 'string') {
        errors.push('Host must be a valid string');
      }
    }

    return errors;
  }

  /**
   * Get suggested ports (commonly used development ports)
   */
  static getSuggestedPorts(): number[] {
    return [3030, 3000, 8080, 8000, 5000, 4000, 9000, 3001, 8001];
  }
}

export default ConfigService;