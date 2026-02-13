import { Request, Response } from "express";
import { prisma } from "../../../../config/db";

/**
 * ✅ Récupérer le profil de l'utilisateur connecté (JWT requis)
 */
export const getProfile = async (req: Request, res: Response) => {
  try {
    const userId = req.user?.id;
    if (!userId) {
      return res.status(401).json({ success: false, message: "Non authentifié" });
    }

    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        phone: true,
        name: true,
        avatar: true,
        isVerified: true,
        createdAt: true,
        updatedAt: true,
      },
    });

    if (!user) {
      return res.status(404).json({ success: false, message: "Utilisateur introuvable" });
    }

    return res.status(200).json({ success: true, user });
  } catch (error) {
    console.error("❌ Erreur dans getProfile:", error);
    return res.status(500).json({ success: false, message: "Erreur interne du serveur" });
  }
};

/**
 * ✅ Compléter le profil après connexion par OTP
 */
export const completeProfile = async (req: Request, res: Response) => {
  try {
    const userId = req.user?.id;
    if (!userId) {
      return res.status(401).json({ success: false, message: "Non authentifié" });
    }

    const { name, avatar } = req.body;

    if (!name) {
      return res.status(400).json({
        success: false,
        message: "Le nom est obligatoire pour compléter le profil.",
      });
    }

    const updatedUser = await prisma.user.update({
      where: { id: userId },
      data: {
        name,
        ...(avatar && { avatar }),
        isVerified: true, // ✅ L’utilisateur devient actif
        updatedAt: new Date(),
      },
      select: {
        id: true,
        phone: true,
        name: true,
        avatar: true,
        isVerified: true,
        updatedAt: true,
      },
    });

    return res.status(200).json({
      success: true,
      message: "Profil complété avec succès.",
      user: updatedUser,
    });
  } catch (error) {
    console.error("❌ Erreur dans completeProfile:", error);
    return res.status(500).json({ success: false, message: "Erreur interne du serveur" });
  }
};

/**
 * ✅ Mettre à jour le profil utilisateur
 */
export const updateProfile = async (req: Request, res: Response) => {
  try {
    const userId = req.user?.id;
    if (!userId) {
      return res.status(401).json({ success: false, message: "Non authentifié" });
    }

    const { name, phone, avatar } = req.body;

    if (!name && !phone && !avatar) {
      return res.status(400).json({
        success: false,
        message: "Veuillez renseigner au moins un champ à mettre à jour.",
      });
    }

    const updatedUser = await prisma.user.update({
      where: { id: userId },
      data: {
        ...(name && { name }),
        ...(phone && { phone }),
        ...(avatar && { avatar }),
        updatedAt: new Date(),
      },
      select: {
        id: true,
        name: true,
        phone: true,
        avatar: true,
        isVerified: true,
        updatedAt: true,
      },
    });

    return res.status(200).json({
      success: true,
      message: "Profil mis à jour avec succès.",
      user: updatedUser,
    });
  } catch (error) {
    console.error("❌ Erreur dans updateProfile:", error);
    return res.status(500).json({ success: false, message: "Erreur interne du serveur" });
  }
};
