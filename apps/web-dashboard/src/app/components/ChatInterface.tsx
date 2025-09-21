import React, { useState, useRef, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import styles from './ChatInterface.module.css';
import { useChat, ChatMessage } from '../hooks/useChat';

export function ChatInterface() {
  const { projectId } = useParams();
  const [inputValue, setInputValue] = useState('');
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const { messages, isConnected, isTyping, error, sendMessage, clearMessages } =
    useChat(projectId);

  // Auto-scroll to bottom when new messages arrive
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isTyping]);

  // Focus input on mount
  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (inputValue.trim()) {
      sendMessage(inputValue);
      setInputValue('');
    }
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSubmit(e);
    }
  };

  const formatTimestamp = (timestamp: Date) => {
    return new Intl.DateTimeFormat('en-US', {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    }).format(timestamp);
  };

  const getSenderDisplayName = (message: ChatMessage) => {
    switch (message.sender) {
      case 'user':
        return 'You';
      case 'system':
        return 'System';
      case 'agent':
        return message.metadata?.agentType
          ? `${message.metadata.agentType} Agent`
          : 'AI Agent';
      default:
        return 'Unknown';
    }
  };

  const getSenderAvatar = (sender: ChatMessage['sender']) => {
    switch (sender) {
      case 'user':
        return '👤';
      case 'system':
        return '🏗️';
      case 'agent':
        return '🤖';
      default:
        return '❓';
    }
  };

  return (
    <div className={styles.chatInterface}>
      <header className={styles.header}>
        <div className={styles.headerContent}>
          <div className={styles.titleSection}>
            <h1 className={styles.title}>Chat Interface</h1>
            <div className={styles.projectInfo}>
              {projectId && (
                <span className={styles.projectIndicator}>
                  Project: {projectId.slice(-8)}
                </span>
              )}
              <div className={styles.connectionStatus}>
                <div
                  className={`${styles.statusDot} ${isConnected ? styles.connected : styles.disconnected}`}
                ></div>
                <span className={styles.statusText}>
                  {isConnected ? 'Connected' : 'Offline Mode'}
                </span>
              </div>
            </div>
          </div>

          <div className={styles.headerActions}>
            <button
              onClick={clearMessages}
              className={styles.clearButton}
              title="Clear chat history"
            >
              <span className={styles.clearIcon} role="img" aria-label="Delete">
                🗑️
              </span>
              Clear
            </button>
          </div>
        </div>
      </header>

      {error && (
        <div className={styles.errorBanner}>
          <span className={styles.errorIcon} role="img" aria-label="Warning">
            ⚠️
          </span>
          {error}
        </div>
      )}

      <div className={styles.chatContainer}>
        <div className={styles.messagesContainer}>
          {messages.length === 0 ? (
            <div className={styles.emptyState}>
              <div className={styles.emptyIcon}>
                <span role="img" aria-label="Chat bubble">
                  💬
                </span>
              </div>
              <h3 className={styles.emptyTitle}>Start a conversation</h3>
              <p className={styles.emptyDescription}>
                Send a message to begin interacting with the Ultrathink
                platform. You can ask questions, provide feedback, or discuss
                your project.
              </p>
            </div>
          ) : (
            <div className={styles.messagesList}>
              {messages.map(message => (
                <div
                  key={message.id}
                  className={`${styles.messageWrapper} ${styles[`${message.sender}Message`]}`}
                >
                  <div className={styles.messageAvatar}>
                    {getSenderAvatar(message.sender)}
                  </div>
                  <div className={styles.messageContent}>
                    <div className={styles.messageHeader}>
                      <span className={styles.messageSender}>
                        {getSenderDisplayName(message)}
                      </span>
                      <span className={styles.messageTimestamp}>
                        {formatTimestamp(message.timestamp)}
                      </span>
                    </div>
                    <div className={styles.messageText}>{message.content}</div>
                  </div>
                </div>
              ))}

              {isTyping && (
                <div
                  className={`${styles.messageWrapper} ${styles.agentMessage}`}
                >
                  <div className={styles.messageAvatar}>
                    <span role="img" aria-label="robot">
                      🤖
                    </span>
                  </div>
                  <div className={styles.messageContent}>
                    <div className={styles.messageHeader}>
                      <span className={styles.messageSender}>AI Agent</span>
                      <span className={styles.messageTimestamp}>typing...</span>
                    </div>
                    <div className={styles.typingIndicator}>
                      <div className={styles.typingDot}></div>
                      <div className={styles.typingDot}></div>
                      <div className={styles.typingDot}></div>
                    </div>
                  </div>
                </div>
              )}

              <div ref={messagesEndRef} />
            </div>
          )}
        </div>

        <form onSubmit={handleSubmit} className={styles.inputForm}>
          <div className={styles.inputContainer}>
            <input
              ref={inputRef}
              type="text"
              value={inputValue}
              onChange={e => setInputValue(e.target.value)}
              onKeyPress={handleKeyPress}
              placeholder="Type your message... (Press Enter to send)"
              className={styles.messageInput}
              maxLength={1000}
            />
            <button
              type="submit"
              disabled={!inputValue.trim()}
              className={styles.sendButton}
              title="Send message"
            >
              <span className={styles.sendIcon} role="img" aria-label="Send">
                📤
              </span>
            </button>
          </div>
          <div className={styles.inputHint}>
            <span>
              <span role="img" aria-label="Light bulb">
                💡
              </span>{' '}
              You can ask questions, provide feedback, or discuss your project
              progress
            </span>
          </div>
        </form>
      </div>
    </div>
  );
}
