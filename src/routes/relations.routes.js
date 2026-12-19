import { Router } from "express";

import { exigerAuthentification } from "../middlewares/authentification.js";
import { createRelationsHandlers } from "../controllers/relations.controller.js";

// Importation différée de Prisma.
async function getPrisma() {
  const { default: prisma } = await import("../config/prisma.js");
  return prisma;
}

export function createRelationsRoutes({ getPrisma: obtenirPrisma = getPrisma } = {}) {
  const {
    creerRelation,
    listerRelationsPersonnage,
    supprimerRelation
  } = createRelationsHandlers({ getPrisma: obtenirPrisma });

  // Routes commençant par /api/personnages.
  const router = Router();

  router.get(
    "/:idPersonnage/relations",
    exigerAuthentification,
    listerRelationsPersonnage
  );

  router.post(
    "/:idPersonnage/relations",
    exigerAuthentification,
    creerRelation
  );

  router.delete(
    "/:idPersonnage/relations/:idRelation",
    exigerAuthentification,
    supprimerRelation
  );

  return router;
}

export const routesRelations = createRelationsRoutes();
