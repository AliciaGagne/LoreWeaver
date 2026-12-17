import { Router } from "express";

import {
  exigerAuthentification
} from "../middlewares/authentification.js";

import {
  createFactionsHandlers
} from "../controllers/factions.controller.js";

// Importation différée de Prisma.
async function getPrisma() {
  const { default: prisma } = await import(
    "../config/prisma.js"
  );

  return prisma;
}

const {
  listerFactions,
  listerToutesFactions,
  creerFaction,
  consulterFaction,
  modifierFaction,
  supprimerFaction
} = createFactionsHandlers({ getPrisma });

// Routes dont l'URL commence par /api/univers
const routesUniversFactions = Router();

routesUniversFactions.use(exigerAuthentification);

routesUniversFactions.get("/:id/factions", listerFactions);
routesUniversFactions.post("/:id/factions", creerFaction);

// Routes dont l'URL commence par /api/factions
const routesFactions = Router();

routesFactions.use(exigerAuthentification);

routesFactions.get("/", listerToutesFactions);
routesFactions.get("/:idFaction", consulterFaction);
routesFactions.patch("/:idFaction", modifierFaction);
routesFactions.delete("/:idFaction", supprimerFaction);

export {
  routesUniversFactions,
  routesFactions
};