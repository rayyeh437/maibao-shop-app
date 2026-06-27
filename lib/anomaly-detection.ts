/**
 * 異常活動檢測服務
 * 檢測連續登入失敗、異常登入地點等異常活動
 */

import { logAuditEvent, AuditEventType } from "@/lib/security-audit";

export interface LoginAttempt {
  timestamp: string;
  success: boolean;
  location?: {
    latitude: number;
    longitude: number;
    city?: string;
    country?: string;
  };
  deviceInfo?: {
    deviceId: string;
    osVersion: string;
    appVersion: string;
  };
}

export interface AnomalyAlert {
  id: string;
  type: "consecutive_failures" | "suspicious_location" | "account_lockdown";
  severity: "LOW" | "MEDIUM" | "HIGH" | "CRITICAL";
  message: string;
  timestamp: string;
  userId?: string;
  details?: any;
}

class AnomalyDetectionService {
  private loginAttempts: Map<string, LoginAttempt[]> = new Map();
  private consecutiveFailureThreshold = 5;
  private failureResetTime = 30 * 60 * 1000; // 30 分鐘
  private locationChangeThreshold = 100; // 公里
  private alerts: AnomalyAlert[] = [];
  private lockedAccounts: Set<string> = new Set();
  private lockoutDuration = 30 * 60 * 1000; // 30 分鐘

  /**
   * 記錄登入嘗試
   */
  recordLoginAttempt(
    userId: string,
    success: boolean,
    location?: LoginAttempt["location"],
    deviceInfo?: LoginAttempt["deviceInfo"]
  ): void {
    if (!this.loginAttempts.has(userId)) {
      this.loginAttempts.set(userId, []);
    }

    const attempts = this.loginAttempts.get(userId)!;
    attempts.push({
      timestamp: new Date().toISOString(),
      success,
      location,
      deviceInfo,
    });

    // 只保留最近 24 小時的嘗試記錄
    const oneDayAgo = Date.now() - 24 * 60 * 60 * 1000;
    this.loginAttempts.set(
      userId,
      attempts.filter((a) => new Date(a.timestamp).getTime() > oneDayAgo)
    );

    // 檢測異常活動
    if (!success) {
      this.detectConsecutiveFailures(userId);
    } else {
      this.detectSuspiciousLocation(userId, location);
    }
  }

  /**
   * 檢測連續登入失敗
   */
  private detectConsecutiveFailures(userId: string): void {
    const attempts = this.loginAttempts.get(userId) || [];
    const recentAttempts = attempts.slice(-this.consecutiveFailureThreshold);

    // 檢查最近的嘗試是否都失敗
    const allFailed = recentAttempts.length >= this.consecutiveFailureThreshold && 
                      recentAttempts.every((a) => !a.success);

    if (allFailed) {
      const alert: AnomalyAlert = {
        id: `alert_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
        type: "consecutive_failures",
        severity: "HIGH",
        message: `檢測到 ${this.consecutiveFailureThreshold} 次連續登入失敗`,
        timestamp: new Date().toISOString(),
        userId,
        details: {
          failureCount: this.consecutiveFailureThreshold,
          timeRange: `${recentAttempts.length} 次嘗試`,
        },
      };

      this.alerts.push(alert);
      this.triggerAlert(alert);

      // 如果失敗次數達到 10 次，鎖定帳戶
      if (attempts.filter((a) => !a.success).length >= 10) {
        this.lockAccount(userId);
      }
    }
  }

  /**
   * 檢測異常登入地點
   */
  private detectSuspiciousLocation(userId: string, currentLocation?: LoginAttempt["location"]): void {
    if (!currentLocation) return;

    const attempts = this.loginAttempts.get(userId) || [];
    const successfulAttempts = attempts.filter((a) => a.success && a.location);

    if (successfulAttempts.length === 0) return;

    // 取得最後一次成功登入的位置
    const lastLocation = successfulAttempts[successfulAttempts.length - 1].location;
    if (!lastLocation) return;

    // 計算距離
    const distance = this.calculateDistance(lastLocation, currentLocation);

    // 如果距離超過閾值，觸發警報
    if (distance > this.locationChangeThreshold) {
      const alert: AnomalyAlert = {
        id: `alert_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
        type: "suspicious_location",
        severity: "MEDIUM",
        message: `檢測到異常登入地點。距離上次登入位置 ${Math.round(distance)} 公里`,
        timestamp: new Date().toISOString(),
        userId,
        details: {
          lastLocation: `${lastLocation.city}, ${lastLocation.country}`,
          currentLocation: `${currentLocation.city}, ${currentLocation.country}`,
          distance: Math.round(distance),
        },
      };

      this.alerts.push(alert);
      this.triggerAlert(alert);
    }
  }

