/**
 * 安全稽核日誌系統
 * 記錄所有敏感資料的存取和修改操作
 */

import { saveSecure, getSecure } from "@/lib/secure-storage";

/**
 * 稽核日誌事件類型
 */
export enum AuditEventType {
  // 認證相關
  LOGIN = "LOGIN",
  LOGOUT = "LOGOUT",
  LOGIN_FAILED = "LOGIN_FAILED",
  BIOMETRIC_LOGIN = "BIOMETRIC_LOGIN",
  BIOMETRIC_LOGIN_FAILED = "BIOMETRIC_LOGIN_FAILED",

  // Token 相關
  TOKEN_CREATED = "TOKEN_CREATED",
  TOKEN_REFRESHED = "TOKEN_REFRESHED",
  TOKEN_EXPIRED = "TOKEN_EXPIRED",
  TOKEN_REVOKED = "TOKEN_REVOKED",

  // 安全儲存相關
  SECURE_DATA_READ = "SECURE_DATA_READ",
  SECURE_DATA_WRITE = "SECURE_DATA_WRITE",
  SECURE_DATA_DELETE = "SECURE_DATA_DELETE",

  // 敏感操作
  PASSWORD_CHANGED = "PASSWORD_CHANGED",
  BIOMETRIC_ENABLED = "BIOMETRIC_ENABLED",
  BIOMETRIC_DISABLED = "BIOMETRIC_DISABLED",
  BIOMETRIC_VERIFICATION = "BIOMETRIC_VERIFICATION",
  PASSWORD_VERIFICATION = "PASSWORD_VERIFICATION",
  OTP_VERIFICATION = "OTP_VERIFICATION",
  VERIFICATION_FAILED = "VERIFICATION_FAILED",

  // 安全事件
  SUSPICIOUS_ACTIVITY = "SUSPICIOUS_ACTIVITY",
  SECURITY_ALERT = "SECURITY_ALERT",
  CERTIFICATE_PINNING_FAILED = "CERTIFICATE_PINNING_FAILED",
  HTTPS_VIOLATION = "HTTPS_VIOLATION",

  // 帳戶管理
  ACCOUNT_UNLOCKED = "ACCOUNT_UNLOCKED",
  LOGIN_ATTEMPTS_RESET = "LOGIN_ATTEMPTS_RESET",
  ALERTS_CLEARED = "ALERTS_CLEARED",
}

/**
 * 稽核日誌記錄
 */
export interface AuditLog {
  id: string;
  timestamp: number;
  eventType: AuditEventType;
  userId?: string;
  description: string;
  details?: Record<string, any>;
  ipAddress?: string;
  userAgent?: string;
  severity: "LOW" | "MEDIUM" | "HIGH" | "CRITICAL";
}

/**
 * 稽核日誌存儲
 */
const AUDIT_LOGS_KEY = "security_audit_logs";
const MAX_AUDIT_LOGS = 1000; // 最多儲存 1000 條記錄

/**
 * 生成唯一 ID
 */
