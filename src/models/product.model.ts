import mongoose, { Schema, Document } from "mongoose";

export interface ProductImage extends Document {
  productId: number; //référence produit PostgreSQL
  images: { url: string; isMain: boolean; uploadedAt: Date }[];
}

const ProductImageSchema: Schema<ProductImage> = new Schema(
  {
    productId: { type: Number, required: true, index: true },
    images: {
      type: [
        {
          url: { type: String, required: true },
          isMain: { type: Boolean, default: false },
          uploadedAt: { type: Date, default: Date.now },
        },
      ],
      validate: [(val: any[]) => val.length <= 7],
      default: [],
    },
  },
  { timestamps: true }
);

export default mongoose.model<ProductImage>("ProductImage", ProductImageSchema);
