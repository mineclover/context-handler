/**
 * Dashboard - Main dashboard component for Claude Code Hooks Desktop App
 * Orchestrates all components and provides real-time hook monitoring
 */

import React, { useState, useEffect } from 'react';
import { ProjectContext } from '../models/ProjectContext';
import { HookEvent } from '../models/HookEvent';
import DatabaseService from '../services/DatabaseService';
import ApiService from '../services/ApiService';
import ConfigService from '../services/ConfigService';
import EventList from './EventList';
import MetricsChart from './MetricsChart';
import ProjectSwitcher from './ProjectSwitcher';
import ServerSettings from './ServerSettings';
import ApiTestButton from './ApiTestButton';
import { WebSocketTest } from './WebSocketTest';
import { useHookEvents } from '../hooks/useHookEvents';
import { useCommunication } from '../hooks/useCommunication';
import { CommunicationSettings } from './CommunicationSettings';

interface DashboardProps {
  initialProject?: ProjectContext;
}

interface ConnectionStatus {
  database: boolean;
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

export const Dashboard: React.FC<DashboardProps> = ({ initialProject }) => {
  // State
  const [activeProject, setActiveProject] = useState<ProjectContext | undefined>(initialProject);
  const [selectedEvent, setSelectedEvent] = useState<HookEvent | null>(null);
  const [connectionStatus, setConnectionStatus] = useState<ConnectionStatus>({
    database: false,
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
  const [showServerSettings, setShowServerSettings] = useState(false);
  const [activeTab, setActiveTab] = useState<'dashboard' | 'websocket-test' | 'communication'>('dashboard');

  // Hooks for data management
  const { events, refreshEvents } = useHookEvents({
    projectId: activeProject?.id,
    autoRefresh: false
  });

  const {
    connected: realTimeConnected,
    liveEvents,
    eventCount: liveEventCount,
    communicationType
  } = useCommunication({
    projectId: activeProject?.id,
    autoConnect: true,
    persistEvents: true
  });

  // Initialize services on mount
  useEffect(() => {
    initializeServices();
  }, []);

  // Load active project on mount
  useEffect(() => {
    if (!activeProject) {
      loadActiveProject();
    }
  }, [activeProject]);

  // Update stats when project or events change
  useEffect(() => {
    if (activeProject?.id) {
      updateDashboardStats();
    }
  }, [activeProject, events, liveEvents]);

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

      // Initialize database
      try {
        await DatabaseService.initialize();
        setConnectionStatus(prev => ({ ...prev, database: true }));
      } catch (err) {
        console.error('Database initialization failed:', err);
        setError('Failed to initialize database');
      }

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

  const loadActiveProject = async () => {
    try {
      const project = await DatabaseService.getActiveProject();
      if (project) {
        setActiveProject(project);
      } else {
        // Check if there are any projects, set first one as active
        const allProjects = await DatabaseService.getAllProjects();
        if (allProjects.length > 0) {
          const firstProject = allProjects[0];
          if (firstProject.id) {
            await DatabaseService.setActiveProject(firstProject.id);
            setActiveProject(firstProject);
          }
        }
      }
    } catch (error) {
      console.error('Failed to load active project:', error);
    }
  };

  const updateDashboardStats = async () => {
    if (!activeProject?.id) return;

    try {
      const [
        totalEvents,
        totalSessions,
        activeSessions
      ] = await Promise.all([
        DatabaseService.getProjectEventCount(activeProject.id),
        DatabaseService.queryHookSessions({ projectId: activeProject.id }),
        DatabaseService.getActiveSessions(activeProject.id)
      ]);

      // Calculate today's events
      const todayStart = new Date().setHours(0, 0, 0, 0);
      const todayEvents = events.filter(event =>
        event.timestamp && event.timestamp >= todayStart
      );

      // Calculate average response time and error rate
      const completedEvents = events.filter(event =>
        event.type === 'complete' && event.duration
      );

      const avgResponseTime = completedEvents.length > 0
        ? completedEvents.reduce((sum, event) => sum + (event.duration || 0), 0) / completedEvents.length
        : 0;

      const errorEvents = events.filter(event =>
        event.type === 'error' || event.success === false
      );

      const errorRate = events.length > 0 ? (errorEvents.length / events.length) * 100 : 0;

      setDashboardStats({
        totalEvents,
        totalSessions: totalSessions.total,
        activeSessionsCount: activeSessions.length,
        todayEventsCount: todayEvents.length,
        avgResponseTime: Math.round(avgResponseTime),
        errorRate: Math.round(errorRate * 100) / 100
      });

    } catch (error) {
      console.error('Failed to update dashboard stats:', error);
    }
  };

  const handleProjectChange = (project: ProjectContext) => {
    setActiveProject(project);
    setSelectedEvent(null);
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
    <div className="min-h-screen bg-background dark:bg-dark-background">
      {/* Header */}
      <header className="bg-surface dark:bg-dark-surface shadow-sm border-b border-border dark:border-dark-border">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center py-4">
            <div className="flex items-center space-x-4">
              <h1 className="text-2xl font-bold text-text-primary dark:text-dark-text-primary">
                Claude Code Hooks Monitor
              </h1>

              {/* Connection status indicators */}
              <div className="flex items-center space-x-2">
                <div className={`w-2 h-2 rounded-full ${
                  connectionStatus.database ? 'bg-success-400' : 'bg-error-400'
                }`} title="Database Connection" />
                <div className={`w-2 h-2 rounded-full ${
                  connectionStatus.api ? 'bg-success-400' : 'bg-warning-400'
                }`} title="API Connection" />
                <div className={`w-2 h-2 rounded-full ${
                  realTimeConnected ? 'bg-success-400' : 'bg-warning-400'
                }`} title="WebSocket Connection" />
              </div>
            </div>

            <div className="flex items-center space-x-4">
              {/* Settings button */}
              <button
                onClick={() => setShowServerSettings(true)}
                className="px-3 py-2 text-sm border border-border dark:border-dark-border text-text-primary dark:text-dark-text-primary rounded hover:bg-background-secondary dark:hover:bg-dark-background-secondary focus:outline-none focus:ring-2 focus:ring-primary-500 focus:ring-offset-2 focus:ring-offset-background dark:focus:ring-offset-dark-background"
                title="Server Settings"
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                </svg>
              </button>

              {/* Refresh button */}
              <button
                onClick={handleRefresh}
                className="px-3 py-2 text-sm bg-primary-600 text-white rounded hover:bg-primary-700 focus:outline-none focus:ring-2 focus:ring-primary-500 focus:ring-offset-2 focus:ring-offset-background dark:focus:ring-offset-dark-background"
              >
                Refresh
              </button>

              {/* Project switcher */}
              <div className="w-64">
                <ProjectSwitcher
                  activeProject={activeProject}
                  onProjectChange={handleProjectChange}
                />
              </div>
            </div>
          </div>
        </div>
      </header>

      {/* Tab Navigation */}
      <div className="border-b border-border dark:border-dark-border bg-surface dark:bg-dark-surface">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <nav className="flex space-x-8">
            <button
              onClick={() => setActiveTab('dashboard')}
              className={`py-4 px-1 border-b-2 font-medium text-sm ${
                activeTab === 'dashboard'
                  ? 'border-primary-600 text-primary-600'
                  : 'border-transparent text-text-secondary dark:text-dark-text-secondary hover:text-text-primary dark:hover:text-dark-text-primary hover:border-border-subtle dark:hover:border-dark-border-subtle'
              }`}
            >
              Dashboard
            </button>
            <button
              onClick={() => setActiveTab('websocket-test')}
              className={`py-4 px-1 border-b-2 font-medium text-sm ${
                activeTab === 'websocket-test'
                  ? 'border-primary-600 text-primary-600'
                  : 'border-transparent text-text-secondary dark:text-dark-text-secondary hover:text-text-primary dark:hover:text-dark-text-primary hover:border-border-subtle dark:hover:border-dark-border-subtle'
              }`}
            >
              WebSocket Test (useRef 패턴)
            </button>
            <button
              onClick={() => setActiveTab('communication')}
              className={`py-4 px-1 border-b-2 font-medium text-sm ${
                activeTab === 'communication'
                  ? 'border-primary-600 text-primary-600'
                  : 'border-transparent text-text-secondary dark:text-dark-text-secondary hover:text-text-primary dark:hover:text-dark-text-primary hover:border-border-subtle dark:hover:border-dark-border-subtle'
              }`}
            >
              통신 설정 ({communicationType === 'websocket' ? 'WebSocket' : 'Polling'})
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
        {activeTab === 'websocket-test' ? (
          <WebSocketTest />
        ) : activeTab === 'communication' ? (
          <CommunicationSettings projectId={activeProject?.id} />
        ) : activeProject ? (
          <>
            {/* Stats Overview */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-6 gap-6 mb-8">
              <div className="bg-surface dark:bg-dark-surface p-6 rounded-lg shadow border border-border dark:border-dark-border">
                <div className="text-2xl font-bold text-primary-600">{dashboardStats.totalEvents}</div>
                <div className="text-sm text-text-tertiary dark:text-dark-text-tertiary">Total Events</div>
              </div>

              <div className="bg-surface dark:bg-dark-surface p-6 rounded-lg shadow border border-border dark:border-dark-border">
                <div className="text-2xl font-bold text-success-600">{dashboardStats.totalSessions}</div>
                <div className="text-sm text-text-tertiary dark:text-dark-text-tertiary">Sessions</div>
              </div>

              <div className="bg-surface dark:bg-dark-surface p-6 rounded-lg shadow border border-border dark:border-dark-border">
                <div className="text-2xl font-bold text-purple-600">{dashboardStats.activeSessionsCount}</div>
                <div className="text-sm text-text-tertiary dark:text-dark-text-tertiary">Active Sessions</div>
              </div>

              <div className="bg-surface dark:bg-dark-surface p-6 rounded-lg shadow border border-border dark:border-dark-border">
                <div className="text-2xl font-bold text-warning-600">{dashboardStats.todayEventsCount}</div>
                <div className="text-sm text-text-tertiary dark:text-dark-text-tertiary">Today's Events</div>
              </div>

              <div className="bg-surface dark:bg-dark-surface p-6 rounded-lg shadow border border-border dark:border-dark-border">
                <div className="text-2xl font-bold text-primary-700">{dashboardStats.avgResponseTime}ms</div>
                <div className="text-sm text-text-tertiary dark:text-dark-text-tertiary">Avg Response</div>
              </div>

              <div className="bg-surface dark:bg-dark-surface p-6 rounded-lg shadow border border-border dark:border-dark-border">
                <div className="text-2xl font-bold text-error-600">{dashboardStats.errorRate}%</div>
                <div className="text-sm text-text-tertiary dark:text-dark-text-tertiary">Error Rate</div>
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
                {/* API Test Button */}
                <ApiTestButton projectId={activeProject?.id} />

                {/* Metrics Chart */}
                <MetricsChart
                  events={[...events, ...liveEvents]}
                  chartType="line"
                  height={300}
                />

                {/* Selected Event Details */}
                {selectedEvent && (
                  <div className="bg-surface dark:bg-dark-surface rounded-lg shadow p-4 border border-border dark:border-dark-border">
                    <h3 className="text-lg font-medium text-text-primary dark:text-dark-text-primary mb-3">Event Details</h3>
                    <div className="space-y-2 text-sm">
                      <div>
                        <span className="font-medium text-text-secondary dark:text-dark-text-secondary">Hook:</span>
                        <span className="ml-2 text-text-primary dark:text-dark-text-primary">{selectedEvent.hookName}</span>
                      </div>
                      <div>
                        <span className="font-medium text-text-secondary dark:text-dark-text-secondary">Type:</span>
                        <span className="ml-2 text-text-primary dark:text-dark-text-primary">{selectedEvent.type}</span>
                      </div>
                      {selectedEvent.duration && (
                        <div>
                          <span className="font-medium text-text-secondary dark:text-dark-text-secondary">Duration:</span>
                          <span className="ml-2 text-text-primary dark:text-dark-text-primary">{selectedEvent.duration}ms</span>
                        </div>
                      )}
                      {selectedEvent.success !== undefined && (
                        <div>
                          <span className="font-medium text-text-secondary dark:text-dark-text-secondary">Success:</span>
                          <span className={`ml-2 ${selectedEvent.success ? 'text-success-600' : 'text-error-600'}`}>
                            {selectedEvent.success ? 'Yes' : 'No'}
                          </span>
                        </div>
                      )}
                      {selectedEvent.payload && Object.keys(selectedEvent.payload).length > 0 && (
                        <div>
                          <span className="font-medium text-text-secondary dark:text-dark-text-secondary">Payload:</span>
                          <pre className="mt-1 p-2 bg-background-secondary dark:bg-dark-background-secondary rounded text-xs overflow-auto max-h-32 border border-border-subtle dark:border-dark-border-subtle">
                            {JSON.stringify(selectedEvent.payload, null, 2)}
                          </pre>
                        </div>
                      )}
                    </div>
                  </div>
                )}

                {/* Real-time Status */}
                <div className="bg-surface dark:bg-dark-surface rounded-lg shadow p-4 border border-border dark:border-dark-border">
                  <h3 className="text-lg font-medium text-text-primary dark:text-dark-text-primary mb-3">Real-time Status</h3>
                  <div className="space-y-2 text-sm">
                    <div className="flex justify-between">
                      <span className="text-text-secondary dark:text-dark-text-secondary">Connection:</span>
                      <span className={realTimeConnected ? 'text-success-600' : 'text-error-600'}>
                        {realTimeConnected ? 'Connected' : 'Disconnected'}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-text-secondary dark:text-dark-text-secondary">Live Events:</span>
                      <span className="text-text-primary dark:text-dark-text-primary">{liveEventCount}</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </>
        ) : (
          /* No active project */
          <div className="text-center py-16">
            <div className="max-w-md mx-auto">
              <svg className="mx-auto h-12 w-12 text-text-muted dark:text-dark-text-muted" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
              </svg>
              <h3 className="mt-2 text-sm font-medium text-text-primary dark:text-dark-text-primary">No active project</h3>
              <p className="mt-1 text-sm text-text-tertiary dark:text-dark-text-tertiary">
                Get started by creating a new project or selecting an existing one.
              </p>
              <div className="mt-6">
                <ProjectSwitcher
                  activeProject={activeProject}
                  onProjectChange={handleProjectChange}
                  className="max-w-xs mx-auto"
                />
              </div>
            </div>
          </div>
        )}
      </main>

      {/* Server Settings Modal */}
      <ServerSettings
        isOpen={showServerSettings}
        onClose={() => setShowServerSettings(false)}
        onServerRestart={() => {
          // Refresh dashboard after server restart
          handleRefresh();
          updateDashboardStats();
        }}
      />
    </div>
  );
};

export default Dashboard;