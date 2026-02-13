
import crypto from "crypto";
import jwt from "jsonwebtoken";

const OTP_LENGTH = 6;

export function generateOtp(): string {
  return String(
    crypto.randomInt(10 ** (OTP_LENGTH - 1), 10 ** OTP_LENGTH)
  );
}

export function otpHash(phone: string, otp: string, secret: string): string {
  return crypto
    .createHmac("sha256", secret)
    .update(`${phone}|${otp}`)
    .digest("hex");
}

export function signJwt(
  payload: object,
  expiresIn: string | number = "7d"
): string {
  if (!process.env.JWT_SECRET) {
    throw new Error("JWT_SECRET not defined");
  }
  return jwt.sign(payload, process.env.JWT_SECRET, { expiresIn });
}

export function verifyJwt<T>(token: string): T {
  if (!process.env.JWT_SECRET) {
    throw new Error("JWT_SECRET not defined");
  }
  return jwt.verify(token, process.env.JWT_SECRET) as T;
}
