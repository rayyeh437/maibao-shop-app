# iOS App Transport Security (ATS) 配置

## 概述

iOS App Transport Security (ATS) 是 Apple 提供的網路安全機制，強制應用使用安全的 HTTPS 連線。

## 配置方法

### 在 app.config.ts 中配置 ATS

```typescript
// app.config.ts
export default {
  ios: {
    infoPlist: {
      // App Transport Security 設定
      NSAppTransportSecurity: {
        // 禁止明文 HTTP 流量
        NSAllowsArbitraryLoads: false,
        
        // 特定域名的例外（如需要）
        NSExceptionDomains: {
          // 允許特定域名使用舊版 TLS（不推薦）
          // "example.com": {
          //   NSIncludesSubdomains: true,
          //   NSTemporaryExceptionAllowsInsecureHTTPLoads: true,
          //   NSTemporaryExceptionMinimumTLSVersion: "TLSv1.2",
          // }
        },
        
        // 強制 TLS 1.3
        NSMinimumTLSVersion: "TLSv1.3",
      },
      
      // 憑證釘選（通過 URLSession 配置）
      // 需要在代碼中實作
    },
  },
};
```

## 實作細節

### 1. 禁止 HTTP 流量

```typescript
NSAppTransportSecurity: {
  NSAllowsArbitraryLoads: false,
}
```

此設定禁止應用使用任何不安全的 HTTP 連線。

### 2. 強制 TLS 1.3

```typescript
NSMinimumTLSVersion: "TLSv1.3"
```

此設定要求所有 HTTPS 連線使用 TLS 1.3 或更新版本。

### 3. 憑證釘選

iOS 上的憑證釘選需要在代碼中實作：

```swift
// 在 Objective-C 或 Swift 代碼中
let session = URLSession(configuration: .default, delegate: self, delegateQueue: nil)

// 實作 URLSessionDelegate 的 didReceive challenge 方法
func urlSession(_ session: URLSession, 
                didReceive challenge: URLAuthenticationChallenge, 
                completionHandler: @escaping (URLSessionAuthChallengeDisposition, URLCredential?) -> Void) {
    // 驗證憑證釘選
    if let serverTrust = challenge.protectionSpace.serverTrust {
        // 驗證公鑰雜湊
        // ...
    }
}
```

## 安全最佳實踐

### 1. 禁止 HTTP

始終禁止 HTTP 流量：

```typescript
NSAllowsArbitraryLoads: false
```

### 2. 使用 TLS 1.3

要求 TLS 1.3：

```typescript
NSMinimumTLSVersion: "TLSv1.3"
```

### 3. 實作憑證釘選

為核心 API 實作憑證釘選：

```typescript
// 在 https-security.ts 中已實作
import { verifyCertificatePinning } from "@/lib/https-security";
```

### 4. 驗證憑證鏈

確保完整的憑證鏈驗證：

```typescript
// URLSession 會自動驗證憑證鏈
// 無需額外配置
```

## 開發環境配置

### 允許本地開發伺服器

如需在開發環境中允許 HTTP（不推薦），可以新增例外：

```typescript
NSExceptionDomains: {
  "localhost": {
    NSIncludesSubdomains: true,
    NSTemporaryExceptionAllowsInsecureHTTPLoads: true,
    NSTemporaryExceptionMinimumTLSVersion: "TLSv1.2",
  },
  "127.0.0.1": {
    NSIncludesSubdomains: true,
    NSTemporaryExceptionAllowsInsecureHTTPLoads: true,
    NSTemporaryExceptionMinimumTLSVersion: "TLSv1.2",
  }
}
```

**注意**：此配置僅用於開發，生產環境必須禁止。

## 測試

### 驗證 ATS 配置

1. 在 Xcode 中打開應用
2. 嘗試連線到 HTTP URL，應該失敗
3. 嘗試連線到 HTTPS URL，應該成功

### 使用 nscurl 工具測試

```bash
# 測試 HTTPS 連線
nscurl --ats-diagnostics https://api.manus.im

# 測試 HTTP 連線（應該失敗）
nscurl --ats-diagnostics http://api.manus.im
```

## 常見問題

### Q: 為什麼我的應用無法連線到某個 API？

A: 可能是因為 ATS 要求 TLS 1.3，而該 API 使用舊版 TLS。檢查 API 伺服器的 TLS 版本。

### Q: 如何在開發環境中禁用 ATS？

A: 不推薦。如必要，可在 NSExceptionDomains 中新增例外，但生產環境必須移除。

### Q: 憑證釘選如何實作？

A: 在 https-security.ts 中已提供實作。需要在 URLSession delegate 中驗證公鑰雜湊。

## 相關資源

- [Apple App Transport Security 文檔](https://developer.apple.com/documentation/security/app_transport_security)
- [NSAppTransportSecurity 參考](https://developer.apple.com/documentation/bundleresources/information_property_list/nsapptransportsecurity)
- [URLSession 文檔](https://developer.apple.com/documentation/foundation/urlsession)
