// src/modules/auth/user/userAuth.controller.ts
import { Request, Response } from "express";
import { sendUserOtp, verifyUserOtp } from "./userAuth.service";
import { sendOtpSchema, verifyOtpSchema } from "../../../validations/auth.schemas";
import { sendSms } from "../../../services/sms.service";

export async function sendOtp(req: Request, res: Response) {
  try {
    const { phone } = sendOtpSchema.parse(req.body);

    const { otp } = await sendUserOtp(phone);

    await sendSms(phone, `Votre code Comu : ${otp}`);

    return res.json({ message: "OTP envoyé avec succès" });
  } catch (err: any) {
    if (err.message === "INVALID_PHONE_NUMBER") {
      return res.status(400).json({
        field: "phone",
        message:
          "Numéro invalide. Utilisez un numéro ivoirien valide (01, 05 ou 07)",
      });
    }

    return res.status(400).json({
      message: "Impossible d'envoyer l'OTP",
    });
  }
}


export async function verifyOtp(req: Request, res: Response) {
  try {
    const { phone, otp } = verifyOtpSchema.parse(req.body);

    const result = await verifyUserOtp(phone, otp);

    return res.json({
      message: "OTP vérifié",
      ...result,
    });
  } catch (err: any) {
    return res.status(400).json({ message: err.message });
  }
}
