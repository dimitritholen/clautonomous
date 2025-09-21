import { useState, useEffect, useCallback } from 'react';

export interface ProjectStatusData {
  project: {
    id: string;
    name: string;
    status: string;
    description?: string;
  } | null;
  progress: number;
  taskStats: {
    total: number;
    completed: number;
    inProgress: number;
    pending: number;
    failed: number;
  };
  metrics: {
    totalTasks: number;
    activeAgents: number;
    averageTaskDuration: number;
    successRate: number;
  } | null;
  timeline: {
    createdAt: string;
    updatedAt: string;
    lastActivity: number;
  } | null;
}

export function useProjectStatus(projectId: string) {
  const [data, setData] = useState<ProjectStatusData>({
    project: null,
    progress: 0,
    taskStats: {
      total: 0,
      completed: 0,
      inProgress: 0,
      pending: 0,
      failed: 0,
    },
    metrics: null,
    timeline: null,
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchProjectStatus = useCallback(async () => {
    if (!projectId) return;

    try {
      setLoading(true);
      setError(null);

      // For demo purposes, we'll use mock data if the API fails
      // In production, this would make actual API calls to the orchestration service
      const response = await fetch(
        `http://localhost:3001/api/projects/${projectId}/status`
      ).catch(() => null);

      let projectData: ProjectStatusData;

      if (response && response.ok) {
        const apiData = await response.json();
        projectData = {
          project: apiData.data.project || {
            id: projectId,
            name: `Project ${projectId}`,
            status: 'in_development',
            description: 'AI-powered application development project',
          },
          progress: apiData.data.progress || 0,
          taskStats: apiData.data.taskStats || {
            total: 0,
            completed: 0,
            inProgress: 0,
            pending: 0,
            failed: 0,
          },
          metrics: apiData.data.metrics,
          timeline: apiData.data.timeline,
        };
      } else {
        // Mock data for development/demo
        projectData = {
          project: {
            id: projectId,
            name:
              projectId === 'demo-project'
                ? 'E-commerce Platform'
                : projectId === 'sample-app'
                  ? 'Social Media App'
                  : 'Feature Enhancement',
            status: 'in_development',
            description: 'AI-powered application development project',
          },
          progress: Math.floor(Math.random() * 80) + 10, // 10-90%
          taskStats: {
            total: 24,
            completed: 12,
            inProgress: 4,
            pending: 6,
            failed: 2,
          },
          metrics: {
            totalTasks: 24,
            activeAgents: 3,
            averageTaskDuration: 45.5,
            successRate: 85,
          },
          timeline: {
            createdAt: new Date(Date.now() - 86400000 * 3).toISOString(), // 3 days ago
            updatedAt: new Date().toISOString(),
            lastActivity: Date.now() - 3600000, // 1 hour ago
          },
        };
      }

      setData(projectData);
    } catch (err) {
      console.error('Error fetching project status:', err);
      setError(
        err instanceof Error ? err.message : 'Failed to fetch project status'
      );
    } finally {
      setLoading(false);
    }
  }, [projectId]);

  useEffect(() => {
    fetchProjectStatus();
  }, [fetchProjectStatus]);

  return {
    ...data,
    loading,
    error,
    refetch: fetchProjectStatus,
  };
}
