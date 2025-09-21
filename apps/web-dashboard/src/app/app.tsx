import styles from './app.module.css';
import { Route, Routes } from 'react-router-dom';
import { ProgressDashboard } from './components/ProgressDashboard';
import { Navigation } from './components/Navigation';

export function App() {
  return (
    <div className={styles.app}>
      <Navigation />
      <main className={styles.main}>
        <Routes>
          <Route path="/" element={<ProgressDashboard />} />
          <Route path="/projects/:projectId" element={<ProgressDashboard />} />
        </Routes>
      </main>
    </div>
  );
}

export default App;
