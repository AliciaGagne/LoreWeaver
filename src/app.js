
import express from "express";
import path from "node:path";
import { fileURLToPath } from "node:url";

const app = express();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Permettre a Express de lire les donnees JSON
app.use(express.json());

// Route de verification du serveur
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
