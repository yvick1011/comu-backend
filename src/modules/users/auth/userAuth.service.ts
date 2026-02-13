import { prisma } from "../../../config/db";
import { generateOtp, otpHash, signJwt } from "../../../utils/auth.utils";

const OTP_TTL_MINUTES = Number(process.env.OTP_TTL_MINUTES || 5);

function normalizePhone(phone: string): string {
  // suppression espaces
  return phone.replace(/\s+/g, "");
}

function isValidCiPhone(phone: string): boolean {
  return /^(01|05|07)[0-9]{8}$/.test(phone);
}

export async function sendUserOtp(phone: string) {
  if (!process.env.OTP_SECRET) {
    throw new Error("OTP_SECRET missing");
  }

  const normalized = normalizePhone(phone);
  
  if (!isValidCiPhone(normalized)) {
  throw new Error("INVALID_PHONE_NUMBER");
}

  const otp = generateOtp();

  const hash = otpHash(normalized, otp, process.env.OTP_SECRET);
  const expiresAt = new Date(Date.now() + OTP_TTL_MINUTES * 60 * 1000);

  await prisma.user.upsert({
    where: { phone: normalized },
    update: { otpCode: hash, otpExpiresAt: expiresAt },
    create: {
      phone: normalized,
      otpCode: hash,
      otpExpiresAt: expiresAt,
      isVerified: false,
    },
  });

  return { phone: normalized, otp };
}

export async function verifyUserOtp(phone: string, otp: string) {
  if (!process.env.OTP_SECRET) {
    throw new Error("OTP_SECRET missing");
  }

  const normalized = normalizePhone(phone);

  const user = await prisma.user.findUnique({ where: { phone: normalized } });
  if (!user) throw new Error("USER_NOT_FOUND");
  if (user.isBanned) throw new Error("USER_BANNED");
  if (!user.otpCode || !user.otpExpiresAt) throw new Error("NO_ACTIVE_OTP");
  if (user.otpExpiresAt < new Date()) throw new Error("OTP_EXPIRED");

  const expectedHash = otpHash(normalized, otp, process.env.OTP_SECRET);
  if (expectedHash !== user.otpCode) throw new Error("OTP_INVALID");

  const updated = await prisma.user.update({
    where: { id: user.id },
    data: { otpCode: null, otpExpiresAt: null },
  });

  const token = signJwt({ id: user.id, role: user.role });

  return {
    token,
    user: {
      id: updated.id,
      phone: updated.phone,
      name: updated.name ?? null,
      isVerified: updated.isVerified,
      needProfileCompletion: !updated.name,
    },
  };
}
