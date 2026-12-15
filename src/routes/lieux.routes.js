import { Router } from "express";

import {
  exigerAuthentification
} from "../middlewares/authentification.js";

import {
  createLieuxHandlers
} from "../controllers/lieux.controller.js";

const router = Router();

// Importation différée de Prisma.
async function getPrisma() {
  const { default: prisma } = await import(
    "../config/prisma.js"
  );

  return prisma;
}

const {
  listerLieux,
  creerLieu
} = createLieuxHandlers({ getPrisma });

// Toutes les routes nécessitent une connexion.
router.use(exigerAuthentification);

// GET /api/univers/:id/lieux
router.get("/:id/lieux", listerLieux);

// POST /api/univers/:id/lieux
router.post("/:id/lieux", creerLieu);

export default router;
