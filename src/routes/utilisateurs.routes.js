import { Router } from "express";

import {
  exigerAuthentification
} from "../middlewares/authentification.js";

import {
  createUtilisateursHandlers
} from "../controllers/utilisateurs.controller.js";

const router = Router();

// Récupérer Prisma.
async function getPrisma() {
  const { default: prisma } = await import(
    "../config/prisma.js"
  );

  return prisma;
}

const {
  consulterProfilUtilisateur
} = createUtilisateursHandlers({ getPrisma });

// Exiger une authentification.
router.use(exigerAuthentification);

// Consulter le profil public d'un utilisateur.
router.get(
  "/:idUtilisateur",
  consulterProfilUtilisateur
);

export default router;