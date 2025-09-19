/**
 * MetricsChart - Performance visualization component
 * Displays hook performance metrics using Chart.js
 */

import React, { useMemo, useState } from 'react';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  LineElement,
  PointElement,
  Title,
  Tooltip,
  Legend,
  ArcElement,
} from 'chart.js';
import { Bar, Line, Pie } from 'react-chartjs-2';
import { HookEvent } from '../models/HookEvent';
import { PerformanceMetric } from '../models/PerformanceMetric';

ChartJS.register(
  CategoryScale,
  LinearScale,
  BarElement,
  LineElement,
  PointElement,
  Title,
  Tooltip,
  Legend,
  ArcElement
);

interface MetricsChartProps {
  events: HookEvent[];
  metrics?: PerformanceMetric[];
  chartType?: 'bar' | 'line' | 'pie';
  timeWindow?: 'hour' | 'day' | 'week';
  maxDataPoints?: number;
  height?: number;
}

interface ChartData {
  labels: string[];
  datasets: any[];
}

export const MetricsChart: React.FC<MetricsChartProps> = ({
  events,
  chartType = 'bar',
  timeWindow = 'hour',
  maxDataPoints = 24,
  height = 300
}) => {
  const [selectedMetric, setSelectedMetric] = useState<'duration' | 'count' | 'success' | 'errors'>('duration');

  // Process events for chart data
  const chartData = useMemo((): ChartData => {
    const now = Date.now();
    const timeInterval = getTimeInterval(timeWindow);
    const dataPoints: { [key: string]: any } = {};

    // Initialize data points
    for (let i = maxDataPoints - 1; i >= 0; i--) {
      const timestamp = now - (i * timeInterval);
      const label = formatTimeLabel(timestamp, timeWindow);
      dataPoints[label] = {
        timestamp,
        count: 0,
        totalDuration: 0,
        successCount: 0,
        errorCount: 0,
        events: []
      };
    }

    // Process events
    events.forEach(event => {
      if (!event.timestamp) return;

      const eventTime = event.timestamp;
      const timeDiff = now - eventTime;

      if (timeDiff < 0 || timeDiff > maxDataPoints * timeInterval) return;

      const intervalIndex = Math.floor(timeDiff / timeInterval);
      const timestamp = now - (intervalIndex * timeInterval);
      const label = formatTimeLabel(timestamp, timeWindow);

      if (dataPoints[label]) {
        dataPoints[label].count++;
        dataPoints[label].events.push(event);

        if (event.duration) {
          dataPoints[label].totalDuration += event.duration;
        }

        if (event.type === 'complete') {
          if (event.success) {
            dataPoints[label].successCount++;
          } else {
            dataPoints[label].errorCount++;
          }
        } else if (event.type === 'error') {
          dataPoints[label].errorCount++;
        }
      }
    });

    const labels = Object.keys(dataPoints).sort();

    switch (selectedMetric) {
      case 'duration':
        return {
          labels,
          datasets: [
            {
              label: 'Average Duration (ms)',
              data: labels.map(label => {
                const point = dataPoints[label];
                return point.count > 0 ? point.totalDuration / point.count : 0;
              }),
              backgroundColor: 'rgba(59, 130, 246, 0.5)',
              borderColor: 'rgb(59, 130, 246)',
              borderWidth: 2,
              fill: chartType === 'line' ? false : true,
            }
          ]
        };

      case 'count':
        return {
          labels,
          datasets: [
            {
              label: 'Event Count',
              data: labels.map(label => dataPoints[label].count),
              backgroundColor: 'rgba(16, 185, 129, 0.5)',
              borderColor: 'rgb(16, 185, 129)',
              borderWidth: 2,
              fill: chartType === 'line' ? false : true,
            }
          ]
        };

      case 'success':
        return {
          labels,
          datasets: [
            {
              label: 'Success Rate (%)',
              data: labels.map(label => {
                const point = dataPoints[label];
                const total = point.successCount + point.errorCount;
                return total > 0 ? (point.successCount / total) * 100 : 0;
              }),
              backgroundColor: 'rgba(34, 197, 94, 0.5)',
              borderColor: 'rgb(34, 197, 94)',
              borderWidth: 2,
              fill: chartType === 'line' ? false : true,
            }
          ]
        };

      case 'errors':
        return {
          labels,
          datasets: [
            {
              label: 'Error Count',
              data: labels.map(label => dataPoints[label].errorCount),
              backgroundColor: 'rgba(239, 68, 68, 0.5)',
              borderColor: 'rgb(239, 68, 68)',
              borderWidth: 2,
              fill: chartType === 'line' ? false : true,
            }
          ]
        };

      default:
        return { labels: [], datasets: [] };
    }
  }, [events, selectedMetric, timeWindow, maxDataPoints]);

  // Hook distribution data for pie chart
  const hookDistributionData = useMemo(() => {
    const hookCounts: { [key: string]: number } = {};

    events.forEach(event => {
      hookCounts[event.hookName] = (hookCounts[event.hookName] || 0) + 1;
    });

    const sortedHooks = Object.entries(hookCounts)
      .sort(([, a], [, b]) => b - a)
      .slice(0, 10); // Top 10 hooks

    return {
      labels: sortedHooks.map(([name]) => name),
      datasets: [
        {
          data: sortedHooks.map(([, count]) => count),
          backgroundColor: [
            '#3B82F6', '#10B981', '#F59E0B', '#EF4444', '#8B5CF6',
            '#06B6D4', '#84CC16', '#F97316', '#EC4899', '#6B7280'
          ],
          borderWidth: 2,
          borderColor: '#FFFFFF',
        }
      ]
    };
  }, [events]);

  // Chart options
  const chartOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        position: 'top' as const,
      },
      title: {
        display: true,
        text: getChartTitle(selectedMetric),
      },
      tooltip: {
        callbacks: {
          label: function(context: any) {
            let label = context.dataset.label || '';
            if (label) {
              label += ': ';
            }

            if (selectedMetric === 'duration') {
              label += `${Math.round(context.raw)}ms`;
            } else if (selectedMetric === 'success') {
              label += `${Math.round(context.raw * 100) / 100}%`;
            } else {
              label += context.raw;
            }

            return label;
          }
        }
      }
    },
    scales: chartType === 'pie' ? {} : {
      y: {
        beginAtZero: true,
        title: {
          display: true,
          text: getYAxisLabel(selectedMetric)
        }
      },
      x: {
        title: {
          display: true,
          text: 'Time'
        }
      }
    }
  };

  const pieOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        position: 'right' as const,
      },
      title: {
        display: true,
        text: 'Hook Distribution',
      },
    }
  };

  const renderChart = () => {
    if (chartType === 'pie') {
      return (
        <Pie
          data={hookDistributionData}
          options={pieOptions}
          height={height}
        />
      );
    } else if (chartType === 'line') {
      return (
        <Line
          data={chartData}
          options={chartOptions}
          height={height}
        />
      );
    } else {
      return (
        <Bar
          data={chartData}
          options={chartOptions}
          height={height}
        />
      );
    }
  };

  // Calculate summary stats
  const summaryStats = useMemo(() => {
    const totalEvents = events.length;
    const completedEvents = events.filter(e => e.type === 'complete');
    const errorEvents = events.filter(e => e.type === 'error' || e.success === false);
    const eventsWithDuration = events.filter(e => e.duration && e.duration > 0);

    const avgDuration = eventsWithDuration.length > 0
      ? eventsWithDuration.reduce((sum, e) => sum + (e.duration || 0), 0) / eventsWithDuration.length
      : 0;

    const successRate = completedEvents.length > 0
      ? (completedEvents.filter(e => e.success).length / completedEvents.length) * 100
      : 0;

    return {
      totalEvents,
      avgDuration: Math.round(avgDuration),
      successRate: Math.round(successRate * 100) / 100,
      errorCount: errorEvents.length,
    };
  }, [events]);

  return (
    <div className="bg-white rounded-lg shadow">
      <div className="px-4 py-3 border-b border-gray-200">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-medium text-gray-900">Performance Metrics</h2>

          <div className="flex items-center space-x-2">
            {/* Metric selector */}
            {chartType !== 'pie' && (
              <select
                value={selectedMetric}
                onChange={(e) => setSelectedMetric(e.target.value as any)}
                className="px-3 py-1 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-blue-500"
              >
                <option value="duration">Duration</option>
                <option value="count">Event Count</option>
                <option value="success">Success Rate</option>
                <option value="errors">Error Count</option>
              </select>
            )}
          </div>
        </div>

        {/* Summary stats */}
        <div className="mt-3 grid grid-cols-4 gap-4">
          <div className="text-center">
            <div className="text-2xl font-bold text-gray-900">{summaryStats.totalEvents}</div>
            <div className="text-xs text-gray-500">Total Events</div>
          </div>
          <div className="text-center">
            <div className="text-2xl font-bold text-blue-600">{summaryStats.avgDuration}ms</div>
            <div className="text-xs text-gray-500">Avg Duration</div>
          </div>
          <div className="text-center">
            <div className="text-2xl font-bold text-green-600">{summaryStats.successRate}%</div>
            <div className="text-xs text-gray-500">Success Rate</div>
          </div>
          <div className="text-center">
            <div className="text-2xl font-bold text-red-600">{summaryStats.errorCount}</div>
            <div className="text-xs text-gray-500">Errors</div>
          </div>
        </div>
      </div>

      <div className="p-4">
        <div style={{ height: `${height}px` }}>
          {events.length > 0 ? (
            renderChart()
          ) : (
            <div className="flex items-center justify-center h-full text-gray-500">
              No data available for charts
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

// Helper functions
function getTimeInterval(timeWindow: string): number {
  switch (timeWindow) {
    case 'hour':
      return 60 * 1000; // 1 minute intervals
    case 'day':
      return 60 * 60 * 1000; // 1 hour intervals
    case 'week':
      return 24 * 60 * 60 * 1000; // 1 day intervals
    default:
      return 60 * 1000;
  }
}

function formatTimeLabel(timestamp: number, timeWindow: string): string {
  const date = new Date(timestamp);

  switch (timeWindow) {
    case 'hour':
      return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    case 'day':
      return date.toLocaleTimeString([], { hour: '2-digit' });
    case 'week':
      return date.toLocaleDateString([], { weekday: 'short' });
    default:
      return date.toLocaleTimeString();
  }
}

function getChartTitle(metric: string): string {
  const metricNames = {
    duration: 'Average Duration',
    count: 'Event Count',
    success: 'Success Rate',
    errors: 'Error Count'
  };

  return `${metricNames[metric as keyof typeof metricNames]} Over Time`;
}

function getYAxisLabel(metric: string): string {
  switch (metric) {
    case 'duration':
      return 'Duration (ms)';
    case 'count':
      return 'Number of Events';
    case 'success':
      return 'Success Rate (%)';
    case 'errors':
      return 'Number of Errors';
    default:
      return '';
  }
}

export default MetricsChart;