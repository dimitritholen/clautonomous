import { useState, useEffect, useRef, useCallback } from 'react';

// Chat message interface
export interface ChatMessage {
  id: string;
  content: string;
  sender: 'user' | 'system' | 'agent';
  timestamp: Date;
  metadata?: {
    projectId?: string;
    agentType?: string;
  };
}

// Chat state interface
interface ChatState {
  messages: ChatMessage[];
  isConnected: boolean;
  isTyping: boolean;
  error: string | null;
}

// Socket interface (matching useWebSocket pattern)
interface Socket {
  on: (event: string, callback: (...args: unknown[]) => void) => void;
  emit: (event: string, data?: unknown) => void;
  disconnect: () => void;
}

export function useChat(projectId?: string) {
  const [state, setState] = useState<ChatState>({
    messages: [],
    isConnected: false,
    isTyping: false,
    error: null,
  });

  const socketRef = useRef<Socket | null>(null);
  const messagesRef = useRef<ChatMessage[]>([]);

  // Update messages ref when state changes
  useEffect(() => {
    messagesRef.current = state.messages;
  }, [state.messages]);

  // Add a new message to the chat
  const addMessage = useCallback(
    (message: Omit<ChatMessage, 'id' | 'timestamp'>) => {
      const newMessage: ChatMessage = {
        ...message,
        id: Date.now().toString() + Math.random().toString(36).substr(2, 9),
        timestamp: new Date(),
      };

      setState(prev => ({
        ...prev,
        messages: [...prev.messages, newMessage],
      }));

      return newMessage;
    },
    []
  );

  // Send a message
  const sendMessage = useCallback(
    (content: string) => {
      if (!content.trim()) return;

      // Add user message immediately
      const userMessage = addMessage({
        content: content.trim(),
        sender: 'user',
        metadata: { projectId },
      });

      // Emit to WebSocket if connected
      if (socketRef.current) {
        socketRef.current.emit('chat_message', {
          content: content.trim(),
          projectId,
          messageId: userMessage.id,
        });
      } else {
        // Fallback: simulate a system response
        setTimeout(() => {
          addMessage({
            content:
              'I received your message! The WebSocket connection is not available, but your feedback has been noted.',
            sender: 'system',
            metadata: { projectId },
          });
        }, 1000);
      }
    },
    [addMessage, projectId]
  );

  // Set typing indicator
  const setTyping = useCallback((isTyping: boolean) => {
    setState(prev => ({ ...prev, isTyping }));
  }, []);

  // Clear messages
  const clearMessages = useCallback(() => {
    setState(prev => ({ ...prev, messages: [] }));
  }, []);

  // Initialize WebSocket connection
  useEffect(() => {
    let socket: Socket | null = null;

    const initWebSocket = async () => {
      try {
        // Dynamic import for socket.io-client (matching useWebSocket pattern)
        const { io } = await import('socket.io-client');

        socket = io('http://localhost:3001', {
          transports: ['websocket', 'polling'],
          timeout: 5000,
        });

        socketRef.current = socket;

        // Connection events
        socket.on('connect', () => {
          console.log('Connected to chat service');
          setState(prev => ({ ...prev, isConnected: true, error: null }));

          // Subscribe to chat events
          socket!.emit('subscribe_chat', { projectId });
        });

        socket.on('disconnect', () => {
          console.log('Disconnected from chat service');
          setState(prev => ({ ...prev, isConnected: false }));
        });

        // Chat-specific events
        socket.on(
          'chat_message_response',
          (data: {
            content: string;
            sender: 'system' | 'agent';
            messageId?: string;
            agentType?: string;
          }) => {
            addMessage({
              content: data.content,
              sender: data.sender,
              metadata: {
                projectId,
                agentType: data.agentType,
              },
            });
          }
        );

        socket.on('agent_typing', (data: { isTyping: boolean }) => {
          setTyping(data.isTyping);
        });

        // Error handling
        socket.on('connect_error', () => {
          console.warn('Chat WebSocket connection failed');
          setState(prev => ({
            ...prev,
            isConnected: false,
            error: 'Connection failed, using fallback mode',
          }));
        });

        socket.on('chat_error', (data: { message: string }) => {
          setState(prev => ({ ...prev, error: data.message }));
        });
      } catch {
        console.warn(
          'Socket.io-client not available for chat, using fallback mode'
        );
        setState(prev => ({
          ...prev,
          isConnected: false,
          error: null, // Don't show error for missing dependency
        }));
      }
    };

    initWebSocket();

    // Add welcome message
    setTimeout(() => {
      addMessage({
        content: `Welcome to the Ultrathink chat interface! ${projectId ? `You're viewing project: ${projectId.slice(-8)}. ` : ''}How can I help you today?`,
        sender: 'system',
        metadata: { projectId },
      });
    }, 500);

    // Cleanup on unmount
    return () => {
      if (socketRef.current) {
        socketRef.current.emit('unsubscribe_chat', { projectId });
        socketRef.current.disconnect();
        socketRef.current = null;
      }
    };
  }, [projectId, addMessage, setTyping]);

  return {
    messages: state.messages,
    isConnected: state.isConnected,
    isTyping: state.isTyping,
    error: state.error,
    sendMessage,
    clearMessages,
  };
}
