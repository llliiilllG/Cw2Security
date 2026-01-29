import { LogEntry } from '../types';

const LOGS_KEY = 'aura_activity_logs';

export const loggerService = {
  /**
   * Log an activity
   */
  log: (action: LogEntry['action'], details: string, userId?: string) => {
    try {
      const logsStr = localStorage.getItem(LOGS_KEY);
      const logs: LogEntry[] = logsStr ? JSON.parse(logsStr) : [];
      
      const newEntry: LogEntry = {
        id: Date.now().toString() + Math.random().toString().slice(2, 6),
        timestamp: new Date().toISOString(),
        action,
        details,
        userId,
        ip: '127.0.0.1' // Mock IP, in real app this comes from request headers
      };

      // Keep only last 100 logs for client-side storage efficiency
      const updatedLogs = [newEntry, ...logs].slice(0, 100);
      
      localStorage.setItem(LOGS_KEY, JSON.stringify(updatedLogs));
      
      // In a real app, this would send data to a backend monitoring service
      console.log(`%c[AUDIT] ${action}:`, 'color: #d4af37; font-weight: bold;', details);
    } catch (e) {
      console.error("Failed to write log", e);
    }
  },
  
  /**
   * Retrieve logs (For admin dashboard or user activity view)
   */
  getLogs: (): LogEntry[] => {
    const logsStr = localStorage.getItem(LOGS_KEY);
    return logsStr ? JSON.parse(logsStr) : [];
  }
};
