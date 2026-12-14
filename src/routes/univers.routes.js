import { Router } from "express";

import {
  exigerAuthentification
} from "../middlewares/authentification.js";

import {
  createUniversHandlers
} from "../controllers/univers.controller.js";

const router = Router();

// Importation differee de Prisma comme dans le routeur d'authentification.
async function getPrisma() {
  const { default: prisma } = await import(
    "../config/prisma.js"
  );

  return prisma;
}

const {
  listerUnivers,
  creerUnivers
} = createUniversHandlers({ getPrisma });

// Les routes nécessitent une session authentifiee.
router.use(exigerAuthentification);

// GET /api/univers
router.get("/", listerUnivers);

// POST /api/univers
router.post("/", creerUnivers);

export default router;