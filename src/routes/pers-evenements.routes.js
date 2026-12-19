import { Router } from "express";

import { exigerAuthentification } from "../middlewares/authentification.js";

import { createPersEvenementsHandlers } from "../controllers/pers-evenements.controller.js";

// Importation différée de Prisma.
async function getPrisma() {
  const { default: prisma } = await import(
    "../config/prisma.js"
  );

  return prisma;
}

const {
  listerPersonnagesEvenement,
  listerEvenementsPersonnage,
  creerAssociation,
  modifierAssociation,
  supprimerAssociation
} = createPersEvenementsHandlers({ getPrisma });

// Routes commençant par /api/evenements
const routesEvenementsPersonnages = Router();

routesEvenementsPersonnages.use(exigerAuthentification);

routesEvenementsPersonnages.get(
  "/:idEvenement/personnages",
  listerPersonnagesEvenement
);

// Routes commençant par /api/personnages
const routesPersonnagesEvenements = Router();

routesPersonnagesEvenements.use(exigerAuthentification);

routesPersonnagesEvenements.get(
  "/:idPersonnage/evenements",
  listerEvenementsPersonnage
);

// Routes commençant par
// /api/associations/personnages-evenements
const routesPersEvenements = Router();

routesPersEvenements.use(exigerAuthentification);

routesPersEvenements.post(
  "/",
  creerAssociation
);

routesPersEvenements.patch(
  "/:idPersonnage/:idEvenement",
  modifierAssociation
);

routesPersEvenements.delete(
  "/:idPersonnage/:idEvenement",
  supprimerAssociation
);

export {
  routesEvenementsPersonnages,
  routesPersonnagesEvenements,
  routesPersEvenements
};