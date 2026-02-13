import crypto from "crypto";
import jwt from "jsonwebtoken";

const OTP_LENGTH = 6;

export function generateOtp(): string {
  // cryptographic random 6-digit
  return String(crypto.randomInt(10 ** (OTP_LENGTH - 1), 10 ** OTP_LENGTH));
}

export function otpHash(phone: string, otp: string, secret: string): string {
  // HMAC with phone to bind OTP to phone+server secret
  return crypto.createHmac("sha256", secret).update(`${phone}|${otp}`).digest("hex");
}

export function generateToken(payload: { id: number; role: string }) {
  if (!process.env.JWT_SECRET) throw new Error("JWT_SECRET not defined");
  return jwt.sign(payload, process.env.JWT_SECRET, { expiresIn: "7d" });
}

export function verifyToken(token: string) {
  if (!process.env.JWT_SECRET) throw new Error("JWT_SECRET not defined");
  return jwt.verify(token, process.env.JWT_SECRET) as { id: number; role: string };
}

export function generateVendorToken(payload: object): string {
  const secret = process.env.JWT_SECRET;
  if (!secret) throw new Error("JWT_SECRET not defined in .env");

  return jwt.sign(payload, secret as string, { expiresIn: "7d" });
}