import { Request, Response } from "express";
import { prisma } from "../../config/db";
import { bucket } from "../../services/firebase";
import ProductImage from "../../models/product.model"; // modèle Mongoose

// ----------------------------
// 🟢 GET - Tous les produits
export const getAllProducts = async (req: Request, res: Response) => {
  try {
    const products = await prisma.product.findMany();

    const productsWithImages = await Promise.all(
      products.map(async (prod) => {
        const imagesDoc = await ProductImage.findOne({ productId: prod.id });
        return {
          ...prod,
          images: imagesDoc ? imagesDoc.images.map((img) => img.url) : [],
        };
      })
    );

    res.status(200).json(productsWithImages);
  } catch (error) {
    console.error("Erreur getAllProducts:", error);
    res.status(500).json({ message: "Erreur lors de la récupération des produits.", error });
  }
};

// ----------------------------
// 🟢 GET - Un produit par ID
export const getProductById = async (req: Request, res: Response) => {
  const { id } = req.params;

  try {
    const product = await prisma.product.findUnique({ where: { id: Number(id) } });
    if (!product) return res.status(404).json({ message: "Produit non trouvé." });

    const imagesDoc = await ProductImage.findOne({ productId: Number(id) });
    const imageUrls = imagesDoc ? imagesDoc.images.map((img) => img.url) : [];

    res.status(200).json({ ...product, images: imageUrls });
  } catch (error) {
    console.error("Erreur getProductById:", error);
    res.status(500).json({ message: "Erreur lors de la récupération du produit.", error });
  }
};

// ----------------------------
// 🟢 POST - Créer un produit avec plusieurs images
export const createProductWithImages = async (req: Request, res: Response) => {
  try {
    const { name, description, price, stock } = req.body;
    const files = req.files as Express.Multer.File[];

    // === 🔍 Validation des champs ===
    const errors: Record<string, string> = {};

    if (!name || name.trim() === "") {
      errors.name = "Le nom du produit est requis.";
    }
    if (!description || description.trim() === "") {
      errors.description = "La description du produit est requise.";
    }
    if (!price || isNaN(parseFloat(price))) {
      errors.price = "Le prix du produit est requis et doit être un nombre valide.";
    }
    if (stock === undefined || stock === "" || isNaN(Number(stock))) {
      errors.stock = "Le stock du produit est requis et doit être un nombre.";
    }
    if (!files || files.length === 0) {
      errors.images = "Veuillez ajouter entre 3 et 7 images pour votre produit.";
    } else if (files.length < 3) {
      errors.images = "Votre produit doit contenir au moins 3 images.";
    } else if (files.length > 7) {
      errors.images = "Un produit ne peut pas avoir plus de 7 images.";
    }

    if (Object.keys(errors).length > 0) {
      return res.status(400).json({
        message: "Veuillez remplis tous les champs",
        errors,
      });
    }

    //  Étape 1 : Créer le produit dans PostgreSQL 
    const newProduct = await prisma.product.create({
      data: {
        name: name.trim(),
        description: description.trim(),
        price: parseFloat(price),
        stock: Number(stock),
      },
    });

    // Étape 2 : Upload des images dans Firebase Storage
    const imageUrls: string[] = [];

    for (const file of files) {
      const fileName = Date.now() + "_" + file.originalname.replace(/\s+/g, "_");
      const blob = bucket.file(fileName);
      const blobStream = blob.createWriteStream({
        resumable: false,
        contentType: file.mimetype,
      });

      await new Promise<void>((resolve, reject) => {
        blobStream.on("finish", () => {
          const publicUrl = `https://storage.googleapis.com/${bucket.name}/${blob.name}`;
          imageUrls.push(publicUrl);
          resolve();
        });
        blobStream.on("error", reject);
        blobStream.end(file.buffer);
      });
    }

    // Étape 3 : Enregistrer les URLs dans MongoDB
    await ProductImage.create({
      productId: newProduct.id,
      images: imageUrls.map((url, index) => ({
        url,
        isMain: index === 0,
      })),
    });

    res.status(201).json({
      message: "Produit créé avec succès !",
      product: newProduct,
      images: imageUrls,
    });
  } catch (error) {
    console.error("Erreur création produit:", error);
    res.status(500).json({ 
      message: "Erreur interne lors de la création du produit.",
      error: (error as Error).message,
    });
  }
};

// ----------------------------
// 🟢 PUT - Modifier un produit
export const updateProduct = async (req: Request, res: Response) => {
  const { id } = req.params;
  const { name, description, price, stock } = req.body;

  try {
    const updated = await prisma.product.update({
      where: { id: Number(id) },
      data: {
        name,
        description,
        price: price ? parseFloat(price) : undefined,
        stock: stock ? Number(stock) : undefined,
      },
    });

    res.status(200).json(updated);
  } catch (error) {
    console.error("Erreur updateProduct:", error);
    res.status(500).json({ message: "Erreur lors de la mise à jour du produit.", error });
  }
};

// ----------------------------
// 🟢 DELETE - Supprimer un produit (PostgreSQL + MongoDB + Firebase)
export const deleteProduct = async (req: Request, res: Response) => {
  const { id } = req.params;

  try {
    // Étape 1 : Récupérer les images avant suppression
    const imageDoc = await ProductImage.findOne({ productId: Number(id) });

    // Étape 2 : Supprimer le produit de PostgreSQL
    await prisma.product.delete({ where: { id: Number(id) } });

    // Étape 3 : Supprimer les images dans Firebase Storage
    if (imageDoc && imageDoc.images.length > 0) {
      for (const img of imageDoc.images) {
        const fileName = img.url.split("/").pop();
        if (fileName) {
          const file = bucket.file(fileName);
          try {
            await file.delete();
          } catch (err) {
            console.warn(`⚠️ Impossible de supprimer ${fileName} sur Firebase:`, err);
          }
        }
      }
    }

    // Étape 4 : Supprimer les documents dans MongoDB
    await ProductImage.deleteOne({ productId: Number(id) });

    res.status(200).json({ message: "Produit et images supprimés avec succès." });
  } catch (error) {
    console.error("Erreur deleteProduct:", error);
    res.status(500).json({ message: "Erreur lors de la suppression du produit.", error });
  }
};
