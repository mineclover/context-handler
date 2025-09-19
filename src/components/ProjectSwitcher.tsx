/**
 * ProjectSwitcher - Project selection and management component
 * Allows users to switch between projects and manage project contexts
 */

import React, { useState, useEffect } from 'react';
import { ProjectContext } from '../models/ProjectContext';
import DatabaseService from '../services/DatabaseService';

interface ProjectSwitcherProps {
  activeProject?: ProjectContext;
  onProjectChange: (project: ProjectContext) => void;
  onCreateProject?: () => void;
  className?: string;
}

interface NewProjectModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (project: Omit<ProjectContext, 'id' | 'createdAt' | 'lastActiveAt' | 'isActive'>) => void;
}

const NewProjectModal: React.FC<NewProjectModalProps> = ({
  isOpen,
  onClose,
  onSubmit
}) => {
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    tags: [] as string[],
    tagInput: '',
  });

  const [errors, setErrors] = useState<{ [key: string]: string }>({});

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    const newErrors: { [key: string]: string } = {};

    // Validation
    if (!formData.name.trim()) {
      newErrors.name = 'Project name is required';
    }

    if (formData.name.length > 100) {
      newErrors.name = 'Project name must be less than 100 characters';
    }

    if (formData.description.length > 500) {
      newErrors.description = 'Description must be less than 500 characters';
    }

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      return;
    }

    // Submit project
    const projectData: Omit<ProjectContext, 'id' | 'createdAt' | 'lastActiveAt' | 'isActive'> = {
      name: formData.name.trim(),
      description: formData.description.trim() || undefined,
      settings: {
        logRetentionDays: 30,
        maxEventsPerSession: 10000,
        enableRealTimeSync: true,
        enableMetricsCollection: true,
        hookPatterns: [],
        logLevels: ['error', 'warn', 'info']
      }
    };

    onSubmit(projectData);
    handleClose();
  };

  const handleClose = () => {
    setFormData({
      name: '',
      description: '',
      tags: [],
      tagInput: '',
    });
    setErrors({});
    onClose();
  };

  const addTag = () => {
    const tag = formData.tagInput.trim();
    if (tag && !formData.tags.includes(tag)) {
      setFormData(prev => ({
        ...prev,
        tags: [...prev.tags, tag],
        tagInput: ''
      }));
    }
  };

  const removeTag = (tagToRemove: string) => {
    setFormData(prev => ({
      ...prev,
      tags: prev.tags.filter(tag => tag !== tagToRemove)
    }));
  };

  const handleTagInputKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      addTag();
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg shadow-lg w-full max-w-md mx-4">
        <div className="px-6 py-4 border-b border-gray-200">
          <h2 className="text-lg font-semibold text-gray-900">Create New Project</h2>
        </div>

        <form onSubmit={handleSubmit} className="px-6 py-4 space-y-4">
          {/* Name */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Project Name *
            </label>
            <input
              type="text"
              value={formData.name}
              onChange={(e) => setFormData(prev => ({ ...prev, name: e.target.value }))}
              className={`w-full px-3 py-2 border rounded-md text-sm focus:outline-none focus:ring-1 focus:ring-blue-500 ${
                errors.name ? 'border-red-300' : 'border-gray-300'
              }`}
              placeholder="My Claude Code Project"
            />
            {errors.name && (
              <p className="mt-1 text-sm text-red-600">{errors.name}</p>
            )}
          </div>

          {/* Description */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Description
            </label>
            <textarea
              value={formData.description}
              onChange={(e) => setFormData(prev => ({ ...prev, description: e.target.value }))}
              rows={3}
              className={`w-full px-3 py-2 border rounded-md text-sm focus:outline-none focus:ring-1 focus:ring-blue-500 ${
                errors.description ? 'border-red-300' : 'border-gray-300'
              }`}
              placeholder="Project description..."
            />
            {errors.description && (
              <p className="mt-1 text-sm text-red-600">{errors.description}</p>
            )}
          </div>


          {/* Tags */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Tags
            </label>
            <div className="flex flex-wrap gap-1 mb-2">
              {formData.tags.map((tag, index) => (
                <span
                  key={index}
                  className="inline-flex items-center px-2 py-1 rounded text-xs bg-blue-100 text-blue-800"
                >
                  {tag}
                  <button
                    type="button"
                    onClick={() => removeTag(tag)}
                    className="ml-1 text-blue-600 hover:text-blue-800"
                  >
                    ×
                  </button>
                </span>
              ))}
            </div>
            <div className="flex">
              <input
                type="text"
                value={formData.tagInput}
                onChange={(e) => setFormData(prev => ({ ...prev, tagInput: e.target.value }))}
                onKeyPress={handleTagInputKeyPress}
                className="flex-1 px-3 py-2 border border-gray-300 rounded-l-md text-sm focus:outline-none focus:ring-1 focus:ring-blue-500"
                placeholder="Add a tag..."
              />
              <button
                type="button"
                onClick={addTag}
                className="px-3 py-2 bg-gray-100 border border-l-0 border-gray-300 rounded-r-md text-sm hover:bg-gray-200"
              >
                Add
              </button>
            </div>
          </div>
        </form>

        <div className="px-6 py-4 border-t border-gray-200 flex justify-end space-x-3">
          <button
            type="button"
            onClick={handleClose}
            className="px-4 py-2 text-sm text-gray-700 bg-gray-100 rounded hover:bg-gray-200"
          >
            Cancel
          </button>
          <button
            onClick={handleSubmit}
            className="px-4 py-2 text-sm text-white bg-blue-600 rounded hover:bg-blue-700"
          >
            Create Project
          </button>
        </div>
      </div>
    </div>
  );
};

export const ProjectSwitcher: React.FC<ProjectSwitcherProps> = ({
  activeProject,
  onProjectChange,
  onCreateProject,
  className = ''
}) => {
  const [projects, setProjects] = useState<ProjectContext[]>([]);
  const [loading, setLoading] = useState(false);
  const [showModal, setShowModal] = useState(false);
  const [dropdownOpen, setDropdownOpen] = useState(false);

  // Load projects on mount
  useEffect(() => {
    loadProjects();
  }, []);

  const loadProjects = async () => {
    try {
      setLoading(true);
      const allProjects = await DatabaseService.getAllProjects();
      setProjects(allProjects);
    } catch (error) {
      console.error('Failed to load projects:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleProjectSelect = async (project: ProjectContext) => {
    try {
      if (project.id) {
        await DatabaseService.setActiveProject(project.id);
        onProjectChange(project);
        setDropdownOpen(false);
      }
    } catch (error) {
      console.error('Failed to set active project:', error);
    }
  };

  const handleCreateProject = async (projectData: Omit<ProjectContext, 'id' | 'createdAt' | 'lastActiveAt' | 'isActive'>) => {
    try {
      const newProject: ProjectContext = {
        ...projectData,
        id: crypto.randomUUID(),
        createdAt: Date.now(),
        lastActiveAt: Date.now(),
        isActive: true,
      };

      const projectId = await DatabaseService.addProject(newProject);
      await DatabaseService.setActiveProject(projectId);

      await loadProjects();
      onProjectChange(newProject);
      onCreateProject?.();
    } catch (error) {
      console.error('Failed to create project:', error);
    }
  };

  const getProjectInitials = (name: string): string => {
    return name
      .split(' ')
      .map(word => word.charAt(0).toUpperCase())
      .slice(0, 2)
      .join('');
  };

  const formatLastActive = (timestamp?: number): string => {
    if (!timestamp) return 'Never';

    const now = Date.now();
    const diff = now - timestamp;

    if (diff < 60 * 1000) return 'Just now';
    if (diff < 60 * 60 * 1000) return `${Math.floor(diff / (60 * 1000))} min ago`;
    if (diff < 24 * 60 * 60 * 1000) return `${Math.floor(diff / (60 * 60 * 1000))} hours ago`;
    return new Date(timestamp).toLocaleDateString();
  };

  return (
    <div className={`relative ${className}`}>
      {/* Current project button */}
      <button
        onClick={() => setDropdownOpen(!dropdownOpen)}
        className="flex items-center space-x-3 px-4 py-2 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-blue-500 w-full text-left"
      >
        {activeProject ? (
          <>
            <div className="w-8 h-8 bg-blue-600 rounded-full flex items-center justify-center text-white text-sm font-medium">
              {getProjectInitials(activeProject.name)}
            </div>
            <div className="flex-1 min-w-0">
              <div className="text-sm font-medium text-gray-900 truncate">
                {activeProject.name}
              </div>
              <div className="text-xs text-gray-500">
                Last active: {formatLastActive(activeProject.lastActiveAt)}
              </div>
            </div>
          </>
        ) : (
          <div className="text-sm text-gray-500">Select a project...</div>
        )}

        <svg
          className={`w-4 h-4 text-gray-400 transition-transform ${
            dropdownOpen ? 'rotate-180' : ''
          }`}
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
        </svg>
      </button>

      {/* Dropdown */}
      {dropdownOpen && (
        <div className="absolute top-full left-0 right-0 mt-1 bg-white border border-gray-200 rounded-lg shadow-lg z-10 max-h-80 overflow-y-auto">
          {loading ? (
            <div className="px-4 py-8 text-center text-gray-500">
              Loading projects...
            </div>
          ) : (
            <>
              {/* Project list */}
              {projects.map((project) => (
                <button
                  key={project.id}
                  onClick={() => handleProjectSelect(project)}
                  className={`w-full flex items-center space-x-3 px-4 py-3 text-left hover:bg-gray-50 border-b border-gray-100 ${
                    project.isActive ? 'bg-blue-50' : ''
                  }`}
                >
                  <div className="w-8 h-8 bg-gray-600 rounded-full flex items-center justify-center text-white text-sm font-medium">
                    {getProjectInitials(project.name)}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center">
                      <div className="text-sm font-medium text-gray-900 truncate">
                        {project.name}
                      </div>
                      {project.isActive && (
                        <span className="ml-2 w-2 h-2 bg-green-400 rounded-full"></span>
                      )}
                    </div>
                    <div className="text-xs text-gray-500 truncate">
                      {project.description || 'No description'}
                    </div>
                    <div className="text-xs text-gray-400">
                      {formatLastActive(project.lastActiveAt)}
                    </div>
                  </div>
                </button>
              ))}

              {projects.length === 0 && (
                <div className="px-4 py-8 text-center text-gray-500">
                  No projects found
                </div>
              )}

              {/* Create new project button */}
              <button
                onClick={() => setShowModal(true)}
                className="w-full flex items-center space-x-3 px-4 py-3 text-left hover:bg-gray-50 border-t border-gray-200"
              >
                <div className="w-8 h-8 bg-green-600 rounded-full flex items-center justify-center text-white">
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                  </svg>
                </div>
                <div>
                  <div className="text-sm font-medium text-gray-900">
                    Create New Project
                  </div>
                  <div className="text-xs text-gray-500">
                    Start tracking a new project
                  </div>
                </div>
              </button>
            </>
          )}
        </div>
      )}

      {/* New project modal */}
      <NewProjectModal
        isOpen={showModal}
        onClose={() => setShowModal(false)}
        onSubmit={handleCreateProject}
      />

      {/* Click outside to close */}
      {dropdownOpen && (
        <div
          className="fixed inset-0 z-0"
          onClick={() => setDropdownOpen(false)}
        />
      )}
    </div>
  );
};

export default ProjectSwitcher;