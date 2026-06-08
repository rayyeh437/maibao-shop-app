#!/usr/bin/env node

/**
 * File Watcher Monitor
 * 監控系統文件監視器使用情況，防止達到上限
 */

const fs = require("fs");
const path = require("path");
const { execSync } = require("child_process");

const WATCH_INTERVAL = 30000; // 每 30 秒檢查一次
const WARNING_THRESHOLD = 0.8; // 80% 時發出警告
const CRITICAL_THRESHOLD = 0.95; // 95% 時發出嚴重警告

class FileWatcherMonitor {
  constructor() {
    this.maxWatchers = this.getMaxWatchers();
    this.currentWatchers = 0;
    this.lastWarningTime = 0;
    this.warningCooldown = 60000; // 1 分鐘內只警告一次
  }

  /**
   * 獲取系統最大文件監視器數量
   */
  getMaxWatchers() {
    try {
      const result = execSync("cat /proc/sys/fs/inotify/max_user_watches", {
        encoding: "utf-8",
      });
      return parseInt(result.trim());
    } catch (error) {
      console.warn("⚠️  無法讀取系統文件監視器上限，使用默認值 8192");
      return 8192;
    }
  }

  /**
   * 獲取當前文件監視器使用數量
   */
  getCurrentWatchers() {
    try {
      const result = execSync(
        `find /proc/*/fd -lname 'anon_inode:\\[inotify\\]' 2>/dev/null | wc -l`,
        { encoding: "utf-8" }
      );
      return parseInt(result.trim());
    } catch (error) {
      return 0;
    }
  }

  /**
   * 檢查文件監視器使用情況
   */
  check() {
    this.currentWatchers = this.getCurrentWatchers();
    const usagePercent = (this.currentWatchers / this.maxWatchers) * 100;
    const usageRatio = this.currentWatchers / this.maxWatchers;

    const timestamp = new Date().toISOString();

    // 記錄到日誌
    this.logUsage(timestamp, usagePercent);

    // 檢查是否超過臨界值
    if (usageRatio >= CRITICAL_THRESHOLD) {
      this.handleCritical(timestamp, usagePercent);
    } else if (usageRatio >= WARNING_THRESHOLD) {
      this.handleWarning(timestamp, usagePercent);
    } else {
      this.handleNormal(timestamp, usagePercent);
    }
  }

  /**
   * 記錄使用情況
   */
  logUsage(timestamp, usagePercent) {
    const logDir = path.join(__dirname, "..", ".manus-logs");
    if (!fs.existsSync(logDir)) {
      fs.mkdirSync(logDir, { recursive: true });
    }

    const logFile = path.join(logDir, "watcher-monitor.log");
    const logEntry = `[${timestamp}] 文件監視器使用: ${this.currentWatchers}/${this.maxWatchers} (${usagePercent.toFixed(2)}%)\n`;

    fs.appendFileSync(logFile, logEntry);
  }

  /**
   * 處理正常狀態
   */
  handleNormal(timestamp, usagePercent) {
    console.log(
      `✅ [${timestamp}] 文件監視器使用正常: ${this.currentWatchers}/${this.maxWatchers} (${usagePercent.toFixed(2)}%)`
    );
  }

  /**
   * 處理警告狀態
   */
  handleWarning(timestamp, usagePercent) {
    const now = Date.now();
    if (now - this.lastWarningTime < this.warningCooldown) {
      return; // 冷卻期內不重複警告
    }

    this.lastWarningTime = now;
    console.warn(
      `⚠️  [${timestamp}] 文件監視器使用率過高: ${this.currentWatchers}/${this.maxWatchers} (${usagePercent.toFixed(2)}%)`
    );
    console.warn("   建議清除緩存: rm -rf node_modules/.cache .next .expo");
    console.warn("   或重新啟動開發伺服器");
  }

  /**
   * 處理臨界狀態
   */
  handleCritical(timestamp, usagePercent) {
    console.error(
      `🚨 [${timestamp}] 文件監視器即將達到上限: ${this.currentWatchers}/${this.maxWatchers} (${usagePercent.toFixed(2)}%)`
    );
    console.error("   立即執行以下操作:");
    console.error("   1. 停止開發伺服器 (Ctrl+C)");
    console.error("   2. 清除緩存: rm -rf node_modules/.cache .next .expo");
    console.error("   3. 重新啟動開發伺服器");

    // 寫入警告文件
    const alertFile = path.join(__dirname, "..", ".watcher-alert");
    fs.writeFileSync(
      alertFile,
      `CRITICAL: File watchers at ${usagePercent.toFixed(2)}% capacity\n`
    );
  }

  /**
   * 啟動監控
   */
  start() {
    console.log("📊 文件監視器監控已啟動");
    console.log(`   最大監視器數: ${this.maxWatchers}`);
    console.log(`   檢查間隔: ${WATCH_INTERVAL / 1000} 秒`);
    console.log(`   警告閾值: ${WARNING_THRESHOLD * 100}%`);
    console.log(`   臨界閾值: ${CRITICAL_THRESHOLD * 100}%`);
    console.log("");

    // 立即執行一次檢查
    this.check();

    // 定期檢查
    this.interval = setInterval(() => this.check(), WATCH_INTERVAL);
  }

  /**
   * 停止監控
   */
  stop() {
    if (this.interval) {
      clearInterval(this.interval);
      console.log("📊 文件監視器監控已停止");
    }
  }
}

// 如果直接運行此腳本
if (require.main === module) {
  const monitor = new FileWatcherMonitor();
  monitor.start();

  // 優雅關閉
  process.on("SIGINT", () => {
    monitor.stop();
    process.exit(0);
  });

  process.on("SIGTERM", () => {
    monitor.stop();
    process.exit(0);
  });
}

module.exports = FileWatcherMonitor;
