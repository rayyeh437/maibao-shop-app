/**
 * 日誌管理服務
 * 在生產環境中禁用調試日誌，保護應用安全
 */

type LogLevel = 'debug' | 'info' | 'warn' | 'error';

interface LogEntry {
  level: LogLevel;
  message: string;
  timestamp: string;
  context?: string;
  data?: any;
}

class Logger {
  private isDevelopment: boolean;
  private logHistory: LogEntry[] = [];
  private maxHistorySize = 100;

  constructor() {
    // 檢查是否為開發環境
    this.isDevelopment = process.env.NODE_ENV === 'development';
  }

  /**
   * 記錄調試信息
   * 僅在開發環境中輸出
   */
  debug(message: string, context?: string, data?: any): void {
    if (this.isDevelopment) {
      console.log(`[DEBUG] ${message}`, data);
      this.addToHistory('debug', message, context, data);
    }
  }

  /**
   * 記錄信息
   * 在開發環境中輸出，生產環境中不輸出
   */
  info(message: string, context?: string, data?: any): void {
    if (this.isDevelopment) {
      console.info(`[INFO] ${message}`, data);
    }
    this.addToHistory('info', message, context, data);
  }

  /**
   * 記錄警告
   * 在開發環境中輸出，生產環境中不輸出
   */
  warn(message: string, context?: string, data?: any): void {
    if (this.isDevelopment) {
      console.warn(`[WARN] ${message}`, data);
    }
    this.addToHistory('warn', message, context, data);
  }

  /**
   * 記錄錯誤
   * 始終輸出（生產環境中也會輸出）
   */
  error(message: string, context?: string, data?: any): void {
    console.error(`[ERROR] ${message}`, data);
    this.addToHistory('error', message, context, data);
  }

  /**
   * 記錄 API 請求（開發環境）
   */
  logApiRequest(method: string, url: string, data?: any): void {
    if (this.isDevelopment) {
      console.log(`[API] ${method} ${url}`, data);
    }
  }

  /**
   * 記錄 API 回應（開發環境）
   */
  logApiResponse(method: string, url: string, status: number, data?: any): void {
    if (this.isDevelopment) {
      console.log(`[API] ${method} ${url} - ${status}`, data);
    }
  }

  /**
   * 記錄安全事件（始終記錄）
   */
  logSecurityEvent(event: string, details?: any): void {
    const message = `[SECURITY] ${event}`;
    console.warn(message, details);
    this.addToHistory('warn', message, 'security', details);
  }

  /**
   * 記錄認證事件
   */
  logAuthEvent(event: string, details?: any): void {
    if (this.isDevelopment) {
      console.log(`[AUTH] ${event}`, details);
    }
    this.addToHistory('info', `[AUTH] ${event}`, 'auth', details);
  }

  /**
   * 記錄生物識別事件
   */
  logBiometricEvent(event: string, details?: any): void {
    if (this.isDevelopment) {
      console.log(`[BIOMETRIC] ${event}`, details);
    }
    this.addToHistory('info', `[BIOMETRIC] ${event}`, 'biometric', details);
  }

  /**
   * 添加到日誌歷史
   */
  private addToHistory(level: LogLevel, message: string, context?: string, data?: any): void {
    const entry: LogEntry = {
      level,
      message,
      timestamp: new Date().toISOString(),
      context,
      data: this.isDevelopment ? data : undefined, // 生產環境不保存詳細數據
    };

    this.logHistory.push(entry);

    // 限制歷史大小
    if (this.logHistory.length > this.maxHistorySize) {
      this.logHistory.shift();
    }
  }

  /**
   * 取得日誌歷史
   */
  getHistory(level?: LogLevel, context?: string): LogEntry[] {
    let filtered = this.logHistory;

    if (level) {
      filtered = filtered.filter((entry) => entry.level === level);
    }

    if (context) {
      filtered = filtered.filter((entry) => entry.context === context);
    }

    return filtered;
  }

  /**
   * 清除日誌歷史
   */
  clearHistory(): void {
    this.logHistory = [];
  }

  /**
   * 匯出日誌為 JSON
   */
  exportAsJson(): string {
    return JSON.stringify(this.logHistory, null, 2);
  }

  /**
   * 檢查是否為開發環境
   */
  isDev(): boolean {
    return this.isDevelopment;
  }

  /**
   * 檢查是否為生產環境
   */
  isProd(): boolean {
    return !this.isDevelopment;
  }
}

// 單例實例
export const logger = new Logger();

/**
 * 便利函數
 */
export const log = {
  debug: (message: string, context?: string, data?: any) => logger.debug(message, context, data),
  info: (message: string, context?: string, data?: any) => logger.info(message, context, data),
  warn: (message: string, context?: string, data?: any) => logger.warn(message, context, data),
  error: (message: string, context?: string, data?: any) => logger.error(message, context, data),
  security: (event: string, details?: any) => logger.logSecurityEvent(event, details),
  auth: (event: string, details?: any) => logger.logAuthEvent(event, details),
  biometric: (event: string, details?: any) => logger.logBiometricEvent(event, details),
  api: {
    request: (method: string, url: string, data?: any) => logger.logApiRequest(method, url, data),
    response: (method: string, url: string, status: number, data?: any) =>
      logger.logApiResponse(method, url, status, data),
  },
};
