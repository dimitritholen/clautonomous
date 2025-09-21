import { useState, useEffect } from 'react';
import styles from './TaskList.module.css';

interface TaskListProps {
  projectId: string;
  onTaskUpdate?: () => void;
}

interface Task {
  id: string;
  type: string;
  status: string;
  priority: number;
  progress: number;
  assignedTo?: string;
  input: {
    type: string;
    data: Record<string, unknown>;
  };
  output?: {
    type: string;
    data: Record<string, unknown>;
    quality_score?: number;
  };
  estimatedDuration?: number;
  actualDuration?: number;
  createdAt: string;
  startedAt?: string;
  completedAt?: string;
  error?: {
    code: string;
    message: string;
    recoverable: boolean;
  };
}

export function TaskList({ projectId }: TaskListProps) {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<string>('all');
  const [sortBy, setSortBy] = useState<string>('created');

  useEffect(() => {
    // Mock task data for demonstration
    // In production, this would fetch from the orchestration service
    const mockTasks: Task[] = [
      {
        id: 'task-1',
        type: 'code_generation',
        status: 'completed',
        priority: 8,
        progress: 100,
        assignedTo: 'Frontend Agent',
        input: {
          type: 'component_spec',
          data: { component: 'UserAuthForm', framework: 'react' },
        },
        output: {
          type: 'source_code',
          data: { files: ['UserAuthForm.tsx', 'UserAuthForm.test.tsx'] },
          quality_score: 95,
        },
        estimatedDuration: 45,
        actualDuration: 42,
        createdAt: new Date(Date.now() - 3600000 * 2).toISOString(),
        startedAt: new Date(Date.now() - 3600000 * 1.5).toISOString(),
        completedAt: new Date(Date.now() - 3600000 * 0.8).toISOString(),
      },
      {
        id: 'task-2',
        type: 'testing',
        status: 'in_progress',
        priority: 6,
        progress: 65,
        assignedTo: 'QA Agent',
        input: {
          type: 'test_spec',
          data: {
            feature: 'user_authentication',
            coverage: 'unit_integration',
          },
        },
        estimatedDuration: 30,
        createdAt: new Date(Date.now() - 3600000 * 1.5).toISOString(),
        startedAt: new Date(Date.now() - 3600000 * 1).toISOString(),
      },
      {
        id: 'task-3',
        type: 'architecture_design',
        status: 'pending',
        priority: 9,
        progress: 0,
        input: {
          type: 'requirement_spec',
          data: { module: 'payment_processing', scalability: 'high' },
        },
        estimatedDuration: 60,
        createdAt: new Date(Date.now() - 3600000 * 0.5).toISOString(),
      },
      {
        id: 'task-4',
        type: 'deployment',
        status: 'failed',
        priority: 7,
        progress: 30,
        assignedTo: 'DevOps Agent',
        input: {
          type: 'deployment_config',
          data: { environment: 'staging', service: 'api_gateway' },
        },
        error: {
          code: 'DEPLOYMENT_FAILED',
          message: 'Container failed to start due to port conflict',
          recoverable: true,
        },
        estimatedDuration: 25,
        actualDuration: 15,
        createdAt: new Date(Date.now() - 3600000 * 0.8).toISOString(),
        startedAt: new Date(Date.now() - 3600000 * 0.3).toISOString(),
      },
      {
        id: 'task-5',
        type: 'review',
        status: 'waiting_for_dependencies',
        priority: 5,
        progress: 0,
        input: {
          type: 'code_review',
          data: { pull_request: 'PR-123', scope: 'security_audit' },
        },
        estimatedDuration: 20,
        createdAt: new Date(Date.now() - 3600000 * 0.2).toISOString(),
      },
    ];

    // Simulate loading delay
    setTimeout(() => {
      setTasks(mockTasks);
      setLoading(false);
    }, 800);
  }, [projectId]);

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'completed':
        return '#48bb78';
      case 'in_progress':
        return '#3182ce';
      case 'pending':
        return '#ed8936';
      case 'failed':
        return '#e53e3e';
      case 'waiting_for_dependencies':
        return '#9f7aea';
      case 'blocked':
        return '#a0aec0';
      case 'cancelled':
        return '#718096';
      default:
        return '#4a5568';
    }
  };

  const getStatusText = (status: string) => {
    switch (status) {
      case 'in_progress':
        return 'In Progress';
      case 'waiting_for_dependencies':
        return 'Waiting';
      case 'blocked':
        return 'Blocked';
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

  const getPriorityColor = (priority: number) => {
    if (priority >= 8) return '#e53e3e';
    if (priority >= 6) return '#ed8936';
    if (priority >= 4) return '#3182ce';
    return '#48bb78';
  };

  const formatTaskType = (type: string) => {
    return type
      .split('_')
      .map(word => word.charAt(0).toUpperCase() + word.slice(1))
      .join(' ');
  };

  const formatDuration = (minutes: number) => {
    if (minutes < 60) return `${minutes}m`;
    const hours = Math.floor(minutes / 60);
    const mins = Math.round(minutes % 60);
    return `${hours}h ${mins}m`;
  };

  const formatTimeAgo = (timestamp: string) => {
    const now = Date.now();
    const diff = now - new Date(timestamp).getTime();
    const hours = Math.floor(diff / (1000 * 60 * 60));
    const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));

    if (hours > 0) return `${hours}h ago`;
    return `${minutes}m ago`;
  };

  const filteredTasks = tasks.filter(task => {
    if (filter === 'all') return true;
    return task.status === filter;
  });

  const sortedTasks = [...filteredTasks].sort((a, b) => {
    switch (sortBy) {
      case 'priority':
        return b.priority - a.priority;
      case 'status':
        return a.status.localeCompare(b.status);
      case 'progress':
        return b.progress - a.progress;
      case 'created':
      default:
        return (
          new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
        );
    }
  });

  if (loading) {
    return (
      <div className={styles.taskList}>
        <div className={styles.header}>
          <h2 className={styles.title}>Task Details</h2>
        </div>
        <div className={styles.loading}>
          <div className={styles.spinner}></div>
          <p>Loading tasks...</p>
        </div>
      </div>
    );
  }

  return (
    <div className={styles.taskList}>
      <div className={styles.header}>
        <h2 className={styles.title}>Task Details</h2>
        <div className={styles.controls}>
          <select
            value={filter}
            onChange={e => setFilter(e.target.value)}
            className={styles.filter}
          >
            <option value="all">All Tasks</option>
            <option value="pending">Pending</option>
            <option value="in_progress">In Progress</option>
            <option value="completed">Completed</option>
            <option value="failed">Failed</option>
            <option value="waiting_for_dependencies">Waiting</option>
          </select>
          <select
            value={sortBy}
            onChange={e => setSortBy(e.target.value)}
            className={styles.sort}
          >
            <option value="created">Sort by Created</option>
            <option value="priority">Sort by Priority</option>
            <option value="status">Sort by Status</option>
            <option value="progress">Sort by Progress</option>
          </select>
        </div>
      </div>

      <div className={styles.content}>
        {sortedTasks.length === 0 ? (
          <div className={styles.empty}>
            <p>No tasks found for the selected filter.</p>
          </div>
        ) : (
          <div className={styles.grid}>
            {sortedTasks.map(task => (
              <div key={task.id} className={styles.taskCard}>
                <div className={styles.taskHeader}>
                  <div className={styles.taskInfo}>
                    <div className={styles.taskType}>
                      {formatTaskType(task.type)}
                    </div>
                    <div className={styles.taskId}>#{task.id.slice(-6)}</div>
                  </div>
                  <div className={styles.taskBadges}>
                    <div
                      className={styles.priorityBadge}
                      style={{
                        backgroundColor: getPriorityColor(task.priority),
                      }}
                    >
                      P{task.priority}
                    </div>
                    <div
                      className={styles.statusBadge}
                      style={{ backgroundColor: getStatusColor(task.status) }}
                    >
                      {getStatusText(task.status)}
                    </div>
                  </div>
                </div>

                <div className={styles.progressSection}>
                  <div className={styles.progressHeader}>
                    <span className={styles.progressLabel}>Progress</span>
                    <span className={styles.progressValue}>
                      {task.progress}%
                    </span>
                  </div>
                  <div className={styles.progressBar}>
                    <div
                      className={styles.progressFill}
                      style={{
                        width: `${task.progress}%`,
                        backgroundColor: getStatusColor(task.status),
                      }}
                    ></div>
                  </div>
                </div>

                {task.assignedTo && (
                  <div className={styles.assignment}>
                    <span className={styles.assignmentLabel}>Assigned to:</span>
                    <span className={styles.assignmentValue}>
                      {task.assignedTo}
                    </span>
                  </div>
                )}

                <div className={styles.taskDetails}>
                  <div className={styles.detail}>
                    <span className={styles.detailLabel}>Created:</span>
                    <span className={styles.detailValue}>
                      {formatTimeAgo(task.createdAt)}
                    </span>
                  </div>
                  {task.estimatedDuration && (
                    <div className={styles.detail}>
                      <span className={styles.detailLabel}>Est. Duration:</span>
                      <span className={styles.detailValue}>
                        {formatDuration(task.estimatedDuration)}
                      </span>
                    </div>
                  )}
                  {task.actualDuration && (
                    <div className={styles.detail}>
                      <span className={styles.detailLabel}>
                        Actual Duration:
                      </span>
                      <span className={styles.detailValue}>
                        {formatDuration(task.actualDuration)}
                      </span>
                    </div>
                  )}
                  {task.output?.quality_score && (
                    <div className={styles.detail}>
                      <span className={styles.detailLabel}>Quality Score:</span>
                      <span className={styles.detailValue}>
                        {task.output.quality_score}%
                      </span>
                    </div>
                  )}
                </div>

                {task.error && (
                  <div className={styles.error}>
                    <div className={styles.errorHeader}>
                      <span className={styles.errorCode}>
                        {task.error.code}
                      </span>
                      <span className={styles.errorRecoverable}>
                        {task.error.recoverable ? 'Recoverable' : 'Fatal'}
                      </span>
                    </div>
                    <div className={styles.errorMessage}>
                      {task.error.message}
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
