import styles from './app.module.css';
import { Route, Routes } from 'react-router-dom';
import { ProgressDashboard } from './components/ProgressDashboard';
import { ChatInterface } from './components/ChatInterface';
import { Navigation } from './components/Navigation';

export function App() {
  return (
    <div className={styles.app}>
      <Navigation />
      <main className={styles.main}>
        <Routes>
          <Route path="/" element={<ProgressDashboard />} />
          <Route path="/projects/:projectId" element={<ProgressDashboard />} />
          <Route path="/chat" element={<ChatInterface />} />
          <Route path="/chat/:projectId" element={<ChatInterface />} />
        </Routes>
      </main>
    </div>
  );
}

export default App;
