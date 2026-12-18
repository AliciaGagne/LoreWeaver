import { Router } from "express";

import {
  exigerAuthentification
} from "../middlewares/authentification.js";

import {
  createPersonnagesHandlers
} from "../controllers/personnages.controller.js";

// Importation différée de Prisma.
async function getPrisma() {
  const { default: prisma } = await import(
    "../config/prisma.js"
  );

  return prisma;
}

const {
  listerPersonnages,
  listerTousPersonnages,
  creerPersonnage,
  consulterPersonnage,
  modifierPersonnage,
  supprimerPersonnage
} = createPersonnagesHandlers({ getPrisma });

// Routes commençant par /api/univers
const routesUniversPersonnages = Router();

routesUniversPersonnages.use(exigerAuthentification);

routesUniversPersonnages.get(
  "/:id/personnages",
  listerPersonnages
);

routesUniversPersonnages.post(
  "/:id/personnages",
  creerPersonnage
);

// Routes commençant par /api/personnages
const routesPersonnages = Router();

routesPersonnages.use(exigerAuthentification);

routesPersonnages.get(
  "/",
  listerTousPersonnages
);

routesPersonnages.get(
  "/:idPersonnage",
  consulterPersonnage
);

routesPersonnages.patch(
  "/:idPersonnage",
  modifierPersonnage
);

routesPersonnages.delete(
  "/:idPersonnage",
  supprimerPersonnage
);

export {
  routesUniversPersonnages,
  routesPersonnages
};
