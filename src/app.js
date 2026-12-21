import express from "express";
import path from "node:path";
import { fileURLToPath } from "node:url";
import authRoutes from "./routes/auth.routes.js";
import universRoutes from "./routes/univers.routes.js";
import {
  routesUniversLieux,
  routesLieux
} from "./routes/lieux.routes.js";
import {
  routesUniversEvenements,
  routesEvenements
} from "./routes/evenements.routes.js";
import {
  routesUniversFactions,
  routesFactions
} from "./routes/factions.routes.js";
import {
  routesUniversPersonnages,
  routesPersonnages
} from "./routes/personnages.routes.js";
import {
  routesFactionsPersonnages,
  routesPersonnagesFactions,
  routesPersFactions
} from "./routes/pers-factions.routes.js";
import {
  routesEvenementsPersonnages,
  routesPersonnagesEvenements,
  routesPersEvenements
} from "./routes/pers-evenements.routes.js";
import { routesRelations } from "./routes/relations.routes.js";
import rechercheRoutes from "./routes/recherche.routes.js";
import utilisateursRoutes from "./routes/utilisateurs.routes.js";
import { creerMiddlewareSession } from "./config/session.js";
import { creerProtectionCSRF } from "./middlewares/csrfProtection.js";
import {
  fournirJetonCSRF,
  verifierJetonCSRF
} from "./middlewares/csrfToken.js";

const app = express();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Lecture des requetes JSON
app.use(express.json({ limit: "16kb" }));

// Protection CSRF des requetes de modification
app.use(
  "/api",
  creerProtectionCSRF(process.env.CSRF_ALLOWED_ORIGINS ?? "")
);

// Sessions et jetons CSRF
if (process.env.ENABLE_AUTH_SESSIONS === "true") {
  if (process.env.NODE_ENV === "production") {
    app.set("trust proxy", 1);
  }

  app.use(creerMiddlewareSession());

  app.get("/api/auth/csrf-token", fournirJetonCSRF);
  app.use("/api", verifierJetonCSRF);
}

// Routes de l'API
app.get("/api/health", (req, res) => {
  res.status(200).json({
    status: "ok",
    application: "Lore Weaver"
  });
});

app.use("/api/auth", authRoutes);
app.use("/api/univers", universRoutes);
app.use("/api/univers", routesUniversLieux);
app.use("/api/lieux", routesLieux);
app.use("/api/univers", routesUniversEvenements);
app.use("/api/evenements", routesEvenements);
app.use("/api/univers", routesUniversFactions);
app.use("/api/factions", routesFactions);
app.use("/api/univers", routesUniversPersonnages);
app.use("/api/personnages", routesPersonnages);
app.use("/api/factions",  routesFactionsPersonnages);
app.use("/api/personnages",  routesPersonnagesFactions);
app.use("/api/associations/personnages-factions",  routesPersFactions);
app.use("/api/evenements",  routesEvenementsPersonnages);
app.use("/api/personnages",  routesPersonnagesEvenements);
app.use("/api/associations/personnages-evenements",  routesPersEvenements);
app.use("/api/personnages", routesRelations);
app.use("/api/recherche", rechercheRoutes);
app.use("/api/utilisateurs", utilisateursRoutes);

// Servir React en production
if (process.env.NODE_ENV === "production") {

  const clientDist = path.join(__dirname, "../client/dist");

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
