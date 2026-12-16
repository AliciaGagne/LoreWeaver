import { Router } from "express";

import {
  exigerAuthentification
} from "../middlewares/authentification.js";

import {
  createEvenementsHandlers
} from "../controllers/evenements.controller.js";

async function getPrisma() {
  const { default: prisma } = await import(
    "../config/prisma.js"
  );

  return prisma;
}

const {
  listerEvenements,
  listerTousEvenements,
  creerEvenement,
  consulterEvenement,
  modifierEvenement,
  supprimerEvenement
} = createEvenementsHandlers({ getPrisma });

// Routes dont l'URL commence par /api/univers
const routesUniversEvenements = Router();

routesUniversEvenements.use(exigerAuthentification);

routesUniversEvenements.get(
  "/:id/evenements",
  listerEvenements
);

routesUniversEvenements.post(
  "/:id/evenements",
  creerEvenement
);

// Routes dont l'URL commence par /api/evenements
const routesEvenements = Router();

routesEvenements.use(exigerAuthentification);

routesEvenements.get(
  "/",
  listerTousEvenements
);

routesEvenements.get(
  "/:idEven",
  consulterEvenement
);

routesEvenements.patch(
  "/:idEven",
  modifierEvenement
);

routesEvenements.delete(
  "/:idEven",
  supprimerEvenement
);

export {
  routesUniversEvenements,
  routesEvenements
};