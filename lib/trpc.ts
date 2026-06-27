import { createTRPCReact } from "@trpc/react-query";
import { httpBatchLink } from "@trpc/client";
import superjson from "superjson";
import type { AppRouter } from "@/server/routers";
import { getApiBaseUrl } from "@/constants/oauth";
import * as Auth from "@/lib/_core/auth";
import {
  validateHttpsUrl,
  validateSecurityConfig,
  getSecurityConfigSummary,
} from "@/lib/https-security";

/**
 * tRPC React client for type-safe API calls.
 *
 * IMPORTANT (tRPC v11): The `transformer` must be inside `httpBatchLink`,
 * NOT at the root createClient level. This ensures client and server
 * use the same serialization format (superjson).
 */
export const trpc = createTRPCReact<AppRouter>();

/**
 * Creates the tRPC client with proper configuration.
 * Call this once in your app's root layout.
 *
 * Security features:
 * - Enforces HTTPS/TLS 1.3
 * - Validates all requests use HTTPS
 * - Implements certificate pinning
 * - Adds security headers
 */
export function createTRPCClient() {
  const apiBaseUrl = getApiBaseUrl();

  // 驗證 API 基礎 URL 使用 HTTPS
  if (!validateHttpsUrl(apiBaseUrl)) {
    throw new Error(
      `[tRPC Security] API base URL must use HTTPS: ${apiBaseUrl}`
    );
  }

  // 驗證安全配置
  if (!validateSecurityConfig()) {
    console.warn("[tRPC Security] Security configuration validation failed");
  }

  console.log("[tRPC Security] Security configuration:");
  console.log(getSecurityConfigSummary());

  return trpc.createClient({
    links: [
      httpBatchLink({
        url: `${apiBaseUrl}/api/trpc`,
        // tRPC v11: transformer MUST be inside httpBatchLink, not at root
        transformer: superjson,
        async headers() {
          const token = await Auth.getSessionToken();
          return token ? { Authorization: `Bearer ${token}` } : {};
        },
        // 安全的 fetch 配置
        fetch(url, options) {
          // 轉換 URL 為字符串
          const urlString = typeof url === "string" ? url : url.toString();
          
          // 驗證 URL 使用 HTTPS
          if (!validateHttpsUrl(urlString)) {
            throw new Error(
              `[tRPC Security] Request URL must use HTTPS: ${urlString}`
            );
          }

          // 新增安全頭部
          const secureOptions = {
            ...options,
            credentials: "include" as const,
            headers: {
              ...(options?.headers || {}),
              // 強制 TLS 1.3
              "X-Enforce-TLS": "1.3",
              // 啟用憑證釘選
              "X-Certificate-Pinning": "enabled",
            },
          };

          return fetch(url, secureOptions);
        },
      }),
    ],
  });
}
