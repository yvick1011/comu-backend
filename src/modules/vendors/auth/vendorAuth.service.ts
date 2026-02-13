import { prisma } from "../../../config/db";
import { signJwt } from "../../../utils/auth.utils";
import { generateEmailToken, hashEmailToken } from "../../../utils/emailToken.utils";
import { hashPassword, comparePassword,} from "../../../utils/password.utils";

type RegisterVendorInput = {
  name: string;
  email: string;
  password: string;
  shopName: string;
  phone?: string;
};

/* -------------------------------------------------------------------------- */
/*                               REGISTER VENDOR                              */
/* -------------------------------------------------------------------------- */
export async function registerVendor(data: RegisterVendorInput) {
  const existingVendor = await prisma.vendor.findUnique({
    where: { email: data.email },
  });

  if (existingVendor) {
    throw new Error("VENDOR_EXISTS");
  }

  const hashedPassword = await hashPassword(data.password);

  const { rawToken, tokenHash, expiresAt } = generateEmailToken();

  const vendor = await prisma.vendor.create({
    data: {
      name: data.name,
      email: data.email,
      password: hashedPassword,
      shopName: data.shopName,
      phone: data.phone,
      isVerified: false,
      emailVerificationToken: tokenHash,
      emailVerificationExpires: new Date(Date.now() + EMAIL_TOKEN_TTL),
    },
  });

  return { vendor, rawToken };
}

/* -------------------------------------------------------------------------- */
/*                                LOGIN VENDOR                                */
/* -------------------------------------------------------------------------- */
export async function loginVendor(email: string, password: string) {
  const vendor = await prisma.vendor.findUnique({
    where: { email },
  });

  if (!vendor) {
    throw new Error("INVALID_CREDENTIALS");
  }

  const passwordMatch = await comparePassword(
  password,
  vendor.password
);
  if (!passwordMatch) {
    throw new Error("INVALID_CREDENTIALS");
  }

  if (!vendor.isVerified) {
    throw new Error("EMAIL_NOT_VERIFIED");
  }

  if (vendor.isBanned) {
    throw new Error("VENDOR_BANNED");
  }

  const accessToken = signJwt({ id: vendor.id, role: "VENDOR" }, "15m");
  const refreshToken = signJwt({ id: vendor.id, role: "VENDOR" }, "30d");

  return {
    vendor,
    accessToken,
    refreshToken,
  };
}

/* -------------------------------------------------------------------------- */
/*                           VERIFY VENDOR EMAIL                              */
/* -------------------------------------------------------------------------- */
export async function verifyVendorEmail(vendorId: string, rawToken: string) {
  const tokenHash = hashEmailToken(rawToken);

  const vendor = await prisma.vendor.findFirst({
    where: {
      id: vendorId,
      emailVerificationToken: tokenHash,
      emailVerificationExpires: {
        gt: new Date(),
      },
    },
  });

  if (!vendor) {
    throw new Error("INVALID_OR_EXPIRED_TOKEN");
  }

  if (vendor.isVerified) {
    throw new Error("ALREADY_VERIFIED");
  }

  await prisma.vendor.update({
    where: { id: vendor.id },
    data: {
      isVerified: true,
      emailVerificationToken: null,
      emailVerificationExpires: null,
    },
  });

  return true;
}

/* -------------------------------------------------------------------------- */
/*                    RESEND VENDOR VERIFICATION EMAIL                        */
/* -------------------------------------------------------------------------- */
export async function resendVendorVerificationEmail(email: string) {
  const vendor = await prisma.vendor.findUnique({
    where: { email },
  });

  if (!vendor) {
    throw new Error("VENDOR_NOT_FOUND");
  }

  if (vendor.isVerified) {
    throw new Error("ALREADY_VERIFIED");
  }

  if (vendor.isBanned) {
    throw new Error("VENDOR_BANNED");
  }

  const { rawToken, tokenHash, expiresAt } = generateEmailToken();

  await prisma.vendor.update({
    where: { id: vendor.id },
    data: {
      emailVerificationToken: tokenHash,
      emailVerificationExpires: new Date(Date.now() + EMAIL_TOKEN_TTL),
    },
  });

  return {
    vendor,
    rawToken,
  };
}

/* -------------------------------------------------------------------------- */
/*                         REFRESH TOKEN VENDOR                               */
/* -------------------------------------------------------------------------- */
export async function refreshVendorToken(payload: {
  id: string;
  role: string;
}) {
  const vendor = await prisma.vendor.findUnique({
    where: { id: payload.id },
  });

  if (!vendor) {
    throw new Error("VENDOR_NOT_FOUND");
  }

  if (!vendor.isVerified) {
    throw new Error("EMAIL_NOT_VERIFIED");
  }

  if (vendor.isBanned) {
    throw new Error("VENDOR_BANNED");
  }

  const newAccessToken = signJwt(
    { id: vendor.id, role: "VENDOR" },
    "15m"
  );

  return {
    accessToken: newAccessToken,
    vendor,
  };
}