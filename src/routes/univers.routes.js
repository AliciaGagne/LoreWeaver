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
  creerUnivers,
  consulterUnivers,
  modifierUnivers,
  archiverUnivers,
  listerUniversArchives,
  restaurerUnivers,
  supprimerUniversDefinitivement
} = createUniversHandlers({ getPrisma });

// Les routes nécessitent une session authentifiee.
router.use(exigerAuthentification);

// GET /api/univers - Lister les univers
router.get("/", listerUnivers);

// POST /api/univers - Créer un univers
router.post("/", creerUnivers);

// GET /api/univers/corbeille - Consulter les univers archivés
router.get("/corbeille", listerUniversArchives);

// GET /api/univers/:id - Consulter un univers par son identifiant
router.get("/:id", consulterUnivers);

// PATCH /api/univers/:id - Modifier un univers
router.patch("/:id", modifierUnivers);

// POST /api/univers/:id/archiver - Archiver un univers
router.post("/:id/archiver", archiverUnivers);

// POST /api/univers/:id/restaurer - Restaurer un univers
router.post("/:id/restaurer", restaurerUnivers);

// DELETE /api/univers/:id/definitif - Supprimer un univers défifinitivement
router.delete("/:id/definitif", supprimerUniversDefinitivement);

export default router;
