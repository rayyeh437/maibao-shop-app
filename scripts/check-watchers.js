#!/usr/bin/env node

/**
 * Quick File Watcher Status Check
 * 快速檢查文件監視器使用情況
 */

const { execSync } = require("child_process");

function getMaxWatchers() {
  try {
    const result = execSync("cat /proc/sys/fs/inotify/max_user_watches", {
      encoding: "utf-8",
    });
    return parseInt(result.trim());
  } catch (error) {
    console.warn("⚠️  無法讀取系統文件監視器上限");
    return null;
  }
}

function getCurrentWatchers() {
  try {
    const result = execSync(
      `find /proc/*/fd -lname 'anon_inode:\\[inotify\\]' 2>/dev/null | wc -l`,
      { encoding: "utf-8" }
    );
    return parseInt(result.trim());
  } catch (error) {
    console.warn("⚠️  無法讀取當前文件監視器使用數量");
    return null;
  }
}

function main() {
  console.log("📊 文件監視器狀態檢查\n");

  const max = getMaxWatchers();
  const current = getCurrentWatchers();

  if (max === null || current === null) {
    console.error("❌ 無法獲取文件監視器信息");
    process.exit(1);
  }

  const usagePercent = (current / max) * 100;
  const usageRatio = current / max;

  console.log(`最大監視器數: ${max}`);
  console.log(`當前使用數: ${current}`);
  console.log(`使用率: ${usagePercent.toFixed(2)}%\n`);

  if (usageRatio >= 0.95) {
    console.error(`🚨 臨界狀態！文件監視器即將達到上限`);
    console.error(`   立即執行: rm -rf node_modules/.cache .next .expo`);
    process.exit(1);
  } else if (usageRatio >= 0.8) {
    console.warn(`⚠️  警告狀態！文件監視器使用率過高`);
    console.warn(`   建議清除緩存: rm -rf node_modules/.cache .next .expo`);
    process.exit(0);
  } else {
    console.log(`✅ 正常狀態`);
    process.exit(0);
  }
}

main();