  /**
   * 計算兩點間的距離（Haversine 公式）
   */
  private calculateDistance(
    loc1: { latitude: number; longitude: number },
    loc2: { latitude: number; longitude: number }
  ): number {
    const R = 6371; // 地球半徑（公里）
    const dLat = ((loc2.latitude - loc1.latitude) * Math.PI) / 180;
    const dLon = ((loc2.longitude - loc1.longitude) * Math.PI) / 180;

    const a =
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos((loc1.latitude * Math.PI) / 180) *
        Math.cos((loc2.latitude * Math.PI) / 180) *
        Math.sin(dLon / 2) *
        Math.sin(dLon / 2);

    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return R * c;
  }

  /**
   * 鎖定帳戶
   */
  private lockAccount(userId: string): void {
    this.lockedAccounts.add(userId);

    const alert: AnomalyAlert = {
      id: `alert_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      type: "account_lockdown",
      severity: "CRITICAL",
      message: "由於多次登入失敗，您的帳戶已被鎖定。請聯繫客服。",
      timestamp: new Date().toISOString(),
      userId,
    };

    this.alerts.push(alert);
    this.triggerAlert(alert);

    // 自動解鎖
    setTimeout(() => {
      this.lockedAccounts.delete(userId);
    }, this.lockoutDuration);
  }

  /**
   * 觸發警報
   */
  private async triggerAlert(alert: AnomalyAlert): Promise<void> {
    // 記錄稽核事件
    await logAuditEvent(
      AuditEventType.SUSPICIOUS_ACTIVITY,
      alert.message,
      {
        userId: alert.userId,
        details: alert.details,
        severity: alert.severity,
      }
    );

    // TODO: 發送簡訊和推播通知
    // 這裡應該呼叫簡訊和推播通知服務
    console.log("[ANOMALY ALERT]", alert);
  }

  /**
   * 檢查帳戶是否被鎖定
   */
  isAccountLocked(userId: string): boolean {
    return this.lockedAccounts.has(userId);
  }

  /**
   * 手動解鎖帳戶
   */
  unlockAccount(userId: string): void {
    this.lockedAccounts.delete(userId);
  }

  /**
   * 取得用戶的登入嘗試記錄
   */
  getLoginAttempts(userId: string, limit: number = 10): LoginAttempt[] {
    const attempts = this.loginAttempts.get(userId) || [];
    return attempts.slice(-limit);
  }

  /**
   * 取得警報
   */
  getAlerts(userId?: string, limit: number = 10): AnomalyAlert[] {
    let filtered = this.alerts;

    if (userId) {
      filtered = filtered.filter((a) => a.userId === userId);
    }

    return filtered.slice(-limit);
  }

  /**
   * 清除警報
   */
  clearAlerts(userId?: string): void {
    if (userId) {
      this.alerts = this.alerts.filter((a) => a.userId !== userId);
    } else {
      this.alerts = [];
    }
  }

  /**
   * 取得帳戶統計
   */
  getAccountStats(userId: string): {
    totalAttempts: number;
    failedAttempts: number;
    successfulAttempts: number;
    failureRate: number;
    isLocked: boolean;
  } {
    const attempts = this.loginAttempts.get(userId) || [];
    const failedCount = attempts.filter((a) => !a.success).length;
    const successCount = attempts.filter((a) => a.success).length;

    return {
      totalAttempts: attempts.length,
      failedAttempts: failedCount,
      successfulAttempts: successCount,
      failureRate: attempts.length > 0 ? failedCount / attempts.length : 0,
      isLocked: this.isAccountLocked(userId),
    };
  }
}

// 單例實例
export const anomalyDetection = new AnomalyDetectionService();
