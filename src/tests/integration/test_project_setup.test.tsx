import { describe, test, expect, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import '@testing-library/jest-dom';

// These imports will fail until we implement the components - this is expected in TDD
import App from '../../App';
import DatabaseService from '../../services/DatabaseService';
// import { ProjectContext } from '../../models/ProjectContext'; // Unused in current test

describe('First-time Project Setup Integration', () => {
  beforeEach(async () => {
    // This will fail until DatabaseService is implemented
    await DatabaseService.initialize();
    await DatabaseService.clearAllData();
  });

  afterEach(async () => {
    await DatabaseService.clearAllData();
  });

  test('should guide user through first-time project setup flow', async () => {
    // This test MUST fail initially - components don't exist yet

    const user = userEvent.setup();

    // Render the main app
    render(<App />);

    // Should show welcome/setup screen for new users
    expect(screen.getByTestId('welcome-screen')).toBeInTheDocument();
    expect(screen.getByText(/Welcome to Claude Code Hooks Logger/i)).toBeInTheDocument();

    // Should have "Create New Project" button
    const createProjectButton = screen.getByRole('button', { name: /Create New Project/i });
    expect(createProjectButton).toBeInTheDocument();

    await user.click(createProjectButton);

    // Should show project setup form
    await waitFor(() => {
      expect(screen.getByTestId('project-setup-form')).toBeInTheDocument();
    });

    // Fill out project details
    const projectNameInput = screen.getByLabelText(/Project Name/i);
    const projectDescInput = screen.getByLabelText(/Description/i);

    await user.type(projectNameInput, 'My Claude Code Project');
    await user.type(projectDescInput, 'Testing Claude Code hooks for authentication features');

    // Configure project settings
    const logRetentionSlider = screen.getByLabelText(/Log Retention Days/i);
    const enableRealtimeCheckbox = screen.getByLabelText(/Enable Real-time Sync/i);
    const enableMetricsCheckbox = screen.getByLabelText(/Enable Metrics Collection/i);

    // Adjust settings
    fireEvent.change(logRetentionSlider, { target: { value: '7' } });
    expect(enableRealtimeCheckbox).toBeChecked(); // Should be default enabled
    expect(enableMetricsCheckbox).toBeChecked(); // Should be default enabled

    // Add hook patterns
    const hookPatternsInput = screen.getByLabelText(/Hook Patterns/i);
    await user.type(hookPatternsInput, 'user-*, auth-*, tool-*');

    // Select log levels
    // const debugCheckbox = screen.getByLabelText(/Debug/i); // Unused
    const infoCheckbox = screen.getByLabelText(/Info/i);
    const warnCheckbox = screen.getByLabelText(/Warn/i);
    const errorCheckbox = screen.getByLabelText(/Error/i);

    await user.click(infoCheckbox);
    await user.click(warnCheckbox);
    await user.click(errorCheckbox);

    // Submit project creation
    const createButton = screen.getByRole('button', { name: /Create Project/i });
    await user.click(createButton);

    // Should show loading state
    await waitFor(() => {
      expect(screen.getByTestId('project-creation-loading')).toBeInTheDocument();
    });

    // Should navigate to main dashboard
    await waitFor(() => {
      expect(screen.getByTestId('main-dashboard')).toBeInTheDocument();
    }, { timeout: 5000 });

    // Should display project info in header
    expect(screen.getByText('My Claude Code Project')).toBeInTheDocument();

    // Should show empty state for events
    expect(screen.getByTestId('empty-events-state')).toBeInTheDocument();
    expect(screen.getByText(/No hook events yet/i)).toBeInTheDocument();

    // Should show project statistics
    const projectStats = screen.getByTestId('project-statistics');
    expect(projectStats).toBeInTheDocument();
    expect(screen.getByText(/0 Events/i)).toBeInTheDocument();
    expect(screen.getByText(/0 Sessions/i)).toBeInTheDocument();

    // Verify project was saved to IndexedDB
    const savedProjects = await DatabaseService.getAllProjects();
    expect(savedProjects).toHaveLength(1);

    const savedProject = savedProjects[0];
    expect(savedProject.name).toBe('My Claude Code Project');
    expect(savedProject.description).toBe('Testing Claude Code hooks for authentication features');
    expect(savedProject.settings.logRetentionDays).toBe(7);
    expect(savedProject.settings.enableRealTimeSync).toBe(true);
    expect(savedProject.settings.enableMetricsCollection).toBe(true);
    expect(savedProject.settings.hookPatterns).toContain('user-*');
    expect(savedProject.settings.logLevels).not.toContain('debug');
    expect(savedProject.settings.logLevels).toContain('info');
  });

  test('should validate required fields in project setup', async () => {
    // This test MUST fail - validation not implemented yet

    const user = userEvent.setup();
    render(<App />);

    const createProjectButton = screen.getByRole('button', { name: /Create New Project/i });
    await user.click(createProjectButton);

    // Try to submit empty form
    const createButton = screen.getByRole('button', { name: /Create Project/i });
    await user.click(createButton);

    // Should show validation errors
    await waitFor(() => {
      expect(screen.getByText(/Project name is required/i)).toBeInTheDocument();
    });

    // Project name should have minimum length
    const projectNameInput = screen.getByLabelText(/Project Name/i);
    await user.type(projectNameInput, 'A');
    await user.click(createButton);

    await waitFor(() => {
      expect(screen.getByText(/Project name must be at least 3 characters/i)).toBeInTheDocument();
    });

    // Log retention should have valid range
    const logRetentionSlider = screen.getByLabelText(/Log Retention Days/i);
    fireEvent.change(logRetentionSlider, { target: { value: '0' } });
    await user.click(createButton);

    await waitFor(() => {
      expect(screen.getByText(/Log retention must be at least 1 day/i)).toBeInTheDocument();
    });
  });

  test('should handle project creation errors gracefully', async () => {
    // This test MUST fail - error handling not implemented yet

    const user = userEvent.setup();

    // Mock database failure
    // Mock not working in vitest - this test will need updating for vitest
    // jest.spyOn(DatabaseService, 'createProject').mockRejectedValue(new Error('Database connection failed'));

    render(<App />);

    const createProjectButton = screen.getByRole('button', { name: /Create New Project/i });
    await user.click(createProjectButton);

    // Fill form with valid data
    const projectNameInput = screen.getByLabelText(/Project Name/i);
    await user.type(projectNameInput, 'Test Project');

    const createButton = screen.getByRole('button', { name: /Create Project/i });
    await user.click(createButton);

    // Should show error message
    await waitFor(() => {
      expect(screen.getByTestId('project-creation-error')).toBeInTheDocument();
      expect(screen.getByText(/Failed to create project/i)).toBeInTheDocument();
      expect(screen.getByText(/Database connection failed/i)).toBeInTheDocument();
    });

    // Should allow retry
    const retryButton = screen.getByRole('button', { name: /Retry/i });
    expect(retryButton).toBeInTheDocument();

    // Should stay on setup form (not navigate away)
    expect(screen.getByTestId('project-setup-form')).toBeInTheDocument();
  });

  test('should support multiple projects and project switching', async () => {
    // This test MUST fail - project switching not implemented yet

    const user = userEvent.setup();

    // Create first project
    render(<App />);
    const createProjectButton = screen.getByRole('button', { name: /Create New Project/i });
    await user.click(createProjectButton);

    const projectNameInput = screen.getByLabelText(/Project Name/i);
    await user.type(projectNameInput, 'Frontend Project');

    const createButton = screen.getByRole('button', { name: /Create Project/i });
    await user.click(createButton);

    await waitFor(() => {
      expect(screen.getByTestId('main-dashboard')).toBeInTheDocument();
    });

    // Should have project switcher
    const projectSwitcher = screen.getByTestId('project-switcher');
    expect(projectSwitcher).toBeInTheDocument();
    expect(screen.getByText('Frontend Project')).toBeInTheDocument();

    // Create second project
    const newProjectButton = screen.getByRole('button', { name: /New Project/i });
    await user.click(newProjectButton);

    // Should show project creation form again
    await waitFor(() => {
      expect(screen.getByTestId('project-setup-form')).toBeInTheDocument();
    });

    const secondProjectNameInput = screen.getByLabelText(/Project Name/i);
    await user.type(secondProjectNameInput, 'Backend Project');

    const createSecondButton = screen.getByRole('button', { name: /Create Project/i });
    await user.click(createSecondButton);

    await waitFor(() => {
      expect(screen.getByTestId('main-dashboard')).toBeInTheDocument();
    });

    // Should show new project as active
    expect(screen.getByText('Backend Project')).toBeInTheDocument();

    // Should be able to switch between projects
    await user.click(projectSwitcher);

    const projectDropdown = screen.getByTestId('project-dropdown');
    expect(projectDropdown).toBeInTheDocument();
    expect(screen.getByText('Frontend Project')).toBeInTheDocument();
    expect(screen.getByText('Backend Project')).toBeInTheDocument();

    // Switch to first project
    const frontendOption = screen.getByText('Frontend Project');
    await user.click(frontendOption);

    await waitFor(() => {
      expect(screen.getByText('Frontend Project')).toBeInTheDocument();
    });

    // Verify both projects exist in database
    const allProjects = await DatabaseService.getAllProjects();
    expect(allProjects).toHaveLength(2);
    expect(allProjects.map((p: any) => p.name)).toContain('Frontend Project');
    expect(allProjects.map((p: any) => p.name)).toContain('Backend Project');
  });
});