import { Request, Response, NextFunction } from "express";

export const isVendor = (req: Request, res: Response, next: NextFunction) => {
  if (req.user?.role !== "VENDOR") {
    return res.status(403).json({ message: "Accès refusé : vendeur uniquement." });
  }
  next();
};
