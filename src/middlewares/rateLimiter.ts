// src/middlewares/rateLimiter.ts
import rateLimit from "express-rate-limit";

const windowMs = Number(process.env.RATE_LIMIT_WINDOW_MS || 60_000); // ms
const maxRequests = Number(process.env.RATE_LIMIT_MAX_REQUESTS || 3);

export const sendOtpRateLimiter = rateLimit({
  windowMs,
  max: maxRequests,
  message: { message: "Trop de demandes, réessayez plus tard." },
  standardHeaders: true,
  legacyHeaders: false,
});
