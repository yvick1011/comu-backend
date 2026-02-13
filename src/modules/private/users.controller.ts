import { Request, Response } from "express";
import { prisma } from "../../../config/db";

// ---------------------------------------------
// 🟢 Lister tous les utilisateurs (avec filtres et pagination)
export const getAllUsers = async (req: Request, res: Response) => {
  try {
    const { page = 1, limit = 10, role, search } = req.query;
    const skip = (Number(page) - 1) * Number(limit);

    const where: any = {};

    if (role) where.role = role;
    if (search) {
      where.OR = [
        { name: { contains: String(search), mode: "insensitive" } },
        { email: { contains: String(search), mode: "insensitive" } },
        { phone: { contains: String(search), mode: "insensitive" } },
      ];
    }

    const [users, total] = await Promise.all([
      prisma.user.findMany({
        where,
        skip,
        take: Number(limit),
        orderBy: { createdAt: "desc" },
        select: {
          id: true,
          name: true,
          email: true,
          phone: true,
          role: true,
          isBanned: true,
          createdAt: true,
        },
      }),
      prisma.user.count({ where }),
    ]);

    res.status(200).json({
      total,
      page: Number(page),
      totalPages: Math.ceil(total / Number(limit)),
      users,
    });
  } catch (error) {
    console.error("Erreur getAllUsers:", error);
    res.status(500).json({ message: "Erreur récupération des utilisateurs", error });
  }
};

// ---------------------------------------------
// 🟢 Obtenir un utilisateur spécifique (détails)
export const getUserById = async (req: Request, res: Response) => {
  const { id } = req.params;

  try {
    const user = await prisma.user.findUnique({
      where: { id: Number(id) },
      include: {
        vendor: true, // S’il est vendeur
        orders: true, // S’il a des commandes
      },
    });

    if (!user) return res.status(404).json({ message: "Utilisateur introuvable" });
    res.status(200).json(user);
  } catch (error) {
    console.error("Erreur getUserById:", error);
    res.status(500).json({ message: "Erreur récupération utilisateur", error });
  }
};

// ---------------------------------------------
// 🟢 Bannir un utilisateur
export const banUser = async (req: Request, res: Response) => {
  const { id } = req.params;

  try {
    const user = await prisma.user.update({
      where: { id: Number(id) },
      data: { isBanned: true },
    });

    res.status(200).json({ message: "Utilisateur banni avec succès", user });
  } catch (error) {
    console.error("Erreur banUser:", error);
    res.status(500).json({ message: "Erreur bannissement utilisateur", error });
  }
};

// ---------------------------------------------
// 🟢 Réactiver un utilisateur
export const unbanUser = async (req: Request, res: Response) => {
  const { id } = req.params;

  try {
    const user = await prisma.user.update({
      where: { id: Number(id) },
      data: { isBanned: false },
    });

    res.status(200).json({ message: "Utilisateur réactivé avec succès", user });
  } catch (error) {
    console.error("Erreur unbanUser:", error);
    res.status(500).json({ message: "Erreur réactivation utilisateur", error });
  }
};

// ---------------------------------------------
// 🟢 Supprimer un utilisateur définitivement
export const deleteUser = async (req: Request, res: Response) => {
  const { id } = req.params;

  try {
    await prisma.user.delete({ where: { id: Number(id) } });
    res.status(200).json({ message: "Utilisateur supprimé avec succès" });
  } catch (error) {
    console.error("Erreur deleteUser:", error);
    res.status(500).json({ message: "Erreur suppression utilisateur", error });
  }
};

// ---------------------------------------------
// 🟢 Statistiques globales des utilisateurs
export const getUserStats = async (req: Request, res: Response) => {
  try {
    const [total, vendors, clients, banned] = await Promise.all([
      prisma.user.count(),
      prisma.user.count({ where: { role: "VENDOR" } }),
      prisma.user.count({ where: { role: "USER" } }),
      prisma.user.count({ where: { isBanned: true } }),
    ]);

    res.status(200).json({
      total,
      vendors,
      clients,
      banned,
      active: total - banned,
    });
  } catch (error) {
    console.error("Erreur getUserStats:", error);
    res.status(500).json({ message: "Erreur récupération statistiques utilisateurs", error });
  }
};
