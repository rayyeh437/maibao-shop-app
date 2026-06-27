/**
 * 生物識別認證服務
 * 支援 iOS Face ID/Touch ID 和 Android 生物識別
 */

import * as LocalAuthentication from "expo-local-authentication";
import { Platform } from "react-native";
import { saveSecure, getSecure } from "@/lib/secure-storage";
// TODO: 實作 Token 刷新 API
// import { refreshSessionToken } from "@/lib/_core/auth";

/**
 * 生物識別類型
 */
export enum BiometricType {
  FACE_ID = "faceId",
  TOUCH_ID = "touchId",
  FINGERPRINT = "fingerprint",
  IRIS = "iris",
  FACE = "face",
  UNKNOWN = "unknown",
}

/**
 * 生物識別認證結果
 */
export interface BiometricAuthResult {
  success: boolean;
  error?: string;
  biometricType?: BiometricType;
}

/**
 * 檢查設備是否支援生物識別
 */
export async function isBiometricAvailable(): Promise<boolean> {
  try {
    const compatible = await LocalAuthentication.hasHardwareAsync();
    return compatible;
  } catch (error) {
    console.error("[Biometric] Hardware check failed:", error);
    return false;
  }
}

/**
 * 取得可用的生物識別類型
 */
export async function getAvailableBiometricTypes(): Promise<BiometricType[]> {
  try {
    const compatible = await LocalAuthentication.hasHardwareAsync();
    if (!compatible) {
      return [];
    }

    const supportedTypes = await LocalAuthentication.supportedAuthenticationTypesAsync();
    const types: BiometricType[] = [];

    if (supportedTypes.includes(LocalAuthentication.AuthenticationType.FACIAL_RECOGNITION)) {
      types.push(BiometricType.FACE_ID);
    }
    if (supportedTypes.includes(LocalAuthentication.AuthenticationType.FINGERPRINT)) {
      types.push(BiometricType.TOUCH_ID);
    }
    if (supportedTypes.includes(LocalAuthentication.AuthenticationType.IRIS)) {
      types.push(BiometricType.IRIS);
    }

    return types.length > 0 ? types : [BiometricType.UNKNOWN];
  } catch (error) {
    console.error("[Biometric] Failed to get supported types:", error);
    return [];
  }
}

/**
 * 執行生物識別認證
 */
export async function authenticateWithBiometric(
  reason: string = "登入應用程式"
): Promise<BiometricAuthResult> {
  try {
    // 檢查設備是否支援生物識別
    const available = await isBiometricAvailable();
    if (!available) {
      return {
        success: false,
        error: "設備不支援生物識別",
      };
    }

    // 取得可用的生物識別類型
    const types = await getAvailableBiometricTypes();
    if (types.length === 0) {
      return {
        success: false,
        error: "未設定生物識別",
      };
    }

    // 執行生物識別認證
    const result = await LocalAuthentication.authenticateAsync({
      fallbackLabel: "使用密碼登入",
      disableDeviceFallback: false,
    });

    if (result.success) {
      console.log("[Biometric] Authentication successful");
      return {
        success: true,
        biometricType: types[0],
      };
    } else {
      console.log("[Biometric] Authentication failed or cancelled");
      return {
        success: false,
        error: "生物識別認證失敗",
      };
    }
  } catch (error) {
    console.error("[Biometric] Authentication error:", error);
    return {
      success: false,
      error: `生物識別認證錯誤: ${error instanceof Error ? error.message : "未知錯誤"}`,
    };
  }
}

/**
 * 啟用生物識別登入
 * 儲存用戶的生物識別偏好設定
 */
export async function enableBiometricLogin(userId: string): Promise<boolean> {
  try {
    // 執行生物識別認證以驗證用戶身份
    const authResult = await authenticateWithBiometric("啟用生物識別登入");

    if (!authResult.success) {
      console.error("[Biometric] Failed to enable biometric login:", authResult.error);
      return false;
    }

    // 儲存偏好設定
    await saveSecure(`biometric_enabled_${userId}`, "true");
    await saveSecure(`biometric_type_${userId}`, authResult.biometricType || BiometricType.UNKNOWN);

    console.log("[Biometric] Biometric login enabled for user:", userId);
    return true;
  } catch (error) {
    console.error("[Biometric] Error enabling biometric login:", error);
    return false;
  }
}

/**
 * 禁用生物識別登入
 */
export async function disableBiometricLogin(userId: string): Promise<boolean> {
  try {
    // 執行生物識別認證以驗證用戶身份
    const authResult = await authenticateWithBiometric("禁用生物識別登入");

    if (!authResult.success) {
      console.error("[Biometric] Failed to disable biometric login:", authResult.error);
      return false;
    }

    // 移除偏好設定
    await saveSecure(`biometric_enabled_${userId}`, "false");

    console.log("[Biometric] Biometric login disabled for user:", userId);
    return true;
  } catch (error) {
    console.error("[Biometric] Error disabling biometric login:", error);
    return false;
  }
}

/**
 * 檢查用戶是否啟用了生物識別登入
 */
export async function isBiometricLoginEnabled(userId: string): Promise<boolean> {
  try {
    const enabled = await getSecure(`biometric_enabled_${userId}`);
    return enabled === "true";
  } catch (error) {
    console.error("[Biometric] Error checking biometric login status:", error);
    return false;
  }
}

/**
 * 使用生物識別登入
 */
export async function biometricLogin(userId: string): Promise<BiometricAuthResult> {
  try {
    // 檢查用戶是否啟用了生物識別登入
    const enabled = await isBiometricLoginEnabled(userId);
    if (!enabled) {
      return {
        success: false,
        error: "用戶未啟用生物識別登入",
      };
    }

    // 執行生物識別認證
    const authResult = await authenticateWithBiometric("使用生物識別登入");

    if (authResult.success) {
      console.log("[Biometric] Biometric login successful for user:", userId);
    } else {
      console.log("[Biometric] Biometric login failed:", authResult.error);
    }

    return authResult;
  } catch (error) {
    console.error("[Biometric] Error during biometric login:", error);
    return {
      success: false,
      error: `生物識別登入錯誤: ${error instanceof Error ? error.message : "未知錯誤"}`,
    };
  }
}

/**
 * 取得生物識別認證摘要
 */
export async function getBiometricSummary(): Promise<string> {
  try {
    const available = await isBiometricAvailable();
    const types = await getAvailableBiometricTypes();

    return `
生物識別認證配置:
- 設備支援: ${available ? "是" : "否"}
- 可用類型: ${types.join(", ") || "無"}
- Face ID 支援: ${types.includes(BiometricType.FACE_ID) ? "是" : "否"}
- Touch ID 支援: ${types.includes(BiometricType.TOUCH_ID) ? "是" : "否"}
- 指紋識別支援: ${types.includes(BiometricType.FINGERPRINT) ? "是" : "否"}
    `.trim();
  } catch (error) {
    console.error("[Biometric] Error getting summary:", error);
    return "無法取得生物識別配置資訊";
  }
}
