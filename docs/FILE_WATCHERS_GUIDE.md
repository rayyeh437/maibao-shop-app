# 文件監視器故障排除指南

## 概述

開發伺服器使用文件監視器（inotify）來監控文件變更並自動重新編譯。當系統達到文件監視器上限時，會導致開發伺服器崩潰。

## 問題症狀

- **錯誤訊息**: `ENOSPC: System limit for number of file watchers reached`
- **HTTP 502 錯誤**: `upstream_connect_failed`
- **開發伺服器無法啟動**

## 快速修復

### 1. 檢查當前狀態

```bash
# 查看當前文件監視器使用情況
pnpm check-watchers

# 或手動檢查
cat /proc/sys/fs/inotify/max_user_watches  # 最大值
find /proc/*/fd -lname 'anon_inode:[inotify]' 2>/dev/null | wc -l  # 當前使用
```

### 2. 清除緩存

```bash
# 清除所有緩存
rm -rf node_modules/.cache .next .expo

# 或更激進的清除
rm -rf node_modules/.cache .next .expo .watchman* .metro-cache
```

### 3. 增加系統上限

```bash
# 臨時增加（重啟後失效）
echo 524288 | sudo tee /proc/sys/fs/inotify/max_user_watches

# 永久增加
echo "fs.inotify.max_user_watches=524288" | sudo tee -a /etc/sysctl.conf
sudo sysctl -p
```

### 4. 重新啟動開發伺服器

```bash
# 停止伺服器 (Ctrl+C)
# 然後重新啟動
pnpm dev
```

## 監控機制

### 自動監控

開發伺服器啟動時會自動運行文件監視器監控：

```bash
pnpm dev  # 包含自動監控
```

監控會定期檢查使用情況，並在以下情況發出警告：

- **80% 使用率**: ⚠️ 警告（建議清除緩存）
- **95% 使用率**: 🚨 臨界（立即採取行動）

### 手動檢查

```bash
# 快速檢查
pnpm check-watchers

# 或運行監控腳本
node scripts/monitor-watchers.js
```

## 推薦設定

### 開發環境

```bash
# 推薦的最大監視器數
echo "fs.inotify.max_user_watches=524288" | sudo tee -a /etc/sysctl.conf
echo "fs.inotify.max_queued_events=32768" | sudo tee -a /etc/sysctl.conf
echo "fs.inotify.max_user_instances=8192" | sudo tee -a /etc/sysctl.conf

# 應用設定
sudo sysctl -p
```

### .watchmanconfig（可選）

在項目根目錄創建 `.watchmanconfig` 文件以優化 Watchman：

```json
{
  "ignore_dirs": [
    "node_modules",
    ".next",
    ".expo",
    "dist",
    "build",
    ".git",
    "coverage"
  ],
  "watchman_timeout_ms": 10000
}
```

## 預防措施

### 1. 定期清理

```bash
# 每週清理一次緩存
rm -rf node_modules/.cache .next .expo

# 或添加到 cron 任務
# 0 0 * * 0 cd /path/to/project && rm -rf node_modules/.cache .next .expo
```

### 2. 排除不必要的目錄

在 `metro.config.js` 中排除不必要的監視目錄：

```javascript
const defaultConfig = getDefaultConfig(__dirname);

defaultConfig.watchFolders = [
  // 只監視必要的目錄
  path.resolve(__dirname, "app"),
  path.resolve(__dirname, "components"),
  path.resolve(__dirname, "lib"),
  path.resolve(__dirname, "server"),
];

module.exports = defaultConfig;
```

### 3. 使用 .gitignore 排除

確保 `.gitignore` 包含以下內容：

```
node_modules/
.cache/
.next/
.expo/
.watchman/
.metro-cache/
dist/
build/
```

## 常見問題

### Q: 為什麼會達到文件監視器上限？

A: 主要原因包括：
- `node_modules` 中有大量文件（通常 100k+ 個）
- 緩存文件未清理
- 多個開發伺服器同時運行

### Q: 增加上限會有性能影響嗎？

A: 不會。增加上限只是允許系統監視更多文件，不會降低性能。

### Q: 如何在 Docker 中設定？

A: 在 Dockerfile 中添加：

```dockerfile
RUN echo "fs.inotify.max_user_watches=524288" >> /etc/sysctl.conf
RUN sysctl -p
```

### Q: 如何在 CI/CD 中檢查？

A: 使用 GitHub Actions 工作流程（已包含在 `.github/workflows/check-watchers.yml`）

## 進階故障排除

### 查看詳細日誌

```bash
# 查看監控日誌
tail -f .manus-logs/watcher-monitor.log

# 查看開發伺服器日誌
tail -f .manus-logs/devserver.log
```

### 重置所有設定

```bash
# 完全重置
rm -rf node_modules .next .expo .watchman* .metro-cache
pnpm install
pnpm dev
```

### 使用替代監視工具

如果問題持續，可以嘗試使用 `watchman`：

```bash
# 安裝 watchman
brew install watchman  # macOS
# 或
sudo apt-get install watchman  # Linux

# 啟動 watchman
watchman watch-project .
```

## 資源

- [Watchman 文檔](https://facebook.github.io/watchman/)
- [Metro 文檔](https://facebook.github.io/metro/)
- [Linux inotify 文檔](https://man7.org/linux/man-pages/man7/inotify.7.html)

## 支援

如果問題仍未解決，請：

1. 收集診斷信息：
   ```bash
   pnpm check-watchers
   cat /proc/sys/fs/inotify/max_user_watches
   find /proc/*/fd -lname 'anon_inode:[inotify]' 2>/dev/null | wc -l
   ```

2. 查看日誌：
   ```bash
   tail -100 .manus-logs/devserver.log
   tail -100 .manus-logs/watcher-monitor.log
   ```

3. 提交 Issue 時附上上述信息
