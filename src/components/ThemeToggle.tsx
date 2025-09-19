/**
 * ThemeToggle.tsx - Theme toggle button component
 * Provides UI controls for switching between light/dark/system themes
 */

import React from 'react';
import { useThemeContext, cn } from '../contexts/ThemeContext';

interface ThemeToggleProps {
  variant?: 'button' | 'dropdown' | 'minimal';
  size?: 'sm' | 'md' | 'lg';
  className?: string;
  showLabel?: boolean;
}

/**
 * Theme Toggle Button Component
 * Provides a button to cycle through theme options or toggle between light/dark
 */
export function ThemeToggle({
  variant = 'button',
  size = 'md',
  className,
  showLabel = false
}: ThemeToggleProps) {
  const { theme, resolvedTheme, setTheme, toggleTheme } = useThemeContext();

  const sizeClasses = {
    sm: 'w-8 h-8 text-sm',
    md: 'w-10 h-10 text-base',
    lg: 'w-12 h-12 text-lg',
  };

  const baseClasses = cn(
    'inline-flex items-center justify-center rounded-md transition-colors duration-200',
    'border border-border dark:border-dark-border',
    'bg-surface dark:bg-dark-surface',
    'text-text-secondary dark:text-dark-text-secondary',
    'hover:bg-background-secondary dark:hover:bg-dark-background-secondary',
    'hover:text-text-primary dark:hover:text-dark-text-primary',
    'focus:outline-none focus:ring-2 focus:ring-primary-500 focus:ring-offset-2',
    'focus:ring-offset-background dark:focus:ring-offset-dark-background',
    sizeClasses[size],
    className
  );

  // Simple toggle button (light/dark only)
  if (variant === 'minimal') {
    return (
      <button
        onClick={toggleTheme}
        className={baseClasses}
        aria-label="Toggle theme"
        title={`Switch to ${resolvedTheme === 'light' ? 'dark' : 'light'} mode`}
      >
        {resolvedTheme === 'light' ? <MoonIcon /> : <SunIcon />}
      </button>
    );
  }

  // Dropdown with all options
  if (variant === 'dropdown') {
    return (
      <div className="relative inline-block text-left">
        <select
          value={theme}
          onChange={(e) => setTheme(e.target.value as any)}
          className={cn(
            'appearance-none cursor-pointer pr-8',
            baseClasses,
            showLabel ? 'pl-3' : ''
          )}
          aria-label="Select theme"
        >
          <option value="light">Light</option>
          <option value="dark">Dark</option>
          <option value="system">System</option>
        </select>
        <div className="absolute inset-y-0 right-0 flex items-center pr-2 pointer-events-none">
          <ChevronDownIcon />
        </div>
      </div>
    );
  }

  // Cycle button (cycles through all options)
  const cycleTheme = () => {
    const themeOrder: Array<'light' | 'dark' | 'system'> = ['light', 'dark', 'system'];
    const currentIndex = themeOrder.indexOf(theme);
    const nextIndex = (currentIndex + 1) % themeOrder.length;
    setTheme(themeOrder[nextIndex]);
  };

  const getThemeIcon = () => {
    switch (theme) {
      case 'light':
        return <SunIcon />;
      case 'dark':
        return <MoonIcon />;
      case 'system':
        return <ComputerIcon />;
      default:
        return <SunIcon />;
    }
  };

  const getThemeLabel = () => {
    switch (theme) {
      case 'light':
        return 'Light';
      case 'dark':
        return 'Dark';
      case 'system':
        return 'System';
      default:
        return 'Light';
    }
  };

  return (
    <button
      onClick={cycleTheme}
      className={cn(
        baseClasses,
        showLabel ? 'px-3 space-x-2' : ''
      )}
      aria-label={`Current theme: ${getThemeLabel()}. Click to change theme.`}
      title={`Current: ${getThemeLabel()}. Click to cycle themes.`}
    >
      {getThemeIcon()}
      {showLabel && (
        <span className="text-sm font-medium">
          {getThemeLabel()}
        </span>
      )}
    </button>
  );
}

// Icon components
const SunIcon: React.FC = () => (
  <svg
    className="w-5 h-5"
    fill="none"
    stroke="currentColor"
    viewBox="0 0 24 24"
    aria-hidden="true"
  >
    <path
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth={2}
      d="M12 3v1m0 16v1m9-9h-1M4 12H3m15.364 6.364l-.707-.707M6.343 6.343l-.707-.707m12.728 0l-.707.707M6.343 17.657l-.707.707M16 12a4 4 0 11-8 0 4 4 0 018 0z"
    />
  </svg>
);

const MoonIcon: React.FC = () => (
  <svg
    className="w-5 h-5"
    fill="none"
    stroke="currentColor"
    viewBox="0 0 24 24"
    aria-hidden="true"
  >
    <path
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth={2}
      d="M20.354 15.354A9 9 0 018.646 3.646 9.003 9.003 0 0012 21a9.003 9.003 0 008.354-5.646z"
    />
  </svg>
);

const ComputerIcon: React.FC = () => (
  <svg
    className="w-5 h-5"
    fill="none"
    stroke="currentColor"
    viewBox="0 0 24 24"
    aria-hidden="true"
  >
    <path
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth={2}
      d="M9.75 17L9 20l-1 1h8l-1-1-.75-3M3 13h18M5 17h14a2 2 0 002-2V5a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z"
    />
  </svg>
);

const ChevronDownIcon: React.FC = () => (
  <svg
    className="w-4 h-4"
    fill="none"
    stroke="currentColor"
    viewBox="0 0 24 24"
    aria-hidden="true"
  >
    <path
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth={2}
      d="M19 9l-7 7-7-7"
    />
  </svg>
);

/**
 * Compact Theme Status Indicator
 * Shows current theme without taking up much space
 */
export function ThemeIndicator({ className }: { className?: string }) {
  const { theme, resolvedTheme } = useThemeContext();

  return (
    <div
      className={cn(
        'inline-flex items-center space-x-1 px-2 py-1 rounded text-xs',
        'bg-background-secondary dark:bg-dark-background-secondary',
        'text-text-tertiary dark:text-dark-text-tertiary',
        'border border-border-subtle dark:border-dark-border-subtle',
        className
      )}
      title={`Theme: ${theme} (resolved: ${resolvedTheme})`}
    >
      <div className={cn(
        'w-2 h-2 rounded-full',
        resolvedTheme === 'light' ? 'bg-yellow-400' : 'bg-blue-400'
      )} />
      <span className="capitalize">{theme}</span>
    </div>
  );
}