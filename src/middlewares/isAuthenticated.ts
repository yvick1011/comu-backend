// src/middlewares/isAuthenticated.ts
import { Request, Response, NextFunction } from "express";
import jwt from "jsonwebtoken";
import { prisma } from "../../config/db";

declare module "express-serve-static-core" {
  interface Request {
    user?: { id: number; role: string; phone?: string };
  }
}

export const isAuthenticated = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith("Bearer ")) return res.status(401).json({ message: "Token manquant" });

    const token = authHeader.split(" ")[1];
    if (!process.env.JWT_SECRET) return res.status(500).json({ message: "JWT non configuré" });

    const decoded = jwt.verify(token, process.env.JWT_SECRET) as { id: number; role: string };

    const user = await prisma.user.findUnique({ where: { id: decoded.id } });
    if (!user) return res.status(404).json({ message: "Utilisateur introuvable" });
    if (user.isBanned) return res.status(403).json({ message: "Compte banni" });

    req.user = { id: user.id, role: String(user.role), phone: user.phone };
    next();
  } catch (err) {
    console.error("isAuthenticated:", err);
    return res.status(401).json({ message: "Token invalide ou expiré" });
  }
};
