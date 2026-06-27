/**
 * 警報通知服務
 * 通過簡訊和推播通知發送異常活動警報
 */

import { AnomalyAlert } from "@/lib/anomaly-detection";

export interface NotificationChannel {
  type: "sms" | "push" | "email";
  enabled: boolean;
  address?: string; // 手機號碼、推播 token、郵箱
}

export interface UserNotificationPreferences {
  userId: string;
  channels: NotificationChannel[];
  alertTypes: {
    consecutive_failures: boolean;
    suspicious_location: boolean;
    account_lockdown: boolean;
  };
  quietHours?: {
    enabled: boolean;
    startTime: string; // HH:mm
    endTime: string;   // HH:mm
  };
}

class AlertNotificationService {
  private preferences: Map<string, UserNotificationPreferences> = new Map();
  private notificationHistory: Array<{
    userId: string;
    alert: AnomalyAlert;
    channels: string[];
    timestamp: string;
  }> = [];

  /**
   * 設定用戶通知偏好
   */
  setUserPreferences(preferences: UserNotificationPreferences): void {
    this.preferences.set(preferences.userId, preferences);
  }

  /**
   * 取得用戶通知偏好
   */
  getUserPreferences(userId: string): UserNotificationPreferences | undefined {
    return this.preferences.get(userId);
  }

  /**
   * 發送警報通知
   */
  async sendAlert(alert: AnomalyAlert, userId: string): Promise<boolean> {
    const preferences = this.preferences.get(userId);

    if (!preferences) {
      console.warn(`[Alert Notification] No preferences found for user ${userId}`);
      return false;
    }

    // 檢查是否應該發送此類型的警報
    if (!this.shouldSendAlert(alert, preferences)) {
      return false;
    }

    // 檢查是否在靜音時間內
    if (this.isInQuietHours(preferences)) {
      console.log(`[Alert Notification] User ${userId} is in quiet hours`);
      return false;
    }

    const enabledChannels = preferences.channels.filter((c) => c.enabled);
    const sentChannels: string[] = [];

    // 通過各個通知渠道發送
    for (const channel of enabledChannels) {
      try {
        const sent = await this.sendViaChannel(alert, channel);
        if (sent) {
          sentChannels.push(channel.type);
        }
      } catch (error) {
        console.error(`[Alert Notification] Failed to send via ${channel.type}:`, error);
      }
    }

    // 記錄通知歷史
    if (sentChannels.length > 0) {
      this.notificationHistory.push({
        userId,
        alert,
        channels: sentChannels,
        timestamp: new Date().toISOString(),
      });

      console.log(
        `[Alert Notification] Alert sent to ${userId} via ${sentChannels.join(", ")}`
      );
      return true;
    }

    return false;
  }

  /**
   * 通過指定渠道發送通知
   */
  private async sendViaChannel(alert: AnomalyAlert, channel: NotificationChannel): Promise<boolean> {
    switch (channel.type) {
      case "sms":
        return this.sendSMS(alert, channel.address);
      case "push":
        return this.sendPushNotification(alert, channel.address);
      case "email":
        return this.sendEmail(alert, channel.address);
      default:
        return false;
    }
  }

  /**
   * 發送簡訊
   */
  private async sendSMS(alert: AnomalyAlert, phoneNumber?: string): Promise<boolean> {
    if (!phoneNumber) {
      console.warn("[Alert Notification] Phone number not provided for SMS");
      return false;
    }

    try {
      // TODO: 呼叫簡訊服務（三竹簡訊）
      const message = this.formatAlertMessage(alert);
      console.log(`[SMS] Sending to ${phoneNumber}: ${message}`);

      // 示例：假設發送成功
      return true;
    } catch (error) {
      console.error("[Alert Notification] SMS sending failed:", error);
      return false;
    }
  }

  /**
   * 發送推播通知
   */
  private async sendPushNotification(alert: AnomalyAlert, pushToken?: string): Promise<boolean> {
    if (!pushToken) {
      console.warn("[Alert Notification] Push token not provided");
      return false;
    }

    try {
      // TODO: 呼叫推播通知服務（Expo Notifications）
      console.log(`[Push] Sending to ${pushToken}: ${alert.message}`);

      // 示例：假設發送成功
      return true;
    } catch (error) {
      console.error("[Alert Notification] Push notification sending failed:", error);
      return false;
    }
  }

  /**
   * 發送郵件
   */
  private async sendEmail(alert: AnomalyAlert, email?: string): Promise<boolean> {
    if (!email) {
      console.warn("[Alert Notification] Email address not provided");
      return false;
    }

    try {
      // TODO: 呼叫郵件服務
      const message = this.formatAlertMessage(alert);
      console.log(`[Email] Sending to ${email}: ${message}`);

      // 示例：假設發送成功
      return true;
    } catch (error) {
      console.error("[Alert Notification] Email sending failed:", error);
      return false;
    }
  }

  /**
   * 格式化警報訊息
   */
  private formatAlertMessage(alert: AnomalyAlert): string {
    const timestamp = new Date(alert.timestamp).toLocaleString("zh-TW");

    switch (alert.type) {
      case "consecutive_failures":
        return `【安全警報】檢測到多次登入失敗。時間：${timestamp}。如非本人操作，請立即修改密碼。`;
      case "suspicious_location":
        return `【安全警報】檢測到異常登入地點。${alert.details?.lastLocation} → ${alert.details?.currentLocation}。時間：${timestamp}。`;
      case "account_lockdown":
        return `【安全警報】您的帳戶已被鎖定。請聯繫客服解鎖。時間：${timestamp}。`;
      default:
        return `【安全警報】${alert.message}。時間：${timestamp}。`;
    }
  }

  /**
   * 檢查是否應該發送此類型的警報
   */
  private shouldSendAlert(alert: AnomalyAlert, preferences: UserNotificationPreferences): boolean {
    switch (alert.type) {
      case "consecutive_failures":
        return preferences.alertTypes.consecutive_failures;
      case "suspicious_location":
        return preferences.alertTypes.suspicious_location;
      case "account_lockdown":
        return preferences.alertTypes.account_lockdown;
      default:
        return true;
    }
  }

  /**
   * 檢查是否在靜音時間內
   */
  private isInQuietHours(preferences: UserNotificationPreferences): boolean {
    if (!preferences.quietHours?.enabled) {
      return false;
    }

    const now = new Date();
    const currentTime = `${String(now.getHours()).padStart(2, "0")}:${String(
      now.getMinutes()
    ).padStart(2, "0")}`;

    const startTime = preferences.quietHours.startTime;
    const endTime = preferences.quietHours.endTime;

    if (startTime < endTime) {
      // 正常情況：開始時間 < 結束時間
      return currentTime >= startTime && currentTime < endTime;
    } else {
      // 跨越午夜：開始時間 > 結束時間
      return currentTime >= startTime || currentTime < endTime;
    }
  }

  /**
   * 取得通知歷史
   */
  getNotificationHistory(userId?: string, limit: number = 10): typeof this.notificationHistory {
    let filtered = this.notificationHistory;

    if (userId) {
      filtered = filtered.filter((n) => n.userId === userId);
    }

    return filtered.slice(-limit);
  }

  /**
   * 清除通知歷史
   */
  clearNotificationHistory(userId?: string): void {
    if (userId) {
      this.notificationHistory = this.notificationHistory.filter((n) => n.userId !== userId);
    } else {
      this.notificationHistory = [];
    }
  }
}

// 單例實例
export const alertNotification = new AlertNotificationService();
