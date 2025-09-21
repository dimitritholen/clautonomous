import { useEffect, useRef } from 'react';

// Types for Socket.io (defined locally to avoid dependency issues)
interface Socket {
  on: (event: string, callback: (...args: unknown[]) => void) => void;
  emit: (event: string, data?: unknown) => void;
  disconnect: () => void;
}

export function useWebSocket(projectId: string, onUpdate: () => void) {
  const socketRef = useRef<Socket | null>(null);

  useEffect(() => {
    if (!projectId) return;

    // Try to load socket.io-client dynamically
    // This allows the app to work even if socket.io-client isn't installed
    let socket: Socket | null = null;

    const initWebSocket = async () => {
      try {
        // Dynamic import for socket.io-client
        const { io } = await import('socket.io-client');

        socket = io('http://localhost:3001', {
          transports: ['websocket', 'polling'],
          timeout: 5000,
        });

        socketRef.current = socket;

        // Subscribe to project-specific events
        socket.on('connect', () => {
          console.log('Connected to real-time updates');
          socket!.emit('subscribe', { projectId });
        });

        socket.on('disconnect', () => {
          console.log('Disconnected from real-time updates');
        });

        // Listen for project events
        socket.on('project_updated', data => {
          if (data.projectId === projectId) {
            console.log('Project updated:', data);
            onUpdate();
          }
        });

        socket.on('task_updated', data => {
          if (data.projectId === projectId) {
            console.log('Task updated:', data);
            onUpdate();
          }
        });

        socket.on('agent_activity', data => {
          if (data.projectId === projectId) {
            console.log('Agent activity:', data);
            onUpdate();
          }
        });

        // Handle connection errors gracefully
        socket.on('connect_error', () => {
          console.warn('WebSocket connection failed, falling back to polling');
        });
      } catch {
        console.warn('Socket.io-client not available, using polling fallback');
        // WebSocket functionality will be disabled, but app will still work
      }
    };

    initWebSocket();

    // Cleanup on unmount
    return () => {
      if (socketRef.current) {
        socketRef.current.emit('unsubscribe', { projectId });
        socketRef.current.disconnect();
        socketRef.current = null;
      }
    };
  }, [projectId, onUpdate]);

  // For demo purposes, simulate real-time updates when no WebSocket is available
  useEffect(() => {
    if (!projectId) return;

    const interval = setInterval(() => {
      // Only trigger updates occasionally to simulate real activity
      if (Math.random() < 0.1) {
        // 10% chance every 5 seconds
        console.log('Simulated real-time update');
        onUpdate();
      }
    }, 5000);

    return () => clearInterval(interval);
  }, [projectId, onUpdate]);

  return socketRef.current;
}
