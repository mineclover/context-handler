/**
 * ServerSettings - Server configuration UI component
 * Allows users to configure API server settings including port numbers
 */

import React, { useState, useEffect } from 'react';
import ConfigService, { ServerConfig } from '../services/ConfigService';
import ApiService from '../services/ApiService';

interface ServerSettingsProps {
  isOpen: boolean;
  onClose: () => void;
  onServerRestart?: () => void;
}

interface ServerStatus {
  isRunning: boolean;
  isReachable: boolean;
  currentUrl: string;
  status: 'running' | 'stopped' | 'not_started' | 'unreachable';
}

export const ServerSettings: React.FC<ServerSettingsProps> = ({
  isOpen,
  onClose,
  onServerRestart
}) => {
  // State
  const [serverConfig, setServerConfig] = useState<ServerConfig>({
    port: 3030,
    host: '127.0.0.1',
    autoStart: true
  });
  const [originalConfig, setOriginalConfig] = useState<ServerConfig | null>(null);
  const [serverStatus, setServerStatus] = useState<ServerStatus>({
    isRunning: false,
    isReachable: false,
    currentUrl: 'http://127.0.0.1:3030',
    status: 'not_started'
  });
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [portValidation, setPortValidation] = useState<{
    isValid: boolean;
    message: string;
    isChecking: boolean;
  }>({
    isValid: true,
    message: '',
    isChecking: false
  });

  // Load current configuration on mount
  useEffect(() => {
    if (isOpen) {
      loadCurrentConfig();
      updateServerStatus();
    }
  }, [isOpen]);

  const loadCurrentConfig = async () => {
    try {
      setLoading(true);
      const currentConfig = ConfigService.getServerConfig();
      setServerConfig(currentConfig);
      setOriginalConfig({ ...currentConfig });
    } catch (err) {
      setError('Failed to load server configuration');
      console.error('Failed to load server config:', err);
    } finally {
      setLoading(false);
    }
  };

  const updateServerStatus = async () => {
    try {
      // Get server status from Tauri
      const status = await ApiService.getServerStatus();
      const currentUrl = ConfigService.getServerUrl();

      // Check if server is reachable
      let isReachable = false;
      if (status === 'running') {
        try {
          isReachable = await ApiService.isServerReachable();
        } catch {
          isReachable = false;
        }
      }

      setServerStatus({
        isRunning: status === 'running',
        isReachable,
        currentUrl,
        status: !isReachable && status === 'running' ? 'unreachable' : status as any
      });
    } catch (err) {
      console.error('Failed to get server status:', err);
      setServerStatus(prev => ({ ...prev, status: 'unreachable' }));
    }
  };

  const validatePort = async (port: number) => {
    setPortValidation({ isValid: true, message: '', isChecking: true });

    try {
      // Validate port range
      const validationErrors = ConfigService.validateServerConfig({ port });
      if (validationErrors.length > 0) {
        setPortValidation({
          isValid: false,
          message: validationErrors[0],
          isChecking: false
        });
        return;
      }

      // Check if port is available (only if different from current)
      if (port !== originalConfig?.port) {
        const isAvailable = await ConfigService.isPortAvailable(port);
        if (!isAvailable) {
          setPortValidation({
            isValid: false,
            message: `Port ${port} is already in use. Try a different port.`,
            isChecking: false
          });
          return;
        }
      }

      setPortValidation({
        isValid: true,
        message: port !== originalConfig?.port ? `Port ${port} is available` : '',
        isChecking: false
      });
    } catch (err) {
      setPortValidation({
        isValid: false,
        message: 'Unable to check port availability',
        isChecking: false
      });
    }
  };

  const handlePortChange = (value: string) => {
    const port = parseInt(value, 10);
    setServerConfig(prev => ({ ...prev, port }));

    if (!isNaN(port) && port > 0) {
      // Debounce port validation
      setTimeout(() => validatePort(port), 500);
    }
  };

  const handleSave = async () => {
    if (!portValidation.isValid) return;

    try {
      setSaving(true);
      setError(null);

      console.log('ServerSettings: Starting save process with config:', serverConfig);

      // Save configuration
      console.log('ServerSettings: Calling ConfigService.updateServerConfig...');
      await ConfigService.updateServerConfig(serverConfig);
      console.log('ServerSettings: Configuration saved successfully');

      // If port changed and server is running, restart server
      if (originalConfig && serverConfig.port !== originalConfig.port && serverStatus.isRunning) {
        console.log('ServerSettings: Port changed, restarting server...');
        try {
          await ApiService.stopServer();
          await new Promise(resolve => setTimeout(resolve, 1000));
          await ApiService.startServer();

          // Wait for server to be ready
          const isReady = await ApiService.waitForServer(5000);
          if (!isReady) {
            setError('Server restarted but may not be fully ready. Please check the connection.');
          } else {
            onServerRestart?.();
          }
        } catch (serverErr) {
          setError('Configuration saved but failed to restart server. You may need to restart manually.');
          console.error('Failed to restart server:', serverErr);
        }
      }

      // Update status and close
      console.log('ServerSettings: Updating status and closing...');
      await updateServerStatus();
      setOriginalConfig({ ...serverConfig });
      onClose();

    } catch (err) {
      console.error('ServerSettings: Error during save process:', err);
      console.error('ServerSettings: Error details:', {
        name: err instanceof Error ? err.name : 'Unknown',
        message: err instanceof Error ? err.message : String(err),
        stack: err instanceof Error ? err.stack : undefined
      });

      const message = err instanceof Error ? err.message : 'Failed to save server configuration';
      setError(message);
    } finally {
      setSaving(false);
    }
  };

  const handleCancel = () => {
    if (originalConfig) {
      setServerConfig(originalConfig);
    }
    setError(null);
    onClose();
  };

  const startServer = async () => {
    try {
      setLoading(true);
      await ApiService.startServer();
      await updateServerStatus();
    } catch (err) {
      setError('Failed to start server');
      console.error('Failed to start server:', err);
    } finally {
      setLoading(false);
    }
  };

  const stopServer = async () => {
    try {
      setLoading(true);
      await ApiService.stopServer();
      await updateServerStatus();
    } catch (err) {
      setError('Failed to stop server');
      console.error('Failed to stop server:', err);
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-surface dark:bg-dark-surface rounded-lg shadow-xl w-full max-w-md mx-4 border border-border dark:border-dark-border">
        {/* Header */}
        <div className="px-6 py-4 border-b border-border dark:border-dark-border">
          <h2 className="text-lg font-semibold text-text-primary dark:text-dark-text-primary">
            Server Settings
          </h2>
          <p className="text-sm text-text-tertiary dark:text-dark-text-tertiary mt-1">
            Configure API server settings and port numbers
          </p>
        </div>

        {/* Content */}
        <div className="px-6 py-4 space-y-4">
          {/* Server Status */}
          <div className="space-y-3">
            <label className="block text-sm font-medium text-text-secondary dark:text-dark-text-secondary">
              Current Status
            </label>
            <div className="p-3 bg-background-secondary dark:bg-dark-background-secondary rounded border border-border-subtle dark:border-dark-border-subtle">
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-2">
                  <div className={`w-2 h-2 rounded-full ${
                    serverStatus.status === 'running' && serverStatus.isReachable ? 'bg-success-400' :
                    serverStatus.status === 'running' ? 'bg-warning-400' : 'bg-error-400'
                  }`} />
                  <span className="text-sm text-text-primary dark:text-dark-text-primary">
                    {serverStatus.status === 'running' && serverStatus.isReachable ? 'Running' :
                     serverStatus.status === 'running' ? 'Running (Unreachable)' :
                     serverStatus.status === 'stopped' ? 'Stopped' : 'Not Started'}
                  </span>
                </div>
                <div className="flex space-x-2">
                  {serverStatus.isRunning ? (
                    <button
                      onClick={stopServer}
                      disabled={loading}
                      className="px-2 py-1 text-xs bg-error-600 text-white rounded hover:bg-error-700 disabled:opacity-50"
                    >
                      {loading ? 'Stopping...' : 'Stop'}
                    </button>
                  ) : (
                    <button
                      onClick={startServer}
                      disabled={loading}
                      className="px-2 py-1 text-xs bg-success-600 text-white rounded hover:bg-success-700 disabled:opacity-50"
                    >
                      {loading ? 'Starting...' : 'Start'}
                    </button>
                  )}
                </div>
              </div>
              <div className="text-xs text-text-tertiary dark:text-dark-text-tertiary mt-1">
                {serverStatus.currentUrl}
              </div>
            </div>
          </div>

          {/* Server Configuration */}
          <div className="space-y-4">
            <div className="space-y-3">
              <label className="block text-sm font-medium text-text-secondary dark:text-dark-text-secondary">
                Server Port
              </label>
              <div className="space-y-2">
                <input
                  type="number"
                  value={serverConfig.port}
                  onChange={(e) => handlePortChange(e.target.value)}
                  min="1024"
                  max="65535"
                  className={`w-full px-3 py-2 border rounded-md bg-background dark:bg-dark-background text-text-primary dark:text-dark-text-primary ${
                    portValidation.isValid
                      ? 'border-border dark:border-dark-border focus:border-primary-500'
                      : 'border-error-400 focus:border-error-500'
                  }`}
                  placeholder="3030"
                />
                {portValidation.isChecking && (
                  <p className="text-xs text-text-tertiary dark:text-dark-text-tertiary">
                    Checking port availability...
                  </p>
                )}
                {!portValidation.isChecking && portValidation.message && (
                  <p className={`text-xs ${
                    portValidation.isValid ? 'text-success-600' : 'text-error-600'
                  }`}>
                    {portValidation.message}
                  </p>
                )}
              </div>
            </div>

            <div className="space-y-3">
              <label className="block text-sm font-medium text-text-secondary dark:text-dark-text-secondary">
                Host Address
              </label>
              <input
                type="text"
                value={serverConfig.host}
                onChange={(e) => setServerConfig(prev => ({ ...prev, host: e.target.value }))}
                className="w-full px-3 py-2 border border-border dark:border-dark-border rounded-md bg-background dark:bg-dark-background text-text-primary dark:text-dark-text-primary focus:border-primary-500"
                placeholder="127.0.0.1"
              />
            </div>

            <div className="flex items-center space-x-2">
              <input
                type="checkbox"
                id="autoStart"
                checked={serverConfig.autoStart}
                onChange={(e) => setServerConfig(prev => ({ ...prev, autoStart: e.target.checked }))}
                className="w-4 h-4 text-primary-600 border-border dark:border-dark-border rounded focus:ring-primary-500"
              />
              <label htmlFor="autoStart" className="text-sm text-text-secondary dark:text-dark-text-secondary">
                Auto-start server on application launch
              </label>
            </div>
          </div>

          {/* Error Display */}
          {error && (
            <div className="p-3 bg-error-50 border border-error-200 text-error-700 rounded">
              <p className="text-sm">{error}</p>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-4 border-t border-border dark:border-dark-border flex justify-end space-x-3">
          <button
            onClick={handleCancel}
            className="px-4 py-2 text-sm text-text-secondary dark:text-dark-text-secondary hover:text-text-primary dark:hover:text-dark-text-primary border border-border dark:border-dark-border rounded hover:bg-background-secondary dark:hover:bg-dark-background-secondary"
          >
            Cancel
          </button>
          <button
            onClick={handleSave}
            disabled={!portValidation.isValid || saving || portValidation.isChecking}
            className="px-4 py-2 text-sm bg-primary-600 text-white rounded hover:bg-primary-700 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {saving ? 'Saving...' : 'Save Changes'}
          </button>
        </div>
      </div>
    </div>
  );
};

export default ServerSettings;