function generateId(): string {
  return `${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
}

/**
 * 記錄稽核日誌
 */
export async function logAuditEvent(
  eventType: AuditEventType,
  description: string,
  options?: {
    userId?: string;
    details?: Record<string, any>;
    ipAddress?: string;
    userAgent?: string;
    severity?: "LOW" | "MEDIUM" | "HIGH" | "CRITICAL";
  }
): Promise<AuditLog> {
  try {
    const auditLog: AuditLog = {
      id: generateId(),
      timestamp: Date.now(),
      eventType,
      description,
      userId: options?.userId,
      details: options?.details,
      ipAddress: options?.ipAddress,
      userAgent: options?.userAgent,
      severity: options?.severity || "LOW",
    };

    // 取得現有的日誌
    const existingLogs = await getAuditLogs();

    // 新增新日誌
    existingLogs.push(auditLog);

    // 保留最近的 MAX_AUDIT_LOGS 條記錄
    if (existingLogs.length > MAX_AUDIT_LOGS) {
      existingLogs.splice(0, existingLogs.length - MAX_AUDIT_LOGS);
    }

    // 儲存更新後的日誌
    await saveSecure(AUDIT_LOGS_KEY, JSON.stringify(existingLogs));

    console.log(`[AuditLog] ${eventType}: ${description}`);

    return auditLog;
  } catch (error) {
    console.error("[AuditLog] Error logging audit event:", error);
    throw error;
  }
}

/**
 * 取得所有稽核日誌
 */
export async function getAuditLogs(): Promise<AuditLog[]> {
  try {
    const logsJson = await getSecure(AUDIT_LOGS_KEY);

    if (!logsJson) {
      return [];
    }

    return JSON.parse(logsJson) as AuditLog[];
  } catch (error) {
    console.error("[AuditLog] Error retrieving audit logs:", error);
    return [];
  }
}

/**
 * 按事件類型篩選稽核日誌
 */
export async function getAuditLogsByType(eventType: AuditEventType): Promise<AuditLog[]> {
  try {
    const logs = await getAuditLogs();
    return logs.filter((log) => log.eventType === eventType);
  } catch (error) {
    console.error("[AuditLog] Error filtering audit logs by type:", error);
    return [];
  }
}

/**
 * 按用戶 ID 篩選稽核日誌
 */
export async function getAuditLogsByUserId(userId: string): Promise<AuditLog[]> {
  try {
    const logs = await getAuditLogs();
    return logs.filter((log) => log.userId === userId);
  } catch (error) {
    console.error("[AuditLog] Error filtering audit logs by user ID:", error);
    return [];
  }
}

/**
 * 按日期範圍篩選稽核日誌
 */
export async function getAuditLogsByDateRange(
  startTime: number,
  endTime: number
): Promise<AuditLog[]> {
  try {
    const logs = await getAuditLogs();
    return logs.filter((log) => log.timestamp >= startTime && log.timestamp <= endTime);
  } catch (error) {
    console.error("[AuditLog] Error filtering audit logs by date range:", error);
    return [];
  }
}

/**
 * 按嚴重程度篩選稽核日誌
 */
export async function getAuditLogsBySeverity(
  severity: "LOW" | "MEDIUM" | "HIGH" | "CRITICAL"
): Promise<AuditLog[]> {
  try {
    const logs = await getAuditLogs();
    return logs.filter((log) => log.severity === severity);
  } catch (error) {
    console.error("[AuditLog] Error filtering audit logs by severity:", error);
    return [];
  }
}

/**
 * 取得最近的 N 條稽核日誌
 */
export async function getRecentAuditLogs(count: number = 50): Promise<AuditLog[]> {
  try {
    const logs = await getAuditLogs();
    return logs.slice(-count).reverse();
  } catch (error) {
    console.error("[AuditLog] Error retrieving recent audit logs:", error);
    return [];
  }
}

/**
 * 清除舊的稽核日誌（超過指定天數）
 */
export async function clearOldAuditLogs(daysOld: number = 30): Promise<number> {
  try {
    const logs = await getAuditLogs();
    const cutoffTime = Date.now() - daysOld * 24 * 60 * 60 * 1000;

    const filteredLogs = logs.filter((log) => log.timestamp > cutoffTime);
    const removedCount = logs.length - filteredLogs.length;

    if (removedCount > 0) {
      await saveSecure(AUDIT_LOGS_KEY, JSON.stringify(filteredLogs));
      console.log(`[AuditLog] Cleared ${removedCount} old audit logs`);
    }

    return removedCount;
  } catch (error) {
    console.error("[AuditLog] Error clearing old audit logs:", error);
    return 0;
  }
}

/**
 * 匯出稽核日誌為 JSON
 */
export async function exportAuditLogsAsJson(): Promise<string> {
  try {
    const logs = await getAuditLogs();
    return JSON.stringify(logs, null, 2);
  } catch (error) {
    console.error("[AuditLog] Error exporting audit logs:", error);
    return "[]";
  }
}

/**
 * 匯出稽核日誌為 CSV
 */
export async function exportAuditLogsAsCsv(): Promise<string> {
  try {
    const logs = await getAuditLogs();

    if (logs.length === 0) {
      return "";
    }

    // CSV 標題
    const headers = [
      "ID",
      "Timestamp",
      "Event Type",
      "User ID",
      "Description",
      "Severity",
      "IP Address",
    ];

    // CSV 行
    const rows = logs.map((log) => [
      log.id,
      new Date(log.timestamp).toISOString(),
      log.eventType,
      log.userId || "",
      log.description,
      log.severity,
      log.ipAddress || "",
    ]);

    // 組合 CSV
    const csv = [
      headers.join(","),
      ...rows.map((row) => row.map((cell) => `"${cell}"`).join(",")),
    ].join("\n");

    return csv;
  } catch (error) {
    console.error("[AuditLog] Error exporting audit logs as CSV:", error);
    return "";
  }
}

/**
 * 取得稽核日誌統計
 */
export async function getAuditLogStatistics(): Promise<{
  totalLogs: number;
  eventTypeCounts: Record<string, number>;
  severityCounts: Record<string, number>;
  oldestLog?: AuditLog;
  newestLog?: AuditLog;
}> {
  try {
    const logs = await getAuditLogs();

    const eventTypeCounts: Record<string, number> = {};
    const severityCounts: Record<string, number> = {};

    logs.forEach((log) => {
      eventTypeCounts[log.eventType] = (eventTypeCounts[log.eventType] || 0) + 1;
      severityCounts[log.severity] = (severityCounts[log.severity] || 0) + 1;
    });

    return {
      totalLogs: logs.length,
      eventTypeCounts,
      severityCounts,
      oldestLog: logs[0],
      newestLog: logs[logs.length - 1],
    };
  } catch (error) {
    console.error("[AuditLog] Error getting audit log statistics:", error);
    return {
      totalLogs: 0,
      eventTypeCounts: {},
      severityCounts: {},
    };
  }
}

/**
 * 取得稽核日誌摘要
 */
export async function getAuditLogSummary(): Promise<string> {
  try {
    const stats = await getAuditLogStatistics();

    return `
安全稽核日誌摘要:
- 總日誌數: ${stats.totalLogs}
- 事件類型: ${Object.keys(stats.eventTypeCounts).length}
- 最舊日誌: ${stats.oldestLog ? new Date(stats.oldestLog.timestamp).toLocaleString() : "無"}
- 最新日誌: ${stats.newestLog ? new Date(stats.newestLog.timestamp).toLocaleString() : "無"}
- 高危事件: ${stats.severityCounts["HIGH"] || 0}
- 關鍵事件: ${stats.severityCounts["CRITICAL"] || 0}
    `.trim();
  } catch (error) {
    console.error("[AuditLog] Error getting summary:", error);
    return "無法取得稽核日誌摘要";
  }
}
