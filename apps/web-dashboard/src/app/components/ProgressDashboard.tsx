import { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import styles from './ProgressDashboard.module.css';
import { ProjectOverview } from './ProjectOverview';
import { TaskBreakdown } from './TaskBreakdown';
import { TaskList } from './TaskList';
import { AgentActivity } from './AgentActivity';
import { useProjectStatus } from '../hooks/useProjectStatus';
import { useWebSocket } from '../hooks/useWebSocket';

export function ProgressDashboard() {
  const { projectId } = useParams();
  const [selectedProject, setSelectedProject] = useState<string>(
    projectId || 'demo-project'
  );

  const {
    project,
    progress,
    taskStats,
    metrics,
    timeline,
    loading,
    error,
    refetch,
  } = useProjectStatus(selectedProject);

  // Real-time updates via WebSocket
  useWebSocket(selectedProject, refetch);

  useEffect(() => {
    if (projectId && projectId !== selectedProject) {
      setSelectedProject(projectId);
    }
  }, [projectId, selectedProject]);

  if (loading) {
    return (
      <div className={styles.dashboard}>
        <div className={styles.loading}>
          <div className={styles.spinner}></div>
          <p>Loading project status...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className={styles.dashboard}>
        <div className={styles.error}>
          <h2>Error loading project</h2>
          <p>{error}</p>
          <button onClick={refetch} className={styles.retryButton}>
            Retry
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className={styles.dashboard}>
      <header className={styles.header}>
        <div className={styles.headerContent}>
          <h1 className={styles.title}>Progress Monitoring Dashboard</h1>
          <div className={styles.headerActions}>
            <select
              value={selectedProject}
              onChange={e => setSelectedProject(e.target.value)}
              className={styles.projectSelector}
            >
              <option value="demo-project">Demo Project</option>
              <option value="sample-app">Sample App</option>
              <option value="new-feature">New Feature</option>
            </select>
            <button onClick={refetch} className={styles.refreshButton}>
              <span className={styles.refreshIcon}>↻</span>
              Refresh
            </button>
          </div>
        </div>
      </header>

      <div className={styles.grid}>
        <div className={styles.gridItem}>
          <ProjectOverview
            project={project}
            progress={progress}
            metrics={metrics}
            timeline={timeline}
          />
        </div>

        <div className={styles.gridItem}>
          <TaskBreakdown taskStats={taskStats} />
        </div>

        <div className={styles.gridItem}>
          <AgentActivity
            projectId={selectedProject}
            activeAgents={metrics?.activeAgents || 0}
          />
        </div>

        <div className={styles.gridItemWide}>
          <TaskList projectId={selectedProject} onTaskUpdate={refetch} />
        </div>
      </div>
    </div>
  );
}
