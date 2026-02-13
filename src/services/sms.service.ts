// src/services/sms.service.ts
import Twilio from "twilio";

const TWILIO_SID = process.env.TWILIO_ACCOUNT_SID;
const TWILIO_TOKEN = process.env.TWILIO_AUTH_TOKEN;
const TWILIO_FROM = process.env.TWILIO_FROM_NUMBER;

let twilioClient: Twilio.Twilio | null = null;
if (TWILIO_SID && TWILIO_TOKEN) {
  twilioClient = Twilio(TWILIO_SID, TWILIO_TOKEN);
}

export async function sendSms(phone: string, message: string) {
  if (twilioClient && TWILIO_FROM) {
    // production path
    try {
      await twilioClient.messages.create({ to: phone, from: TWILIO_FROM, body: message });
      return { success: true, provider: "twilio" };
    } catch (err) {
      console.error("Twilio send error:", err);
      throw err;
    }
  } else {
    // mock: log to console (safe for dev)
    console.log(`[SMS-MOCK] To: ${phone} — ${message}`);
    return { success: true, provider: "mock" };
  }
}
