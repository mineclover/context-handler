/**
 * ThemeContext.tsx - React context for theme management
 * Provides theme state and controls throughout the application
 */

import React, { createContext, useContext, ReactNode } from 'react';
import { useTheme, Theme } from '../hooks/useTheme';

interface ThemeContextType {
  theme: Theme;
  resolvedTheme: 'light' | 'dark';
  setTheme: (theme: Theme) => void;
  toggleTheme: () => void;
  isDark: boolean;
  isLight: boolean;
}

const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

interface ThemeProviderProps {
  children: ReactNode;
  defaultTheme?: Theme;
}

/**
 * Theme Provider Component
 * Wraps the application to provide theme context to all components
 */
export function ThemeProvider({ children, defaultTheme = 'system' }: ThemeProviderProps) {
  const themeHook = useTheme();

  const contextValue: ThemeContextType = {
    ...themeHook,
    isDark: themeHook.resolvedTheme === 'dark',
    isLight: themeHook.resolvedTheme === 'light',
  };

  return (
    <ThemeContext.Provider value={contextValue}>
      {children}
    </ThemeContext.Provider>
  );
}

/**
 * Custom hook to consume theme context
 * Throws error if used outside ThemeProvider
 */
export function useThemeContext(): ThemeContextType {
  const context = useContext(ThemeContext);

  if (context === undefined) {
    throw new Error('useThemeContext must be used within a ThemeProvider');
  }

  return context;
}

/**
 * Higher-order component for theme-aware components
 */
export function withTheme<P extends object>(
  Component: React.ComponentType<P & { theme: ThemeContextType }>
) {
  return function ThemedComponent(props: P) {
    const theme = useThemeContext();
    return <Component {...props} theme={theme} />;
  };
}

/**
 * Theme-aware conditional rendering components
 */
export const LightModeOnly: React.FC<{ children: ReactNode }> = ({ children }) => {
  const { isLight } = useThemeContext();
  return isLight ? <>{children}</> : null;
};

export const DarkModeOnly: React.FC<{ children: ReactNode }> = ({ children }) => {
  const { isDark } = useThemeContext();
  return isDark ? <>{children}</> : null;
};

/**
 * Theme-aware styling utilities
 */
export const themeClasses = {
  // Background classes
  background: {
    primary: 'bg-background dark:bg-dark-background',
    secondary: 'bg-background-secondary dark:bg-dark-background-secondary',
    tertiary: 'bg-background-tertiary dark:bg-dark-background-tertiary',
  },

  // Surface classes
  surface: {
    default: 'bg-surface dark:bg-dark-surface',
    elevated: 'bg-surface-elevated dark:bg-dark-surface-elevated',
    overlay: 'bg-surface-overlay dark:bg-dark-surface-overlay',
  },

  // Text classes
  text: {
    primary: 'text-text-primary dark:text-dark-text-primary',
    secondary: 'text-text-secondary dark:text-dark-text-secondary',
    tertiary: 'text-text-tertiary dark:text-dark-text-tertiary',
    inverse: 'text-text-inverse dark:text-dark-text-inverse',
    muted: 'text-text-muted dark:text-dark-text-muted',
  },

  // Border classes
  border: {
    default: 'border-border dark:border-dark-border',
    strong: 'border-border-strong dark:border-dark-border-strong',
    subtle: 'border-border-subtle dark:border-dark-border-subtle',
  },

  // Combined utility classes
  card: 'bg-surface dark:bg-dark-surface border border-border dark:border-dark-border',
  input: 'bg-background dark:bg-dark-background border-border dark:border-dark-border text-text-primary dark:text-dark-text-primary',
  button: {
    primary: 'bg-primary-600 hover:bg-primary-700 text-white',
    secondary: 'bg-surface dark:bg-dark-surface text-text-primary dark:text-dark-text-primary border border-border dark:border-dark-border hover:bg-background-secondary dark:hover:bg-dark-background-secondary',
    ghost: 'text-text-secondary dark:text-dark-text-secondary hover:bg-background-secondary dark:hover:bg-dark-background-secondary',
  },
} as const;

/**
 * Utility function to combine theme classes with custom classes
 */
export function cn(...classes: (string | undefined | false)[]): string {
  return classes.filter(Boolean).join(' ');
}