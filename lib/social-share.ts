/**
 * Social media sharing utilities for products
 */

export interface ShareableProduct {
  id: string;
  name: string;
  price: number;
  description: string;
}

/**
 * Generate a shareable product URL
 * In production, this would link to the actual product page
 */
export function getProductShareUrl(productId: string): string {
  // For now, return a placeholder URL
  // In production, this would be your actual app URL
  return `https://simeng.shop/product/${productId}`;
}

/**
 * Generate Instagram share text
 */
export function generateInstagramShareText(product: ShareableProduct): string {
  return `🎁 看看這個商品！\n\n${product.name}\nNT$${product.price.toLocaleString()}\n\n${product.description}\n\n#SIMENG #寶可夢 #收藏品 #限定商品`;
}

/**
 * Generate Facebook share text
 */
export function generateFacebookShareText(product: ShareableProduct): string {
  return `我在 SIMENG 發現了這個不錯的商品：\n\n${product.name}\n價格：NT$${product.price.toLocaleString()}\n\n${product.description}`;
}

/**
 * Generate Threads share text
 */
export function generateThreadsShareText(product: ShareableProduct): string {
  return `推薦商品：${product.name}\n\nNT$${product.price.toLocaleString()}\n\n${product.description}\n\n來 SIMENG 購物吧！`;
}

/**
 * Generate WhatsApp share text (bonus)
 */
export function generateWhatsAppShareText(product: ShareableProduct): string {
  const url = getProductShareUrl(product.id);
  return `我想分享這個商品給你！\n\n${product.name}\nNT$${product.price.toLocaleString()}\n\n${product.description}\n\n${url}`;
}

/**
 * Share to Instagram via URL scheme
 * Note: On iOS/Android, this opens Instagram with the share intent
 */
export function getInstagramShareUrl(product: ShareableProduct): string {
  const text = generateInstagramShareText(product);
  // Instagram doesn't have a direct URL scheme for sharing text,
  // so we use the web intent or native share
  return `https://www.instagram.com/`;
}

/**
 * Share to Facebook via URL scheme
 */
export function getFacebookShareUrl(product: ShareableProduct): string {
  const productUrl = getProductShareUrl(product.id);
  const quote = generateFacebookShareText(product);
  // Facebook share dialog
  return `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(productUrl)}&quote=${encodeURIComponent(quote)}`;
}

/**
 * Share to Threads via URL scheme
 */
export function getThreadsShareUrl(product: ShareableProduct): string {
  const text = generateThreadsShareText(product);
  // Threads uses the same URL scheme as Instagram
  return `https://www.threads.net/`;
}

/**
 * Share to WhatsApp
 */
export function getWhatsAppShareUrl(product: ShareableProduct): string {
  const text = generateWhatsAppShareText(product);
  return `https://wa.me/?text=${encodeURIComponent(text)}`;
}

/**
 * Get all available share options
 */
export interface ShareOption {
  id: string;
  name: string;
  icon: string;
  color: string;
  getUrl: (product: ShareableProduct) => string;
}

export const SHARE_OPTIONS: ShareOption[] = [
  {
    id: "instagram",
    name: "Instagram",
    icon: "photo-camera",
    color: "#833AB4",
    getUrl: getInstagramShareUrl,
  },
  {
    id: "facebook",
    name: "Facebook",
    icon: "people",
    color: "#1877F2",
    getUrl: getFacebookShareUrl,
  },
  {
    id: "threads",
    name: "Threads",
    icon: "forum",
    color: "#000000",
    getUrl: getThreadsShareUrl,
  },
  {
    id: "whatsapp",
    name: "WhatsApp",
    icon: "message",
    color: "#25D366",
    getUrl: getWhatsAppShareUrl,
  },
];
