import { z } from "zod";


/**
 * Numéro de téléphone Côte d'Ivoire
 * - 10 chiffres
 * - commence par 01, 05 ou 07
 */
export const ciPhoneSchema = z
  .string()
  .regex(/^(01|05|07)[0-9]{8}$/, {
    message:
      "Numéro invalide. Format CI requis (10 chiffres, commence par 01, 05 ou 07)",
  });

/* ---------- USER (OTP) ---------- */
export const sendOtpSchema = z.object({
  phone: ciPhoneSchema,
});

export const verifyOtpSchema = z.object({
  phone: ciPhoneSchema,
  otp: z.string().length(6),
});

/* ---------- VENDOR ---------- */
export const vendorRegisterSchema = z.object({
  name: z.string().min(2),
  email: z.string().email(),
  password: z.string()
    .min(8)
    .regex(/[A-Z]/)
    .regex(/[a-z]/)
    .regex(/[0-9]/)
    .regex(/[\W_]/),
  shopName: z.string().min(2),
  phone: ciPhoneSchema.optional(),
});

export const vendorLoginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8),
});
