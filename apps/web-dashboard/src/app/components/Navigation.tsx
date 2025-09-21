import { Link, useParams, useLocation } from 'react-router-dom';
import styles from './Navigation.module.css';

export function Navigation() {
  const { projectId } = useParams();
  const location = useLocation();

  return (
    <nav className={styles.nav}>
      <div className={styles.navContent}>
        <div className={styles.brand}>
          <Link to="/" className={styles.brandLink}>
            <div className={styles.logo}>UT</div>
            <span className={styles.brandText}>Ultrathink</span>
          </Link>
        </div>

        <div className={styles.navLinks}>
          <Link
            to="/"
            className={`${styles.navLink} ${location.pathname === '/' || location.pathname.startsWith('/projects/') ? styles.active : ''}`}
          >
            Dashboard
          </Link>
          <Link
            to="/chat"
            className={`${styles.navLink} ${location.pathname.startsWith('/chat') ? styles.active : ''}`}
          >
            Chat
          </Link>
          {projectId && (
            <span className={styles.projectIndicator}>
              Project: {projectId.slice(-8)}
            </span>
          )}
        </div>

        <div className={styles.status}>
          <div className={styles.statusIndicator}>
            <div className={`${styles.statusDot} ${styles.online}`}></div>
            <span className={styles.statusText}>Online</span>
          </div>
        </div>
      </div>
    </nav>
  );
}
