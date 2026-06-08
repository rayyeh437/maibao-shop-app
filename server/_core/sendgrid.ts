import sgMail from "@sendgrid/mail";

// 初始化 SendGrid
const apiKey = process.env.SENDGRID_API_KEY;
if (!apiKey) {
  console.warn("SENDGRID_API_KEY not configured");
} else {
  sgMail.setApiKey(apiKey);
}

const fromEmail = process.env.SENDGRID_FROM_EMAIL || "noreply@simeng.shop";

export interface EmailOptions {
  to: string;
  subject: string;
  html: string;
  text?: string;
}

/**
 * 發送電子郵件
 */
export async function sendEmail(options: EmailOptions): Promise<boolean> {
  if (!apiKey) {
    console.warn("SendGrid not configured, email not sent:", options);
    return false;
  }

  try {
    const msg = {
      to: options.to,
      from: fromEmail,
      subject: options.subject,
      text: options.text || options.html,
      html: options.html,
    };

    await sgMail.send(msg);
    console.log(`Email sent successfully to ${options.to}`);
    return true;
  } catch (error) {
    console.error("Failed to send email:", error);
    return false;
  }
}

/**
 * 發送驗證碼郵件
 */
export async function sendVerificationEmail(
  email: string,
  verificationCode: string
): Promise<boolean> {
  const html = `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
      <h2 style="color: #333;">SIMENG 賣場 - 電子郵件驗證</h2>
      <p>感謝您註冊 SIMENG 賣場！</p>
      <p>請使用以下驗證碼完成電子郵件驗證：</p>
      <div style="background-color: #f0f0f0; padding: 20px; text-align: center; margin: 20px 0; border-radius: 5px;">
        <h1 style="color: #0a7ea4; margin: 0; letter-spacing: 2px;">${verificationCode}</h1>
      </div>
      <p style="color: #666; font-size: 14px;">
        此驗證碼有效期為 15 分鐘。如果您沒有進行此操作，請忽略此郵件。
      </p>
      <hr style="border: none; border-top: 1px solid #ddd; margin: 30px 0;">
      <p style="color: #999; font-size: 12px;">
        © 2026 SIMENG 賣場。版權所有。
      </p>
    </div>
  `;

  return sendEmail({
    to: email,
    subject: "SIMENG 賣場 - 電子郵件驗證碼",
    html,
  });
}

/**
 * 發送密碼重置郵件
 */
export async function sendPasswordResetEmail(
  email: string,
  resetToken: string
): Promise<boolean> {
  const resetLink = `${process.env.APP_URL || "http://localhost:8081"}/reset-password?token=${resetToken}`;

  const html = `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
      <h2 style="color: #333;">SIMENG 賣場 - 密碼重置</h2>
      <p>我們收到了您的密碼重置請求。</p>
      <p>請點擊下方按鈕重置您的密碼：</p>
      <div style="text-align: center; margin: 30px 0;">
        <a href="${resetLink}" style="background-color: #0a7ea4; color: white; padding: 12px 30px; text-decoration: none; border-radius: 5px; display: inline-block;">
          重置密碼
        </a>
      </div>
      <p style="color: #666; font-size: 14px;">
        或複製以下連結到瀏覽器：<br>
        <code style="background-color: #f0f0f0; padding: 5px 10px; border-radius: 3px;">${resetLink}</code>
      </p>
      <p style="color: #666; font-size: 14px;">
        此連結有效期為 1 小時。如果您沒有進行此操作，請忽略此郵件。
      </p>
      <hr style="border: none; border-top: 1px solid #ddd; margin: 30px 0;">
      <p style="color: #999; font-size: 12px;">
        © 2026 SIMENG 賣場。版權所有。
      </p>
    </div>
  `;

  return sendEmail({
    to: email,
    subject: "SIMENG 賣場 - 密碼重置請求",
    html,
  });
}

/**
 * 發送訂單確認郵件
 */
export async function sendOrderConfirmationEmail(
  email: string,
  orderNumber: string,
  items: Array<{ name: string; quantity: number; price: number }>
): Promise<boolean> {
  const itemsHtml = items
    .map(
      (item) =>
        `<tr>
          <td style="padding: 10px; border-bottom: 1px solid #ddd;">${item.name}</td>
          <td style="padding: 10px; border-bottom: 1px solid #ddd; text-align: center;">${item.quantity}</td>
          <td style="padding: 10px; border-bottom: 1px solid #ddd; text-align: right;">NT$${item.price.toFixed(0)}</td>
        </tr>`
    )
    .join("");

  const total = items.reduce((sum, item) => sum + item.price * item.quantity, 0);

  const html = `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
      <h2 style="color: #333;">SIMENG 賣場 - 訂單確認</h2>
      <p>感謝您的訂購！</p>
      <p><strong>訂單編號：</strong> ${orderNumber}</p>
      
      <table style="width: 100%; border-collapse: collapse; margin: 20px 0;">
        <thead>
          <tr style="background-color: #f0f0f0;">
            <th style="padding: 10px; text-align: left; border-bottom: 2px solid #ddd;">商品名稱</th>
            <th style="padding: 10px; text-align: center; border-bottom: 2px solid #ddd;">數量</th>
            <th style="padding: 10px; text-align: right; border-bottom: 2px solid #ddd;">金額</th>
          </tr>
        </thead>
        <tbody>
          ${itemsHtml}
        </tbody>
      </table>
      
      <div style="text-align: right; font-size: 18px; font-weight: bold; margin: 20px 0;">
        <p>總金額：NT$${total.toFixed(0)}</p>
      </div>
      
      <p style="color: #666; font-size: 14px;">
        我們將盡快處理您的訂單。您可以在帳戶中查看訂單狀態。
      </p>
      <hr style="border: none; border-top: 1px solid #ddd; margin: 30px 0;">
      <p style="color: #999; font-size: 12px;">
        © 2026 SIMENG 賣場。版權所有。
      </p>
    </div>
  `;

  return sendEmail({
    to: email,
    subject: `SIMENG 賣場 - 訂單確認 #${orderNumber}`,
    html,
  });
}
