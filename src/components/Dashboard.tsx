/**
 * Dashboard - Main dashboard component for Claude Code Hooks Desktop App
 * Orchestrates all components and provides real-time hook monitoring
 */

import React, { useState, useEffect } from 'react';
import { HookEvent } from '../models/HookEvent';
import ApiService from '../services/ApiService';
import ConfigService from '../services/ConfigService';
import EventList from './EventList';
import MetricsChart from './MetricsChart';
import { useCommunication } from '../hooks/useCommunication';
import { CommunicationSettings } from './CommunicationSettings';
import { ApiGuide } from './ApiGuide';
import { ApiTestButtons } from './ApiTestButtons';

interface DashboardProps {}

interface ConnectionStatus {
  api: boolean;
  websocket: boolean;
}

interface DashboardStats {
  totalEvents: number;
  totalSessions: number;
  activeSessionsCount: number;
  todayEventsCount: number;
  avgResponseTime: number;
  errorRate: number;
}

export const Dashboard: React.FC<DashboardProps> = () => {
  // State
  const [selectedEvent, setSelectedEvent] = useState<HookEvent | null>(null);
  const [connectionStatus, setConnectionStatus] = useState<ConnectionStatus>({
    api: false,
    websocket: false
  });
  const [dashboardStats, setDashboardStats] = useState<DashboardStats>({
    totalEvents: 0,
    totalSessions: 0,
    activeSessionsCount: 0,
    todayEventsCount: 0,
    avgResponseTime: 0,
    errorRate: 0
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'dashboard' | 'communication' | 'api-guide'>('dashboard');

  // Mock data for demo
  const [events] = useState<HookEvent[]>([]);
  const refreshEvents = () => {};

  const {
    connected: realTimeConnected,
    liveEvents,
    eventCount: liveEventCount,
    communicationType
  } = useCommunication({
    autoConnect: true,
    persistEvents: true
  });

  // Initialize services on mount
  useEffect(() => {
    initializeServices();
  }, []);

  // Update stats when events change
  useEffect(() => {
    updateDashboardStats();
  }, [events, liveEvents]);

  const initializeServices = async () => {
    try {
      setLoading(true);
      setError(null);

      // Initialize configuration service first
      try {
        console.log('Dashboard: Initializing ConfigService...');
        await ConfigService.initialize();
        console.log('Dashboard: ConfigService initialized successfully');
      } catch (err) {
        console.error('Dashboard: ConfigService initialization failed:', err);
        // Don't block other services, but log the error
      }

      // Database not needed for simplified version

      // Initialize API service
      try {
        await ApiService.initialize();
        setConnectionStatus(prev => ({ ...prev, api: true }));
      } catch (err) {
        console.error('API service initialization failed:', err);
        // Don't set error here as API might not be critical for basic functionality
      }

    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to initialize services';
      setError(message);
    } finally {
      setLoading(false);
    }
  };


  const updateDashboardStats = async () => {
    // Calculate stats from live events only
    const todayStart = new Date().setHours(0, 0, 0, 0);
    const allEvents = [...events, ...liveEvents];
    const todayEvents = allEvents.filter(event =>
      event.timestamp && event.timestamp >= todayStart
    );

    // Calculate average response time and error rate
    const completedEvents = allEvents.filter(event =>
      event.type === 'complete' && event.duration
    );

    const avgResponseTime = completedEvents.length > 0
      ? completedEvents.reduce((sum, event) => sum + (event.duration || 0), 0) / completedEvents.length
      : 0;

    const errorEvents = allEvents.filter(event =>
      event.type === 'error' || event.success === false
    );

    const errorRate = allEvents.length > 0 ? (errorEvents.length / allEvents.length) * 100 : 0;

    setDashboardStats({
      totalEvents: allEvents.length,
      totalSessions: 1, // Simplified
      activeSessionsCount: realTimeConnected ? 1 : 0,
      todayEventsCount: todayEvents.length,
      avgResponseTime: Math.round(avgResponseTime),
      errorRate: Math.round(errorRate * 100) / 100
    });
  };


  const handleEventClick = (event: HookEvent) => {
    setSelectedEvent(event);
  };

  const handleRefresh = async () => {
    try {
      await refreshEvents();
      await updateDashboardStats();
    } catch (error) {
      console.error('Failed to refresh dashboard:', error);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-background dark:bg-dark-background flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-primary-600"></div>
          <p className="mt-4 text-lg text-text-secondary dark:text-dark-text-secondary">Initializing Claude Code Hooks Monitor...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900">
      {/* Header */}
      <header className="bg-white dark:bg-gray-800 shadow-sm border-b border-gray-200 dark:border-gray-700">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center py-4">
            <div className="flex items-center space-x-4">
              <h1 className="text-2xl font-bold text-gray-900 dark:text-white">
                Claude Code Hooks Monitor
              </h1>

              {/* Connection status indicators */}
              <div className="flex items-center space-x-2">
                <div className={`w-2 h-2 rounded-full transition-colors duration-300 ${
                  connectionStatus.api ? 'bg-green-500' : 'bg-yellow-500'
                }`} title="API Connection" />
                <div className={`w-2 h-2 rounded-full transition-colors duration-300 ${
                  realTimeConnected ? 'bg-green-500' : 'bg-yellow-500'
                }`} title="실시간 연결" />
              </div>
            </div>

            <div className="flex items-center space-x-4">
              {/* Refresh button */}
              <button
                onClick={handleRefresh}
                className="px-3 py-2 text-sm bg-blue-600 text-white rounded hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 transition-colors"
              >
                Refresh
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* Tab Navigation */}
      <div className="border-b border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <nav className="flex space-x-8">
            <button
              onClick={() => setActiveTab('dashboard')}
              className={`py-4 px-1 border-b-2 font-medium text-sm transition-colors ${
                activeTab === 'dashboard'
                  ? 'border-blue-600 text-blue-600'
                  : 'border-transparent text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-300 hover:border-gray-300 dark:hover:border-gray-600'
              }`}
            >
              Dashboard
            </button>
            <button
              onClick={() => setActiveTab('communication')}
              className={`py-4 px-1 border-b-2 font-medium text-sm transition-colors ${
                activeTab === 'communication'
                  ? 'border-blue-600 text-blue-600'
                  : 'border-transparent text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-300 hover:border-gray-300 dark:hover:border-gray-600'
              }`}
            >
              통신 설정 ({communicationType === 'websocket' ? 'WebSocket' : 'Polling'})
            </button>
            <button
              onClick={() => setActiveTab('api-guide')}
              className={`py-4 px-1 border-b-2 font-medium text-sm transition-colors ${
                activeTab === 'api-guide'
                  ? 'border-blue-600 text-blue-600'
                  : 'border-transparent text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-300 hover:border-gray-300 dark:hover:border-gray-600'
              }`}
            >
              API 가이드
            </button>
          </nav>
        </div>
      </div>

      {/* Main content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {error && (
          <div className="mb-6 bg-error-50 border border-error-200 text-error-700 px-4 py-3 rounded">
            <p className="font-semibold">Error:</p>
            <p>{error}</p>
          </div>
        )}

        {/* Tab Content */}
        {activeTab === 'communication' ? (
          <CommunicationSettings />
        ) : activeTab === 'api-guide' ? (
          <ApiGuide />
        ) : (
          <>
            {/* Stats Overview */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-6 gap-6 mb-8">
              <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow border border-gray-200 dark:border-gray-700 transition-all duration-200">
                <div className="text-2xl font-bold text-blue-600 transition-colors">{dashboardStats.totalEvents}</div>
                <div className="text-sm text-gray-500 dark:text-gray-400">Total Events</div>
              </div>

              <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow border border-gray-200 dark:border-gray-700 transition-all duration-200">
                <div className="text-2xl font-bold text-green-600 transition-colors">{dashboardStats.totalSessions}</div>
                <div className="text-sm text-gray-500 dark:text-gray-400">Sessions</div>
              </div>

              <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow border border-gray-200 dark:border-gray-700 transition-all duration-200">
                <div className="text-2xl font-bold text-purple-600 transition-colors">{dashboardStats.activeSessionsCount}</div>
                <div className="text-sm text-gray-500 dark:text-gray-400">Active Sessions</div>
              </div>

              <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow border border-gray-200 dark:border-gray-700 transition-all duration-200">
                <div className="text-2xl font-bold text-orange-600 transition-colors">{dashboardStats.todayEventsCount}</div>
                <div className="text-sm text-gray-500 dark:text-gray-400">Today's Events</div>
              </div>

              <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow border border-gray-200 dark:border-gray-700 transition-all duration-200">
                <div className="text-2xl font-bold text-indigo-600 transition-colors">{dashboardStats.avgResponseTime}ms</div>
                <div className="text-sm text-gray-500 dark:text-gray-400">Avg Response</div>
              </div>

              <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow border border-gray-200 dark:border-gray-700 transition-all duration-200">
                <div className="text-2xl font-bold text-red-600 transition-colors">{dashboardStats.errorRate}%</div>
                <div className="text-sm text-gray-500 dark:text-gray-400">Error Rate</div>
              </div>
            </div>

            {/* Main Grid Layout */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
              {/* Left column - Event List */}
              <div className="lg:col-span-2">
                <EventList
                  showRealTime={true}
                  maxHeight="600px"
                  onEventClick={handleEventClick}
                  autoRefresh={true}
                  refreshInterval={5000}
                />
              </div>

              {/* Right column - Charts and Details */}
              <div className="space-y-8">
                {/* API Test Buttons */}
                <ApiTestButtons />

                {/* Metrics Chart */}
                <MetricsChart
                  events={[...events, ...liveEvents]}
                  chartType="line"
                  height={300}
                />

                {/* Selected Event Details */}
                {selectedEvent && (
                  <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-4 border border-gray-200 dark:border-gray-700 transition-all duration-200">
                    <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-3">Event Details</h3>
                    <div className="space-y-2 text-sm">
                      <div>
                        <span className="font-medium text-gray-600 dark:text-gray-400">Hook:</span>
                        <span className="ml-2 text-gray-900 dark:text-white">{selectedEvent.hookName}</span>
                      </div>
                      <div>
                        <span className="font-medium text-gray-600 dark:text-gray-400">Type:</span>
                        <span className="ml-2 text-gray-900 dark:text-white">{selectedEvent.type}</span>
                      </div>
                      {selectedEvent.duration && (
                        <div>
                          <span className="font-medium text-gray-600 dark:text-gray-400">Duration:</span>
                          <span className="ml-2 text-gray-900 dark:text-white">{selectedEvent.duration}ms</span>
                        </div>
                      )}
                      {selectedEvent.success !== undefined && (
                        <div>
                          <span className="font-medium text-gray-600 dark:text-gray-400">Success:</span>
                          <span className={`ml-2 ${selectedEvent.success ? 'text-green-600' : 'text-red-600'}`}>
                            {selectedEvent.success ? 'Yes' : 'No'}
                          </span>
                        </div>
                      )}
                      {selectedEvent.payload && Object.keys(selectedEvent.payload).length > 0 && (
                        <div>
                          <span className="font-medium text-gray-600 dark:text-gray-400">Payload:</span>
                          <pre className="mt-1 p-2 bg-gray-100 dark:bg-gray-700 rounded text-xs overflow-auto max-h-32 border border-gray-200 dark:border-gray-600">
                            {JSON.stringify(selectedEvent.payload, null, 2)}
                          </pre>
                        </div>
                      )}
                    </div>
                  </div>
                )}

                {/* Real-time Status */}
                <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-4 border border-gray-200 dark:border-gray-700 transition-all duration-200">
                  <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-3">Real-time Status</h3>
                  <div className="space-y-2 text-sm">
                    <div className="flex justify-between">
                      <span className="text-gray-600 dark:text-gray-400">Connection:</span>
                      <span className={`transition-colors ${realTimeConnected ? 'text-green-600' : 'text-red-600'}`}>
                        {realTimeConnected ? 'Connected' : 'Disconnected'}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-600 dark:text-gray-400">Live Events:</span>
                      <span className="text-gray-900 dark:text-white transition-colors">{liveEventCount}</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </>
        )}
      </main>

    </div>
  );
};

export default Dashboard;