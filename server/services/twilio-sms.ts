import twilio from "twilio";

const accountSid = process.env.TWILIO_ACCOUNT_SID;
const authToken = process.env.TWILIO_AUTH_TOKEN;
const fromNumber = process.env.TWILIO_PHONE_NUMBER;

let client: ReturnType<typeof twilio> | null = null;

function getTwilioClient() {
  if (!client && accountSid && authToken) {
    client = twilio(accountSid, authToken);
  }
  return client;
}

/**
 * 透過 Twilio 發送 OTP（用於國際門號）
 */
export async function sendSmsOtp(phoneNumber: string, otp: string): Promise<boolean> {
  try {
    const twilioClient = getTwilioClient();
    if (!twilioClient || !fromNumber) {
      console.warn("Twilio not configured, OTP not sent");
      return false;
    }

    const message = await twilioClient.messages.create({
      body: `Your SIMENG verification code is: ${otp}. Valid for 5 minutes.`,
      from: fromNumber,
      to: phoneNumber,
    });

    console.log(`SMS sent with SID: ${message.sid}`);
    return true;
  } catch (error) {
    console.error("Failed to send SMS via Twilio:", error);
    return false;
  }
}
