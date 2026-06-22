/**
 * 從 Express Request 中提取客戶端 IP 地址
 * 
 * 支援多種代理情況：
 * - X-Forwarded-For（最常見）
 * - X-Real-IP
 * - CF-Connecting-IP（Cloudflare）
 * - True-Client-IP
 * - 直接連接（socket.remoteAddress）
 */

import type { Request } from "express";

export function getClientIp(req: Request): string {
  // 檢查 X-Forwarded-For 標頭（通常由代理設置）
  const xForwardedFor = req.headers["x-forwarded-for"];
  if (xForwardedFor) {
    // 如果有多個 IP，取第一個（最原始的客戶端 IP）
    const ips = Array.isArray(xForwardedFor) ? xForwardedFor : xForwardedFor.split(",");
    const ip = ips[0]?.trim();
    if (ip) return ip;
  }

  // 檢查 X-Real-IP 標頭
  const xRealIp = req.headers["x-real-ip"];
  if (xRealIp) {
    const ip = Array.isArray(xRealIp) ? xRealIp[0] : xRealIp;
    if (ip) return ip;
  }

  // 檢查 CF-Connecting-IP（Cloudflare）
  const cfConnectingIp = req.headers["cf-connecting-ip"];
  if (cfConnectingIp) {
    const ip = Array.isArray(cfConnectingIp) ? cfConnectingIp[0] : cfConnectingIp;
    if (ip) return ip;
  }

  // 檢查 True-Client-IP
  const trueClientIp = req.headers["true-client-ip"];
  if (trueClientIp) {
    const ip = Array.isArray(trueClientIp) ? trueClientIp[0] : trueClientIp;
    if (ip) return ip;
  }

  // 從 socket 連接中取得 IP
  if (req.socket?.remoteAddress) {
    return req.socket.remoteAddress;
  }

  // 從 connection 中取得 IP（舊版 Node.js）
  if ((req as any).connection?.remoteAddress) {
    return (req as any).connection.remoteAddress;
  }

  // 預設值
  return "unknown";
}

/**
 * 規範化 IP 地址（移除 IPv6 前綴）
 */
export function normalizeIp(ip: string): string {
  // 移除 IPv6 映射的 IPv4 前綴
  if (ip.startsWith("::ffff:")) {
    return ip.substring(7);
  }

  // 移除 IPv6 環回地址
  if (ip === "::1") {
    return "127.0.0.1";
  }

  return ip;
}

/**
 * 取得規範化後的客戶端 IP
 */
export function getNormalizedClientIp(req: Request): string {
  const ip = getClientIp(req);
  return normalizeIp(ip);
}
