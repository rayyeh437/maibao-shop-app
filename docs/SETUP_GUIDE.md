# SIMENG 賣場應用 - 服務集成設置指南

本指南將幫助您設置 SendGrid 電子郵件服務和 Firebase Authentication。

---

## 第一部分：SendGrid 電子郵件服務設置

### 步驟 1：建立 SendGrid 帳戶

1. 訪問 [SendGrid 官方網站](https://sendgrid.com/)
2. 點擊「Sign Up」建立免費帳戶
3. 填寫註冊信息（姓名、電子郵件、密碼）
4. 驗證電子郵件地址
5. 完成帳戶設置

### 步驟 2：生成 API Key

1. 登入 SendGrid 帳戶
2. 在左側菜單找到「Settings」→「API Keys」
3. 點擊「Create API Key」
4. 設定 API Key 名稱（例如：SIMENG App Email Service）
5. 選擇「Full Access」權限
6. 點擊「Create & View」
7. **複製 API Key**（只會顯示一次，請妥善保存）

### 步驟 3：驗證發件人電子郵件

1. 在 SendGrid 儀表板找到「Settings」→「Sender Authentication」
2. 選擇「Single Sender Verification」
3. 點擊「Create New Sender」
4. 填寫以下信息：
   - **From Email Address**：您的應用發件郵箱（例如：noreply@simeng.shop）
   - **From Name**：SIMENG 賣場
   - **Reply To Email**：您的聯絡郵箱
   - **Company Address**：您的公司地址
5. 點擊「Create」
6. SendGrid 會發送驗證郵件到您的郵箱，點擊驗證連結完成驗證

### 步驟 4：保存 API Key

將生成的 API Key 保存到應用環境變數：

```bash
SENDGRID_API_KEY=SG.xxxxxxxxxxxxxxxxxxxxxxxxxxxxx
SENDGRID_FROM_EMAIL=noreply@simeng.shop
```

---

## 第二部分：Firebase Authentication 設置

### 步驟 1：建立 Firebase 專案

1. 訪問 [Firebase 控制台](https://console.firebase.google.com/)
2. 使用 Google 帳戶登入
3. 點擊「Create a project」
4. 輸入專案名稱（例如：SIMENG Shop）
5. 選擇地區（推薦選擇亞洲地區，如新加坡）
6. 點擊「Create project」
7. 等待專案建立完成

### 步驟 2：啟用 Google OAuth

1. 在 Firebase 控制台左側菜單找到「Build」→「Authentication」
2. 點擊「Get started」
3. 在「Sign-in method」標籤中，點擊「Google」
4. 啟用 Google 登入
5. 設定專案支持電子郵件（會自動完成）
6. 點擊「Save」

### 步驟 3：啟用 Facebook OAuth

1. 在「Sign-in method」中，點擊「Facebook」
2. 啟用 Facebook 登入
3. 您需要 Facebook App ID 和 App Secret：
   - 訪問 [Facebook Developers](https://developers.facebook.com/)
   - 建立新應用或使用現有應用
   - 在「Settings」→「Basic」找到 App ID 和 App Secret
   - 複製這些值到 Firebase
4. 在 Firebase 中設定 Facebook App ID 和 App Secret
5. 點擊「Save」

### 步驟 4：取得 Firebase 配置信息

1. 在 Firebase 控制台點擊「Project Settings」（齒輪圖標）
2. 在「Your apps」部分，點擊「Web」應用（如果沒有，點擊「Add app」建立）
3. 複製以下信息：

```javascript
{
  "apiKey": "AIzaSyDxxxxxxxxxxxxxxxxxxxxxx",
  "authDomain": "simeng-shop.firebaseapp.com",
  "projectId": "simeng-shop",
  "storageBucket": "simeng-shop.appspot.com",
  "messagingSenderId": "123456789",
  "appId": "1:123456789:web:xxxxxxxxxx"
}
```

### 步驟 5：配置授權重定向 URI

1. 在 Firebase Authentication 中，找到「Settings」
2. 在「Authorized domains」部分，新增以下域名：
   - `localhost:3000`（本地開發）
   - `localhost:8081`（Expo 開發）
   - 您的生產域名（例如：simeng.shop）

### 步驟 6：保存 Firebase 配置

將 Firebase 配置保存到應用環境變數：

```bash
EXPO_PUBLIC_FIREBASE_API_KEY=AIzaSyDxxxxxxxxxxxxxxxxxxxxxx
EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN=simeng-shop.firebaseapp.com
EXPO_PUBLIC_FIREBASE_PROJECT_ID=simeng-shop
EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET=simeng-shop.appspot.com
EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=123456789
EXPO_PUBLIC_FIREBASE_APP_ID=1:123456789:web:xxxxxxxxxx
```

---

## 第三部分：應用集成

### 步驟 1：設定環境變數

在應用根目錄建立 `.env.local` 文件：

```env
# SendGrid Configuration
SENDGRID_API_KEY=SG.xxxxxxxxxxxxxxxxxxxxxxxxxxxxx
SENDGRID_FROM_EMAIL=noreply@simeng.shop

# Firebase Configuration
EXPO_PUBLIC_FIREBASE_API_KEY=AIzaSyDxxxxxxxxxxxxxxxxxxxxxx
EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN=simeng-shop.firebaseapp.com
EXPO_PUBLIC_FIREBASE_PROJECT_ID=simeng-shop
EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET=simeng-shop.appspot.com
EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=123456789
EXPO_PUBLIC_FIREBASE_APP_ID=1:123456789:web:xxxxxxxxxx
```

### 步驟 2：重啟開發伺服器

```bash
cd /home/ubuntu/maibao-shop-app
pnpm dev
```

### 步驟 3：測試電子郵件功能

1. 打開應用登入頁面
2. 點擊「立即註冊」
3. 填寫名稱、電子郵件和密碼
4. 點擊「註冊」
5. 檢查您的電子郵件收件箱，應該會收到驗證碼郵件

### 步驟 4：測試 Google OAuth

1. 在登入頁面點擊「使用 Google 登入」
2. 選擇您的 Google 帳戶
3. 授予應用權限
4. 應該會自動登入應用

### 步驟 5：測試 Facebook OAuth

1. 在登入頁面點擊「使用 Facebook 登入」
2. 使用 Facebook 帳戶登入
3. 授予應用權限
4. 應該會自動登入應用

---

## 常見問題

### Q1：SendGrid 免費帳戶有什麼限制？

**A：** SendGrid 免費帳戶每天可發送 100 封郵件，每月最多 3,000 封。對於小型應用足夠使用。

### Q2：Firebase 有免費額度嗎？

**A：** 是的。Firebase 提供免費層級，包括 50,000 次 Authentication 調用/月。

### Q3：如何在生產環境中安全地存儲 API Key？

**A：** 
- 不要在代碼中硬編碼 API Key
- 使用環境變數或密鑰管理服務（如 AWS Secrets Manager）
- 定期輪換 API Key
- 限制 API Key 的權限範圍

### Q4：如何測試電子郵件功能而不發送真實郵件？

**A：** 在開發環境中，可以使用模擬模式。編輯 `server/routers/email.ts` 中的 `sendVerificationEmail` 函數，將郵件內容記錄到控制台而不實際發送。

### Q5：如何處理用戶已存在的情況？

**A：** 應用會檢查電子郵件是否已註冊。如果已存在，會返回錯誤訊息提示用戶使用現有帳戶登入。

---

## 後續步驟

1. **完成設置後**，在應用中測試所有功能
2. **監控 SendGrid 和 Firebase 使用量**，確保不超過免費額度
3. **定期檢查郵件傳遞狀態**，確保用戶能正常收到驗證郵件
4. **設定錯誤通知**，當服務出現問題時及時獲知

---

## 支持

如有任何問題，請參考：
- [SendGrid 文檔](https://docs.sendgrid.com/)
- [Firebase 文檔](https://firebase.google.com/docs)
- [應用開發文檔](./README.md)
