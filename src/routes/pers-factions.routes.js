import { Router } from "express";

import {
  exigerAuthentification
} from "../middlewares/authentification.js";

import {
  createPersFactionsHandlers
} from "../controllers/pers-factions.controller.js";

// Importation différée de Prisma.
async function getPrisma() {
  const { default: prisma } = await import(
    "../config/prisma.js"
  );

  return prisma;
}

const {
  listerMembresFaction,
  listerFactionsPersonnage,
  creerAssociation,
  modifierAssociation,
  supprimerAssociation
} = createPersFactionsHandlers({ getPrisma });

// Routes commençant par /api/factions
const routesFactionsPersonnages = Router();

routesFactionsPersonnages.use(exigerAuthentification);

routesFactionsPersonnages.get(
  "/:idFaction/personnages",
  listerMembresFaction
);

// Routes commençant par /api/personnages
const routesPersonnagesFactions = Router();

routesPersonnagesFactions.use(exigerAuthentification);

routesPersonnagesFactions.get(
  "/:idPersonnage/factions",
  listerFactionsPersonnage
);

// Routes commençant par /api/associations/personnages-factions
const routesPersFactions = Router();

routesPersFactions.use(exigerAuthentification);

routesPersFactions.post(
  "/",
  creerAssociation
);

routesPersFactions.patch(
  "/:idPersonnage/:idFaction",
  modifierAssociation
);

routesPersFactions.delete(
  "/:idPersonnage/:idFaction",
  supprimerAssociation
);

export {
  routesFactionsPersonnages,
  routesPersonnagesFactions,
  routesPersFactions
};
