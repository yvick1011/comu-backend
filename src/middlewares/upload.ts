import multer, { FileFilterCallback } from "multer";
import { Request } from "express";

// Stockage temporaire en mémoire (avant upload Firebase)
const storage = multer.memoryStorage();

// Filtre pour accepter seulement les images
const fileFilter = (req: Request, file: Express.Multer.File, cb: FileFilterCallback) => {
  const allowedMimeTypes = ["image/jpeg", "image/png", "image/jpg"];
  if (allowedMimeTypes.includes(file.mimetype)) {
    cb(null, true);
  } else {
    cb(new Error("Seules les images (jpeg, png, jpg) sont autorisées."));
  }
};

// Limites pour Multer
const limits = {
  fileSize: 3 * 1024 * 1024, // 5 MB max par fichier
};

// Middleware Multer
const upload = multer({
  storage,
  fileFilter,
  limits,
});

export default upload;
