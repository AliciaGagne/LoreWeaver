import { Router } from "express";

import {
  exigerAuthentification
} from "../middlewares/authentification.js";

import {
  createRechercheHandlers
} from "../controllers/recherche.controller.js";

const router = Router();

// Importation différée de Prisma.
async function getPrisma() {
  const { default: prisma } = await import(
    "../config/prisma.js"
  );

  return prisma;
}

const {
  rechercher
} = createRechercheHandlers({ getPrisma });

// La recherche nécessite une session authentifiée.
router.use(exigerAuthentification);

// GET /api/recherche?q=...
router.get("/", rechercher);

export default router;