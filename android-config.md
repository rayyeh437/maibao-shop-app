# Android 安全儲存配置

## 概述

本應用使用 `expo-secure-store` 在 Android 上實現安全儲存。根據 Android API 版本，會自動選擇最佳的儲存方案：

- **API 23 (Android 6.0) 及以上**：使用 EncryptedSharedPreferences（推薦）
- **API 23 以下**：使用 Keystore（舊版本）

## 依賴項

`expo-secure-store` 已包含在 `package.json` 中，無需額外安裝。

## 實作細節

### 1. EncryptedSharedPreferences（API 23+）

EncryptedSharedPreferences 是 Android Jetpack 提供的官方加密儲存方案：

- **加密演算法**：AES-256-GCM
- **金鑰管理**：由 Android Keystore 管理
- **自動加密/解密**：應用層透明
- **效能**：優秀，適合大量小型資料

### 2. Android Keystore（備用）

用於 API 23 以下的舊版本 Android：

- **金鑰儲存**：硬體支援（如可用）或軟體備用
- **安全等級**：與 EncryptedSharedPreferences 相同
- **相容性**：支援所有 Android 版本

## 安全特性

### 資料加密

所有儲存的敏感資料都會被加密：

```
平文 (Token) → AES-256-GCM 加密 → 加密資料 (儲存)
加密資料 (讀取) → AES-256-GCM 解密 → 平文 (Token)
```

### 金鑰管理

- **金鑰位置**：Android Keystore（系統級別保護）
- **金鑰生命週期**：應用安裝時建立，應用卸載時刪除
- **金鑰保護**：由 Android 系統管理，應用無法直接存取

### 防護措施

1. **設備鎖定保護**：可選擇要求設備解鎖才能存取
2. **應用簽名驗證**：金鑰綁定到應用簽名
3. **備份排除**：敏感資料不包含在應用備份中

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

## 測試

### 在 Android 模擬器上測試

1. 啟動 Android 模擬器
2. 執行應用：`pnpm android`
3. 執行測試：`pnpm test`

### 驗證加密儲存

使用 Android Studio 的 Device File Explorer 檢查加密資料：

```
/data/data/space.manus.maibao.shop/shared_prefs/
```

所有資料應該是加密的，無法直接讀取。

## 已知限制

1. **API 22 及以下**：使用舊版 Keystore，安全性略低
2. **模擬器限制**：某些模擬器可能不支援硬體加密
3. **備份限制**：加密資料不包含在 Google Cloud 備份中

## 最佳實踐

1. **不要儲存明文密碼**：使用 Token 代替
2. **定期更新 Token**：實現 Token 刷新機制
3. **登出時清除資料**：確保敏感資料被完全刪除
4. **監控存取日誌**：記錄所有敏感資料的存取

## 相關資源

- [Expo Secure Store 文檔](https://docs.expo.dev/versions/latest/sdk/securestore/)
- [Android Keystore 文檔](https://developer.android.com/training/articles/keystore)
- [EncryptedSharedPreferences 文檔](https://developer.android.com/reference/androidx/security/crypto/EncryptedSharedPreferences)
