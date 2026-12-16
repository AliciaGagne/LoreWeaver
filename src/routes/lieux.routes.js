import { Router } from "express";

import {
  exigerAuthentification
} from "../middlewares/authentification.js";

import {
  createLieuxHandlers
} from "../controllers/lieux.controller.js";

// Importation differee de Prisma.
async function getPrisma() {
  const { default: prisma } = await import(
    "../config/prisma.js"
  );

  return prisma;
}

const {
  listerLieux,
  listerTousLieux,
  creerLieu,
  consulterLieu,
  modifierLieu,
  supprimerLieu
} = createLieuxHandlers({ getPrisma });

// Routes dont l'URL commence par /api/univers
const routesUniversLieux = Router();

routesUniversLieux.use(exigerAuthentification);

routesUniversLieux.get("/:id/lieux", listerLieux);
routesUniversLieux.post("/:id/lieux", creerLieu);
routesUniversLieux.get("/:id/lieux/:idLieu", consulterLieu);

// Routes dont l'URL commence par /api/lieux
const routesLieux = Router();

routesLieux.use(exigerAuthentification);

routesLieux.get("/", listerTousLieux);
routesLieux.get("/:idLieu", consulterLieu);
routesLieux.patch("/:idLieu", modifierLieu);
routesLieux.delete("/:idLieu", supprimerLieu);

export {
  routesUniversLieux,
  routesLieux
};
