import styles from './ProjectOverview.module.css';

interface ProjectOverviewProps {
  project: {
    id: string;
    name: string;
    status: string;
    description?: string;
  } | null;
  progress: number;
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

export function ProjectOverview({
  project,
  progress,
  metrics,
  timeline,
}: ProjectOverviewProps) {
  if (!project) {
    return (
      <div className={styles.overview}>
        <div className={styles.placeholder}>
          <p>No project selected</p>
        </div>
      </div>
    );
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'completed':
        return '#48bb78';
      case 'in_development':
        return '#3182ce';
      case 'testing':
        return '#ed8936';
      case 'failed':
        return '#e53e3e';
      case 'cancelled':
        return '#718096';
      default:
        return '#4a5568';
    }
  };

  const getStatusText = (status: string) => {
    switch (status) {
      case 'in_development':
        return 'In Development';
      case 'analyzing_requirements':
        return 'Analyzing Requirements';
      case 'planning':
        return 'Planning';
      case 'testing':
        return 'Testing';
      case 'deployment':
        return 'Deployment';
      case 'completed':
        return 'Completed';
      case 'failed':
        return 'Failed';
      case 'cancelled':
        return 'Cancelled';
      default:
        return status;
    }
  };

  const formatDuration = (minutes: number) => {
    if (minutes < 60) return `${minutes.toFixed(0)}m`;
    const hours = Math.floor(minutes / 60);
    const mins = Math.round(minutes % 60);
    return `${hours}h ${mins}m`;
  };

  const formatTimeAgo = (timestamp: number) => {
    const now = Date.now();
    const diff = now - timestamp;
    const hours = Math.floor(diff / (1000 * 60 * 60));
    const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));

    if (hours > 0) return `${hours}h ${minutes}m ago`;
    return `${minutes}m ago`;
  };

  return (
    <div className={styles.overview}>
      <div className={styles.header}>
        <h2 className={styles.title}>Project Overview</h2>
        <div
          className={styles.statusBadge}
          style={{ backgroundColor: getStatusColor(project.status) }}
        >
          {getStatusText(project.status)}
        </div>
      </div>

      <div className={styles.content}>
        <div className={styles.projectInfo}>
          <h3 className={styles.projectName}>{project.name}</h3>
          {project.description && (
            <p className={styles.description}>{project.description}</p>
          )}
        </div>

        <div className={styles.progressSection}>
          <div className={styles.progressHeader}>
            <span className={styles.progressLabel}>Overall Progress</span>
            <span className={styles.progressValue}>{progress}%</span>
          </div>
          <div className={styles.progressBar}>
            <div
              className={styles.progressFill}
              style={{ width: `${progress}%` }}
            ></div>
          </div>
        </div>

        {metrics && (
          <div className={styles.metricsGrid}>
            <div className={styles.metric}>
              <div className={styles.metricValue}>{metrics.totalTasks}</div>
              <div className={styles.metricLabel}>Total Tasks</div>
            </div>
            <div className={styles.metric}>
              <div className={styles.metricValue}>{metrics.activeAgents}</div>
              <div className={styles.metricLabel}>Active Agents</div>
            </div>
            <div className={styles.metric}>
              <div className={styles.metricValue}>
                {formatDuration(metrics.averageTaskDuration)}
              </div>
              <div className={styles.metricLabel}>Avg Duration</div>
            </div>
            <div className={styles.metric}>
              <div className={styles.metricValue}>{metrics.successRate}%</div>
              <div className={styles.metricLabel}>Success Rate</div>
            </div>
          </div>
        )}

        {timeline && (
          <div className={styles.timeline}>
            <div className={styles.timelineItem}>
              <span className={styles.timelineLabel}>Created:</span>
              <span className={styles.timelineValue}>
                {new Date(timeline.createdAt).toLocaleDateString()}
              </span>
            </div>
            <div className={styles.timelineItem}>
              <span className={styles.timelineLabel}>Last Activity:</span>
              <span className={styles.timelineValue}>
                {formatTimeAgo(timeline.lastActivity)}
              </span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
