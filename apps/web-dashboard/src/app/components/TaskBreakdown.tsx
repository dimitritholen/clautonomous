import styles from './TaskBreakdown.module.css';

interface TaskBreakdownProps {
  taskStats: {
    total: number;
    completed: number;
    inProgress: number;
    pending: number;
    failed: number;
  };
}

export function TaskBreakdown({ taskStats }: TaskBreakdownProps) {
  const { total, completed, inProgress, pending, failed } = taskStats;

  const getPercentage = (value: number) => {
    return total > 0 ? Math.round((value / total) * 100) : 0;
  };

  const taskCategories = [
    {
      label: 'Completed',
      value: completed,
      percentage: getPercentage(completed),
      color: '#48bb78',
      icon: '✓',
    },
    {
      label: 'In Progress',
      value: inProgress,
      percentage: getPercentage(inProgress),
      color: '#3182ce',
      icon: '▶',
    },
    {
      label: 'Pending',
      value: pending,
      percentage: getPercentage(pending),
      color: '#ed8936',
      icon: '⏳',
    },
    {
      label: 'Failed',
      value: failed,
      percentage: getPercentage(failed),
      color: '#e53e3e',
      icon: '✗',
    },
  ];

  return (
    <div className={styles.breakdown}>
      <div className={styles.header}>
        <h2 className={styles.title}>Task Breakdown</h2>
        <div className={styles.totalBadge}>{total} Total</div>
      </div>

      <div className={styles.content}>
        <div className={styles.chart}>
          <div className={styles.donutChart}>
            <svg width="120" height="120" className={styles.donutSvg}>
              <circle
                cx="60"
                cy="60"
                r="45"
                fill="none"
                stroke="#f1f5f9"
                strokeWidth="10"
              />
              {total > 0 && (
                <>
                  {/* Completed */}
                  <circle
                    cx="60"
                    cy="60"
                    r="45"
                    fill="none"
                    stroke="#48bb78"
                    strokeWidth="10"
                    strokeDasharray={`${(completed / total) * 283} 283`}
                    strokeDashoffset="0"
                    transform="rotate(-90 60 60)"
                  />
                  {/* In Progress */}
                  <circle
                    cx="60"
                    cy="60"
                    r="45"
                    fill="none"
                    stroke="#3182ce"
                    strokeWidth="10"
                    strokeDasharray={`${(inProgress / total) * 283} 283`}
                    strokeDashoffset={`-${(completed / total) * 283}`}
                    transform="rotate(-90 60 60)"
                  />
                  {/* Pending */}
                  <circle
                    cx="60"
                    cy="60"
                    r="45"
                    fill="none"
                    stroke="#ed8936"
                    strokeWidth="10"
                    strokeDasharray={`${(pending / total) * 283} 283`}
                    strokeDashoffset={`-${((completed + inProgress) / total) * 283}`}
                    transform="rotate(-90 60 60)"
                  />
                  {/* Failed */}
                  <circle
                    cx="60"
                    cy="60"
                    r="45"
                    fill="none"
                    stroke="#e53e3e"
                    strokeWidth="10"
                    strokeDasharray={`${(failed / total) * 283} 283`}
                    strokeDashoffset={`-${((completed + inProgress + pending) / total) * 283}`}
                    transform="rotate(-90 60 60)"
                  />
                </>
              )}
            </svg>
            <div className={styles.chartCenter}>
              <div className={styles.completionRate}>
                {getPercentage(completed)}%
              </div>
              <div className={styles.completionLabel}>Done</div>
            </div>
          </div>
        </div>

        <div className={styles.legend}>
          {taskCategories.map(category => (
            <div key={category.label} className={styles.legendItem}>
              <div className={styles.legendItemHeader}>
                <div
                  className={styles.legendIcon}
                  style={{ backgroundColor: category.color }}
                >
                  {category.icon}
                </div>
                <span className={styles.legendLabel}>{category.label}</span>
                <span className={styles.legendValue}>{category.value}</span>
              </div>
              <div className={styles.legendBar}>
                <div
                  className={styles.legendBarFill}
                  style={{
                    width: `${category.percentage}%`,
                    backgroundColor: category.color,
                  }}
                ></div>
              </div>
              <div className={styles.legendPercentage}>
                {category.percentage}%
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
