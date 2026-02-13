import express from "express";
import dotenv from "dotenv";
import cors from "cors";
import { connectPostgres, connectMongo } from "./config/db";
import AuthRoutes from "./routes/auth.routes";

dotenv.config();
const app = express();
const PORT = process.env.PORT || 4000;

// Middleware globaux
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// ⚠️ Ne pas parser en JSON avant multer
app.use("/api/auth", AuthRoutes);

// Test route
app.get("/", (req, res) => {
  res.send("🚀 Comu Backend is running");
});

// --- Connexion aux bases avant de démarrer le serveur ---
(async () => {
  await connectPostgres();
  await connectMongo();

  app.listen(PORT, () => {
    console.log(`✅ Server running on http://localhost:${PORT}`);
  });
})();
