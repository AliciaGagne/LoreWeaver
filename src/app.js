import express from "express";
import path from "node:path";
import { fileURLToPath } from "node:url";
import authRoutes from "./routes/auth.routes.js";

const app = express();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Lire les donnees JSON envoyees par le frontend
app.use(express.json());

app.use("/api/auth", authRoutes);

// Associer les routes d'authentification au chemin /api/authapp.use("/api/auth", authRoutes);
app.get("/api/health", (req, res) => {
  res.status(200).json({
    status: "ok",
    application: "Lore Weaver"
  });
});

// Servir React uniquement en production
if (process.env.NODE_ENV === "production") {
  const clientDist = path.join(
    __dirname,
    "../client/dist"
  );

  // Servir les fichiers compiles de React
  app.use(express.static(clientDist));

  // Retourner une erreur pour les routes API inconnues
  app.use("/api", (req, res) => {
    res.status(404).json({
      error: "Route API introuvable"
    });
  });

  // Laisser React gerer les routes frontend
  app.get("/{*splat}", (req, res) => {
    res.sendFile(
      path.join(clientDist, "index.html")
    );
  });
}

export default app;
