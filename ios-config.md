# iOS Keychain 安全儲存配置

## 概述

本應用使用 `expo-secure-store` 在 iOS 上實現安全儲存。在 iOS 上，所有敏感資料都會自動儲存到 **Keychain**，這是 iOS 提供的系統級別安全儲存機制。

## 依賴項

`expo-secure-store` 已包含在 `package.json` 中，無需額外安裝。

## 實作細節

### Keychain 概述

Keychain 是 iOS 提供的安全儲存服務：

- **儲存位置**：系統級別的加密資料庫
- **加密演算法**：AES-256（由 Secure Enclave 管理）
- **存取控制**：應用簽名和用戶認證
- **自動同步**：可選的 iCloud Keychain 同步

### 安全特性

1. **硬體級別加密**：由 Secure Enclave 提供（iPhone 5S 及以上）
2. **應用隔離**：每個應用只能存取自己的 Keychain 項目
3. **用戶認證**：可要求 Face ID、Touch ID 或密碼認證
4. **自動鎖定**：設備鎖定時，Keychain 資料無法存取

## 使用方法

### 儲存敏感資料

```typescript
import { SecureStorageManager } from "@/lib/secure-storage";

// 儲存 Token
await SecureStorageManager.saveAuthToken("your-token-here");

// 儲存其他敏感資料
import { saveSecure } from "@/lib/secure-storage";
await saveSecure("payment_key", "your-payment-key");
```

### 讀取敏感資料

```typescript
// 讀取 Token
const token = await SecureStorageManager.getAuthToken();

// 讀取其他敏感資料
import { getSecure } from "@/lib/secure-storage";
const paymentKey = await getSecure("payment_key");
```

### 刪除敏感資料

```typescript
// 清除 Token
await SecureStorageManager.clearAuthToken();

// 清除其他敏感資料
import { removeSecure } from "@/lib/secure-storage";
await removeSecure("payment_key");
```

## Keychain 存取控制

### 預設行為

預設情況下，Keychain 項目在以下情況下可存取：

- 應用在前景執行
- 應用在背景執行（直到設備鎖定）
- 應用被喚醒以處理通知

### 高級配置（可選）

如需更嚴格的存取控制，可在 `app.config.ts` 中配置：

```typescript
// 要求 Face ID 或 Touch ID 認證
export const KEYCHAIN_ACCESS_CONTROL = {
  biometricRequired: true,
  biometricFallback: true, // 允許密碼作為備用
};
```

## 測試

### 在 iOS 模擬器上測試

1. 啟動 iOS 模擬器
2. 執行應用：`pnpm ios`
3. 執行測試：`pnpm test`

### 在真實設備上測試

1. 連接 iPhone
2. 執行應用：`pnpm ios --device`
3. 測試 Keychain 存取

### 驗證 Keychain 儲存

使用 Xcode 檢查 Keychain 內容：

1. 在 Xcode 中打開 Window → Devices and Simulators
2. 選擇設備
3. 點擊 Install App 旁邊的 ⋯ 按鈕
4. 選擇 Download Container
5. 檢查 `Library/Keychains/` 目錄

## iCloud Keychain 同步

### 啟用 iCloud 同步

如需啟用 iCloud Keychain 同步（可選），需要：

1. **開發者帳戶**：Apple Developer Program 成員
2. **簽名配置**：在 `app.config.ts` 中配置
3. **Entitlements**：新增 Keychain Sharing entitlement

### 配置示例

```typescript
// app.config.ts
export default {
  ios: {
    entitlements: {
      "keychain-access-groups": ["group.space.manus.maibao"],
    },
  },
};
```

## 已知限制

1. **模擬器限制**：某些模擬器可能不支援 Keychain
2. **備份限制**：Keychain 資料不包含在 iTunes 備份中（預設行為）
3. **同步延遲**：iCloud Keychain 同步可能需要幾秒鐘

## 最佳實踐

1. **不要儲存明文密碼**：使用 Token 代替
2. **定期更新 Token**：實現 Token 刷新機制
3. **登出時清除資料**：確保敏感資料被完全刪除
4. **監控存取日誌**：記錄所有敏感資料的存取

## 相關資源

- [Expo Secure Store 文檔](https://docs.expo.dev/versions/latest/sdk/securestore/)
- [iOS Keychain 文檔](https://developer.apple.com/documentation/security/keychain_services)
- [Secure Enclave 文檔](https://developer.apple.com/documentation/security/secure_enclave)
- [iCloud Keychain 文檔](https://support.apple.com/en-us/HT204085)
