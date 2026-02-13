import { Request, Response } from "express";
import jwt from "jsonwebtoken";
import {
  vendorLoginSchema,
  vendorRegisterSchema,
} from "../../../validations/auth.schemas";
import {
  registerVendor,
  loginVendor,
  verifyVendorEmail,
  resendVendorVerificationEmail,
  refreshVendorToken,
} from "./vendorAuth.service";
import { sendVerificationEmail } from "./email.service";

/* -------------------------------------------------------------------------- */
/*                               REGISTER VENDOR                              */
/* -------------------------------------------------------------------------- */
export async function register(req: Request, res: Response) {
  try {
    const data = vendorRegisterSchema.parse(req.body);

    const { vendor, rawToken } = await registerVendor(data);

    const verifyUrl = `${process.env.FRONTEND_URL}/vendor/verify-email?token=${rawToken}&id=${vendor.id}`;

    await sendVerificationEmail(
      vendor.email,
      vendor.name,
      verifyUrl
    );

    return res.status(201).json({
      message: "Compte créé. Vérifiez votre email pour activer votre compte.",
    });
  } catch (err: any) {
    if (err.message === "VENDOR_EXISTS") {
      return res.status(409).json({
        message: "Un compte vendeur avec cet email existe déjà",
      });
    }

    if (err.name === "ZodError") {
      return res.status(400).json({
        message: "Données invalides",
        errors: err.errors,
      });
    }

    return res.status(500).json({
      message: "Erreur lors de la création du compte",
    });
  }
}

/* -------------------------------------------------------------------------- */
/*                                LOGIN VENDOR                                */
/* -------------------------------------------------------------------------- */
export async function login(req: Request, res: Response) {
  try {
    const { email, password } = vendorLoginSchema.parse(req.body);

    const { vendor, accessToken, refreshToken } =
      await loginVendor(email, password);

    res.cookie("refresh_token", refreshToken, {
      httpOnly: true,
      sameSite: "strict",
      secure: process.env.NODE_ENV === "production",
      path: "/",
    });

    return res.status(200).json({
      accessToken,
      vendor: {
        id: vendor.id,
        email: vendor.email,
        name: vendor.name,
        shopName: vendor.shopName,
      },
    });
  } catch (err: any) {
    if (
      err.message === "INVALID_CREDENTIALS" ||
      err.message === "EMAIL_NOT_VERIFIED"
    ) {
      return res.status(401).json({
        message:
          err.message === "EMAIL_NOT_VERIFIED"
            ? "Veuillez vérifier votre email avant de vous connecter"
            : "Email ou mot de passe incorrect",
      });
    }

    if (err.message === "VENDOR_BANNED") {
      return res.status(403).json({
        message: "Ce compte vendeur est suspendu",
      });
    }

    if (err.name === "ZodError") {
      return res.status(400).json({
        message: "Données invalides",
        errors: err.errors,
      });
    }

    return res.status(500).json({
      message: "Erreur lors de la connexion",
    });
  }
}

/* -------------------------------------------------------------------------- */
/*                          VERIFY VENDOR EMAIL                               */
/* -------------------------------------------------------------------------- */
export async function verifyEmail(req: Request, res: Response) {
  try {
    const { token, id } = req.query;

    if (!token || !id) {
      return res.status(400).json({
        message: "Lien de vérification invalide",
      });
    }

    await verifyVendorEmail(String(id), String(token));

    return res.status(200).json({
      message: "Compte vendeur vérifié avec succès",
    });
  } catch (err: any) {
    if (err.message === "INVALID_OR_EXPIRED_TOKEN") {
      return res.status(400).json({
        message: "Lien de vérification invalide ou expiré",
      });
    }

    if (err.message === "ALREADY_VERIFIED") {
      return res.status(409).json({
        message: "Ce compte est déjà vérifié",
      });
    }

    return res.status(500).json({
      message: "Erreur lors de la vérification du compte",
    });
  }
}

/* -------------------------------------------------------------------------- */
/*                   RESEND VERIFICATION EMAIL (VENDOR)                       */
/* -------------------------------------------------------------------------- */
export async function resendVerificationEmail(
  req: Request,
  res: Response
) {
  try {
    const { email } = req.body;

    if (!email) {
      return res.status(400).json({
        message: "Email requis",
      });
    }

    const { vendor, rawToken } =
      await resendVendorVerificationEmail(email);

    const verifyUrl = `${process.env.FRONTEND_URL}/vendor/verify-email?token=${rawToken}&id=${vendor.id}`;

    await sendVerificationEmail(
      vendor.email,
      vendor.name,
      verifyUrl
    );

    return res.status(200).json({
      message: "Email de vérification renvoyé avec succès",
    });
  } catch (err: any) {
    if (
      err.message === "VENDOR_NOT_FOUND" ||
      err.message === "ALREADY_VERIFIED"
    ) {
      return res.status(400).json({
        message: "Impossible de renvoyer l’email de vérification",
      });
    }

    if (err.message === "VENDOR_BANNED") {
      return res.status(403).json({
        message: "Ce compte vendeur est suspendu",
      });
    }

    return res.status(500).json({
      message: "Erreur lors du renvoi de l’email",
    });
  }
}

/* -------------------------------------------------------------------------- */
/*                         REFRESH TOKEN VENDOR                               */
/* -------------------------------------------------------------------------- */
export async function refreshToken(req: Request, res: Response) {
  try {
    const refreshToken = req.cookies?.refresh_token;

    if (!refreshToken) {
      return res.status(401).json({
        message: "Refresh token manquant",
      });
    }

    const payload = jwt.verify(
      refreshToken,
      process.env.JWT_REFRESH_SECRET!
    ) as { id: string; role: string };

    if (payload.role !== "VENDOR") {
      return res.status(403).json({
        message: "Accès non autorisé",
      });
    }

    const { accessToken, vendor } =
      await refreshVendorToken(payload);

    return res.status(200).json({
      accessToken,
      vendor: {
        id: vendor.id,
        email: vendor.email,
        name: vendor.name,
        shopName: vendor.shopName,
      },
    });
  } catch (err) {
    return res.status(401).json({
      message: "Refresh token invalide ou expiré",
    });
  }
}

/* -------------------------------------------------------------------------- */
/*                                 LOGOUT                                     */
/* -------------------------------------------------------------------------- */
export async function logout(req: Request, res: Response) {
  res.clearCookie("refresh_token", {
    httpOnly: true,
    sameSite: "strict",
    secure: process.env.NODE_ENV === "production",
    path: "/",
  });

  return res.status(200).json({
    message: "Déconnexion réussie",
  });
}