/**
 * 二次驗證服務
 * 用於變更重要安全設定時的二次驗證
 */

import { authenticateWithBiometric, BiometricType } from "@/lib/biometric-auth";
import { getSecure } from "@/lib/secure-storage";
import { logAuditEvent, AuditEventType } from "@/lib/security-audit";

export enum VerificationType {
  BIOMETRIC = "biometric",
  PASSWORD = "password",
  OTP = "otp",
}

export interface VerificationResult {
  success: boolean;
  method: VerificationType;
  timestamp: string;
  error?: string;
}

export interface VerificationChallenge {
  id: string;
  action: string;
  timestamp: string;
  expiresAt: string;
  verified: boolean;
  verificationMethod?: VerificationType;
}

class TwoFactorVerificationService {
  private challenges: Map<string, VerificationChallenge> = new Map();
  private verificationTimeout = 5 * 60 * 1000; // 5 分鐘
  private maxAttempts = 3;
  private attemptCounts: Map<string, number> = new Map();

  /**
   * 建立驗證挑戰
   */
  createChallenge(action: string, userId?: string): VerificationChallenge {
    const id = `challenge_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    const now = new Date();
    const expiresAt = new Date(now.getTime() + this.verificationTimeout);

    const challenge: VerificationChallenge = {
      id,
      action,
      timestamp: now.toISOString(),
      expiresAt: expiresAt.toISOString(),
      verified: false,
    };

    this.challenges.set(id, challenge);

    // 自動清除過期的挑戰
    setTimeout(() => {
      this.challenges.delete(id);
      this.attemptCounts.delete(id);
    }, this.verificationTimeout);

    return challenge;
  }

  /**
   * 驗證生物識別
   */
  async verifyBiometric(challengeId: string, userId?: string): Promise<VerificationResult> {
    const challenge = this.challenges.get(challengeId);

    if (!challenge) {
      return {
        success: false,
        method: VerificationType.BIOMETRIC,
        timestamp: new Date().toISOString(),
        error: "驗證挑戰已過期或不存在",
      };
    }

    if (challenge.verified) {
      return {
        success: false,
        method: VerificationType.BIOMETRIC,
        timestamp: new Date().toISOString(),
        error: "此挑戰已驗證過",
      };
    }

    // 檢查嘗試次數
    const attempts = this.attemptCounts.get(challengeId) || 0;
    if (attempts >= this.maxAttempts) {
      return {
        success: false,
        method: VerificationType.BIOMETRIC,
        timestamp: new Date().toISOString(),
        error: "驗證嘗試次數過多，請稍後重試",
      };
    }

    try {
      const result = await authenticateWithBiometric(`確認 ${challenge.action}`);

      if (result.success) {
        challenge.verified = true;
        challenge.verificationMethod = VerificationType.BIOMETRIC;

        await logAuditEvent(AuditEventType.BIOMETRIC_VERIFICATION, `二次驗證成功: ${challenge.action}`, {
          userId,
          details: { challengeId, action: challenge.action },
          severity: "LOW",
        });

        return {
          success: true,
          method: VerificationType.BIOMETRIC,
          timestamp: new Date().toISOString(),
        };
      } else {
        this.attemptCounts.set(challengeId, attempts + 1);

        await logAuditEvent(AuditEventType.VERIFICATION_FAILED, `二次驗證失敗: ${challenge.action}`, {
          userId,
          details: { challengeId, action: challenge.action, attempt: attempts + 1 },
          severity: "MEDIUM",
        });

        return {
          success: false,
          method: VerificationType.BIOMETRIC,
          timestamp: new Date().toISOString(),
          error: result.error || "生物識別驗證失敗",
        };
      }
    } catch (error) {
      const msg = error instanceof Error ? error.message : "驗證失敗";

      await logAuditEvent(AuditEventType.VERIFICATION_FAILED, `二次驗證異常: ${msg}`, {
        userId,
        details: { challengeId, action: challenge.action, error: msg },
        severity: "HIGH",
      });

      return {
        success: false,
        method: VerificationType.BIOMETRIC,
        timestamp: new Date().toISOString(),
        error: msg,
      };
    }
  }

  /**
   * 驗證密碼
   */
  async verifyPassword(challengeId: string, password: string, userId?: string): Promise<VerificationResult> {
    const challenge = this.challenges.get(challengeId);

    if (!challenge) {
      return {
        success: false,
        method: VerificationType.PASSWORD,
        timestamp: new Date().toISOString(),
        error: "驗證挑戰已過期或不存在",
      };
    }

    if (challenge.verified) {
      return {
        success: false,
        method: VerificationType.PASSWORD,
        timestamp: new Date().toISOString(),
        error: "此挑戰已驗證過",
      };
    }

    // 檢查嘗試次數
    const attempts = this.attemptCounts.get(challengeId) || 0;
    if (attempts >= this.maxAttempts) {
      return {
        success: false,
        method: VerificationType.PASSWORD,
        timestamp: new Date().toISOString(),
        error: "驗證嘗試次數過多，請稍後重試",
      };
    }

    try {
      // TODO: 實作密碼驗證邏輯
      // 這裡應該呼叫後端 API 驗證密碼
      // 為了安全起見，密碼驗證應在後端進行

      // 示例：假設驗證成功
      const isValid = password.length >= 8; // 簡單的驗證示例

      if (isValid) {
        challenge.verified = true;
        challenge.verificationMethod = VerificationType.PASSWORD;

        await logAuditEvent(AuditEventType.PASSWORD_VERIFICATION, `密碼驗證成功: ${challenge.action}`, {
          userId,
          details: { challengeId, action: challenge.action },
          severity: "LOW",
        });

        return {
          success: true,
          method: VerificationType.PASSWORD,
          timestamp: new Date().toISOString(),
        };
      } else {
        this.attemptCounts.set(challengeId, attempts + 1);

        await logAuditEvent(AuditEventType.VERIFICATION_FAILED, `密碼驗證失敗: ${challenge.action}`, {
          userId,
          details: { challengeId, action: challenge.action, attempt: attempts + 1 },
          severity: "MEDIUM",
        });

        return {
          success: false,
          method: VerificationType.PASSWORD,
          timestamp: new Date().toISOString(),
          error: "密碼不正確",
        };
      }
    } catch (error) {
      const msg = error instanceof Error ? error.message : "驗證失敗";

      await logAuditEvent(AuditEventType.VERIFICATION_FAILED, `密碼驗證異常: ${msg}`, {
        userId,
        details: { challengeId, action: challenge.action, error: msg },
        severity: "HIGH",
      });

      return {
        success: false,
        method: VerificationType.PASSWORD,
        timestamp: new Date().toISOString(),
        error: msg,
      };
    }
  }

  /**
   * 驗證 OTP
   */
  async verifyOTP(challengeId: string, otp: string, userId?: string): Promise<VerificationResult> {
    const challenge = this.challenges.get(challengeId);

    if (!challenge) {
      return {
        success: false,
        method: VerificationType.OTP,
        timestamp: new Date().toISOString(),
        error: "驗證挑戰已過期或不存在",
      };
    }

    if (challenge.verified) {
      return {
        success: false,
        method: VerificationType.OTP,
        timestamp: new Date().toISOString(),
        error: "此挑戰已驗證過",
      };
    }

    // 檢查嘗試次數
    const attempts = this.attemptCounts.get(challengeId) || 0;
    if (attempts >= this.maxAttempts) {
      return {
        success: false,
        method: VerificationType.OTP,
        timestamp: new Date().toISOString(),
        error: "驗證嘗試次數過多，請稍後重試",
      };
    }

    try {
      // TODO: 實作 OTP 驗證邏輯
      // 這裡應該呼叫後端 API 驗證 OTP

      // 示例：假設驗證成功
      const isValid = otp.length === 6 && /^\d+$/.test(otp); // 簡單的驗證示例

      if (isValid) {
        challenge.verified = true;
        challenge.verificationMethod = VerificationType.OTP;

        await logAuditEvent(AuditEventType.OTP_VERIFICATION, `OTP 驗證成功: ${challenge.action}`, {
          userId,
          details: { challengeId, action: challenge.action },
          severity: "LOW",
        });

        return {
          success: true,
          method: VerificationType.OTP,
          timestamp: new Date().toISOString(),
        };
      } else {
        this.attemptCounts.set(challengeId, attempts + 1);

        await logAuditEvent(AuditEventType.VERIFICATION_FAILED, `OTP 驗證失敗: ${challenge.action}`, {
          userId,
          details: { challengeId, action: challenge.action, attempt: attempts + 1 },
          severity: "MEDIUM",
        });

        return {
          success: false,
          method: VerificationType.OTP,
          timestamp: new Date().toISOString(),
          error: "OTP 不正確",
        };
      }
    } catch (error) {
      const msg = error instanceof Error ? error.message : "驗證失敗";

      await logAuditEvent(AuditEventType.VERIFICATION_FAILED, `OTP 驗證異常: ${msg}`, {
        userId,
        details: { challengeId, action: challenge.action, error: msg },
        severity: "HIGH",
      });

      return {
        success: false,
        method: VerificationType.OTP,
        timestamp: new Date().toISOString(),
        error: msg,
      };
    }
  }

  /**
   * 檢查挑戰是否已驗證
   */
  isChallengeVerified(challengeId: string): boolean {
    const challenge = this.challenges.get(challengeId);
    return challenge ? challenge.verified : false;
  }

  /**
   * 取得挑戰詳情
   */
  getChallenge(challengeId: string): VerificationChallenge | undefined {
    return this.challenges.get(challengeId);
  }

  /**
   * 清除挑戰
   */
  clearChallenge(challengeId: string): void {
    this.challenges.delete(challengeId);
    this.attemptCounts.delete(challengeId);
  }
}

// 單例實例
export const twoFactorVerification = new TwoFactorVerificationService();
