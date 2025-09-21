import { useState, useEffect } from 'react';
import styles from './AgentActivity.module.css';

interface AgentActivityProps {
  projectId: string;
  activeAgents: number;
}

interface Agent {
  id: string;
  name: string;
  type: string;
  status: 'active' | 'idle' | 'busy';
  currentTask?: string;
  performance: {
    tasksCompleted: number;
    successRate: number;
    averageTaskDuration: number;
  };
}

export function AgentActivity({ projectId, activeAgents }: AgentActivityProps) {
  const [agents, setAgents] = useState<Agent[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Mock agent data for demonstration
    // In production, this would fetch from the orchestration service
    const mockAgents: Agent[] = [
      {
        id: 'agent-1',
        name: 'Frontend Agent',
        type: 'frontend_developer',
        status: 'busy',
        currentTask: 'Implementing user authentication UI',
        performance: {
          tasksCompleted: 12,
          successRate: 95,
          averageTaskDuration: 45,
        },
      },
      {
        id: 'agent-2',
        name: 'Backend Agent',
        type: 'backend_developer',
        status: 'active',
        currentTask: 'Setting up database schemas',
        performance: {
          tasksCompleted: 8,
          successRate: 88,
          averageTaskDuration: 62,
        },
      },
      {
        id: 'agent-3',
        name: 'QA Agent',
        type: 'qa_engineer',
        status: 'idle',
        performance: {
          tasksCompleted: 15,
          successRate: 92,
          averageTaskDuration: 32,
        },
      },
      {
        id: 'agent-4',
        name: 'DevOps Agent',
        type: 'devops_engineer',
        status: 'busy',
        currentTask: 'Configuring CI/CD pipeline',
        performance: {
          tasksCompleted: 6,
          successRate: 100,
          averageTaskDuration: 78,
        },
      },
    ];

    // Simulate loading delay
    setTimeout(() => {
      setAgents(mockAgents);
      setLoading(false);
    }, 500);
  }, [projectId]);

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'busy':
        return '#3182ce';
      case 'active':
        return '#48bb78';
      case 'idle':
        return '#ed8936';
      default:
        return '#a0aec0';
    }
  };

  const getStatusText = (status: string) => {
    switch (status) {
      case 'busy':
        return 'Working';
      case 'active':
        return 'Available';
      case 'idle':
        return 'Idle';
      default:
        return status;
    }
  };

  const formatAgentType = (type: string) => {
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

  if (loading) {
    return (
      <div className={styles.activity}>
        <div className={styles.header}>
          <h2 className={styles.title}>Agent Activity</h2>
        </div>
        <div className={styles.loading}>
          <div className={styles.spinner}></div>
          <p>Loading agents...</p>
        </div>
      </div>
    );
  }

  return (
    <div className={styles.activity}>
      <div className={styles.header}>
        <h2 className={styles.title}>Agent Activity</h2>
        <div className={styles.activeBadge}>{activeAgents} Active</div>
      </div>

      <div className={styles.content}>
        <div className={styles.summary}>
          <div className={styles.summaryItem}>
            <div className={styles.summaryValue}>{agents.length}</div>
            <div className={styles.summaryLabel}>Total Agents</div>
          </div>
          <div className={styles.summaryItem}>
            <div className={styles.summaryValue}>
              {agents.reduce(
                (sum, agent) => sum + agent.performance.tasksCompleted,
                0
              )}
            </div>
            <div className={styles.summaryLabel}>Tasks Completed</div>
          </div>
          <div className={styles.summaryItem}>
            <div className={styles.summaryValue}>
              {Math.round(
                agents.reduce(
                  (sum, agent) => sum + agent.performance.successRate,
                  0
                ) / agents.length
              )}
              %
            </div>
            <div className={styles.summaryLabel}>Avg Success Rate</div>
          </div>
        </div>

        <div className={styles.agentList}>
          {agents.map(agent => (
            <div key={agent.id} className={styles.agentCard}>
              <div className={styles.agentHeader}>
                <div className={styles.agentInfo}>
                  <div className={styles.agentName}>{agent.name}</div>
                  <div className={styles.agentType}>
                    {formatAgentType(agent.type)}
                  </div>
                </div>
                <div
                  className={styles.statusBadge}
                  style={{ backgroundColor: getStatusColor(agent.status) }}
                >
                  {getStatusText(agent.status)}
                </div>
              </div>

              {agent.currentTask && (
                <div className={styles.currentTask}>
                  <div className={styles.taskLabel}>Current Task:</div>
                  <div className={styles.taskText}>{agent.currentTask}</div>
                </div>
              )}

              <div className={styles.performanceMetrics}>
                <div className={styles.metric}>
                  <span className={styles.metricLabel}>Tasks:</span>
                  <span className={styles.metricValue}>
                    {agent.performance.tasksCompleted}
                  </span>
                </div>
                <div className={styles.metric}>
                  <span className={styles.metricLabel}>Success:</span>
                  <span className={styles.metricValue}>
                    {agent.performance.successRate}%
                  </span>
                </div>
                <div className={styles.metric}>
                  <span className={styles.metricLabel}>Avg Time:</span>
                  <span className={styles.metricValue}>
                    {formatDuration(agent.performance.averageTaskDuration)}
                  </span>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
