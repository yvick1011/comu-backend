import { Request, Response } from "express";
import { prisma } from "../../../config/db";

// Créer une catégorie principale
export const createCategory = async (req: Request, res: Response) => {
  const { name, description } = req.body;

  if (!name || !description) {
    return res.status(400).json({ message: "Nom et description requis" });
  }

  try {
    const existing = await prisma.category.findUnique({ where: { name } });
    if (existing) return res.status(400).json({ message: "Cette catégorie existe déjà" });

    const category = await prisma.category.create({ data: { name, description } });
    res.status(201).json({ message: "Catégorie créée avec succès", category });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Erreur création catégorie", error });
  }
};

// Créer une sous-catégorie
export const createSubCategory = async (req: Request, res: Response) => {
  const { categoryId } = req.params;
  const { name, description } = req.body;

  if (!name || !description) return res.status(400).json({ message: "Nom et description requis" });

  try {
    const parent = await prisma.category.findUnique({ where: { id: Number(categoryId) } });
    if (!parent) return res.status(404).json({ message: "Catégorie parent introuvable" });

    const subCategory = await prisma.subcategory.create({
      data: { name, description, categoryId: Number(categoryId) }
    });

    res.status(201).json({ message: "Sous-catégorie créée avec succès", subCategory });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Erreur création sous-catégorie", error });
  }
};

// Créer une classe
export const createClass = async (req: Request, res: Response) => {
  const { subCategoryId } = req.params;
  const { name } = req.body;

  if (!name) return res.status(400).json({ message: "Le nom est requis" });

  try {
    const parent = await prisma.subcategory.findUnique({ where: { id: Number(subCategoryId) } });
    if (!parent) return res.status(404).json({ message: "Sous-catégorie introuvable" });

    const classe = await prisma.productClass.create({
      data: { name, subcategoryId: Number(subCategoryId) }
    });

    res.status(201).json({ message: "Classe créée avec succès", classe });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Erreur création classe", error });
  }
};

// Récupérer toute la hiérarchie
export const getAllCategories = async (req: Request, res: Response) => {
  try {
    const categories = await prisma.category.findMany({
      include: { subcategories: { include: { classes: true } } }
    });
    res.status(200).json(categories);
  } catch (error) {
    res.status(500).json({ message: "Erreur récupération catégories", error });
  }
};

// Récupérer une catégorie spécifique
export const getCategoryById = async (req: Request, res: Response) => {
  const { id } = req.params;
  try {
    const category = await prisma.category.findUnique({
      where: { id: Number(id) },
      include: { subcategories: { include: { classes: true } } }
    });
    if (!category) return res.status(404).json({ message: "Catégorie introuvable" });
    res.status(200).json(category);
  } catch (error) {
    res.status(500).json({ message: "Erreur récupération catégorie", error });
  }
};

// Mise à jour (catégorie / sous-catégorie / classe)
export const updateCategory = async (req: Request, res: Response) => {
  const { id, type } = req.params;
  const { name, description } = req.body;

  try {
    let updated;
    if (type === "category") {
      updated = await prisma.category.update({ where: { id: Number(id) }, data: { name, description } });
    } else if (type === "subCategory") {
      updated = await prisma.subcategory.update({ where: { id: Number(id) }, data: { name, description } });
    } else if (type === "class") {
      updated = await prisma.productClass.update({ where: { id: Number(id) }, data: { name } });
    } else {
      return res.status(400).json({ message: "Type invalide" });
    }
    res.status(200).json({ message: `${type} mise à jour avec succès`, updated });
  } catch (error) {
    res.status(500).json({ message: "Erreur mise à jour", error });
  }
};

// Suppression (catégorie / sous-catégorie / classe)
export const deleteCategory = async (req: Request, res: Response) => {
  const { id, type } = req.params;

  try {
    if (type === "category") {
      await prisma.category.delete({ where: { id: Number(id) } });
    } else if (type === "subCategory") {
      await prisma.subcategory.delete({ where: { id: Number(id) } });
    } else if (type === "class") {
      await prisma.productClass.delete({ where: { id: Number(id) } });
    } else {
      return res.status(400).json({ message: "Type invalide" });
    }
    res.status(200).json({ message: `${type} supprimé avec succès` });
  } catch (error) {
    res.status(500).json({ message: "Erreur suppression", error });
  }
};
